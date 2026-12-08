import type { Task } from '@/lib/types';
import TaskItem from './TaskItem';

export default function TaskList({ tasks, empty }: { tasks: Task[]; empty: string }) {
  if (tasks.length === 0) return <p className="empty card-empty">{empty}</p>;
  return (
    <ul className="task-list">
      {tasks.map((t) => (
        <TaskItem key={t._id} task={t} />
      ))}
    </ul>
  );
}
