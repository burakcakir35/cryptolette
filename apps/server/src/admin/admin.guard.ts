import { Injectable, CanActivate, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AdminAuthService } from './admin-auth.service';
import { AdminPermission } from './roles';

export const PERMISSION_KEY = 'admin_permission';
export const RequirePermission = (permission: AdminPermission) =>
  SetMetadata(PERMISSION_KEY, permission);

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly auth: AdminAuthService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers?.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException();
    }

    const token = authHeader.slice(7);
    const session = this.auth.verify(token);
    if (!session) {
      throw new UnauthorizedException();
    }

    request.adminSession = session;

    const permission = this.reflector.get<AdminPermission>(
      PERMISSION_KEY,
      context.getHandler(),
    );

    if (permission && !this.auth.can(token, permission)) {
      throw new ForbiddenException();
    }

    return true;
  }
}

class UnauthorizedException extends Error {
  status = 401;
  constructor() {
    super('Unauthorized');
  }
}

class ForbiddenException extends Error {
  status = 403;
  constructor() {
    super('Forbidden');
  }
}
