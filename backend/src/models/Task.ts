import { Schema, model, type Types } from 'mongoose';

export interface ISubtask {
  id: string;
  title: string;
  done: boolean;
}

export interface ITask {
  title: string;
  description: string;
  font: 'default' | 'serif' | 'mono' | 'hand';
  priority: 'low' | 'medium' | 'high';
  category: string;
  dueDate?: Date | null;
  completed: boolean;
  completedAt?: Date | null;
  favorite: boolean;
  subtasks: ISubtask[];
  // Propietario de la tarea: todas las consultas filtran por este campo.
  user: Types.ObjectId;
  createdAt?: Date;
}

const subtaskSchema = new Schema<ISubtask>(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    done: { type: Boolean, default: false },
  },
  { _id: false },
);

const taskSchema = new Schema<ITask>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '', maxlength: 2000 },
    font: { type: String, enum: ['default', 'serif', 'mono', 'hand'], default: 'default' },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    category: { type: String, default: 'Personal' },
    dueDate: { type: Date, default: null },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    favorite: { type: Boolean, default: false },
    subtasks: { type: [subtaskSchema], default: [] },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true },
);

export const Task = model<ITask>('Task', taskSchema);
