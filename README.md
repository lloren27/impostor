# El juego del impostor

Juego multijugador online en el que una persona es el impostor y el resto intenta descubrirla. El repositorio contiene dos módulos:

| Módulo | Contenido | Documentación |
| --- | --- | --- |
| [`frontend/`](frontend/) | Cliente web con Vue 3, TypeScript y Vite. | [frontend/README.md](frontend/README.md) |
| [`backend/`](backend/) | Servidor Node.js con Express, Socket.IO y Redis (Upstash). | [backend/README.md](backend/README.md) |

La lógica del juego y la validación autoritativa viven en el backend. El frontend presenta la interfaz y refleja el estado que recibe del servidor.

## Inicio rápido

Requisitos: Node.js `^20.19.0 || ^22.13.0 || >=24.0.0` (Node 23 no está soportado), npm y Docker.

```sh
# 1. Backend + Redis local (desde la raíz)
docker compose up --build

# 2. Frontend (en otra terminal)
cd frontend
npm install
npm run dev
```

Abre `http://localhost:5173`. El backend queda en `http://localhost:4000`, que es el valor por defecto que usa el frontend. No necesitas credenciales de Upstash para esta opción.

Si prefieres ejecutar el backend sin Docker (contra una base de Upstash), sigue [backend/README.md](backend/README.md#ejecutar-sin-docker).

No hay `package.json` en la raíz: instala dependencias y ejecuta los comandos dentro de cada módulo.

## Desarrollo local con Docker

`compose.yaml` levanta el backend, Redis y el proxy [SRH](https://github.com/hiett/serverless-redis-http), que expone Redis con la misma API REST que Upstash. Redis y el proxy solo son accesibles dentro de la red de Docker.

| Comando (desde la raíz) | Uso |
| --- | --- |
| `docker compose up --build` | Levanta backend, Redis y proxy. |
| `BACKEND_PORT=4001 docker compose up --build` | Usa otro puerto en el host (actualiza también `VITE_BACKEND_URL` en el frontend). |
| `ALLOWED_ORIGINS=... docker compose up --build` | Cambia los orígenes permitidos (por defecto `http://localhost:5173,http://127.0.0.1:5173`). |
| `docker compose down` | Detiene los servicios y conserva los datos de Redis. |
| `docker compose down -v` | Detiene los servicios y borra el volumen de Redis. |
| `docker compose --profile test run --build --rm tests` | Ejecuta la suite de regresión contra un Redis de pruebas aislado. |

El servicio `tests` crea su propio `.env.test` dentro del contenedor, vacía su Redis entre suites y no toca el Redis de la aplicación ni `backend/.env.test`.

Para comprobar que todo responde: `GET http://localhost:4000/health` (proceso HTTP) y `GET http://localhost:4000/health/ready` (también Redis). Para probar el handshake Socket.IO, ejecuta `npm run check:socket` dentro de `backend/`.

## Objetivo y roles

En cada partida, una persona es elegida como impostor y el resto recibe en privado el mismo personaje secreto. Los jugadores normales conocen el personaje; el impostor no. En el modo `classic`, cada participante intenta deducir quién es el impostor a partir de las palabras de la ronda, mientras el impostor procura pasar desapercibido.

El servidor envía el rol únicamente al socket del jugador correspondiente (`yourRole`). Los snapshots y las listas públicas de jugadores no incluyen el rol ni el personaje secreto de los demás.

## Modos de juego

- **`classic`**: partida guiada por la aplicación. El anfitrión inicia las rondas, los jugadores vivos escriben por turno y después votan.
- **`manual`**: la aplicación solo reparte los roles en privado. Las rondas de palabras y las votaciones se juegan en persona, fuera de la aplicación; el servidor rechaza esas acciones (`MANUAL_MODE_ONLY_ROLES`).

En ambos modos, el backend exige un mínimo de tres jugadores para asignar los roles.

### Temáticas

Quien crea la sala elige la temática del personaje secreto: `Famosos` (`famous`), `Animales` (`animals`) o `Aleatorio` (`random`).

- El catálogo y las listas de personajes viven en `backend/src/game/characters.ts`. Para añadir una categoría basta con ampliar ese archivo.
- `Aleatorio` elige primero una categoría con la misma probabilidad y luego un personaje de su lista. En la interfaz se muestra "Aleatorio", no la categoría que salió.
- Antes de reiniciar, el anfitrión puede elegir otra temática. Si un cliente no envía `categoryId` al crear, se usa `Famosos`; si no lo envía al reiniciar, se conserva la de la sala.
- La temática es visible para toda la sala. Los snapshots públicos solo incluyen su ID, nunca el personaje secreto.

## Flujo y reglas de `classic`

| Fase | Qué ocurre |
| --- | --- |
| `lobby` | Se crea la sala, se unen los jugadores y el anfitrión puede iniciar la partida. |
| `reveal` | Se asignan los roles y se muestran en privado. El anfitrión puede iniciar la primera ronda de palabras. |
| `words` | Los jugadores vivos escriben una palabra por turno. Pasa a votación cuando han escrito todos los conectados. |
| `voting` | Los jugadores vivos y conectados votan por quién expulsar. |
| `revealRound` | Se muestra el resultado de una ronda no final y el anfitrión puede iniciar la siguiente. |
| `finished` | La partida termina al cumplirse una condición de victoria. |

El resultado de los votos se resuelve así:

1. Si hay empate, se repite la votación solo entre los empatados, tantas veces como haga falta.
2. Si se expulsa al impostor, ganan los jugadores y la fase pasa a `finished`.
3. Si se expulsa a otro jugador y quedan exactamente dos vivos, gana el impostor.
4. Si no se cumple ninguna condición de victoria, comienza `revealRound` y el anfitrión inicia la ronda siguiente.

El anfitrión también puede reiniciar la partida, lo que vuelve a asignar los roles. Turnos, permisos, votos, desempates y transiciones se validan en el servidor; la interfaz no es la fuente de verdad.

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

El diagrama es una orientación general, no una especificación del protocolo. Los detalles de cada módulo están en su README.

## Mapa del código

| Ubicación | Responsabilidad |
| --- | --- |
| `backend/src/index.ts` | Servidor HTTP/Express, Socket.IO, validación de identidad y distribución de eventos. |
| `backend/src/config/index.ts` | Lectura y validación de variables de entorno. |
| `backend/src/game/types.ts` | Tipos de sala, jugador y fases del juego. |
| `backend/src/game/characters.ts` | Catálogo de temáticas y sorteo de personajes. |
| `backend/src/game/roomsManagerRedis.ts` | Creación y transiciones de salas, roles, turnos, votaciones y resultados. |
| `backend/src/game/roomStore.ts`, `lua.ts` | Persistencia Redis, expiración y escrituras versionadas/atómicas. |
| `backend/src/rateLimit.ts`, `metrics.ts` | Límite de peticiones por IP/socket y métricas operativas en logs. |
| `backend/src/constants/` | Validación de entradas y códigos de error. |
| `backend/src/__tests__/` | Pruebas de seguridad, atomicidad, temáticas y regresiones. |
| `frontend/src/views/` | Pantallas de inicio, lobby, partida, páginas SEO y legales. |
| `frontend/src/stores/` | Estado global de partida e interfaz con Pinia. |
| `frontend/src/composables/useGameSocket.ts` | Sincronización de eventos Socket.IO con el estado del cliente. |
| `frontend/src/services/` | URL del backend, cliente Socket.IO y carga de temáticas. |
| `frontend/src/content/` | Textos en Markdown de las páginas SEO y legales. |
| `compose.yaml` | Entorno local con Docker (backend, Redis, proxy SRH y pruebas). |
| `.github/workflows/ci.yml` | CI: tipos, lint, build y pruebas de ambos módulos. |

## Integración continua

El workflow `CI` se ejecuta en cada push y pull request. En el backend comprueba tipos, lint, build y la suite de regresión; en el frontend, tipos, lint y build.

Las pruebas del backend necesitan una base de Upstash **solo para pruebas**, configurada en los secretos del repositorio `UPSTASH_TEST_REDIS_REST_URL` y `UPSTASH_TEST_REDIS_REST_TOKEN`. Sin ellos, el job del backend falla.

## Tecnologías

- **Frontend:** Vue 3, TypeScript, Vite, Pinia, Vue Router, Vue I18n, `@unhead/vue` y `socket.io-client`.
- **Backend:** Node.js, TypeScript, Express, Socket.IO y `@upstash/redis`.
- **Persistencia:** Upstash Redis mediante su API REST en producción; en local, Redis en Docker detrás del proxy SRH.

## Documentación relacionada

- [Reglas del juego](frontend/src/content/seo/reglas.md)
- [Cómo jugar](frontend/src/content/seo/como-jugar.md)
- [Preparación y comprobaciones operativas](docs/sprint4-release-readiness.md): referencia complementaria; sus resultados corresponden a la fecha indicada en el documento.
- [Posibles mejoras](MEJORAS.md)
