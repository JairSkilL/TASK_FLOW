import { Schema, model } from 'mongoose';

export interface IUser {
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role: 'user' | 'admin';
  active: boolean;
  mustChangePassword: boolean;
  tokenVersion: number;
  avatar?: string | null;
  settings: {
    notifications: {
      dueSoon: boolean;
      overdue: boolean;
      summary: boolean;
      completed: boolean;
      browser: boolean;
    };
  };
  createdAt?: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    // El correo es el identificador principal de la cuenta.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // El teléfono es opcional; el índice sparse permite que muchos usuarios no lo tengan.
    phone: { type: String, unique: true, sparse: true },
    // Solo se guarda el hash; select:false evita devolverlo en las consultas.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    active: { type: Boolean, default: true },
    // true cuando el administrador asigna una clave temporal.
    mustChangePassword: { type: Boolean, default: false },
    // Al subirlo se invalidan todos los tokens anteriores del usuario.
    tokenVersion: { type: Number, default: 0 },
    avatar: { type: String, default: null },
    settings: {
      notifications: {
        dueSoon: { type: Boolean, default: true },
        overdue: { type: Boolean, default: true },
        summary: { type: Boolean, default: true },
        completed: { type: Boolean, default: true },
        browser: { type: Boolean, default: false },
      },
    },
  },
  { timestamps: true },
);

export const User = model<IUser>('User', userSchema);
