import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Seed: RBAC baseline + demo data for local development/UAT.
 * First Super Admin bootstrap (GAP-20 working default): seeded via this script + audit event.
 * Run: npm run db:seed
 */

const PERMISSIONS = [
  "admin.panel", "program.manage", "class.manage", "class.publish", "course.manage",
  "lesson.manage", "user.manage", "role.assign", "order.read", "enrollment.manage",
  "report.view", "audit.read", "settings.manage", "tutor.panel", "instructor.panel",
];

const ROLE_DEFS: { code: "LEARNER" | "TUTOR" | "INSTRUCTOR" | "ADMIN" | "SUPER_ADMIN"; name: string; description: string; permissions: string[] }[] = [
  { code: "LEARNER", name: "Learner", description: "Belajar & membeli program", permissions: [] },
  { code: "TUTOR", name: "Tutor", description: "Mentoring kelas yang ditugaskan", permissions: ["tutor.panel"] },
  { code: "INSTRUCTOR", name: "Instructor", description: "Pengelola konten course", permissions: ["instructor.panel"] },
  {
    code: "ADMIN", name: "Admin", description: "Operasional platform",
    permissions: ["admin.panel", "program.manage", "class.manage", "class.publish", "course.manage", "lesson.manage", "user.manage", "role.assign", "order.read", "enrollment.manage", "report.view", "audit.read", "tutor.panel"],
  },
  {
    code: "SUPER_ADMIN", name: "Super Admin", description: "Konfigurasi role/permission & platform",
    permissions: PERMISSIONS,
  },
];

async function main() {
  // ---- RBAC ----
  const permMap = new Map<string, string>();
  for (const code of PERMISSIONS) {
    const p = await prisma.permission.upsert({ where: { code }, create: { code }, update: {} });
    permMap.set(code, p.id);
  }
  for (const def of ROLE_DEFS) {
    const role = await prisma.role.upsert({
      where: { code: def.code },
      create: { code: def.code, name: def.name, description: def.description },
      update: { name: def.name, description: def.description },
    });
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    for (const perm of def.permissions) {
      await prisma.rolePermission.create({ data: { roleId: role.id, permissionId: permMap.get(perm)! } });
    }
  }

  // ---- Users (dev-login accounts) ----
  const adminRole = await prisma.role.findUniqueOrThrow({ where: { code: "SUPER_ADMIN" } });
  const tutorRole = await prisma.role.findUniqueOrThrow({ where: { code: "TUTOR" } });
  const learnerRole = await prisma.role.findUniqueOrThrow({ where: { code: "LEARNER" } });

  const admin = await prisma.user.upsert({
    where: { email: "admin@kodein.test" },
    create: { email: "admin@kodein.test", name: "Admin Kodein", roles: { create: { roleId: adminRole.id } } },
    update: {},
  });
  const tutor = await prisma.user.upsert({
    where: { email: "tutor@kodein.test" },
    create: {
      email: "tutor@kodein.test", name: "Tuti Tutor",
      roles: { create: [{ roleId: tutorRole.id }, { roleId: learnerRole.id }] },
    },
    update: {},
  });
  const learner = await prisma.user.upsert({
    where: { email: "learner@kodein.test" },
    create: { email: "learner@kodein.test", name: "Budi Learner", roles: { create: { roleId: learnerRole.id } } },
    update: {},
  });
  const tutor2 = await prisma.user.upsert({
    where: { email: "tutor2@kodein.test" },
    create: { email: "tutor2@kodein.test", name: "Rangga Mentor", roles: { create: { roleId: tutorRole.id } } },
    update: {},
  });
  await prisma.auditLog.create({
    data: { actorId: admin.id, action: "bootstrap.super_admin_seeded", entityType: "user", entityId: admin.id },
  });

  // ---- Category / Program / Course / Class ----
  const category = await prisma.category.upsert({
    where: { slug: "pemrograman" },
    create: { name: "Pemrograman", slug: "pemrograman" },
    update: {},
  });

  const program = await prisma.program.upsert({
    where: { slug: "fullstack-web-developer" },
    create: {
      title: "Fullstack Web Developer",
      slug: "fullstack-web-developer",
      description:
        "Program terstruktur untuk menguasai pengembangan web modern: frontend, backend, database, dan deployment — dipandu tutor berpengalaman dengan proyek praktis.",
      outcomes: [
        "Membangun aplikasi web fullstack dari nol",
        "Memahami API design dan database relasional",
        "Mengerjakan proyek portofolio nyata",
        "Siap bekerja sebagai junior fullstack developer",
      ],
      categoryId: category.id,
      status: "PUBLISHED",
      createdById: admin.id,
    },
    update: { status: "PUBLISHED" },
  });

  const course = await prisma.course.upsert({
    where: { slug: "web-fundamentals" },
    create: {
      title: "Web Development Fundamentals",
      slug: "web-fundamentals",
      description: "Fondasi pengembangan web: HTML, CSS, JavaScript, dan cara internet bekerja.",
      status: "PUBLISHED",
      ownerUserId: admin.id,
    },
    update: {},
  });
  await prisma.programCourse.upsert({
    where: { programId_courseId: { programId: program.id, courseId: course.id } },
    create: { programId: program.id, courseId: course.id, sortOrder: 0 },
    update: {},
  });

  const s1 = await prisma.section.upsert({
    where: { id: (await prisma.section.findFirst({ where: { courseId: course.id, title: "Pengenalan Web" } }))?.id ?? "none" },
    create: { courseId: course.id, title: "Pengenalan Web", sortOrder: 0 },
    update: { title: "Pengenalan Web" },
  }).catch(() => null);

  const section1 =
    s1 ??
    (await prisma.section.create({ data: { courseId: course.id, title: "Pengenalan Web", sortOrder: 0 } }));
  const section2 =
    (await prisma.section.findFirst({ where: { courseId: course.id, title: "JavaScript Dasar" } })) ??
    (await prisma.section.create({ data: { courseId: course.id, title: "JavaScript Dasar", sortOrder: 1 } }));

  const lesson = async (sectionId: string, title: string, type: "VIDEO" | "ARTICLE" | "DOCUMENT", sortOrder: number, isPreview = false, durationSeconds?: number, contentBody?: string) => {
    const existing = await prisma.lesson.findFirst({ where: { sectionId, title } });
    if (existing) return existing;
    return prisma.lesson.create({
      data: { sectionId, title, type, sortOrder, isPreview, durationSeconds, contentBody },
    });
  };

  const l1 = await lesson(section1.id, "Apa itu Web & Cara Kerjanya", "VIDEO", 0, true, 720);
  await lesson(section1.id, "HTML: Struktur Halaman", "VIDEO", 1, false, 1080);
  await lesson(section1.id, "CSS: Styling & Layout", "VIDEO", 2, false, 1260);
  const l4 = await lesson(section1.id, "Ringkasan Modul 1", "DOCUMENT", 3, false, undefined,
    "Ringkasan materi: HTTP, client-server, HTML semantik, box model CSS, dan selector.");
  const l5 = await lesson(section2.id, "Variabel & Tipe Data", "VIDEO", 0, false, 900);
  await lesson(section2.id, "Fungsi & Scope", "VIDEO", 1, false, 960);
  await lesson(section2.id, "Latihan: Kalkulator Sederhana", "ARTICLE", 2, false, undefined,
    "## Latihan\n\nBuat kalkulator sederhana dengan HTML + JS:\n\n1. Input dua angka\n2. Pilih operasi (+, -, *, /)\n3. Tampilkan hasilnya");

  // ---- Class (published, open for registration) ----
  const now = new Date();
  let cls = await prisma.class.findUnique({ where: { slug: "fullstack-web-batch-1" } });
  if (!cls) {
    cls = await prisma.class.create({
      data: {
        programId: program.id,
        name: "Fullstack Web — Batch 1",
        slug: "fullstack-web-batch-1",
        description:
          "Batch pembuka program Fullstack Web Developer. Belajar fundamental web langsung dengan mentor, tugas praktis, dan sesi live mingguan.",
        deliveryMode: "HYBRID",
        publicationStatus: "PUBLISHED",
        registrationSetting: "AUTO",
        capacity: 30,
        priceAmount: 499000,
        registrationStartAt: new Date(now.getTime() - 7 * 24 * 3600 * 1000),
        registrationEndAt: new Date(now.getTime() + 30 * 24 * 3600 * 1000),
        startsAt: new Date(now.getTime() + 3 * 24 * 3600 * 1000),
        endsAt: new Date(now.getTime() + 60 * 24 * 3600 * 1000),
        contentAccessPolicy: "PERPETUAL",
        createdById: admin.id,
        courses: { create: { courseId: course.id, sortOrder: 0 } },
      },
    });
  }
  await prisma.classTutor.upsert({
    where: { classId_tutorUserId: { classId: cls.id, tutorUserId: tutor.id } },
    create: { classId: cls.id, tutorUserId: tutor.id },
    update: {},
  });

  // second class: closed for registration (test fixture for BR-009)
  let cls2 = await prisma.class.findUnique({ where: { slug: "fullstack-web-batch-0" } });
  if (!cls2) {
    cls2 = await prisma.class.create({
      data: {
        programId: program.id,
        name: "Fullstack Web — Batch 0 (Closed)",
        slug: "fullstack-web-batch-0",
        description: "Batch lampau — pendaftaran ditutup. Untuk pengujian aturan pendaftaran.",
        deliveryMode: "LIVE",
        publicationStatus: "PUBLISHED",
        registrationSetting: "CLOSED",
        capacity: 10,
        priceAmount: 299000,
        startsAt: new Date(now.getTime() - 60 * 24 * 3600 * 1000),
        endsAt: new Date(now.getTime() - 10 * 24 * 3600 * 1000),
        createdById: admin.id,
        courses: { create: { courseId: course.id, sortOrder: 0 } },
      },
    });
  }

  await prisma.liveSession.create({
    data: {
      classId: cls.id,
      title: "Kickoff & Orientasi Program",
      description: "Perkenalan tutor, roadmap belajar, dan cara mengikuti kelas.",
      startsAt: new Date(now.getTime() + 3 * 24 * 3600 * 1000),
      endsAt: new Date(now.getTime() + 3 * 24 * 3600 * 1000 + 2 * 3600 * 1000),
      meetingUrl: "https://meet.google.com/demo-kodein-kickoff",
    },
  });

  console.log("Seed selesai.");
  console.log("Akun dev-login (POST /api/v1/auth/dev-login):");
  console.log("  - admin@kodein.test   (SUPER_ADMIN)");
  console.log("  - tutor@kodein.test   (TUTOR + LEARNER)");
  console.log("  - tutor2@kodein.test  (TUTOR, tidak ditugaskan)");
  console.log("  - learner@kodein.test (LEARNER)");
  console.log("Kelas demo:", cls.slug, "dan", cls2.slug);
  console.log("Lesson preview:", l1.id, "| lesson dokumen:", l4.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
