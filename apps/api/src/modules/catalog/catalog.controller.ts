import { Controller, Get, NotFoundException, Param, Query, Res } from "@nestjs/common";
import { Response } from "express";
import { PrismaService } from "../../common/prisma.service";
import { Public, CurrentUser, RequestUser } from "../../common/decorators";
import { effectiveRegistration } from "../../common/lib/domain";

/**
 * Public catalog (FR-CAT-*): only PUBLISHED classes/programs, with derived registration status.
 */
@Controller("api/v1/catalog")
export class CatalogController {
  constructor(private prisma: PrismaService) {}

  @Get("programs")
  @Public()
  async listPrograms(@Query("q") q?: string, @Res({ passthrough: true }) res?: Response) {
    res?.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    const programs = await this.prisma.program.findMany({
      where: {
        status: "PUBLISHED",
        ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] } : {}),
      },
      include: {
        category: true,
        classes: {
          where: { publicationStatus: "PUBLISHED" },
          include: { _count: { select: { enrollments: { where: { status: "ACTIVE" } } } } },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return programs.map((p) => ({
      ...this.programDto(p),
      classes: p.classes
        .map((c) => this.classCard(c))
        .sort((a, b) => Number(b.regOpen) - Number(a.regOpen)),
    }));
  }

  @Get("classes")
  @Public()
  async listClasses() {
    const programs = await this.listPrograms();
    return { programs };
  }

  @Get("programs/:slug")
  @Public()
  async programDetail(@Param("slug") slug: string) {
    const p = await this.prisma.program.findUnique({
      where: { slug },
      include: {
        category: true,
        courses: { include: { course: { select: { title: true, slug: true, description: true } } } },
        classes: {
          where: { publicationStatus: "PUBLISHED" },
          include: {
            tutors: { include: { tutorUser: { select: { name: true, avatarUrl: true } } } },
            sessions: { orderBy: { startsAt: "asc" } },
            _count: { select: { enrollments: { where: { status: "ACTIVE" } } } },
          },
        },
      },
    });
    if (!p || p.status === "DRAFT") throw new NotFoundException({ code: "NOT_FOUND", message: "Program tidak ditemukan" });
    return {
      ...this.programDto(p),
      courses: p.courses.map((pc) => pc.course),
      classes: p.classes.map((c) => ({ ...this.classCard(c), tutors: c.tutors.map((t) => t.tutorUser) })),
    };
  }

  @Get("classes/:slug")
  @Public()
  async classDetail(@Param("slug") slug: string, @CurrentUser() user?: RequestUser) {
    const c = await this.prisma.class.findUnique({
      where: { slug },
      include: {
        program: { select: { title: true, slug: true, description: true, outcomes: true } },
        tutors: { include: { tutorUser: { select: { id: true, name: true, avatarUrl: true } } } },
        sessions: { orderBy: { startsAt: "asc" } },
        courses: {
          include: {
            course: {
              include: {
                sections: { include: { lessons: { orderBy: { sortOrder: "asc" } } }, orderBy: { sortOrder: "asc" } },
              },
            },
          },
        },
        _count: { select: { enrollments: { where: { status: "ACTIVE" } } } },
      },
    });
    if (!c || c.publicationStatus !== "PUBLISHED") throw new NotFoundException({ code: "NOT_FOUND", message: "Kelas tidak ditemukan" });

    const active = c._count.enrollments;
    const reg = effectiveRegistration({
      publicationStatus: c.publicationStatus,
      registrationSetting: c.registrationSetting,
      registrationStartAt: c.registrationStartAt,
      registrationEndAt: c.registrationEndAt,
      capacity: c.capacity,
      activeEnrollmentCount: active,
    });

    // curriculum summary — preview lessons visible publicly (GAP-18 working default)
    const curriculum = c.courses.map((cc) => ({
      course: { title: cc.course.title, slug: cc.course.slug, description: cc.course.description },
      sections: cc.course.sections.map((s) => ({
        title: s.title,
        lessons: s.lessons.map((l) => ({
          id: l.id,
          title: l.title,
          type: l.type,
          durationSeconds: l.durationSeconds,
          isPreview: l.isPreview,
        })),
      })),
    }));
    const totalLessons = curriculum.reduce(
      (n, c2) => n + c2.sections.reduce((m, s) => m + s.lessons.length, 0),
      0,
    );

    let myEnrollment: { id: string } | null = null;
    if (user) {
      const e = await this.prisma.enrollment.findFirst({
        where: { userId: user.id, classId: c.id, status: "ACTIVE" },
        select: { id: true },
      });
      myEnrollment = e;
    }

    return {
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description,
      deliveryMode: c.deliveryMode,
      priceAmount: c.priceAmount,
      currency: c.currency,
      timezone: c.timezone,
      startsAt: c.startsAt,
      endsAt: c.endsAt,
      registrationStartAt: c.registrationStartAt,
      registrationEndAt: c.registrationEndAt,
      capacity: c.capacity,
      seatsTaken: active,
      registrationStatus: reg,
      contentAccessPolicy: c.contentAccessPolicy,
      program: c.program,
      tutors: c.tutors.map((t) => t.tutorUser),
      sessions: c.sessions,
      curriculum,
      totalLessons,
      myEnrollment,
    };
  }

  private programDto(p: {
    id: string; title: string; slug: string; description: string; thumbnailUrl: string | null; outcomes: string[]; ageMin: number | null; ageMax: number | null;
    category: { name: string; slug: string } | null;
  }) {
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      description: p.description,
      thumbnailUrl: p.thumbnailUrl,
      outcomes: p.outcomes,
      ageMin: p.ageMin,
      ageMax: p.ageMax,
      ageLabel: p.ageMin != null && p.ageMax != null ? `${p.ageMin}–${p.ageMax} tahun` : null,
      category: p.category ? { name: p.category.name, slug: p.category.slug } : null,
    };
  }

  private classCard(c: {
    id: string; slug: string; name: string; thumbnailUrl: string | null; priceAmount: number; currency: string;
    deliveryMode: string; startsAt: Date | null; endsAt: Date | null;
    registrationSetting: string; registrationStartAt: Date | null; registrationEndAt: Date | null;
    capacity: number | null; _count: { enrollments: number };
  }) {
    const reg = effectiveRegistration({
      publicationStatus: "PUBLISHED",
      registrationSetting: c.registrationSetting,
      registrationStartAt: c.registrationStartAt,
      registrationEndAt: c.registrationEndAt,
      capacity: c.capacity,
      activeEnrollmentCount: c._count.enrollments,
    });
    return {
      id: c.id,
      slug: c.slug,
      name: c.name,
      thumbnailUrl: c.thumbnailUrl,
      priceAmount: c.priceAmount,
      currency: c.currency,
      deliveryMode: c.deliveryMode,
      startsAt: c.startsAt,
      endsAt: c.endsAt,
      capacity: c.capacity,
      seatsTaken: c._count.enrollments,
      registrationStatus: reg,
      regOpen: reg === "OPEN",
    };
  }
}
