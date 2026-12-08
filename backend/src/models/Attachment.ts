import { Schema, model, type Types } from 'mongoose';

export interface IAttachment {
  task: Types.ObjectId;
  user: Types.ObjectId;
  name: string;
  mime: string;
  size: number;
  data: Buffer;
  createdAt?: Date;
}

const attachmentSchema = new Schema<IAttachment>(
  {
    task: { type: Schema.Types.ObjectId, ref: 'Task', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, maxlength: 120 },
    mime: { type: String, required: true },
    size: { type: Number, required: true },
    // El contenido no se devuelve en las listas (select:false).
    data: { type: Buffer, required: true, select: false },
  },
  { timestamps: true },
);

export const Attachment = model<IAttachment>('Attachment', attachmentSchema);
