import { AdminRole } from './roles';

export interface AdminUser {
  username: string;
  password: string;
  role: AdminRole;
}

export const ADMIN_USERS: AdminUser[] = [
  { username: process.env.ADMIN_SUPER_USER || 'superadmin', password: process.env.ADMIN_SUPER_PASS || 'superadmin123', role: 'superadmin' },
  { username: process.env.ADMIN_FINANCE_USER || 'finance', password: process.env.ADMIN_FINANCE_PASS || 'finance123', role: 'finance' },
  { username: process.env.ADMIN_SUPPORT_USER || 'support', password: process.env.ADMIN_SUPPORT_PASS || 'support123', role: 'support' },
  { username: process.env.ADMIN_READONLY_USER || 'readonly', password: process.env.ADMIN_READONLY_PASS || 'readonly123', role: 'readonly' },
];

export const ADMIN_SESSION_TTL_MS = 60 * 60 * 1000;
