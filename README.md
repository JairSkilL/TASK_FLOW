# TaskFlow
 
Gestor personal de tareas **Full Stack**: API REST en Node.js y TypeScript, interfaz en Next.js y React, y datos en MongoDB. Cada persona administra solo sus propias tareas, con subtareas, archivos adjuntos, calendario, notificaciones y un panel de administración para recuperar accesos.
 
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
 
**Demo:** [frontend-jair-9814.vercel.app](https://frontend-jair-9814.vercel.app/) · **API:** [task-flow-cvpm.onrender.com/api/health](https://task-flow-cvpm.onrender.com/api/health)
 
> La API corre en el plan gratuito de Render: tras un rato sin uso, la primera petición puede tardar unos segundos en responder.
 
---
 
## Contenido

- [Integrantes](#integrantes)
- [Características](#características)
- [Arquitectura](#arquitectura)
- [Tecnologías](#tecnologías)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Modelo de datos](#modelo-de-datos)
- [API REST](#api-rest)
- [Seguridad](#seguridad)
- [Recuperación de acceso por WhatsApp](#recuperación-de-acceso-por-whatsapp)
- [Instalación y ejecución](#instalación-y-ejecución)
- [Variables de entorno](#variables-de-entorno)
- [Despliegue](#despliegue)
 
---

## Integrantes

| APELLIDOS Y NOMBRES | PARTICIPACIÓN |
|:---|:---:|
| ALBORNOZ ANDRES JAIR FROYLAN | FRONTEND |
| CORRALES GRANDA LUCERO HELEN | BACKEND |
| SAMAME RIVERA SOL FERNANDA | DESPLIEGUE |

## Características
 
**Cuenta y sesión**
- Registro con correo (principal) y teléfono opcional; inicio y cierre de sesión.
- Validación en el navegador y en el servidor.
- Perfil con foto recortada en el navegador o la inicial del nombre; cambio de contraseña.
 
**Tareas**
- Crear, ver, editar, completar y eliminar, con estado visible.
- Categoría, prioridad, fecha límite con hora opcional y favoritos.
- Descripción con **negrita**, *cursiva* y tipo de letra.
- Subtareas con progreso.
- Adjuntos: PDF, Word, Excel, TXT e imágenes (hasta 10 por tarea, 5 MB cada uno).
- Filtros por estado, categoría y prioridad; búsqueda y orden.
 
**Dashboard**
- Resumen de pendientes, vencidas y completadas.
- Productividad por semana, mes o año.
- Racha de días seguidos completando tareas.
- Próximas fechas límite y avance por categoría.
 
**Calendario y avisos**
- Calendario mensual: se reprograma arrastrando una tarea a otro día.
- Notificaciones por fecha límite cercana, tareas atrasadas, resumen de pendientes y tarea completada, con preferencias por tipo y avisos del navegador opcionales.
- Búsqueda global (`Ctrl K`).
 
**Administración**
- Listado de usuarios con búsqueda por teléfono.
- Clave temporal de un solo uso y cambio obligatorio al ingresar.
- Activar y desactivar cuentas.
 
**Interfaz**
- Diseño propio, minimalista y adaptable a móvil, con modo claro, oscuro o según el sistema.
 
---
 
## Arquitectura
 
```mermaid
flowchart LR
    U[Navegador] -->|HTML, JS| N
    subgraph Vercel
        N["Next.js 16 · React 19<br/>App Router · proxy.ts"]
    end
    N -->|"/api/* (rewrite)"| A
    subgraph Render
        A["Express 5 · TypeScript<br/>JWT · bcrypt · Helmet"]
    end
    A -->|Mongoose| D[("MongoDB Atlas")]
```
 
- **Frontend:** Next.js (App Router). Todas las páginas son de cliente y comparten un estado global con actualizaciones optimistas. `proxy.ts` redirige al login cuando no hay sesión, y `next.config.ts` reenvía `/api/*` al backend, de modo que el navegador solo habla con un dominio y la cookie de sesión es de primera parte.
- **Backend:** API REST con Express. Cada petición pasa por un middleware de autenticación que lee el JWT de la cookie `httpOnly`, vuelve a cargar al usuario y comprueba que esté activo, que la sesión siga vigente y que no tenga un cambio de contraseña pendiente.
- **Base de datos:** MongoDB con Mongoose. Los adjuntos se guardan en su propia colección, fuera del documento de la tarea.
- **Notificaciones:** se generan al consultar la lista, sin tareas programadas, y se deduplican con una clave única por usuario.
 
### Flujo de una petición
 
```mermaid
sequenceDiagram
    participant C as Navegador
    participant F as Next.js (Vercel)
    participant B as Express (Render)
    participant M as MongoDB
    C->>F: PATCH /api/tasks/:id (cookie pf_token)
    F->>B: reenvía la petición
    B->>B: verifica JWT, usuario activo y versión de sesión
    B->>M: busca la tarea { _id, user: sesión }
    M-->>B: tarea del usuario o nada
    B-->>C: 200 con la tarea, o 404 si no es suya
```
 
---
 
## Tecnologías
 
| Capa | Tecnología |
|---|---|
| Servidor | Node.js 22, Express 5 |
| Lenguaje | TypeScript (backend y frontend) |
| Base de datos | MongoDB Atlas, Mongoose 9 |
| Interfaz | Next.js 16, React 19, HTML5 y CSS3 |
| Autenticación | JSON Web Token en cookie `httpOnly`, bcrypt |
| Protección | Helmet, express-rate-limit, validación propia de datos |
| Despliegue | Vercel (frontend), Render (backend), MongoDB Atlas |
 
---
 
## Estructura del proyecto
 
```
.
├── backend
│   └── src
│       ├── config/        entorno y conexión a MongoDB
│       ├── models/        User, Task, Attachment, Notification
│       ├── controllers/   auth, cuenta, tareas, adjuntos, estadísticas, notificaciones, admin
│       ├── routes/        rutas de la API REST
│       ├── middleware/    sesión, rol admin, límite de intentos, errores
│       ├── services/      lógica de notificaciones
│       ├── validators/    validación de datos de entrada
│       ├── utils/         errores HTTP, tokens, utilidades
│       ├── scripts/       makeAdmin.ts
│       ├── app.ts
│       └── server.ts
└── frontend
    ├── app/               páginas: login, registro, cambiar-clave y el grupo privado (app)
    ├── components/        interfaz (tareas, panel lateral, calendario, gráfico, avisos…)
    ├── lib/               cliente de la API, estado global, formatos y tema
    ├── proxy.ts           protección de rutas privadas
    └── next.config.ts     reenvío de /api al backend
```
 
---
 
## Modelo de datos
 
| Colección | Contenido principal |
|---|---|
| `users` | correo único, nombre, teléfono opcional único, `passwordHash`, rol, `active`, `mustChangePassword`, `tokenVersion`, foto, preferencias |
| `tasks` | título, descripción, categoría, prioridad, fecha límite, estado, favorita, subtareas y `user` (propietario) |
| `attachments` | nombre, tipo, tamaño, contenido, `task` y `user` |
| `notifications` | tipo, mensaje, leída, clave de deduplicación y `user`; caducan a los 30 días |
 
---
 
## API REST
 
Todas las rutas, salvo registro, inicio de sesión y `health`, exigen sesión.
 
| Ruta | Descripción |
|---|---|
| `GET /api/health` | Estado del servicio |
| `POST /api/auth/register`, `/login`, `/logout` · `GET /api/auth/me` | Registro y sesión |
| `POST /api/auth/change-password` | Cambio de contraseña (obligatorio con clave temporal) |
| `PATCH /api/account/profile`, `/settings` | Perfil, foto y preferencias |
| `GET/POST /api/tasks` · `GET/PATCH/DELETE /api/tasks/:id` | Tareas |
| `POST /api/tasks/:id/subtasks` · `PATCH/DELETE …/:subId` | Subtareas |
| `GET/POST /api/tasks/:id/attachments` · `GET/DELETE …/:attId` | Adjuntos |
| `GET /api/stats?range=week\|month\|year` | Dashboard y racha |
| `GET /api/notifications` · `POST …/read-all` · `PATCH …/:id/read` | Notificaciones |
| `GET /api/admin/users?q=` · `POST …/:id/temp-password` · `PATCH …/:id/active` | Solo administradores |
 
Los errores responden con el código HTTP correspondiente y un cuerpo `{ "message": "…" }`.
 
---
 
## Seguridad
 
- **Contraseñas:** bcrypt con 12 rondas. El hash nunca sale del servidor y se excluye de las consultas por defecto.
- **Sesión:** JWT firmado (HS256) en cookie `httpOnly` y `SameSite=Lax`. El token incluye una versión de sesión: cambiar la clave o desactivar la cuenta invalida las sesiones abiertas al instante.
- **Aislamiento de datos:** cada consulta filtra por el usuario de la sesión. Una tarea o archivo ajeno responde 404.
- **Roles:** las rutas de administración exigen rol `admin`, y un administrador no puede modificar a otro.
- **Clave temporal:** generada con `crypto.randomInt`, de un solo uso, guardada como hash y mostrada una única vez.
- **Validación:** los datos se validan en cliente y servidor; el teléfono se normaliza y es único.
- **Adjuntos:** se verifican por extensión y por los bytes reales del archivo; solo las imágenes se sirven en línea, el resto como descarga.
- **Texto enriquecido:** las descripciones se guardan como texto y se dibujan sin HTML, sin riesgo de inyección.
- **Abuso:** límite de intentos en acceso y registro, y cabeceras de seguridad con Helmet.
- **Secretos:** solo en variables de entorno; `.env` y `.env.local` están fuera del repositorio.
 
---
 
## Recuperación de acceso por WhatsApp
 
No requiere APIs de pago ni envíos automáticos.
 
1. En el inicio de sesión, **¿Olvidaste tu contraseña? Pedir ayuda** abre `wa.me` con un mensaje prellenado hacia el número del administrador.
2. El mensaje llega desde el número real de la persona, lo que verifica que el teléfono es suyo.
3. En **Administración** se busca al usuario por teléfono y se pulsa **Generar clave temporal**. La clave se muestra una sola vez para copiarla y enviarla por WhatsApp.
4. Al entrar con esa clave, la persona queda en la pantalla **Cambiar contraseña** hasta crear una propia; el backend rechaza cualquier otra ruta mientras tanto.
 
---
 
## Instalación y ejecución
 
**Requisitos:** Node.js 20.19 o superior y MongoDB (local o Atlas).
 
```bash
npm run instalar
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```
 
Completa `MONGODB_URI` y `JWT_SECRET` en `backend/.env` (puedes generar el secreto con `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`). Luego, en dos terminales:
 
```bash
npm run api    # http://localhost:4000
npm run web    # http://localhost:3000
```
 
**Crear un administrador:** regístrate en la aplicación y ejecuta
 
```bash
npm run admin -- tu-correo@ejemplo.com
```
 
---
 
## Variables de entorno
 
**`backend/.env`**
 
| Variable | Descripción |
|---|---|
| `NODE_ENV` | `development` o `production` |
| `PORT` | Puerto del servidor (4000 por defecto) |
| `MONGODB_URI` | Cadena de conexión de MongoDB |
| `JWT_SECRET` | Secreto de firma, mínimo 32 caracteres |
| `JWT_EXPIRES_HOURS` | Duración de la sesión en horas |
| `COOKIE_SECURE` | `true` solo con HTTPS (en producción es `true` por defecto) |
| `TRUST_PROXY` | Proxys delante del backend (`1` en Render) |
 
**`frontend/.env.local`**
 
| Variable | Descripción |
|---|---|
| `BACKEND_URL` | URL del backend; Next.js reenvía `/api/*` hacia ella |
| `NEXT_PUBLIC_ADMIN_WHATSAPP` | Número del administrador (solo dígitos, con código de país) |
 
Ambas se leen al compilar el frontend: si cambian, hay que volver a desplegar.
 
---
 
## Despliegue
 
```bash
cd backend  && npm run build && npm start
cd frontend && npm run build && npm start
```
 
| Servicio | Configuración |
|---|---|
| **MongoDB Atlas** | Clúster gratuito, usuario de base de datos y acceso de red permitido para el backend |
| **Render** (backend) | Carpeta `backend`; build `npm install --include=dev && npm run build`; start `npm start`; variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `TRUST_PROXY=1` |
| **Vercel** (frontend) | Carpeta `frontend`; variables: `BACKEND_URL` y `NEXT_PUBLIC_ADMIN_WHATSAPP` |
 
