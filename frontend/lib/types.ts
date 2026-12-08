export type FontKey = 'default' | 'serif' | 'mono' | 'hand';
export type Priority = 'low' | 'medium' | 'high';

export interface NotificationPrefs {
  dueSoon: boolean;
  overdue: boolean;
  summary: boolean;
  completed: boolean;
  browser: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: 'user' | 'admin';
  mustChangePassword: boolean;
  avatar: string | null;
  settings: { notifications: NotificationPrefs };
  createdAt: string | null;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  _id: string;
  title: string;
  description: string;
  font: FontKey;
  priority: Priority;
  category: string;
  dueDate: string | null;
  completed: boolean;
  completedAt: string | null;
  favorite: boolean;
  subtasks: Subtask[];
  createdAt: string;
}

export interface TaskPatch {
  title?: string;
  description?: string;
  font?: FontKey;
  priority?: Priority;
  category?: string;
  dueDate?: string | null;
  completed?: boolean;
  favorite?: boolean;
}

export interface TaskInput extends TaskPatch {
  title: string;
}

export interface Attachment {
  id: string;
  name: string;
  mime: string;
  size: number;
  isImage: boolean;
}

export interface AppNotification {
  _id: string;
  type: 'due' | 'overdue' | 'summary' | 'completed';
  task: string | null;
  title: string;
  dueDate: string | null;
  count: number | null;
  read: boolean;
  createdAt: string;
}

export interface Stats {
  totals: {
    total: number;
    completed: number;
    pending: number;
    overdue: number;
    highPending: number;
    completedToday: number;
    completedLast7: number;
  };
  range: {
    key: 'week' | 'month' | 'year';
    completed: number;
    previous: number;
    series: { key: string; label: string; completed: number }[];
  };
  streak: {
    current: number;
    best: number;
    week: { label: string; done: boolean; today: boolean }[];
  };
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: 'user' | 'admin';
  active: boolean;
  mustChangePassword: boolean;
  createdAt: string | null;
}
