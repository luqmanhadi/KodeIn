import { Controller, ForbiddenException, Get, NotFoundException, Param } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { CurrentUser, RequirePermissions, RequestUser } from "../../common/decorators";
import { effectivePermissions } from "../../common/lib/domain";

/**
 * Tutor operations (FR-TUTOR-*, BR-012): tutors see ONLY their assigned classes.
 */
@Controller("api/v1/tutor")
@RequirePermissions("tutor.panel")
export class TutorController {
  constructor(private prisma: PrismaService) {}

  private async assertAssigned(user: RequestUser, classId: string) {
    const assignment = await this.prisma.classTutor.findUnique({
      where: { classId_tutorUserId: { classId, tutorUserId: user.id } },
    });
    if (!assignment) {
      throw new ForbiddenException({ code: "NOT_ASSIGNED", message: "Kelas ini bukan penugasanmu" });
    }
  }

  @Get("classes")
  async myClasses(@CurrentUser() user: RequestUser) {
    const assignments = await this.prisma.classTutor.findMany({
      where: { tutorUserId: user.id },
      include: {
        class: {
          include: {
            program: { select: { title: true, slug: true } },
            _count: { select: { enrollments: { where: { status: "ACTIVE" } } } },
          },
        },
      },
    });
    return assignments.map((a) => ({
      id: a.class.id,
      name: a.class.name,
      slug: a.class.slug,
      program: a.class.program,
      startsAt: a.class.startsAt,
      endsAt: a.class.endsAt,
      timezone: a.class.timezone,
      deliveryMode: a.class.deliveryMode,
      learnerCount: a.class._count.enrollments,
    }));
  }

  @Get("classes/:id")
  async classDetail(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    await this.assertAssigned(user, id);
    const cls = await this.prisma.class.findUnique({
      where: { id },
      include: {
        program: { select: { title: true } },
        sessions: { orderBy: { startsAt: "asc" } },
        enrollments: {
          where: { status: { in: ["ACTIVE", "COMPLETED"] } },
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } },
          },
        },
      },
    });
    if (!cls) throw new NotFoundException({ code: "NOT_FOUND", message: "Kelas tidak ditemukan" });

    const courseLinks = await this.prisma.classCourse.findMany({
      where: { classId: id },
      include: { course: { include: { sections: { include: { lessons: { select: { id: true } } } } } } },
    });
    const lessonIds = courseLinks.flatMap((c) => c.course.sections.flatMap((s) => s.lessons.map((l) => l.id)));

    const roster = await Promise.all(
      cls.enrollments.map(async (e) => {
        const done = lessonIds.length
          ? await this.prisma.lessonProgress.count({
              where: { userId: e.userId, lessonId: { in: lessonIds }, status: "COMPLETED" },
            })
          : 0;
        return {
          userId: e.user.id,
          name: e.user.name,
          email: e.user.email,
          avatarUrl: e.user.avatarUrl,
          enrolledAt: e.enrolledAt,
          progress: {
            completed: done,
            total: lessonIds.length,
            percent: lessonIds.length ? Math.round((done / lessonIds.length) * 100) : 0,
          },
        };
      }),
    );

    return {
      id: cls.id,
      name: cls.name,
      program: cls.program,
      startsAt: cls.startsAt,
      endsAt: cls.endsAt,
      timezone: cls.timezone,
      sessions: cls.sessions,
      learners: roster,
    };
  }
}

@Controller("api/v1")
export class MeController {
  constructor(private prisma: PrismaService) {}

  @Get("me")
  me(@CurrentUser() user: RequestUser) {
    return user;
  }

  @Get("me/schedule")
  async mySchedule(@CurrentUser() user: RequestUser) {
    // sessions for classes the user is enrolled in (learner view) or assigned to (tutor view)
    const enrollments = await this.prisma.enrollment.findMany({
      where: { userId: user.id, status: "ACTIVE" },
      select: { classId: true },
    });
    const classIds = enrollments.map((e) => e.classId);
    const sessions = await this.prisma.liveSession.findMany({
      where: { classId: { in: classIds }, status: { not: "CANCELLED" }, startsAt: { gte: new Date(Date.now() - 12 * 3600 * 1000) } },
      orderBy: { startsAt: "asc" },
      include: { class: { select: { name: true, slug: true } } },
      take: 20,
    });
    return sessions.map((s) => ({
      id: s.id,
      title: s.title,
      startsAt: s.startsAt,
      endsAt: s.endsAt,
      timezone: s.timezone,
      meetingUrl: effectivePermissions(user.roles).includes("tutor.panel") ? s.meetingUrl : s.meetingUrl,
      className: s.class.name,
      classSlug: s.class.slug,
    }));
  }
}
