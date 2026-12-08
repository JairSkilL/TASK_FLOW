# TaskFlow

Aplicación web **Full Stack** para la gestión personal de tareas. Cada usuario se registra, inicia sesión y administra únicamente sus propias tareas: crearlas, editarlas, completarlas y eliminarlas.

**Stack:** Node.js · TypeScript · Express · MongoDB (Mongoose) · Next.js + React · API REST · JWT · bcrypt

## Enlaces

| | |
|---|---|
| Aplicación (frontend, Vercel) | https://frontend-jair-9814.vercel.app/ |
| API (backend, Render) | https://task-flow-cvpm.onrender.com/api/health |
| Base de datos | MongoDB Atlas |
| Repositorio | _pega aquí el enlace de GitHub_ |

> El backend está en el plan gratuito de Render: si lleva un rato sin uso, la primera petición puede tardar en responder mientras el servicio se reactiva.

## Informe

### 1. Descripción general

TaskFlow permite crear una cuenta con correo y contraseña (el teléfono es opcional), iniciar sesión y gestionar tareas desde un panel principal. El dashboard resume las tareas pendientes y completadas, muestra un gráfico de productividad por semana, mes o año, la racha de días seguidos completando tareas y las próximas fechas límite. Cada tarea puede tener categoría, prioridad, fecha y hora límite, subtareas, archivos adjuntos y descripción con negrita, cursiva y tipo de letra. La aplicación incluye calendario con arrastrar y soltar, favoritos, notificaciones, perfil con foto, modo claro y oscuro, y un panel de administración para recuperar el acceso de usuarios.

La interfaz (Next.js + React) se comunica con el backend (Express + TypeScript) mediante una API REST. El backend guarda usuarios, tareas, adjuntos y notificaciones en MongoDB Atlas. La sesión se mantiene con un token JWT en una cookie `httpOnly`.

### 2. Tecnologías utilizadas

| Capa | Tecnología | Uso |
|---|---|---|
| Servidor | Node.js 22 + Express 5 | API REST |
| Lenguaje | TypeScript | Backend y frontend |
| Base de datos | MongoDB Atlas + Mongoose | Usuarios, tareas, adjuntos y notificaciones |
| Interfaz | React 19 + Next.js 16 (App Router) | Pantallas, rutas protegidas con `proxy.ts` y reenvío de `/api` al backend |
| Estructura y estilos | HTML5 y CSS3 | Diseño propio, adaptable a móvil, claro y oscuro |
| Seguridad | bcrypt (12 rondas), JSON Web Token, Helmet, express-rate-limit | Contraseñas, sesión, cabeceras y límite de intentos |
| Despliegue | Vercel (frontend), Render (backend), MongoDB Atlas | Publicación en la nube |

### 3. Evidencia de las funcionalidades implementadas

| Requerimiento | Cómo se cumple | Dónde verlo |
|---|---|---|
| Registro con validación | Formulario con validación en el navegador y en el servidor: correo válido, contraseña de al menos 8 caracteres con letra y número, teléfono opcional | Captura 01 |
| Inicio y cierre de sesión | Login con correo y contraseña; cierre de sesión desde el menú | Captura 02 |
| Contraseñas con hash | bcrypt con 12 rondas; en la base solo se guarda el hash | Captura de MongoDB Atlas (colección `users`) |
| Autenticación | JWT en cookie `httpOnly`; el servidor consulta al usuario en cada petición | Captura 03 |
| Rutas protegidas | Sin sesión, las páginas privadas redirigen al login y la API responde 401 | Abrir `/dashboard` sin sesión |
| Separación de usuarios | Cada tarea guarda su `user`; todas las consultas filtran por el usuario de la sesión y una tarea ajena responde 404 | Captura de MongoDB Atlas (colección `tasks`, campo `user`) |
| Crear, ver, editar, completar y eliminar tareas | Listado con estado, edición de título y descripción, casilla para completar y confirmación al eliminar | Capturas 04, 05 y 06 |
| Dashboard con pendientes y completadas | Tarjetas de resumen, gráfico, racha y próximas fechas límite | Captura 03 |
| Mensajes de confirmación y navegación | Avisos al crear, editar y eliminar; diálogo de confirmación; menú lateral | Capturas 04 y 06 |
| Interfaz adaptable a móvil | Menú desplegable y diseño fluido en pantallas pequeñas | Captura 11 |
| Variables de entorno | `backend/.env` y `frontend/.env.local`, excluidos del repositorio; el proyecto incluye `.env.example` | Archivos `.env.example` |
| API REST y errores | Rutas por recurso, códigos HTTP y mensajes de error coherentes | Tabla de la API más abajo |
| Preparado para producción | `npm run build` y `npm start`; variables para Render y Vercel | Sección Producción |
| Aplicación publicada | Frontend en Vercel, backend en Render y datos en MongoDB Atlas | Sección Enlaces |
| Next.js (punto adicional) | App Router, rutas protegidas con `proxy.ts` y reenvío de `/api` al backend | Carpeta `frontend` |

### 4. Base de datos (MongoDB Atlas)

Los datos se almacenan en MongoDB Atlas (la base es la que indica `MONGODB_URI`), con estas colecciones:

- **`users`**: correo (único), nombre, teléfono opcional (único), `passwordHash` (bcrypt), rol, estado activo, `mustChangePassword`, foto y preferencias.
- **`tasks`**: título, descripción, categoría, prioridad, fecha límite, estado, favorita, subtareas y el campo `user` que la vincula con su creador.
- **`attachments`**: archivos adjuntos de cada tarea (con su `user` y su `task`).
- **`notifications`**: avisos de cada usuario.

Las capturas de Atlas del informe muestran que la contraseña aparece solo como hash y que cada tarea queda asociada a su usuario.

![Colección users en Atlas](docs/capturas/12-atlas-users.png)
![Colección tasks en Atlas](docs/capturas/13-atlas-tasks.png)

---

## Instalación y ejecución local

### Requisitos
- Node.js 20.19 o superior
- MongoDB local o una base gratuita en MongoDB Atlas

### Instalación

```bash
npm run instalar
cp backend/.env.example backend/.env          # en Windows: copy
cp frontend/.env.example frontend/.env.local
```

En `backend/.env` completa `MONGODB_URI` y `JWT_SECRET` (genera uno con
`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`).

### Ejecutar (dos terminales)

```bash
npm run api    # http://localhost:4000
npm run web    # http://localhost:3000
```

### Crear el administrador

1. Regístrate normalmente en la aplicación.
2. Convierte esa cuenta en administrador (con el backend configurado y MongoDB accesible):

```bash
npm run admin -- tu-correo@ejemplo.com
```

Al volver a entrar verás **Administración** en el menú lateral.

### Recuperación de acceso por WhatsApp

1. En `frontend/.env.local` define `NEXT_PUBLIC_ADMIN_WHATSAPP` con tu número (solo dígitos, con código de país, ej. `51987654321`). Con eso aparece en el inicio de sesión el enlace **¿Olvidaste tu contraseña? Pedir ayuda**, que abre `wa.me` con un mensaje prellenado.
2. El mensaje te llega desde el número real del usuario. En **Administración** buscas por teléfono y pulsas **Generar clave temporal**.
3. Se muestra la clave **una sola vez** para copiarla y enviarla por WhatsApp. En la base solo se guarda su hash.
4. Al entrar con esa clave, el usuario queda bloqueado en la pantalla **Cambiar contraseña** (`mustChangePassword`) hasta crear una propia. El backend también rechaza cualquier otra ruta mientras tanto.

Generar una clave temporal cierra las sesiones abiertas de ese usuario. Un administrador no puede modificar a otro administrador.

### Producción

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

## Estructura del proyecto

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
