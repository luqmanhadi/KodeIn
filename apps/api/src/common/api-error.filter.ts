import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { Response } from "express";

/** Consistent error envelope: docs/technical/API_SPECIFICATION.md §1 */
@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = "INTERNAL_ERROR";
    let message = "Terjadi kesalahan internal.";
    let details: unknown = {};

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === "string") {
        message = body;
      } else if (typeof body === "object" && body !== null) {
        const b = body as Record<string, unknown>;
        code = (b.code as string) ?? code;
        message = (b.message as string) ?? exception.message ?? message;
        details = b.details ?? (Array.isArray(b.message) ? b.message : details);
        if (Array.isArray(b.message)) message = "Validasi gagal.";
      }
    }

    res.status(status).json({
      error: { code, message, details, traceId: Date.now().toString(36) },
    });
  }
}
