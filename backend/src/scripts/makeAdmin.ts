// Convierte una cuenta existente en administrador.
// Uso: npm run admin -- correo@ejemplo.com   (la cuenta debe estar registrada)
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db';
import { env } from '../config/env';
import { User } from '../models/User';

async function main(): Promise<void> {
  const email = (process.argv[2] ?? '').trim().toLowerCase();
  if (!email) throw new Error('Indica el correo: npm run admin -- correo@ejemplo.com');

  await connectDatabase(env.mongoUri);
  const user = await User.findOne({ email });
  if (!user) throw new Error(`No existe una cuenta con el correo ${email}. Regístrala primero.`);

  user.role = 'admin';
  user.active = true;
  await user.save();
  console.log(`${user.name} (${email}) ahora es administrador.`);
}

main()
  .catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
