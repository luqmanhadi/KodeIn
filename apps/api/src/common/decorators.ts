import { createParamDecorator, SetMetadata, ExecutionContext } from "@nestjs/common";

export interface RequestUser {
  id: string;
  email: string;
  name: string;
  status: string;
  roles: string[];
  permissions: string[];
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestUser | undefined => {
    return ctx.switchToHttp().getRequest().user;
  },
);

export const PERMISSIONS_KEY = "requiredPermissions";
/** Declares permissions required on an endpoint; empty array = authenticated only. */
export const RequirePermissions = (...perms: string[]) =>
  SetMetadata(PERMISSIONS_KEY, perms);

export const IS_PUBLIC_KEY = "isPublic";
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
