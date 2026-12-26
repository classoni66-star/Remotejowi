import type { UserDoc } from './types';

export function isPro(user: UserDoc | null): boolean {
  if (!user) return false;
  if (user.devUnlocked) return true;
  if (user.subscription?.status === 'pro' || user.subscription?.status === 'dev') {
    return !user.subscription.until || user.subscription.until > Date.now();
  }
  return false;
}

export function isAdminEmail(email?: string): boolean {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase());
  return list.includes(email.toLowerCase());
}

export function currentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function canUseFreeCheck(user: UserDoc | null): boolean {
  if (!user) return false;
  if (isPro(user)) return true;
  const month = currentMonthKey();
  if (user.freeChecks?.lastMonth !== month) return true;
  return (user.freeChecks?.usedThisMonth || 0) < 1;
}
