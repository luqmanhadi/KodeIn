import { BadRequestException, Controller, ForbiddenException, Get, Injectable, NotFoundException, Param, Post, Body } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { CurrentUser, Public, RequestUser } from "../../common/decorators";
import { isEntitlementActive } from "../../common/lib/domain";

/**
 * Learner experience (FR-LEARN-*): My Learning, curriculum, entitlement-checked lesson access,
 * progress recording. All access checks are server-side (BR-011).
 */
@Injectable()
export class LearningService {
  constructor(private prisma: PrismaService) {}

  /** Resolve the user's ACTIVE entitlement for the class containing this lesson, if any. */
  async activeEntitlementForLesson(userId: string, lessonId: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        section: { include: { course: { include: { classLinks: { select: { classId: true } } } } } },
      },
    });
    if (!lesson) return { lesson: null, entitlement: null as null | Awaited<ReturnType<PrismaService["entitlement"]["findFirst"]>> };
    const classIds = lesson.section.course.classLinks.map((c) => c.classId);
    if (classIds.length === 0) return { lesson, entitlement: null };
    const entitlements = await this.prisma.entitlement.findMany({
      where: { userId, classId: { in: classIds }, status: "ACTIVE" },
      orderBy: { startsAt: "desc" },
    });
    const entitlement = entitlements.find((e) => isEntitlementActive(e)) ?? null;
    return { lesson, entitlement };
  }

  async listMyLearning(userId: string) {
    const enrollments = await this.prisma.enrollment.findMany({
      where: { userId },
      orderBy: { enrolledAt: "desc" },
      include: {
        class: {
          include: {
            program: { select: { title: true, slug: true } },
            courses: { include: { course: { include: { sections: { include: { lessons: { select: { id: true } } } } } } } },
          },
        },
        entitlements: true,
      },
    });
    return Promise.all(
      enrollments.map(async (e) => {
        const lessonIds = e.class.courses.flatMap((cc) =>
          cc.course.sections.flatMap((s) => s.lessons.map((l) => l.id)),
        );
        const done = lessonIds.length
          ? await this.prisma.lessonProgress.count({
              where: { userId, lessonId: { in: lessonIds }, status: "COMPLETED" },
            })
          : 0;
        const ent = e.entitlements.find((x) => isEntitlementActive(x)) ?? e.entitlements[0] ?? null;
        return {
          enrollmentId: e.id,
          status: e.status,
          enrolledAt: e.enrolledAt,
          class: {
            id: e.class.id,
            slug: e.class.slug,
            name: e.class.name,
            program: e.class.program,
            startsAt: e.class.startsAt,
            endsAt: e.class.endsAt,
            timezone: e.class.timezone,
          },
          access: ent
            ? { status: ent.status, expiresAt: ent.expiresAt, active: isEntitlementActive(ent) }
            : null,
          progress: {
            completed: done,
            total: lessonIds.length,
            percent: lessonIds.length ? Math.round((done / lessonIds.length) * 100) : 0,
          },
        };
      }),
    );
  }

  async enrollmentCurriculum(userId: string, enrollmentId: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        entitlements: true,
        class: {
          include: {
            program: { select: { title: true, slug: true } },
            tutors: { include: { tutorUser: { select: { name: true, avatarUrl: true } } } },
            sessions: { orderBy: { startsAt: "asc" } },
            courses: {
              include: {
                course: { include: { sections: { include: { lessons: { orderBy: { sortOrder: "asc" } } }, orderBy: { sortOrder: "asc" } } } },
              },
            },
          },
        },
      },
    });
    if (!enrollment || enrollment.userId !== userId) {
      throw new NotFoundException({ code: "NOT_FOUND", message: "Enrollment tidak ditemukan" });
    }
    const ent = enrollment.entitlements.find((e) => isEntitlementActive(e));
    if (!ent) {
      throw new ForbiddenException({ code: "ENTITLEMENT_INACTIVE", message: "Akses belajar tidak aktif" });
    }
    const progress = await this.prisma.lessonProgress.findMany({
      where: { userId, enrollmentId },
    });
    const progressMap = new Map(progress.map((p) => [p.lessonId, p]));
    return {
      enrollmentId,
      class: {
        id: enrollment.class.id,
        name: enrollment.class.name,
        slug: enrollment.class.slug,
        program: enrollment.class.program,
        timezone: enrollment.class.timezone,
      },
      access: { status: ent.status, expiresAt: ent.expiresAt },
      tutors: enrollment.class.tutors.map((t) => t.tutorUser),
      sessions: enrollment.class.sessions,
      curriculum: enrollment.class.courses.map((cc) => ({
        course: { title: cc.course.title, slug: cc.course.slug },
        sections: cc.course.sections.map((s) => ({
          id: s.id,
          title: s.title,
          lessons: s.lessons.map((l) => {
            const p = progressMap.get(l.id);
            return {
              id: l.id,
              title: l.title,
              type: l.type,
              durationSeconds: l.durationSeconds,
              progressStatus: p?.status ?? null,
              positionSeconds: p?.positionSeconds ?? null,
            };
          }),
        })),
      })),
    };
  }

  /** FR-COURSE-003 / FR-LEARN-002: content served only under an active entitlement (or public preview). */
  async lessonAccess(user: RequestUser | undefined, lessonId: string) {
    const { lesson, entitlement } = await this.activeEntitlementForLesson(user?.id ?? "", lessonId);
    if (!lesson) throw new NotFoundException({ code: "NOT_FOUND", message: "Lesson tidak ditemukan" });

    const previewPayload = {
      id: lesson.id,
      title: lesson.title,
      type: lesson.type,
      durationSeconds: lesson.durationSeconds,
      isPreview: true,
      contentBody: lesson.type === "VIDEO" ? null : lesson.contentBody,
      videoUrl: lesson.isPreview ? lesson.videoUrl : null, // previews may show video; full content requires access
      entitled: false,
    };

    if (!entitlement) {
      if (lesson.isPreview) return previewPayload;
      throw new ForbiddenException({
        code: "ENTITLEMENT_REQUIRED",
        message: "Kamu perlu membeli kelas ini untuk mengakses materi",
      });
    }

    const enrollment = await this.prisma.enrollment.findFirst({
      where: { userId: user!.id, classId: entitlement.classId, status: "ACTIVE" },
    });
    const progress = enrollment
      ? await this.prisma.lessonProgress.findUnique({
          where: { userId_lessonId: { userId: user!.id, lessonId } },
        })
      : null;

    return {
      id: lesson.id,
      title: lesson.title,
      type: lesson.type,
      contentBody: lesson.contentBody,
      videoUrl: lesson.videoUrl,
      durationSeconds: lesson.durationSeconds,
      isPreview: lesson.isPreview,
      entitled: true,
      enrollmentId: enrollment?.id ?? null,
      progress: progress
        ? { status: progress.status, positionSeconds: progress.positionSeconds, completedAt: progress.completedAt }
        : null,
    };
  }

  /** FR-LEARN-003/004: upsert progress; repeated updates are idempotent. */
  async saveProgress(user: RequestUser, lessonId: string, body: { positionSeconds?: number; completed?: boolean }) {
    const { entitlement } = await this.activeEntitlementForLesson(user.id, lessonId);
    if (!entitlement) {
      throw new ForbiddenException({ code: "ENTITLEMENT_REQUIRED", message: "Tidak ada akses ke lesson ini" });
    }
    const enrollment = await this.prisma.enrollment.findFirst({
      where: { userId: user.id, classId: entitlement.classId, status: "ACTIVE" },
    });
    if (!enrollment) throw new NotFoundException({ code: "NOT_FOUND", message: "Enrollment tidak ditemukan" });

    const data = {
      status: body.completed ? ("COMPLETED" as const) : ("IN_PROGRESS" as const),
      positionSeconds: body.positionSeconds ?? undefined,
      completedAt: body.completed ? new Date() : null,
    };
    const progress = await this.prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: user.id, lessonId } },
      create: { userId: user.id, lessonId, enrollmentId: enrollment.id, ...data },
      update: {
        ...data,
        // never un-complete or regress position on replay
        ...(body.completed ? {} : { completedAt: undefined }),
        positionSeconds:
          body.positionSeconds != null ? body.positionSeconds : undefined,
      },
    });
    return { ok: true, progress };
  }
}

@Controller("api/v1")
export class LearningController {
  constructor(private learning: LearningService) {}

  @Get("me/learning")
  myLearning(@CurrentUser() user: RequestUser) {
    return this.learning.listMyLearning(user.id);
  }

  @Get("learning/:enrollmentId")
  curriculum(@CurrentUser() user: RequestUser, @Param("enrollmentId") enrollmentId: string) {
    return this.learning.enrollmentCurriculum(user.id, enrollmentId);
  }

  /** Public for previews; full content requires entitlement (enforced here, server-side). */
  @Get("learning/lessons/:lessonId")
  @Public()
  lesson(@CurrentUser() user: RequestUser | undefined, @Param("lessonId") lessonId: string) {
    return this.learning.lessonAccess(user, lessonId);
  }

  @Post("learning/lessons/:lessonId/progress")
  saveProgress(
    @CurrentUser() user: RequestUser,
    @Param("lessonId") lessonId: string,
    @Body() body: { positionSeconds?: number; completed?: boolean },
  ) {
    if (body.positionSeconds != null && (!Number.isInteger(body.positionSeconds) || body.positionSeconds < 0)) {
      throw new BadRequestException({ code: "INVALID_POSITION", message: "positionSeconds tidak valid" });
    }
    return this.learning.saveProgress(user, lessonId, body);
  }
}
