import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AuthModule } from "./modules/auth/auth.module";
import { CommerceModule } from "./modules/commerce/commerce.module";
import { AdminModule } from "./modules/admin/admin.module";
import { AuthGuard } from "./common/auth.guard";
import { ProfileController, HealthController } from "./modules/profile/profile.controller";
import { CatalogController } from "./modules/catalog/catalog.controller";
import { LearningController, LearningService } from "./modules/learning/learning.controller";
import { TutorController, MeController } from "./modules/tutor/tutor.controller";
import { PrismaService } from "./common/prisma.service";

@Module({
  imports: [AuthModule, CommerceModule, AdminModule],
  controllers: [
    ProfileController,
    HealthController,
    CatalogController,
    LearningController,
    TutorController,
    MeController,
  ],
  providers: [
    PrismaService,
    LearningService,
    // global guard: every endpoint requires auth unless decorated @Public (FR-AUTH-006)
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}
