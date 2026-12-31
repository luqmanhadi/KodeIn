import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../common/prisma.service";
import { CurrentUser, RequirePermissions, RequestUser } from "../../common/decorators";
import { effectiveRegistration } from "../../common/lib/domain";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60);

/**
 * Admin content management: Programs, Classes, Courses, Sections, Lessons.
 * FR-ADM-*, FR-COURSE-*. Sensitive transitions are audited.
 */
@Controller("api/v1/admin")
export class AdminContentController {
  constructor(private prisma: PrismaService) {}

  private async audit(actor: RequestUser, action: string, entityType: string, entityId: string | null, after: unknown) {
    await this.prisma.auditLog.create({
      data: { actorId: actor.id, action, entityType, entityId, after: after as Prisma.InputJsonValue },
    });
  }

  // ---------------- Programs ----------------

  @Get("programs")
  @RequirePermissions("program.manage")
  async programs(@Query("status") status?: string) {
    return this.prisma.program.findMany({
      where: status ? { status: status as Prisma.EnumPublicationStatusFilter["equals"] } : {},
      include: { category: true, assignedTutor: { select: { id: true, name: true, email: true } }, _count: { select: { classes: true, courses: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  @Post("programs")
  @RequirePermissions("program.manage")
  async createProgram(@CurrentUser() actor: RequestUser, @Body() body: { title?: string; slug?: string; description?: string; thumbnailUrl?: string | null; outcomes?: string[]; categoryId?: string; ageMin?: number; ageMax?: number; capacity?: number | null; priceAmount?: number | null; deliveryMode?: "SELF_PACED" | "LIVE" | "HYBRID"; tutorUserId?: string | null }) {
    if (!body.title || !body.description) throw new BadRequestException({ code: "VALIDATION", message: "title & description wajib" });
    const slug = body.slug ? slugify(body.slug) : slugify(body.title);
    if (!SLUG_RE.test(slug)) throw new BadRequestException({ code: "INVALID_SLUG", message: "slug tidak valid" });
    if (body.ageMin != null && body.ageMax != null && body.ageMin > body.ageMax) throw new BadRequestException({ code: "INVALID_AGE", message: "Usia minimum tidak boleh lebih besar dari usia maksimum" });
    if (body.priceAmount != null && (!Number.isInteger(body.priceAmount) || body.priceAmount < 0)) throw new BadRequestException({ code: "INVALID_PRICE", message: "Harga harus berupa angka >= 0" });
    if (body.capacity != null && (!Number.isInteger(body.capacity) || body.capacity < 1)) throw new BadRequestException({ code: "INVALID_CAPACITY", message: "Kuota harus berupa angka minimal 1" });
    if (body.tutorUserId) {
      const tutor = await this.prisma.user.findFirst({ where: { id: body.tutorUserId, status: "ACTIVE", roles: { some: { role: { code: "TUTOR" } } } } });
      if (!tutor) throw new BadRequestException({ code: "INVALID_TUTOR", message: "Tutor tidak ditemukan atau belum memiliki role TUTOR" });
    }
    const p = await this.prisma.program.create({ data: { title: body.title!, slug, description: body.description!, thumbnailUrl: body.thumbnailUrl || null, outcomes: body.outcomes ?? [], categoryId: body.categoryId, ageMin: body.ageMin, ageMax: body.ageMax, capacity: body.capacity, priceAmount: body.priceAmount, deliveryMode: body.deliveryMode, assignedTutorId: body.tutorUserId, createdById: actor.id } });
    await this.audit(actor, "program.created", "program", p.id, { title: p.title });
    return p;
  }

  @Patch("programs/:id")
  @RequirePermissions("program.manage")
  async updateProgram(@CurrentUser() actor: RequestUser, @Param("id") id: string, @Body() body: { title?: string; description?: string; thumbnailUrl?: string | null; outcomes?: string[]; categoryId?: string | null; ageMin?: number | null; ageMax?: number | null; capacity?: number | null; priceAmount?: number | null; deliveryMode?: "SELF_PACED" | "LIVE" | "HYBRID" | null; tutorUserId?: string | null }) {
    if (body.tutorUserId) {
      const tutor = await this.prisma.user.findFirst({ where: { id: body.tutorUserId, status: "ACTIVE", roles: { some: { role: { code: "TUTOR" } } } } });
      if (!tutor) throw new BadRequestException({ code: "INVALID_TUTOR", message: "Tutor tidak ditemukan atau belum memiliki role TUTOR" });
    }
    const p = await this.prisma.program.update({
      where: { id },
      data: {
        title: body.title,
        description: body.description,
        thumbnailUrl: body.thumbnailUrl,
        outcomes: body.outcomes,
        categoryId: body.categoryId,
        ageMin: body.ageMin,
        ageMax: body.ageMax,
        capacity: body.capacity,
        priceAmount: body.priceAmount,
        deliveryMode: body.deliveryMode,
        assignedTutorId: body.tutorUserId,
      },
    });
    await this.audit(actor, "program.updated", "program", id, { title: p.title });
    return p;
  }

  @Delete("programs/:id")
  @RequirePermissions("program.manage")
  async deleteProgram(@CurrentUser() actor: RequestUser, @Param("id") id: string) {
    const program = await this.prisma.program.findUnique({ where: { id }, include: { _count: { select: { classes: true, courses: true } } } });
    if (!program) throw new BadRequestException({ code: "NOT_FOUND", message: "Program tidak ditemukan" });
    if (program._count.classes || program._count.courses) throw new BadRequestException({ code: "PROGRAM_IN_USE", message: "Program masih memiliki cohort atau course. Arsipkan program sebagai gantinya." });
    await this.prisma.program.delete({ where: { id } });
    await this.audit(actor, "program.deleted", "program", id, { title: program.title });
    return { ok: true };
  }

  @Get("categories")
  @RequirePermissions("program.manage")
  async categories() {
    return this.prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, slug: true } });
  }

  @Post("programs/:id/publish")
  @RequirePermissions("class.publish")
  async publishProgram(@CurrentUser() actor: RequestUser, @Param("id") id: string) {
    const p = await this.prisma.program.findUnique({ where: { id }, include: { classes: true } });
    if (!p) throw new BadRequestException({ code: "NOT_FOUND", message: "Program tidak ditemukan" });
    // FR-ADM-003: mandatory fields before publish
    if (!p.title || !p.description) {
      throw new BadRequestException({ code: "PUBLISH_VALIDATION_FAILED", message: "Field wajib belum lengkap" });
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const program = await tx.program.update({ where: { id }, data: { status: "PUBLISHED" } });
      // A published program must have at least one purchasable class in the learner catalog.
      if (p.classes.length === 0) {
        await tx.class.create({
          data: {
            programId: id,
            name: program.title,
            slug: `${program.slug}-class`,
            description: program.description,
            thumbnailUrl: program.thumbnailUrl,
            deliveryMode: program.deliveryMode ?? "LIVE",
            priceAmount: program.priceAmount ?? 0,
            capacity: program.capacity,
            publicationStatus: "PUBLISHED",
            registrationSetting: "AUTO",
            createdById: actor.id,
          },
        });
      }
      return program;
    });
    await this.audit(actor, "program.published", "program", id, { status: updated.status });
    return updated;
  }

  @Post("programs/:id/archive")
  @RequirePermissions("program.manage")
  async archiveProgram(@CurrentUser() actor: RequestUser, @Param("id") id: string) {
    const updated = await this.prisma.program.update({ where: { id }, data: { status: "ARCHIVED" } });
    await this.audit(actor, "program.archived", "program", id, { status: updated.status });
    return updated;
  }

  // ---------------- Classes ----------------

  @Get("classes")
  @RequirePermissions("class.manage")
  async classes(@Query("status") status?: string) {
    const rows = await this.prisma.class.findMany({
      where: status ? { publicationStatus: status as Prisma.EnumPublicationStatusFilter["equals"] } : {},
      include: {
        program: { select: { title: true } },
        tutors: { include: { tutorUser: { select: { name: true } } } },
        _count: { select: { enrollments: { where: { status: "ACTIVE" } } } },
      },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      program: c.program,
      publicationStatus: c.publicationStatus,
      registrationSetting: c.registrationSetting,
      registrationStatus: effectiveRegistration({
        publicationStatus: c.publicationStatus,
        registrationSetting: c.registrationSetting,
        registrationStartAt: c.registrationStartAt,
        registrationEndAt: c.registrationEndAt,
        capacity: c.capacity,
        activeEnrollmentCount: c._count.enrollments,
      }),
      priceAmount: c.priceAmount,
      currency: c.currency,
      capacity: c.capacity,
      seatsTaken: c._count.enrollments,
      startsAt: c.startsAt,
      endsAt: c.endsAt,
      tutors: c.tutors.map((t) => t.tutorUser.name),
    }));
  }

  @Get("classes/:id")
  @RequirePermissions("class.manage")
  async classDetail(@Param("id") id: string) {
    const c = await this.prisma.class.findUnique({
      where: { id },
      include: {
        program: true,
        tutors: { include: { tutorUser: { select: { id: true, name: true, email: true } } } },
        courses: { include: { course: { select: { id: true, title: true } } } },
        sessions: true,
        _count: { select: { enrollments: true } },
      },
    });
    if (!c) throw new BadRequestException({ code: "NOT_FOUND", message: "Kelas tidak ditemukan" });
    return c;
  }

  @Post("classes")
  @RequirePermissions("class.manage")
  async createClass(
    @CurrentUser() actor: RequestUser,
    @Body() body: {
       programId?: string; name?: string; slug?: string; description?: string; thumbnailUrl?: string | null;
      deliveryMode?: "SELF_PACED" | "LIVE" | "HYBRID";
      priceAmount?: number; capacity?: number | null;
      registrationStartAt?: string | null; registrationEndAt?: string | null;
      startsAt?: string | null; endsAt?: string | null;
      contentAccessPolicy?: "PERPETUAL" | "CLASS_PERIOD";
      courseIds?: string[];
    },
  ) {
    if (!body.programId || !body.name || !body.description) {
      throw new BadRequestException({ code: "VALIDATION", message: "programId, name, description wajib" });
    }
    if (body.priceAmount == null || !Number.isInteger(body.priceAmount) || body.priceAmount < 0) {
      throw new BadRequestException({ code: "VALIDATION", message: "priceAmount (integer IDR) wajib >= 0" });
    }
    const slug = body.slug ? slugify(body.slug) : slugify(body.name);
    if (!SLUG_RE.test(slug)) throw new BadRequestException({ code: "INVALID_SLUG", message: "slug tidak valid" });
    const c = await this.prisma.class.create({
      data: {
        programId: body.programId,
        name: body.name,
        slug,
        description: body.description,
        thumbnailUrl: body.thumbnailUrl || null,
        deliveryMode: body.deliveryMode ?? "LIVE",
        priceAmount: body.priceAmount,
        capacity: body.capacity ?? null,
        registrationStartAt: body.registrationStartAt ? new Date(body.registrationStartAt) : null,
        registrationEndAt: body.registrationEndAt ? new Date(body.registrationEndAt) : null,
        startsAt: body.startsAt ? new Date(body.startsAt) : null,
        endsAt: body.endsAt ? new Date(body.endsAt) : null,
        contentAccessPolicy: body.contentAccessPolicy ?? "PERPETUAL",
        createdById: actor.id,
        courses: body.courseIds
          ? { create: body.courseIds.map((courseId, i) => ({ courseId, sortOrder: i })) }
          : undefined,
      },
    });
    await this.audit(actor, "class.created", "class", c.id, { name: c.name });
    return c;
  }

  @Patch("classes/:id")
  @RequirePermissions("class.manage")
  async updateClass(@CurrentUser() actor: RequestUser, @Param("id") id: string, @Body() body: Record<string, unknown>) {
    const existing = await this.prisma.class.findUnique({ where: { id } });
    if (!existing) throw new BadRequestException({ code: "NOT_FOUND", message: "Kelas tidak ditemukan" });
    const data: Record<string, unknown> = {};
    const strFields = ["name", "description"] as const;
    for (const f of strFields) if (typeof body[f] === "string") data[f] = body[f];
    if (typeof body.priceAmount === "number" && Number.isInteger(body.priceAmount) && body.priceAmount >= 0) data.priceAmount = body.priceAmount;
    if (body.capacity === null || typeof body.capacity === "number") data.capacity = body.capacity;
    if (body.deliveryMode) data.deliveryMode = body.deliveryMode;
    if (body.contentAccessPolicy) data.contentAccessPolicy = body.contentAccessPolicy;
    if (body.registrationSetting) data.registrationSetting = body.registrationSetting;
    for (const f of ["registrationStartAt", "registrationEndAt", "startsAt", "endsAt"] as const) {
      if (f in body) data[f] = body[f] ? new Date(body[f] as string) : null;
    }
    const c = await this.prisma.class.update({ where: { id }, data: data as Prisma.ClassUpdateInput });
    await this.audit(actor, "class.updated", "class", id, { patch: Object.keys(body) });
    return c;
  }

  @Post("classes/:id/publish")
  @RequirePermissions("class.publish")
  async publishClass(@CurrentUser() actor: RequestUser, @Param("id") id: string) {
    const c = await this.prisma.class.findUnique({
      where: { id },
      include: { courses: true },
    });
    if (!c) throw new BadRequestException({ code: "NOT_FOUND", message: "Kelas tidak ditemukan" });
    // FR-ADM-003
    const missing: string[] = [];
    if (!c.name) missing.push("name");
    if (!c.description) missing.push("description");
    if (!c.programId) missing.push("program");
    if (c.priceAmount == null) missing.push("price");
    if (c.courses.length === 0) missing.push("courses (minimal 1 course terhubung)");
    if (missing.length > 0) {
      throw new BadRequestException({ code: "PUBLISH_VALIDATION_FAILED", message: `Field wajib belum lengkap: ${missing.join(", ")}` });
    }
    const updated = await this.prisma.class.update({ where: { id }, data: { publicationStatus: "PUBLISHED" } });
    await this.audit(actor, "class.published", "class", id, { publicationStatus: updated.publicationStatus });
    return updated;
  }

  @Post("classes/:id/unpublish")
  @RequirePermissions("class.publish")
  async unpublishClass(@CurrentUser() actor: RequestUser, @Param("id") id: string) {
    const updated = await this.prisma.class.update({ where: { id }, data: { publicationStatus: "DRAFT" } });
    await this.audit(actor, "class.unpublished", "class", id, { publicationStatus: updated.publicationStatus });
    return updated;
  }

  @Post("classes/:id/archive")
  @RequirePermissions("class.manage")
  async archiveClass(@CurrentUser() actor: RequestUser, @Param("id") id: string) {
    const updated = await this.prisma.class.update({ where: { id }, data: { publicationStatus: "ARCHIVED" } });
    await this.audit(actor, "class.archived", "class", id, { publicationStatus: updated.publicationStatus });
    return updated;
  }

  /** UC-11: close registration; existing entitlements remain (BR-009). */
  @Post("classes/:id/close-registration")
  @RequirePermissions("class.manage")
  async closeRegistration(@CurrentUser() actor: RequestUser, @Param("id") id: string) {
    const updated = await this.prisma.class.update({
      where: { id },
      data: { registrationSetting: "CLOSED" },
    });
    await this.audit(actor, "class.registration.closed", "class", id, { registrationSetting: "CLOSED" });
    return updated;
  }

  @Post("classes/:id/open-registration")
  @RequirePermissions("class.manage")
  async openRegistration(@CurrentUser() actor: RequestUser, @Param("id") id: string) {
    const updated = await this.prisma.class.update({
      where: { id },
      data: { registrationSetting: "AUTO" },
    });
    await this.audit(actor, "class.registration.opened", "class", id, { registrationSetting: "AUTO" });
    return updated;
  }

  @Post("classes/:id/tutors")
  @RequirePermissions("class.manage")
  async assignTutor(@CurrentUser() actor: RequestUser, @Param("id") id: string, @Body() body: { tutorUserId?: string; action?: "ADD" | "REMOVE" }) {
    if (!body.tutorUserId) throw new BadRequestException({ code: "VALIDATION", message: "tutorUserId wajib" });
    const tutor = await this.prisma.user.findFirst({
      where: { id: body.tutorUserId, roles: { some: { role: { code: "TUTOR" } } } },
    });
    if (!tutor) throw new BadRequestException({ code: "INVALID_TUTOR", message: "User bukan tutor aktif (FR-TUTOR-001)" });
    if (body.action === "REMOVE") {
      await this.prisma.classTutor.deleteMany({ where: { classId: id, tutorUserId: body.tutorUserId } });
    } else {
      await this.prisma.classTutor.upsert({
        where: { classId_tutorUserId: { classId: id, tutorUserId: body.tutorUserId } },
        create: { classId: id, tutorUserId: body.tutorUserId },
        update: {},
      });
    }
    await this.audit(actor, `class.tutor.${body.action === "REMOVE" ? "removed" : "assigned"}`, "class", id, { tutorUserId: body.tutorUserId });
    return { ok: true };
  }

  @Put("classes/:id/courses")
  @RequirePermissions("class.manage")
  async setClassCourses(@Param("id") id: string, @Body() body: { courseIds?: string[] }) {
    const ids = body.courseIds ?? [];
    await this.prisma.$transaction([
      this.prisma.classCourse.deleteMany({ where: { classId: id } }),
      this.prisma.classCourse.createMany({
        data: ids.map((courseId, i) => ({ classId: id, courseId, sortOrder: i })),
      }),
    ]);
    return { ok: true };
  }

  // ---------------- Live sessions ----------------

  @Post("classes/:id/sessions")
  @RequirePermissions("class.manage")
  async createSession(@CurrentUser() actor: RequestUser, @Param("id") id: string, @Body() body: { title?: string; startsAt?: string; endsAt?: string; meetingUrl?: string; description?: string }) {
    if (!body.title || !body.startsAt || !body.endsAt) {
      throw new BadRequestException({ code: "VALIDATION", message: "title, startsAt, endsAt wajib" });
    }
    const s = await this.prisma.liveSession.create({
      data: {
        classId: id,
        title: body.title,
        description: body.description,
        startsAt: new Date(body.startsAt),
        endsAt: new Date(body.endsAt),
        meetingUrl: body.meetingUrl,
      },
    });
    await this.audit(actor, "session.created", "live_session", s.id, { classId: id, title: s.title });
    return s;
  }

  // ---------------- Courses / Sections / Lessons ----------------

  @Get("courses")
  @RequirePermissions("course.manage")
  async courses() {
    return this.prisma.course.findMany({
      include: { _count: { select: { sections: true } }, sections: { include: { _count: { select: { lessons: true } } } } },
      orderBy: { createdAt: "desc" },
    });
  }

  @Get("courses/:id")
  @RequirePermissions("course.manage")
  async courseDetail(@Param("id") id: string) {
    return this.prisma.course.findUnique({
      where: { id },
      include: {
        sections: { include: { lessons: { orderBy: { sortOrder: "asc" } } }, orderBy: { sortOrder: "asc" } },
      },
    });
  }

  private async attachCourseToProgram(programId: string, courseId: string) {
    const classes = await this.prisma.class.findMany({ where: { programId }, select: { id: true } });
    await this.prisma.$transaction([
      this.prisma.programCourse.upsert({
        where: { programId_courseId: { programId, courseId } },
        create: { programId, courseId },
        update: {},
      }),
      ...classes.map((item, index) => this.prisma.classCourse.upsert({
        where: { classId_courseId: { classId: item.id, courseId } },
        create: { classId: item.id, courseId, sortOrder: index },
        update: {},
      })),
    ]);
  }

  @Post("programs/:id/courses")
  @RequirePermissions("course.manage")
  async attachCourse(@Param("id") programId: string, @Body() body: { courseId?: string }) {
    if (!body.courseId) throw new BadRequestException({ code: "VALIDATION", message: "courseId wajib" });
    const program = await this.prisma.program.findUnique({ where: { id: programId } });
    const course = await this.prisma.course.findUnique({ where: { id: body.courseId } });
    if (!program || !course) throw new BadRequestException({ code: "NOT_FOUND", message: "Program atau course tidak ditemukan" });
    await this.attachCourseToProgram(programId, body.courseId);
    return { ok: true };
  }

  @Post("courses")
  @RequirePermissions("course.manage")
  async createCourse(@CurrentUser() actor: RequestUser, @Body() body: { title?: string; description?: string; programId?: string }) {
    if (!body.title) throw new BadRequestException({ code: "VALIDATION", message: "title wajib" });
    const c = await this.prisma.course.create({
      data: { title: body.title, slug: `${slugify(body.title)}-${Date.now().toString(36)}`, description: body.description ?? "" },
    });
    if (body.programId) await this.attachCourseToProgram(body.programId, c.id);
    await this.audit(actor, "course.created", "course", c.id, { title: c.title });
    return c;
  }

  @Patch("courses/:id")
  @RequirePermissions("course.manage")
  async updateCourse(@Param("id") id: string, @Body() body: { title?: string; description?: string }) {
    return this.prisma.course.update({ where: { id }, data: body });
  }

  @Post("courses/:id/publish")
  @RequirePermissions("course.manage")
  async publishCourse(@CurrentUser() actor: RequestUser, @Param("id") id: string) {
    const c = await this.prisma.course.update({ where: { id }, data: { status: "PUBLISHED" } });
    await this.audit(actor, "course.published", "course", id, { status: c.status });
    return c;
  }

  @Post("courses/:id/sections")
  @RequirePermissions("lesson.manage")
  async createSection(@Param("id") id: string, @Body() body: { title?: string }) {
    if (!body.title) throw new BadRequestException({ code: "VALIDATION", message: "title wajib" });
    const count = await this.prisma.section.count({ where: { courseId: id } });
    return this.prisma.section.create({ data: { courseId: id, title: body.title, sortOrder: count } });
  }

  @Delete("sections/:id")
  @RequirePermissions("lesson.manage")
  async deleteSection(@Param("id") id: string) {
    await this.prisma.section.delete({ where: { id } });
    return { ok: true };
  }

  @Post("sections/:id/lessons")
  @RequirePermissions("lesson.manage")
  async createLesson(
    @Param("id") id: string,
     @Body() body: { title?: string; type?: "VIDEO" | "ARTICLE" | "DOCUMENT" | "QUIZ" | "ASSIGNMENT"; contentBody?: string; videoUrl?: string; attachmentUrl?: string; quizQuestions?: unknown; passingScore?: number; durationSeconds?: number; isPreview?: boolean },
  ) {
    if (!body.title || !body.type) throw new BadRequestException({ code: "VALIDATION", message: "title & type wajib" });
    const count = await this.prisma.lesson.count({ where: { sectionId: id } });
    return this.prisma.lesson.create({
      data: {
        sectionId: id,
        title: body.title,
        type: body.type,
        contentBody: body.contentBody,
        videoUrl: body.videoUrl,
        attachmentUrl: body.attachmentUrl,
        quizQuestions: body.quizQuestions as Prisma.InputJsonValue | undefined,
        passingScore: body.passingScore,
        durationSeconds: body.durationSeconds,
        isPreview: body.isPreview ?? false,
        sortOrder: count,
      },
    });
  }

  @Patch("lessons/:id")
  @RequirePermissions("lesson.manage")
  async updateLesson(@Param("id") id: string, @Body() body: { title?: string; contentBody?: string; videoUrl?: string; attachmentUrl?: string; quizQuestions?: unknown; passingScore?: number; durationSeconds?: number; isPreview?: boolean }) {
    return this.prisma.lesson.update({
      where: { id },
      data: {
        title: body.title,
        contentBody: body.contentBody,
        videoUrl: body.videoUrl,
        attachmentUrl: body.attachmentUrl,
        quizQuestions: body.quizQuestions as Prisma.InputJsonValue | undefined,
        passingScore: body.passingScore,
        durationSeconds: body.durationSeconds,
        isPreview: body.isPreview,
      },
    });
  }

  @Delete("lessons/:id")
  @RequirePermissions("lesson.manage")
  async deleteLesson(@Param("id") id: string) {
    await this.prisma.lesson.delete({ where: { id } });
    return { ok: true };
  }

  @Get("tutors")
  @RequirePermissions("class.manage")
  async tutorList() {
    const tutors = await this.prisma.user.findMany({
      where: { roles: { some: { role: { code: "TUTOR" } } }, status: "ACTIVE" },
      select: { id: true, name: true, email: true },
    });
    return tutors;
  }

  @Get("audit")
  @RequirePermissions("audit.read")
  async auditLogs(@Query("take") take?: string) {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: Math.min(Number(take) || 50, 200),
      include: { actor: { select: { name: true, email: true } } },
    });
  }
}
