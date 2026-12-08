import { app } from './app';
import { connectDatabase } from './config/db';
import { env } from './config/env';

async function main(): Promise<void> {
  await connectDatabase(env.mongoUri);
  app.listen(env.port, () => console.log(`API en http://localhost:${env.port}`));
}

main().catch((error) => {
  console.error('No se pudo iniciar el servidor:', error.message);
  process.exit(1);
});
