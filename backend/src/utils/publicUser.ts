import type { IUser } from '../models/User';

type UserLike = Pick<IUser, 'name' | 'email' | 'role' | 'mustChangePassword' | 'settings'> & {
  _id: unknown;
  phone?: string;
  avatar?: string | null;
  createdAt?: Date;
};

export function notificationPrefs(user: Pick<IUser, 'settings'>) {
  const n = user.settings?.notifications;
  return {
    dueSoon: n?.dueSoon ?? true,
    overdue: n?.overdue ?? true,
    summary: n?.summary ?? true,
    completed: n?.completed ?? true,
    browser: n?.browser ?? false,
  };
}

export function publicUser(user: UserLike) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
    avatar: user.avatar ?? null,
    settings: { notifications: notificationPrefs(user) },
    createdAt: user.createdAt ?? null,
  };
}
