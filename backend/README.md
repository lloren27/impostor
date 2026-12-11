# El juego del impostor

Guía de referencia del juego y del código que lo implementa. La lógica del juego y la validación autoritativa viven en el backend; el frontend presenta la interfaz y refleja el estado que recibe del servidor.

## Objetivo y roles

En cada partida, una persona es elegida como impostor y el resto recibe en privado el mismo personaje secreto. Los jugadores normales conocen el personaje; el impostor no. En el modo `classic`, cada participante intenta deducir quién es el impostor a partir de las palabras de la ronda, mientras el impostor procura pasar desapercibido.

El servidor envía el rol únicamente al socket del jugador correspondiente (`yourRole`). Los snapshots y las listas públicas de jugadores no incluyen el rol ni el personaje secreto de los demás.

## Modos de juego

- **`classic`**: partida guiada por la aplicación. El anfitrión inicia las rondas, los jugadores vivos escriben por turno y después votan.
- **`manual`**: la aplicación reparte los roles de forma privada, pero no permite iniciar rondas de palabras ni tramitar votaciones o rondas siguientes. No es un flujo automatizado de partida; la actividad posterior al reparto queda fuera de esas funciones del juego web.

En ambos modos, el backend exige un mínimo de tres jugadores para asignar los roles.

Quien crea la sala elige la temática del personaje secreto: `Famosos` (`famous`), `Animales` (`animals`) o `Aleatorio` (`random`). El catálogo y las listas de personajes viven en `backend/src/game/characters.ts`; para añadir una categoría de contenido se amplía esa única fuente backend. `Aleatorio` elige primero una de las categorías de contenido con la misma probabilidad y luego un personaje de su lista. Antes de reiniciar, el anfitrión puede elegir otra temática; si un cliente antiguo no envía `categoryId` al reiniciar, se conserva la de la sala. Las salas antiguas y los clientes que no envían `categoryId` al crear usan `Famosos`.

La temática seleccionada es visible para todos en la sala y durante la partida. En `Aleatorio` se muestra esa opción general, no la categoría que salió. Los snapshots públicos solo incluyen el ID de la temática, nunca el personaje secreto; el rol y el personaje se siguen enviando únicamente al jugador correspondiente.

## Flujo y reglas de `classic`

Las fases definidas por el backend son:

| Fase | Qué ocurre |
| --- | --- |
| `lobby` | Se crea la sala, se unen los jugadores y el anfitrión puede iniciar la partida. |
| `reveal` | Se asignan los roles y se muestran en privado. El anfitrión puede iniciar la primera ronda de palabras. |
| `words` | Los jugadores vivos escriben una palabra por turno. El turno avanza entre los jugadores y pasa a votación cuando han escrito los conectados. |
| `voting` | Los jugadores vivos y conectados votan por quién expulsar. |
| `revealRound` | Se muestra el resultado de una ronda no final y el anfitrión puede iniciar la siguiente. |
| `finished` | La partida termina al cumplirse una condición de victoria. |

El resultado de los votos se resuelve así:

1. Si hay empate, se reinician los votos y se repite la votación solo entre los jugadores empatados. Si vuelve a haber empate, se vuelve a votar entre los candidatos resultantes.
2. Si se expulsa al impostor, ganan los jugadores y la fase pasa a `finished`.
3. Si se expulsa a otro jugador y quedan exactamente dos jugadores vivos, gana el impostor y la partida termina.
4. Si no se cumple ninguna condición de victoria, comienza `revealRound`; el anfitrión inicia la ronda siguiente.

El anfitrión también puede reiniciar la partida, lo que vuelve a asignar los roles. La lógica de turnos, permisos, votos, desempates y transiciones se valida en el servidor; la interfaz no es la fuente de verdad.

## Arquitectura

```mermaid
graph LR
  V[Vistas Vue] --> S[Pinia y useGameSocket]
  S -->|HTTP y Socket.IO| B[Express y Socket.IO]
  B --> VAL[Validación de eventos e identidad]
  VAL --> RM[roomsManagerRedis: reglas y transiciones]
  RM --> STORE[roomStore: lectura y escritura versionada]
  STORE --> LUA[Scripts Lua de comparación y escritura]
  LUA -->|Producción: API REST| R[Upstash Redis]
  LUA -->|Local: API REST compatible| SRH[Proxy SRH] --> LOCAL[Redis en Docker]
  B -->|Snapshots públicos y rol privado| S
```

El diagrama es una orientación general, no una especificación exhaustiva del protocolo. `backend/src/index.ts` expone HTTP, recibe eventos Socket.IO, verifica la identidad asociada a la conexión y emite snapshots públicos o información privada al jugador correspondiente. `backend/src/constants/validation.ts` valida los mensajes del cliente antes de operar sobre las salas. `backend/src/game/roomsManagerRedis.ts` aplica las reglas y comprueba permisos y fases; `roomStore.ts` y `lua.ts` guardan las salas en Redis con control de versión y escrituras atómicas para evitar sobrescribir cambios concurrentes.

En el frontend, las vistas gestionan las pantallas de inicio, sala y partida. `useGameSocket.ts` conecta los eventos de Socket.IO con `gameStore.ts`; Pinia mantiene el estado que consumen las vistas, y `services/socket.ts` configura el cliente Socket.IO. El estado del juego se conserva en el backend, no únicamente en el navegador.

## Mapa del código

| Ubicación | Responsabilidad |
| --- | --- |
| `backend/src/index.ts` | Servidor HTTP/Express, Socket.IO, validación de identidad y distribución de eventos. |
| `backend/src/game/types.ts` | Tipos de sala, jugador y fases del juego. |
| `backend/src/game/characters.ts` | Catálogo ampliable de temáticas, metadatos públicos y sorteo de personajes. |
| `backend/src/game/roomsManagerRedis.ts` | Creación y transiciones de salas, asignación de roles, turnos, votaciones y resultados. |
| `backend/src/game/roomStore.ts` y `backend/src/game/lua.ts` | Persistencia Redis, expiración y escrituras versionadas/atómicas. |
| `backend/src/constants/` | Validación de entradas y códigos de error. |
| `backend/src/__tests__/` | Pruebas de seguridad, atomicidad, regresiones y flujo de juego. |
| `frontend/src/views/` | Pantallas de inicio, lobby, partida y contenido informativo. |
| `frontend/src/stores/` | Estado global de partida e interfaz con Pinia. |
| `frontend/src/composables/useGameSocket.ts` | Sincronización de eventos y snapshots Socket.IO con el estado del cliente. |
| `frontend/src/services/` | Configuración de la URL del backend y conexión Socket.IO. |
| `frontend/src/interfaces/` | Tipos compartidos por las vistas y el estado del frontend. |

## Documentación relacionada

- [Reglas del juego](../frontend/src/content/seo/reglas.md)
- [Cómo jugar](../frontend/src/content/seo/como-jugar.md)
- [Preparación y comprobaciones operativas](../docs/sprint4-release-readiness.md) — referencia complementaria; sus resultados y estado corresponden a la fecha indicada en ese documento.

## Tecnologías

- **Frontend:** Vue 3, TypeScript, Vite, Pinia, Vue Router, Vue I18n y `socket.io-client`.
- **Backend:** Node.js, TypeScript, Express, Socket.IO y `@upstash/redis`.
- **Persistencia:** en producción se usa Upstash Redis mediante su API REST; el Compose local conecta el mismo cliente a Redis mediante el proxy compatible SRH. El backend controla las reglas y valida las acciones antes de guardar cada cambio.

Ambos paquetes declaran el mismo rango de Node.js: `^20.19.0 || ^22.13.0 || >=24.0.0` (Node 23 no está incluido). No hay scripts de npm en la raíz: instala dependencias y ejecuta los comandos dentro de cada módulo.

## Desarrollo local

### Backend local con Docker

La opción recomendada para probar el backend y Socket.IO sin credenciales de Upstash es el Compose de la raíz del proyecto. Levanta el backend, Redis y el proxy HTTP compatible con `@upstash/redis`; Redis y el proxy solo son accesibles dentro de la red de Docker. El frontend puede seguir ejecutándose con Vite en el host.

Desde la raíz, ejecuta:

```sh
docker compose up --build
```

El backend queda en `http://localhost:4000`, que coincide con el `VITE_BACKEND_URL` predeterminado del frontend. Si ya hay otro backend usando ese puerto, para ese proceso antes de iniciar Compose o usa otro puerto y actualiza `VITE_BACKEND_URL`; por ejemplo:

```sh
BACKEND_PORT=4001 docker compose up --build
```

`GET /health` comprueba que el proceso HTTP responde y `GET /health/ready` comprueba también que Redis está accesible. Para probar el handshake Socket.IO sin crear una sala, instala las dependencias del backend si todavía no lo has hecho y ejecuta:

```sh
cd backend
npm install
npm run check:socket
```

El comprobador usa por defecto `BACKEND_URL=http://localhost:4000` y `SOCKET_ORIGIN=http://localhost:5173`; se pueden sobrescribir para probar otro puerto u origen. `docker compose down` detiene los servicios y conserva los datos locales de Redis; `docker compose down -v` elimina también ese volumen.

Para ejecutar la suite de regresión contra un segundo Redis local aislado, desde la raíz usa `docker compose --profile test run --build --rm tests`. El servicio de pruebas crea su propio `.env.test` dentro del contenedor con valores locales y limpia su Redis entre suites; no toca el Redis de la aplicación ni usa `backend/.env.test` o las credenciales de producción. Fuera de Docker, `npm run test:regressions` continúa usando el Redis de pruebas configurado en `backend/.env.test`.

### Backend

Desde la raíz del repositorio, instala las dependencias del backend:

```sh
cd backend
npm install
```

Crea `backend/.env` con tus valores locales; no compartas ni subas el token:

```dotenv
UPSTASH_REDIS_REST_URL=https://<tu-base>.upstash.io
UPSTASH_REDIS_REST_TOKEN=<tu-token>
```

Después inicia el servidor:

```sh
npm run dev
```

El puerto predeterminado es `4000`. En desarrollo se permite `http://localhost:5173` como origen por defecto. Si configuras `ALLOWED_ORIGINS`, especifica los orígenes exactos separados por comas, sin rutas ni barras finales.

### Frontend

Desde la raíz del repositorio, instala las dependencias del frontend e inicia Vite:

```sh
cd frontend
npm install
npm run dev
```

`VITE_BACKEND_URL` define el origen del backend. Para desarrollo local puede ser `http://localhost:4000` (es también el valor predeterminado y el que contiene el `.env` actual). Al compilar para producción, la variable es obligatoria y debe ser un origen HTTPS, sin ruta ni credenciales.

### Variables del backend

| Variable | Requisito y valor predeterminado |
| --- | --- |
| `UPSTASH_REDIS_REST_URL` | Obligatoria; URL HTTP(S) de la API REST de Upstash. En producción debe usar HTTPS. |
| `UPSTASH_REDIS_REST_TOKEN` | Obligatoria; token secreto de esa base. |
| `PORT` | Opcional; `4000` por defecto. |
| `NODE_ENV` | Opcional; al usar `production`, exige HTTPS para Redis y orígenes HTTPS válidos. |
| `ALLOWED_ORIGINS` | Opcional; lista separada por comas de orígenes exactos permitidos. En desarrollo, `http://localhost:5173` se incluye por defecto. |
| `MAX_NAME_LENGTH` | Opcional; longitud máxima del nombre, `30` por defecto (rango admitido: `1`–`100`). |
| `MAX_WORD_LENGTH` | Opcional; longitud máxima de palabra, `80` por defecto (rango admitido: `1`–`500`). |
| `MAX_PLAYERS_PER_ROOM` | Opcional; máximo de jugadores, `12` por defecto (rango admitido: `1`–`50`). |
| `TRUSTED_PROXY_IPS` | Opcional; IPs exactas de proxies de confianza separadas por comas, para considerar `X-Forwarded-For`. |

La URL del backend se configura por separado en el frontend con `VITE_BACKEND_URL`; no es un secreto. Consulta también los archivos de configuración de cada módulo antes de cambiar límites u orígenes.

## Comandos

Ejecuta estos comandos desde el directorio indicado.

### Backend (`backend/`)

| Comando | Uso |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con recarga. |
| `npm run type-check` | Comprobación de tipos TypeScript. |
| `npm run lint` | ESLint sobre `src`. |
| `npm run check:socket` | Comprueba readiness Redis y el handshake Socket.IO sin crear una sala. |
| `npm run build` | Compila TypeScript a `dist/`. |
| `npm start` | Ejecuta `dist/index.js` después de compilar. |
| `npm run test:security` | Pruebas de seguridad. |
| `npm run test:atomicity` | Pruebas de concurrencia y atomicidad. |
| `npm run test:sprint2`, `npm run test:sprint3`, `npm run test:sprint4` | Pruebas de regresión por sprint. |
| `npm run test:regressions` | Ejecuta la suite backend completa de regresiones. |

### Frontend (`frontend/`)

| Comando | Uso |
| --- | --- |
| `npm run dev` | Servidor de desarrollo Vite. |
| `npm run type-check` | Comprobación de tipos Vue y TypeScript. |
| `npm run lint` | ESLint sobre el frontend. |
| `npm run build` | Ejecuta type-check y genera el build de producción. |
| `npm run build-only` | Genera el build sin ejecutar type-check. |
| `npm run preview` | Previsualiza localmente el build generado. |

## HTTP y Socket.IO

El backend expone estas rutas HTTP:

| Método y ruta | Uso |
| --- | --- |
| `GET /health` | Comprueba que el servicio HTTP responde. |
| `GET /health/ready` | Comprueba HTTP y conectividad Redis; responde `503` si Redis no está disponible. |
| `GET /categories` | Devuelve los IDs y etiquetas bilingües de las temáticas, sin listas de personajes. |
| `GET /rooms/:code` | Comprueba si existe una sala; no devuelve su estado ni los roles. |

La partida se coordina mediante eventos Socket.IO. Entre los eventos de cliente están `createRoom`, `joinRoom`, `rejoinRoom`, `leaveRoom`, `startGame`, `startWordsRound`, `submitWord`, `submitVote`, `startNextRound`, `restartGame` y `endGame`. `createRoom` acepta `categoryId`; si se omite usa `famous` y si no pertenece al catálogo se rechaza. `restartGame` también acepta `categoryId` para cambiar la temática; si se omite conserva la actual. El servidor valida los payloads y comprueba la identidad, los permisos y la fase de las acciones de juego antes de modificar la sala.

El servidor comunica el estado y los resultados mediante eventos como `roomJoined`, `roomState`, `playersUpdated`, `yourRole`, `gameStarted`, `phaseChanged`, `turnChanged`, `wordAdded`, `voteConfirmed`, `tieVote`, `roundResult`, `gameFinished`, `roomEnded` y `errorMessage`. `yourRole` se envía al jugador correspondiente; los eventos de estado compartido no exponen los roles privados. Esta lista orienta sobre el protocolo principal; los nombres y payloads completos están definidos en `backend/src/index.ts`.

## Pruebas backend y Redis

Las pruebas de integración usan `backend/.env.test`, no las credenciales de desarrollo ni las de producción:

```sh
cd backend
cp -n .env.test.example .env.test
```

Completa ese archivo con las credenciales de una base de pruebas separada y luego ejecuta `npm run test:regressions`. `@upstash/redis` utiliza la API REST de Upstash; un Redis nativo local no es compatible directamente. Para una alternativa local hace falta un proxy compatible con esa API, como se explica en `backend/.env.test.example`.
