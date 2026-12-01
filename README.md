<div align="center">

<img src="Frontend/src/assets/Logos%20dislack/Dislack%20logo%20completo.png" alt="DISLACK" width="420">

**DISLACK** — aplicaciones web de mensajería para equipos, inspirada en Slack.

Comunicate con tu equipo mediante espacios de trabajo, canales y mensajes
en tiempo real. Crea tu cuenta, verifica tu email, invita a otras personas
y chateá desde la computadora o el celular.

**🔗 Ingresar a la aplicación: <https://2026-utn-slack.vercel.app/>**

</div>

---

## 📌 índice

- [Sobre la aplicación](#-sobre-la-aplicación)
- [Recorrido por la aplicación](#-recorrido-por-la-aplicación)
- [Diseño responsive](#-diseño-responsive)
- [Cómo funciona por dentro](#-cómo-funciona-por-dentro)
- [Seguridad](#-seguridad)
- [Características técnicas](#-características-técnicas)
- [Stack tecnológico](#-stack-tecnológico)
- [Documentación de endpoints](#-documentación-de-endpoints)
- [Documentación de la API con Swagger UI](#documentación-de-la-api-con-swagger-ui)
- [Mensajes en tiempo real (Server-Sent Events)](#mensajes-en-tiempo-real-server-sent-events)
- [Agrupado de mensajes en el chat](#agrupado-de-mensajes-en-el-chat)

---

## 📌 Sobre la aplicación

DISLACK es una aplicación web full-stack orientada a la **comunicación en equipo**.
Cada organización tiene sus **espacios de trabajo (workspaces)**, y dentro de ellos
se pueden crear **canales** para conversar por temas. Alguien publica un mensaje y
el resto del equipo lo ve al instante gracias a un feed de eventos en tiempo real.

Además del chat, la aplicación resuelve todo el ciclo de vida de una cuenta:

- **Registro** con verificación de email por token.
- **Inicio de sesión** con JWT.
- **Recuperación de contraseña** por email.
- **Invitaciones** a workspaces por email con enlace de aceptación.
- **Configuración de perfil** y **edición de workspaces** con logo propio.

El frontend está desplegado en Vercel y el backend también; la base de datos es MongoDB.

---

## 🖼️ Recorrido por la aplicación

### Pantalla de inicio (Homescreen)

![Homescreen](Readme%20imagenes/Homescreen.png)

Acá llegan los usuarios ya autenticados: se listan los **espacios de trabajo**
a los que pertenecen y permite crear uno nuevo o aceptar invitaciones pendientes.
Cada workspace muestra su logo, que si no se cargó uno propio se genera a partir
de las iniciales del nombre con un color de fondo derivado de la imagen.

---

### Registro de usuario

![Pantalla registro](Readme%20imagenes/Pantalla%20registro.png)

El formulario pide **usuario, email, contraseña** y opcionalmente una
**descripción** y **foto de perfil** (data URL base64 PNG/JPG/WebP de hasta 200 KB).
El frontend valida el formato del email antes de enviar nada; si algún dato
falta o es inválido el backend responde `400` con un mensaje descriptivo
que aparece en pantalla.

---

### Email de verificación

![Email de verificación](Readme%20imagenes/Email%20de%20verificacion.png)

Al registrarse, el backend genera un **token JWT de verificación válido por 7 días**
y envía automáticamente un email con un enlace para verificar la cuenta
(usando **Nodemailer**). Hasta verificar el email el usuario no puede iniciar sesión.

---

### Inicio de sesión

![Inicio de sesión](Readme%20imagenes/Inicio%20de%20sesion.png)

Al autenticarse correctamente el backend devuelve un **JWT** que el frontend
guarda en la sesión y manda en el header `Authorization` en cada petición
a la API. Las rutas privadas del frontend están protegidas por un
`AuthMiddleware` de React Router: si no hay sesión, redirige al login.

---

### Recuperación de contraseña

![Recuperar contraseña](Readme%20imagenes/Pantalla%20de%20olvidar%20contraseña.png)

Si se olvida la contraseña, se solicita un email con un enlace de reset
con token. Por seguridad, la respuesta es siempre genérica: no se revela
si el email está o no registrado (evita que alguien pueda "enumerar" usuarios).

---

### Invitar personas al workspace

![Invitación modal](Readme%20imagenes/Invitacion%20Modal.png)

Los administradores de un workspace pueden invitar por email. El modal
**valida el formato del email con una expresión regular** antes de enviar la
petición, y muestra el error inline si el formato no es correcto.

---

### Email de invitación

![Email de invitación](Readme%20imagenes/Email%20de%20invitacion.png)

El invitado recibe un email con un enlace de aceptación. Cuando lo abre,
la aplicación lo lleva a la pantalla de aceptación de invitación donde
puede entrar (o registrarse primero si todavía no tiene cuenta).

---

### Editar espacio de trabajo

![Editar espacio de trabajo](Readme%20imagenes/Editar%20espacio%20de%20trabajo.png)

Se puede cambiar el **nombre** y el **logo** del workspace (con validación
de formato y tamaño en el backend). El logo se usa en la lista de workspaces
y en la barra lateral del chat.

---

### Configuración del perfil

![Configuración](Readme%20imagenes/Configuracion.png)

Pantalla de configuración para actualizar **nombre, descripción y foto de
perfil**. Los cambios se persisten en MongoDB y se reflejan en la tarjeta
de usuario y en los mensajes del chat.

---

### Chat en escritorio

![Chat en PC](Readme%20imagenes/Chat%20PC.png)

La vista principal del chat en PC: barra lateral con los canales del
workspace, listado de miembros, y el área de conversación con el envío de
mensajes donde los consecutivos del mismo autor se **agrupan como en Discord**
(ver [Agrupado de mensajes](#agrupado-de-mensajes-en-el-chat)).

---

## 📱 Diseño responsive

La interfaz se adapta a cualquier tamaño de pantalla con **media queries**
en varios breakpoints (`600px`, `900px`, `1200px`): en móvil, la barra
lateral de canales y los paneles se vuelven desplegables para aprovechar
el poco ancho disponible.

El siguiente GIF muestra el chat funcionando en un móvil:

![Chat en móvil](Readme%20imagenes/Chat%20en%20Movil.gif)

Y así se ve el mismo chat en una PC:

![Chat en PC](Readme%20imagenes/Chat%20PC.png)

---

## ⚙️ Cómo funciona por dentro

El proyecto es un monorepo con dos aplicaciones independientes:

```
2026_UTN_SLACK
├── Frontend/   → React 19 + Vite (desplegado en Vercel)
└── Backend/    → Express 5 + Mongoose (API REST, desplegado en Vercel)
```

El backend sigue una arquitectura por capas, donde cada una tiene una sola
responsabilidad:

```
Petición HTTP
    ↓
routes         → definen la URL y los middlewares que aplican
    ↓
middlewares    → autenticación (JWT), membresía del workspace, errores
    ↓
controllers    → reciben la request, delegan y arman la response
    ↓
services       → lógica de negocio: validaciones y reglas de la app
    ↓
repositories   → único punto de contacto con la base de datos
    ↓
MongoDB        → models de Mongoose (User, Workspace, Member, Channel,
                 ChannelMessage, DirectMessage)
```

El envío de mensajes es REST (`POST .../messages`), pero para saber si
llegaron mensajes nuevos el frontend mantiene un feed **SSE**
(`GET .../channels/:channel_id/events`) abierto: cuando otro miembro publica,
el servidor empuja el evento y aparece un aviso de
**"Hay nuevos mensajes"** en el canal abierto (más detalle en la sección
[de abajo](#mensajes-en-tiempo-real-server-sent-events)).

---

## 🔐 Seguridad

- **Contraseñas nunca en texto plano.** Al registrar un usuario, la contraseña
  se hashea con **bcrypt** (función irreversible, 12 salt rounds) antes de
  guardarla. En la base de datos solo existe el hash; para validar el login
  se compara la contraseña enviada contra el hash con `bcrypt.compare()`.

  ```js
  const password_hash = await bcrypt.hash(data, 12)   // al registrar
  const ok            = await bcrypt.compare(data, hash) // al loguear
  ```

  Además, la API **nunca devuelve el hash**: los endpoints de usuarios lo
  excluyen de la respuesta con `select('-password')` en el repository.

- **Validación de emails en ambos lados.** El frontend valida con la misma
  expresión regular que después re-valida el backend, para que un request
  malformado no llegue siquiera a la base de datos:

  ```js
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  ```

  Además, el backend verifica que el email **no esté ya registrado** antes de crear la cuenta.

- **Autenticación con JWT.** Toda la API exige el token en el header
  `Authorization`, salvo los endpoints públicos de cuenta (registro, login,
  verificación de email y recuperación de contraseña); los tokens de
  verificación de email y de reset de contraseña tienen fecha de vencimiento
  (7 días el de verificación).
  El feed SSE acepta el token por query param, porque `EventSource` no puede
  enviar headers, y igualmente valida la pertenencia al workspace.

- **Membresía verificada en el servidor.** El middleware de workspace confirma
  que el usuario sea miembro antes de permitirle leer canales o enviar mensajes.

- **Respuestas genéricas anti-enumeración.** En el registro y la recuperación
  de contraseña, los mensajes de error no revelan si un email existe o no.

---

## ✨ Características técnicas

| Característica | Implementación |
| --- | --- |
| 🌐 **API REST** | Express 5 con routers por recurso (`auth`, `users`, `workspaces`, `channels`, `invitations`), documentada con **OpenAPI 3.0.3 + Swagger UI** |
| 🛡️ **Middlewares** | `auth.middleware.js` (valida el JWT), `workspace.middleware.js` (verifica membresía), `error.middleware.js` (manejo centralizado) y `AuthMiddleware.jsx` (rutas protegidas del frontend) |
| 🚨 **Control de errores** | Clase `ServerError` con código HTTP + middleware de errores que atrapa **todas** las excepciones: los errores esperables responden su código (`400`, `401`, `403`, `404`, `503`) y los inesperados un `500` genérico con log en el servidor |
| ✉️ **Emails transaccionales** | **Nodemailer** con plantillas HTML/texto propias: verificación de cuenta, reset de contraseña e invitación a workspace |
| 🔐 **Encriptación** | Contraseñas guardadas como **hash bcrypt** irreversible en MongoDB; nunca se guardan ni se devuelven en texto plano |
| ✅ **Validación de emails** | Expresión regular propia validada en el frontend (formularios/modal de invitación) y re-validada en el backend (servicios) |
| 📡 **Tiempo real** | Feed **SSE** nativo (`EventSource`), sin WebSockets ni librerías externas, con heartbeat y reconexión automática |
| 📱 **Responsive** | Media queries en breakpoints de 600/900/1200px; el chat funciona en móvil y escritorio (ver GIF arriba) |
| ⚡ **Frontend** | React 19 con hooks personalizados (`useRequest`, `useForm`, `useChannelRealtime`), React Router y arquitectura por componentes y pantallas |
| ☁️ **Despliegue** | Frontend y backend en **Vercel** (ambos incluyen `vercel.json`), base de datos MongoDB |

---

## 🧰 Stack tecnológico

| Capa | Tecnología |
| --- | --- |
| Frontend | React 19, React Router 8, Vite 8, CSS puro |
| Backend | Node.js, Express 5 (ESM), arquitectura por capas |
| Base de datos | MongoDB con Mongoose 9 |
| Autenticación | JWT (`jsonwebtoken`), hash de contraseñas con `bcrypt` |
| Emails | `nodemailer` con plantillas propias |
| Documentación | OpenAPI 3.0.3 + Swagger UI |
| Tiempo real | Server-Sent Events (nativo) |
| Despliegue | Vercel (frontend y backend) |

---

> **Las secciones que siguen detallan el funcionamiento interno de la API y del chat.**

## 📖 Documentación de endpoints

Referencia rápida de todos los endpoints de la API. La base URL es
`https://2026-utn-slack.vercel.app` en producción y `http://localhost:8080`
en local, y todos los paths están prefijados con `/api`.

**Autenticación:** los endpoints marcados como *JWT* requieren el header
`Authorization: Bearer <auth_token>`, donde `<auth_token>` es el token que
devuelve `POST /api/auth/login`. Las filas con *miembro*, *owner* o *admin*
además validan la membresía y el rol dentro del workspace en el servidor.
La única excepción es el feed SSE, que recibe el token por query param
(`?token=<auth_token>`) porque `EventSource` no puede enviar headers.

| Método | Endpoint | Acceso | Descripción |
| --- | --- | --- | --- |
| **Auth** | | | |
| `POST` | `/api/auth/register` | Público | Crea la cuenta con nombre, email y contraseña, y envía el email de verificación. ([Registro de usuario](#registro-de-usuario)) |
| `POST` | `/api/auth/login` | Público | Valida credenciales y devuelve el `auth_token` (JWT). ([Inicio de sesión](#inicio-de-sesión)) |
| `GET` | `/api/auth/verify-email?verification_token=...` | Público | Verifica el email con el token que llega en el enlace del mail. ([Email de verificación](#email-de-verificación)) |
| `GET` | `/api/auth/verify-email/:token` | Público | Compatibilidad: redirige al frontend los links viejos con el token en el path. ([Email de verificación](#email-de-verificación)) |
| `POST` | `/api/auth/forgot-password` | Público | Si el email existe, envía el mail con el enlace de restablecimiento. ([Recuperación de contraseña](#recuperación-de-contraseña)) |
| `POST` | `/api/auth/reset-password` | Público | Cambia la contraseña usando el token del mail. ([Recuperación de contraseña](#recuperación-de-contraseña)) |
| **Users** | | | |
| `GET` | `/api/users` | JWT | Lista todos los usuarios registrados (sin el hash de la contraseña). |
| `GET` | `/api/users/:user_id` | JWT | Datos de un usuario por su id. Responde `404` si no existe. |
| `GET` | `/api/users/me` | JWT | Perfil completo del usuario de la sesión (incluye foto y descripción). ([Configuración del perfil](#configuración-del-perfil)) |
| `PUT` | `/api/users/me` | JWT | Actualiza nombre, descripción y foto del propio usuario. Devuelve un token nuevo. ([Configuración del perfil](#configuración-del-perfil)) |
| `DELETE` | `/api/users/me` | JWT | Borra la cuenta propia en cascada (workspaces donde es único owner, membresías y mensajes). ([Configuración del perfil](#configuración-del-perfil)) |
| **Workspaces** | | | |
| `GET` | `/api/workspaces` | JWT | Lista los workspaces del usuario con su rol en cada uno. ([Pantalla de inicio (Homescreen)](#pantalla-de-inicio-homescreen)) |
| `POST` | `/api/workspaces` | JWT | Crea un workspace (el creador queda como `owner`) y el canal `General`. ([Pantalla de inicio (Homescreen)](#pantalla-de-inicio-homescreen)) |
| `GET` | `/api/workspaces/:workspace_id` | JWT + miembro | Datos del workspace. ([Chat en escritorio](#chat-en-escritorio)) |
| `PUT` | `/api/workspaces/:workspace_id` | JWT + owner/admin | Edita nombre, descripción y logo del workspace. ([Editar espacio de trabajo](#editar-espacio-de-trabajo)) |
| `DELETE` | `/api/workspaces/:workspace_id` | JWT + owner | Elimina el workspace y todas sus membresías. ([Editar espacio de trabajo](#editar-espacio-de-trabajo)) |
| `GET` | `/api/workspaces/:workspace_id/members` | JWT + miembro | Lista los miembros del workspace. ([Chat en escritorio](#chat-en-escritorio)) |
| `DELETE` | `/api/workspaces/:workspace_id/members/:member_id` | JWT + owner/admin | Quita la membresía de un miembro (no se puede con el owner ni con uno mismo). ([Chat en escritorio](#chat-en-escritorio)) |
| **Channels** | | | |
| `GET` | `/api/workspaces/:workspace_id/channels` | JWT + miembro | Lista los canales del workspace. ([Chat en escritorio](#chat-en-escritorio)) |
| `POST` | `/api/workspaces/:workspace_id/channels` | JWT + owner/admin | Crea un canal. ([Chat en escritorio](#chat-en-escritorio)) |
| `DELETE` | `/api/workspaces/:workspace_id/channels/:channel_id` | JWT + owner/admin | Elimina un canal y sus mensajes. ([Chat en escritorio](#chat-en-escritorio)) |
| `GET` | `/api/workspaces/:workspace_id/channels/:channel_id/messages` | JWT + miembro | Lista los mensajes del canal. ([Chat en escritorio](#chat-en-escritorio)) |
| `POST` | `/api/workspaces/:workspace_id/channels/:channel_id/messages` | JWT + miembro | Envía un mensaje al canal. ([Chat en escritorio](#chat-en-escritorio)) |
| `GET` | `/api/workspaces/:workspace_id/channels/:channel_id/events` | JWT (query `token`) | Feed SSE en tiempo real del canal. ([Chat en escritorio](#chat-en-escritorio)) |
| **Invitations** | | | |
| `POST` | `/api/workspaces/:workspace_id/invitations` | JWT + miembro | Invita por email (solo un `owner` puede invitar con rol `admin`). ([Invitar personas al workspace](#invitar-personas-al-workspace)) |
| `POST` | `/api/invitations/accept` | JWT | Acepta la invitación del enlace del mail y activa la membresía. ([Email de invitación](#email-de-invitación)) |

Cada endpoint devuelve los errores esperables con su código: `400` (datos
inválidos o falta el header), `401` (token inválido/vencido), `403` (sin el rol
necesario), `404` (recurso inexistente), `500` (error inesperado) y `503`
(sin conexión a MongoDB, respondido por el middleware antes del controller).

Para el schema completo, ejemplos de request/response de todos los códigos y
la posibilidad de probar cada endpoint desde el navegador, ver la sección
[Documentación de la API con Swagger UI](#documentación-de-la-api-con-swagger-ui).

## Documentación de la API con Swagger UI

La API se documenta con **OpenAPI 3.0.3** y se visualiza con **Swagger UI**.

### Cómo levantarla

```bash
cd Backend
npm install
npm run dev   # o npm start
```

Luego abrir:

| Recurso | URL |
| --- | --- |
| Swagger UI | <http://localhost:8080/api-docs> |
| Documento OpenAPI (JSON) | <http://localhost:8080/api-docs.json> |

> El puerto se toma de `PORT` y, si no está definido, usa `8080`.
> La documentación se monta antes del middleware de conexión a MongoDB, así que
> `/api-docs` responde incluso si la base de datos no está disponible.

### Qué incluye

Para cada endpoint se documenta:

- **Entrada**: path params, query params, headers, body requerido y schema de cada campo (tipos, obligatoriedad, longitudes, enums).
- **Todas las salidas posibles**: código HTTP, mensaje y ejemplo de respuesta. Incluye los errores de validación (`400`), autenticación (`401`), permisos (`403`), recursos inexistentes (`404`), errores inesperados (`500`) y fallos de conexión a MongoDB (`503`).
- **Autenticación**: esquema `bearerAuth` (JWT). En Swagger UI usar el botón **Authorize** con el `auth_token` devuelto por `POST /api/auth/login`; la sesión se conserva al recargar (`persistAuthorization`).

### Dónde se edita

- Documento completo: `Backend/src/docs/openapi.document.js`
- Montaje de Swagger UI: `Backend/src/main.js` (`/api-docs` y `/api-docs.json`)

Al agregar un endpoint nuevo, agregarlo en `paths` y reutilizar los schemas/responses de `components` (`ErrorResponse`, `User`, `Workspace`, `Member`, etc.).

### Importar en Postman

En Postman: **Import → Link** y pegar `http://localhost:8080/api-docs.json`, o importar el archivo JSON.

## Mensajes en tiempo real (Server-Sent Events)

El backend expone un feed **SSE** por canal (`Backend/src/realtime/eventStream.emitter.js`
y `GET .../channels/:channel_id/events` en `Backend/src/routes/channels.router.js`):
una respuesta HTTP `text/event-stream` que queda abierta mientras el cliente
escucha. No usa WebSockets ni librerías externas — `EventSource` es nativo
del navegador.

Cuando otro miembro publica en el canal abierto, en el frontend aparece un
botón flotante **"Hay nuevos mensajes"**; los mensajes se recargan recién cuando
el usuario hace clic (no se insertan solos).

### Eventos

| Evento | Dirección | Payload |
| --- | --- | --- |
| `connected` | servidor → cliente | `{ canal_id }` (bienvenida, al abrir la conexión) |
| `mensaje-nuevo` | servidor → cliente | `{ canal_id, mensaje }` |

El envío de mensajes sigue siendo REST (`POST .../messages`). El feed solo
empuja: cuando el mensaje se persiste por REST, el emitter lo escribe en las
conexiones abiertas del canal (exceptuando al autor, que ya lo agregó la
pantalla desde la respuesta HTTP).

### Autenticación

`EventSource` no puede enviar headers, así que el JWT se pasa por query param:
`GET .../events?token=<auth_token>`. El middleware de auth lo acepta
indistintamente del header `Authorization` (que sigue siendo obligatorio para
el resto de la API). El servidor valida que el usuario sea miembro del
workspace antes de abrir el stream y antes de guardar un mensaje.

### Consideraciones de despliegue

- Cada conexión se cierra cuando la Function llega a su duración máxima
  (~5 min por defecto). `EventSource` se reconecta solo y el frontend
  recarga los mensajes al reconectar (`on_reconnect` del hook).
- Un heartbeat (`:ping` cada 25 s) mantiene viva la conexión a través de proxies.
- Cada conexión queda fijada a una instancia. Para que el aviso llegue a clientes
  conectados a otras instancias hace falta un adaptador de pub/sub externo.
- SSE solo empuja del servidor al cliente: para este flujo alcanza, y no hace
  falta sostener el upgrade de WebSockets.

## Agrupado de mensajes en el chat

El chat agrupa mensajes consecutivos del mismo autor (hasta 7 minutos), como
hace Discord: solo el primer mensaje muestra el header con nombre, hora y avatar.

Para identificar al autor **no se usa el nombre**, porque no es único (dos
usuarios distintos pueden llamarse "Leo" y se agruparían bajo un solo header
como si uno solo hubiera escrito ambos mensajes); se usa el `member_id` único
que el backend incluye en cada mensaje
(`Backend/src/utils/channelMessage.util.js`, `toChannelMessageResponse`).
El agrupado se hace en `buildTimeline()` de
`Frontend/src/screens/WorkspaceScreen/components/ChatArea.jsx`.
