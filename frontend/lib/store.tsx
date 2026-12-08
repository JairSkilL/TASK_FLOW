'use client';

import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { api, ApiError } from './api';
import type { Task, TaskInput, TaskPatch, User } from './types';

interface Toast {
  id: number;
  text: string;
  type: 'ok' | 'error';
}

interface Store {
  user: User;
  setUser: (user: User) => void;
  tasks: Task[];
  category: string | null;
  setCategory: (category: string | null) => void;
  toasts: Toast[];
  toast: (text: string, type?: Toast['type']) => void;
  fail: (error: unknown) => void;
  addTask: (input: TaskInput) => Promise<Task | null>;
  patchTask: (id: string, patch: TaskPatch) => Promise<Task | null>;
  replaceTask: (task: Task) => void;
  removeTask: (id: string) => Promise<void>;
  openedId: string | null;
  openTask: (id: string | null, edit?: boolean) => void;
  openEdit: boolean;
  createOpen: boolean;
  createDefaults: { dueDate?: string };
  openCreate: (defaults?: { dueDate?: string }) => void;
  closeCreate: () => void;
}

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const value = useContext(Ctx);
  if (!value) throw new Error('useStore debe usarse dentro de AppProvider');
  return value;
}

// Aplica un cambio localmente para que la interfaz responda al instante.
function applyPatch(task: Task, patch: TaskPatch): Task {
  const next: Task = { ...task, ...patch } as Task;
  if (patch.completed !== undefined && patch.completed !== task.completed) {
    next.completedAt = patch.completed ? new Date().toISOString() : null;
  }
  return next;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadError, setLoadError] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [openEdit, setOpenEdit] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createDefaults, setCreateDefaults] = useState<{ dueDate?: string }>({});
  const [toasts, setToasts] = useState<Toast[]>([]);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  const toast = useCallback((text: string, type: Toast['type'] = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((list) => [...list, { id, text, type }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3500);
  }, []);

  // Sesión vencida o clave temporal pendiente: se redirige; otro error se muestra como aviso.
  const fail = useCallback(
    (error: unknown) => {
      const err = error as ApiError;
      if (err.status === 401) router.replace('/login');
      else if (err.code === 'PASSWORD_CHANGE_REQUIRED') router.replace('/cambiar-clave');
      else toast(err.message || 'Ocurrió un error', 'error');
    },
    [router, toast],
  );

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { user: me } = await api<{ user: User }>('/auth/me');
        if (me.mustChangePassword) return router.replace('/cambiar-clave');
        const { tasks: list } = await api<{ tasks: Task[] }>('/tasks');
        if (!alive) return;
        setUser(me);
        setTasks(list);
      } catch (e) {
        if (!alive) return;
        const err = e as ApiError;
        if (err.status === 401) router.replace('/login');
        else if (err.code === 'ACCOUNT_DISABLED') router.replace('/login');
        else setLoadError(err.message);
      }
    })();
    return () => {
      alive = false;
    };
  }, [router]);

  const addTask = useCallback(
    async (input: TaskInput) => {
      try {
        const { task } = await api<{ task: Task }>('/tasks', 'POST', input);
        setTasks((list) => [task, ...list]);
        toast('Tarea creada');
        return task;
      } catch (e) {
        fail(e);
        return null;
      }
    },
    [fail, toast],
  );

  const patchTask = useCallback(
    async (id: string, patch: TaskPatch) => {
      const previous = tasksRef.current.find((t) => t._id === id);
      if (!previous) return null;
      setTasks((list) => list.map((t) => (t._id === id ? applyPatch(t, patch) : t)));
      try {
        const { task } = await api<{ task: Task }>(`/tasks/${id}`, 'PATCH', patch);
        setTasks((list) => list.map((t) => (t._id === id ? task : t)));
        if (patch.completed === true) window.dispatchEvent(new Event('tf:notifications'));
        return task;
      } catch (e) {
        setTasks((list) => list.map((t) => (t._id === id ? previous : t)));
        fail(e);
        return null;
      }
    },
    [fail],
  );

  const replaceTask = useCallback((task: Task) => {
    setTasks((list) => list.map((t) => (t._id === task._id ? task : t)));
  }, []);

  const removeTask = useCallback(
    async (id: string) => {
      try {
        await api(`/tasks/${id}`, 'DELETE');
        setTasks((list) => list.filter((t) => t._id !== id));
        setOpenedId((current) => (current === id ? null : current));
        toast('Tarea eliminada');
      } catch (e) {
        fail(e);
      }
    },
    [fail, toast],
  );

  const value = useMemo<Store | null>(
    () =>
      user && {
        user,
        setUser,
        tasks,
        category,
        setCategory,
        toasts,
        toast,
        fail,
        addTask,
        patchTask,
        replaceTask,
        removeTask,
        openedId,
        openEdit,
        openTask: (id: string | null, edit = false) => {
          setOpenedId(id);
          setOpenEdit(Boolean(id) && edit);
        },
        createOpen,
        createDefaults,
        openCreate: (defaults = {}) => {
          setCreateDefaults(defaults);
          setCreateOpen(true);
        },
        closeCreate: () => setCreateOpen(false),
      },
    [user, tasks, category, toasts, toast, fail, addTask, patchTask, replaceTask, removeTask, openedId, openEdit, createOpen, createDefaults],
  );

  if (!value) {
    return (
      <div className="boot">
        {loadError ? <p className="form-alert">{loadError}</p> : <span className="muted">Cargando…</span>}
      </div>
    );
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
