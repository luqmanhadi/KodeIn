import { Module } from "@nestjs/common";
import { AdminUsersController } from "./admin-users.controller";
import { AdminContentController } from "./admin-content.controller";
import { AdminCommerceController } from "./admin-commerce.controller";
import { PrismaService } from "../../common/prisma.service";

@Module({
  controllers: [AdminUsersController, AdminContentController, AdminCommerceController],
  providers: [PrismaService],
})
export class AdminModule {}
