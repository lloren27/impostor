# Backend

Servidor del juego del impostor: Node.js, TypeScript, Express, Socket.IO y `@upstash/redis`. Aquí viven las reglas del juego y la validación de todas las acciones. Para la visión general, las reglas y el entorno Docker, consulta el [README principal](../README.md).

## Requisitos

- Node.js `^20.19.0 || ^22.13.0 || >=24.0.0` (Node 23 no está soportado) y npm.
- Una base Redis accesible por la API REST de Upstash: una base de [Upstash](https://upstash.com) o el proxy SRH del `compose.yaml` de la raíz.

## Ejecutar con Docker (recomendado en local)

Desde la raíz del repositorio:

```sh
docker compose up --build
```

No necesita credenciales; ver el [README principal](../README.md#desarrollo-local-con-docker) para más opciones.

## Ejecutar sin Docker

```sh
cd backend
npm install
```

Crea `backend/.env` (está en `.gitignore`; no compartas ni subas el token):

```dotenv
UPSTASH_REDIS_REST_URL=https://<tu-base>.upstash.io
UPSTASH_REDIS_REST_TOKEN=<tu-token>
```

Después inicia el servidor con recarga:

```sh
npm run dev
```

El servidor escucha en `http://localhost:4000`. Para producción: `npm run build` y `npm start` (con `NODE_ENV=production`).

## Variables de entorno

| Variable | Requisito y valor predeterminado |
| --- | --- |
| `UPSTASH_REDIS_REST_URL` | Obligatoria. URL HTTP(S) de la API REST de Upstash (o del proxy SRH). En producción debe ser HTTPS. |
| `UPSTASH_REDIS_REST_TOKEN` | Obligatoria. Token secreto de esa base. |
| `PORT` | Opcional; `4000` por defecto. |
| `NODE_ENV` | Opcional. Con `production` exige HTTPS para Redis y para todos los orígenes, y rechaza conexiones sin cabecera `Origin`. |
| `ALLOWED_ORIGINS` | Opcional. Orígenes exactos separados por comas, sin rutas ni barras finales. **Si no se define**, se permiten los de producción (`https://impostor-frontend.onrender.com`, `https://eljuegodelimpostor.es`, `https://www.eljuegodelimpostor.es`) y, fuera de producción, también `http://localhost:5173`. **Si se define**, sustituye por completo esa lista: incluye `http://localhost:5173` tú mismo si lo necesitas. |
| `MAX_NAME_LENGTH` | Opcional; `30` por defecto (rango `1`–`100`). |
| `MAX_WORD_LENGTH` | Opcional; `80` por defecto (rango `1`–`500`). |
| `MAX_PLAYERS_PER_ROOM` | Opcional; `12` por defecto (rango `1`–`50`). |
| `TRUSTED_PROXY_IPS` | Opcional. IPs exactas de proxies de confianza, separadas por comas. Solo entonces se usa `X-Forwarded-For` para obtener la IP real del cliente. Necesaria detrás de un proxy o balanceador para que el límite de peticiones funcione por cliente. |
| `DOTENV_CONFIG_PATH` | Opcional; ruta del archivo `.env` a cargar (`.env` por defecto). Las pruebas la usan para cargar `.env.test`. |

Variables usadas solo por herramientas:

| Variable | Dónde | Uso |
| --- | --- | --- |
| `BACKEND_URL`, `SOCKET_ORIGIN` | `npm run check:socket` | Backend y origen a probar; por defecto `http://localhost:4000` y `http://localhost:5173`. |
| `TEST_REDIS_LOCAL` | Pruebas | Con `1`, las pruebas arrancan el servidor en modo desarrollo (lo usa el servicio `tests` del Compose). |
| `BACKEND_PORT` | `compose.yaml` | Puerto del host para el backend; `4000` por defecto. |

Si alguna variable obligatoria falta o tiene un valor no válido, el servidor no arranca y muestra `Falta configuración: <VAR>` o `Configuración inválida: <VAR>`.

## Comandos

Ejecuta estos comandos desde `backend/`.

| Comando | Uso |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con recarga. |
| `npm run type-check` | Comprobación de tipos TypeScript. |
| `npm run lint` | ESLint sobre `src`. |
| `npm run check:socket` | Comprueba readiness de Redis y el handshake Socket.IO sin crear una sala. |
| `npm run build` | Compila TypeScript a `dist/`. |
| `npm start` | Ejecuta `dist/index.js` (requiere `npm run build`). |
| `npm run test:categories` | Pruebas del catálogo de temáticas. |
| `npm run test:security` | Pruebas de seguridad. |
| `npm run test:atomicity` | Pruebas de concurrencia y atomicidad. |
| `npm run test:sprint2`, `test:sprint3`, `test:sprint4` | Pruebas de regresión por sprint. |
| `npm run test:regressions` | Ejecuta todas las suites anteriores. |

## HTTP y Socket.IO

| Método y ruta | Uso |
| --- | --- |
| `GET /health` | Comprueba que el servicio HTTP responde. |
| `GET /health/ready` | Comprueba también Redis; responde `503` si no está disponible. |
| `GET /categories` | IDs y etiquetas (es/en) de las temáticas, sin listas de personajes. |
| `GET /rooms/:code` | Indica si existe una sala; no devuelve su estado ni los roles. |

Eventos del cliente: `createRoom`, `joinRoom`, `rejoinRoom`, `leaveRoom`, `startGame`, `startWordsRound`, `submitWord`, `submitVote`, `startNextRound`, `restartGame` y `endGame`. `createRoom` y `restartGame` aceptan `categoryId` (ver [Temáticas](../README.md#temáticas)).

Eventos del servidor: `roomJoined`, `roomState`, `playersUpdated`, `yourRole`, `gameStarted`, `phaseChanged`, `turnChanged`, `wordAdded`, `voteConfirmed`, `tieVote`, `roundResult`, `gameFinished`, `roomEnded` y `errorMessage`. `yourRole` solo se envía al jugador correspondiente.

Los errores llegan en `errorMessage` con un código de `src/constants/errors.ts` (por ejemplo `ROOM_NOT_FOUND`, `NOT_YOUR_TURN` o `RATE_LIMITED`). Los nombres y payloads completos están en `src/index.ts`.

## Seguridad y operación

- **Validación:** todos los payloads se validan (`src/constants/validation.ts`) y cada acción comprueba identidad, permisos y fase antes de modificar la sala.
- **Escrituras atómicas:** las salas se guardan con control de versión mediante scripts Lua, para no sobrescribir cambios concurrentes.
- **Límite de peticiones** (`src/rateLimit.ts`): ventanas por IP y por socket guardadas en Redis, distintas para crear sala, unirse, reconectar, acciones de juego, consultas HTTP y handshake. Al superarlas se responde `RATE_LIMITED`. Detrás de un proxy configura `TRUSTED_PROXY_IPS`.
- **Métricas** (`src/metrics.ts`): cada 60 segundos, si hubo actividad, se escribe en el log una línea JSON `operational_metrics` con los contadores `errors`, `rejections`, `redis_conflicts` y `reconnections`.

## Pruebas y Redis de pruebas

Las pruebas de integración arrancan el servidor y necesitan un Redis **separado** del de desarrollo y producción. Hay dos opciones:

1. **Docker (sin credenciales).** Desde la raíz: `docker compose --profile test run --build --rm tests`.
2. **Upstash.** Crea una base solo para pruebas y configura `backend/.env.test`:

   ```sh
   cd backend
   cp -n .env.test.example .env.test   # rellena URL y token
   npm run test:regressions
   ```

`@upstash/redis` usa la API REST de Upstash, así que un Redis nativo (`redis://`) no funciona directamente: hace falta un proxy compatible como SRH, que es el que usa el Compose.

## Docker

`backend/Dockerfile` compila en una etapa `build` y genera una imagen final con Node 22 y solo las dependencias de producción, que ejecuta `node dist/index.js` en el puerto `4000`. Las variables de entorno se pasan al contenedor; `.env*` está excluido de la imagen por `.dockerignore`.
