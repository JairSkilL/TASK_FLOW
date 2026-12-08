'use client';

import TaskList from '@/components/TaskList';
import { useStore } from '@/lib/store';

export default function FavoritesPage() {
  const { tasks } = useStore();
  const favorites = tasks.filter((t) => t.favorite);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Favoritos</h1>
          <p className="muted">Las tareas que marcaste con una estrella.</p>
        </div>
      </div>
      <TaskList tasks={favorites} empty="Todavía no tienes favoritos. Marca una tarea con la estrella para verla aquí." />
    </>
  );
}
