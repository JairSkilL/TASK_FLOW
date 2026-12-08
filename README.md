# TaskFlow (ProyectoFinal)

Gestor personal de tareas. **Stack:** Node.js · TypeScript · Express · MongoDB (Mongoose) · Next.js + React · API REST · JWT · bcrypt.

## Requisitos
- Node.js 20.19 o superior
- MongoDB local o una base gratuita en MongoDB Atlas

## Instalación

```bash
npm run instalar
cp backend/.env.example backend/.env          # en Windows: copy
cp frontend/.env.example frontend/.env.local
```

En `backend/.env` completa `MONGODB_URI` y `JWT_SECRET` (genera uno con
`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`).

## Ejecutar (dos terminales)

```bash
npm run api    # http://localhost:4000
npm run web    # http://localhost:3000
```

## Crear el administrador

1. Regístrate normalmente en la aplicación.
2. Convierte esa cuenta en administrador (con el backend configurado y MongoDB accesible):

```bash
npm run admin -- tu-correo@ejemplo.com
```

Al volver a entrar verás **Administración** en el menú lateral.

## Recuperación de acceso por WhatsApp

1. En `frontend/.env.local` define `NEXT_PUBLIC_ADMIN_WHATSAPP` con tu número (solo dígitos, con código de país, ej. `51987654321`). Con eso aparece en el inicio de sesión el enlace **¿Olvidaste tu contraseña? Pedir ayuda**, que abre `wa.me` con un mensaje prellenado.
2. El mensaje te llega desde el número real del usuario. En **Administración** buscas por teléfono y pulsas **Generar clave temporal**.
3. Se muestra la clave **una sola vez** para copiarla y enviarla por WhatsApp. En la base solo se guarda su hash.
4. Al entrar con esa clave, el usuario queda bloqueado en la pantalla **Cambiar contraseña** (`mustChangePassword`) hasta crear una propia. El backend también rechaza cualquier otra ruta mientras tanto.

Generar una clave temporal cierra las sesiones abiertas de ese usuario. Un administrador no puede modificar a otro administrador.

## Producción

```bash
cd backend && npm run build && npm start
cd frontend && npm run build && npm start
```

Despliegue sugerido:
- **MongoDB Atlas:** crea el clúster y copia la cadena de conexión.
- **Backend (Render, Railway u otro):** carpeta `backend`; build `npm install --include=dev && npm run build`; start `npm start`. Variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `TRUST_PROXY=1`.
- **Frontend (Vercel):** carpeta `frontend`. Variables: `BACKEND_URL` (URL pública del backend) y `NEXT_PUBLIC_ADMIN_WHATSAPP`. Si las cambias, vuelve a desplegar: se leen al compilar.

## Funciones

- Registro con **correo** (principal) y **teléfono opcional**; inicio y cierre de sesión.
- Dashboard con vista **semana / mes / año**, gráfico de productividad y **racha** de días seguidos.
- Tareas con categoría, prioridad, fecha límite, **favoritos**, **subtareas**, **adjuntos** (PDF, Word, Excel, TXT, imágenes; 10 por tarea, 5 MB cada uno) y descripción con **negrita**, *cursiva* y tipo de letra.
- **Calendario** con arrastrar y soltar para reprogramar. Fecha límite con hora opcional.
- **Notificaciones** (campana y avisos del navegador): fecha límite cercana (48 h), tareas atrasadas, resumen diario de pendientes y tarea completada. Se configuran en Configuración.
- Perfil con foto (o inicial), cambio de contraseña y teléfono.
- Modo **claro, oscuro o según el sistema**.
- Panel de **administración**: buscador por teléfono, clave temporal y activar/desactivar cuentas.

## Estructura

```
backend/src
  config/       entorno y conexión a MongoDB
  models/       User, Task, Attachment, Notification
  controllers/  auth, cuenta, tareas, adjuntos, notificaciones, estadísticas, admin
  routes/       rutas de la API REST
  middleware/   sesión, rol admin, límite de intentos, errores
  services/     lógica de notificaciones
  validators/   validación de datos
  scripts/      makeAdmin.ts
frontend
  app/          páginas (login, registro, cambiar-clave y el grupo privado (app))
  components/   interfaz
  lib/          API, estado, formatos, tema
  proxy.ts      protección de páginas privadas
```

## API REST (resumen)

| Ruta | Descripción |
|---|---|
| `POST /api/auth/register`, `/login`, `/logout`, `/change-password`; `GET /api/auth/me` | Cuenta y sesión |
| `PATCH /api/account/profile`, `/settings` | Perfil, foto y preferencias |
| `GET/POST /api/tasks`, `GET/PATCH/DELETE /api/tasks/:id` | Tareas |
| `POST /api/tasks/:id/subtasks`, `PATCH/DELETE .../:subId` | Subtareas |
| `GET/POST /api/tasks/:id/attachments`, `GET/DELETE .../:attId` | Adjuntos |
| `GET /api/stats?range=week\|month\|year` | Dashboard y racha |
| `GET /api/notifications`, `POST .../read-all`, `PATCH .../:id/read` | Avisos |
| `GET /api/admin/users?q=`, `POST .../:id/temp-password`, `PATCH .../:id/active` | Solo administradores |

## Seguridad

- Contraseñas con bcrypt (12 rondas); el hash nunca sale del servidor.
- JWT en cookie `httpOnly` y `SameSite=Lax`; el backend consulta al usuario en cada petición, así que desactivar una cuenta o cambiar su clave surte efecto al instante.
- Cada consulta filtra por el usuario de la sesión: una tarea o archivo ajeno responde 404.
- Validación en cliente y servidor, límite de intentos de acceso, cabeceras con Helmet.
- Los adjuntos se validan por extensión y contenido real, y se sirven sin interpretarlos como página.
- La descripción se guarda como texto y se dibuja sin HTML, sin riesgo de inyección.
- Credenciales solo en `.env`, excluidos del repositorio.
