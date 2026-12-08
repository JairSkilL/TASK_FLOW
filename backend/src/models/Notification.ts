import { Schema, model, type Types } from 'mongoose';

export interface INotification {
  user: Types.ObjectId;
  type: 'due' | 'overdue' | 'summary' | 'completed';
  task?: Types.ObjectId;
  title: string;
  dueDate?: Date | null;
  count?: number;
  // Evita avisos repetidos: un aviso por tarea y fecha límite, o uno por día.
  key: string;
  read: boolean;
  createdAt?: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['due', 'overdue', 'summary', 'completed'], required: true },
    task: { type: Schema.Types.ObjectId, ref: 'Task' },
    title: { type: String, default: '' },
    dueDate: { type: Date, default: null },
    count: { type: Number },
    key: { type: String, required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);

notificationSchema.index({ user: 1, key: 1 }, { unique: true });
notificationSchema.index({ user: 1, createdAt: -1 });
// Los avisos se borran solos a los 30 días.
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

export const Notification = model<INotification>('Notification', notificationSchema);
