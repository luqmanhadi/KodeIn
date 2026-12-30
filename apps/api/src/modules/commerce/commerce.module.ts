import { Module } from "@nestjs/common";
import { CommerceController } from "./commerce.controller";
import { CommerceService } from "./commerce.service";
import { PrismaService } from "../../common/prisma.service";

@Module({
  controllers: [CommerceController],
  providers: [CommerceService, PrismaService],
  exports: [CommerceService],
})
export class CommerceModule {}
