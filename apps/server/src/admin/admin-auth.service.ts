import { Injectable } from '@nestjs/common';
import { randomBytes, timingSafeEqual } from 'crypto';
import { ADMIN_USERS, ADMIN_SESSION_TTL_MS } from './admin.config';
import { AdminRole, AdminPermission, roleHasPermission } from './roles';

interface Session {
  token: string;
  username: string;
  role: AdminRole;
  createdAt: number;
}

@Injectable()
export class AdminAuthService {
  private sessions = new Map<string, Session>();

  login(username: string, password: string): { ok: boolean; token?: string; role?: AdminRole; error?: string } {
    const user = ADMIN_USERS.find(u => u.username === username);
    const dummyPass = randomBytes(16).toString('hex');
    const expected = Buffer.from(user?.password || dummyPass);
    const actual = Buffer.from(password);

    let match = false;
    if (expected.length === actual.length) {
      match = timingSafeEqual(expected, actual);
    }

    if (!user || !match) {
      return { ok: false, error: 'Invalid credentials' };
    }

    const token = randomBytes(32).toString('hex');
    this.sessions.set(token, {
      token,
      username: user.username,
      role: user.role,
      createdAt: Date.now(),
    });

    return { ok: true, token, role: user.role };
  }

  verify(token: string): Session | null {
    const session = this.sessions.get(token);
    if (!session) return null;
    if (Date.now() - session.createdAt > ADMIN_SESSION_TTL_MS) {
      this.sessions.delete(token);
      return null;
    }
    return session;
  }

  logout(token: string): void {
    this.sessions.delete(token);
  }

  can(token: string, permission: AdminPermission): boolean {
    const session = this.verify(token);
    if (!session) return false;
    return roleHasPermission(session.role, permission);
  }
}
