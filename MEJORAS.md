# Posibles mejoras

Revisión del proyecto `impostor` (frontend Vue 3 + backend Node/Socket.IO + Redis) hecha el 16/12/2026. Primero van los problemas de los README y después las mejoras generales del proyecto. 

> **Actualización 16/12/2026:** los puntos de la sección 1 ya están aplicados: hay un `README.md` en la raíz con la guía general, `backend/README.md` y `frontend/README.md` se centran en cada módulo y se han corregido los datos de la tabla 1.2. También se ha alineado `backend/.env.test.example` con SRH.

## 1. Estado de los README

**Valoración general:** el `backend/README.md` es muy completo y en su mayor parte coincide con el código (fases, rutas HTTP, eventos Socket.IO, variables, comandos y Docker). El `frontend/README.md` es correcto pero muy escueto. Lo que falla es sobre todo la organización y algunos detalles que no cuadran con el código.

### 1.1 Problemas de organización

- **No hay README en la raíz.** El `backend/README.md` es en realidad la guía de todo el proyecto (reglas, arquitectura, frontend, Docker…), y el frontend enlaza a él como "guía principal". Quien abra el repositorio (por ejemplo en GitHub) no ve nada en la portada.
  - *Propuesta:* mover esa guía a `README.md` en la raíz y dejar en `backend/README.md` solo lo específico del backend (variables, comandos, pruebas, HTTP/Socket.IO).
- **El README del backend arranca por las reglas del juego** y la parte de instalación aparece muy abajo. Conviene empezar con un "Inicio rápido" de 4 o 5 líneas (Docker + `npm run dev` del frontend).
- **Dos formas de levantar el backend explicadas casi al mismo nivel** (Docker local y Upstash). Dejar claro cuál es la recomendada para desarrollo y cuál para producción.

### 1.2 Datos que no coinciden con el código

| Dónde | Qué dice | Qué hace el código |
| --- | --- | --- |
| Tabla de variables, `ALLOWED_ORIGINS` | "En desarrollo, `http://localhost:5173` se incluye por defecto." | Solo se añade si **no** se define `ALLOWED_ORIGINS`. Si la defines, `localhost:5173` deja de estar permitido salvo que lo pongas tú (`backend/src/config/index.ts`). |
| Tabla de variables, `ALLOWED_ORIGINS` | No menciona el valor por defecto. | Sin la variable, se permiten siempre los orígenes de producción (`impostor-frontend.onrender.com`, `eljuegodelimpostor.es`, `www.eljuegodelimpostor.es`), también en desarrollo. |
| Tabla de comandos del backend | No aparece `npm run test:categories`. | Existe y forma parte de `test:regressions`. |
| Tabla de comandos del frontend | No aparece `npm run format`. | Existe (Prettier sobre `src/`). |
| Variables | Faltan `DOTENV_CONFIG_PATH` (ruta alternativa del `.env`), `TEST_REDIS_LOCAL` (lo usan los tests y el Compose) y `BACKEND_PORT` (Compose) en la tabla. | Se usan en el código / `compose.yaml`. `BACKEND_URL` y `SOCKET_ORIGIN` solo se mencionan en un párrafo. |
| `backend/.env.test.example` | Recomienda `npm install -g @upstash/local` / `upstash-local` como proxy local. | El proyecto ya usa **SRH** (`hiett/serverless-redis-http`) en `compose.yaml`. Conviene alinear el ejemplo con eso y comprobar que ese paquete existe. |
| Frontend README / sección Frontend | `npm run build` exige `VITE_BACKEND_URL` HTTPS. | Es correcto, pero el `frontend/.env` versionado tiene `http://localhost:4000`, así que `npm run build` falla en local sin avisar de cómo hacerlo. Añadir el ejemplo `VITE_BACKEND_URL=https://... npm run build` (como en CI). |

### 1.3 Cosas que faltan

- **Frontend:** estructura de carpetas (`views/seo`, `views/legal`, `content/` en Markdown, `i18n/`, `stores/`), rutas disponibles (`/`, `/room/:code/lobby`, `/room/:code/game`, `/join/:roomCode`, páginas SEO y legales), cómo añadir textos/idiomas en `i18n/index.ts`, y cómo se usan `manifest.json`, `sitemap.xml` y las imágenes OG.
- **Despliegue:** no se explica cómo se publica (por el código parece Render + Upstash + dominio `eljuegodelimpostor.es`), qué variables poner en producción, ni que `TRUSTED_PROXY_IPS` es necesario detrás de un proxy para que el rate limit vea la IP real.
- **Rate limiting:** existe (`backend/src/rateLimit.ts`) pero no se documentan los límites ni el error `RATE_LIMITED`.
- **Métricas:** `backend/src/metrics.ts` escribe un JSON en logs cada 60 s; no aparece en el README.
- **CI:** no se menciona que el workflow necesita los secretos `UPSTASH_TEST_REDIS_REST_URL` y `UPSTASH_TEST_REDIS_REST_TOKEN` y que falla sin ellos.
- **Modo `manual`:** la explicación actual es difícil de entender ("la actividad posterior al reparto queda fuera de esas funciones del juego web"). Mejor algo como: "solo reparte roles; el resto se juega en persona".
- **Cómo contribuir / convenciones:** formato de commits, ramas, cómo ejecutar todo antes de subir.

## 2. Mejoras generales del proyecto

### 2.1 Configuración y repositorio

- **Dos configuraciones de ESLint en el frontend** (`eslint.config.js` y `eslint.config.ts`) con el mismo contenido y distinto formato. ESLint solo usa `eslint.config.js`, así que el `.ts` sobra (o al revés). Dejar solo uno.
- **`.gitignore` de la raíz** solo ignora `.DS_Store`. Añadir `node_modules/`, `.env`, `*.tsbuildinfo`, etc. como red de seguridad por si se crean archivos fuera de `frontend/` y `backend/`.
- **`frontend/.env` está versionado.** No contiene secretos (solo la URL local), pero es mejor versionar `frontend/.env.example` e ignorar `.env`, igual que en el backend. Del mismo modo, falta un `backend/.env.example`.
- **Nombres de paquete inconsistentes:** `impost-front` (0.0.0) frente a `impostor-backend` (1.0.0). Unificar nombre y versión.
- **Carpetas de herramientas** (`.junie/`, `docs/superpowers/`) mezcladas con la documentación del producto. Valorar moverlas a `docs/` con un índice o ignorarlas si son notas personales.
- **Scripts en la raíz:** ahora no hay `package.json` raíz. Uno mínimo (o npm workspaces) permitiría `npm run dev`, `npm run lint` y `npm test` para ambos módulos a la vez.
- **Versión de Node:** añadir `.nvmrc` (por ejemplo `22`) para que coincida con CI y el Dockerfile; el informe del sprint 4 indica que se probó con Node 23, que está fuera del rango soportado.

### 2.2 Backend

- **`index.ts` (829 líneas) y `roomsManagerRedis.ts` (926 líneas)** son muy grandes. Separar los manejadores de eventos Socket.IO por dominio (sala, partida, votación) y las reglas de juego en funciones puras más fáciles de probar.
- **Lógica de juego sin dependencia de Redis:** extraer las reglas (turnos, votos, desempates, condiciones de victoria) a funciones puras permitiría tests unitarios rápidos sin base de datos.
- **Tests con un framework:** ahora son scripts `ts-node` sueltos, nombrados por sprint (`sprint2`, `sprint3`, `sprint4`). Migrar a Vitest o `node:test` daría informes, filtrado, cobertura y nombres por funcionalidad (`voting.test.ts`, `rooms.test.ts`…).
- **CI sin secretos:** el job de backend falla si no hay base de Upstash de pruebas. Se podría usar en CI el mismo Compose (Redis + SRH) que ya existe para `--profile test`, eliminando la dependencia de secretos.
- **Cabeceras de seguridad HTTP:** valorar `helmet` y un límite de tamaño en `express.json()`.
- **Métricas:** si se quiere monitorizar, exponer un endpoint o enviar a un servicio en vez de solo `console.info`.
- **Dockerfile:** añadir `USER node`, un `HEALTHCHECK` propio y fijar la versión de la imagen (`node:22.x-alpine`).

### 2.3 Frontend

- **Vistas grandes:** `GameView.vue` (829 líneas) y `HomeView.vue` (693) se beneficiarían de dividirse en componentes (lista de jugadores, panel de votación, formulario de palabra, selector de temática…).
- **Sin tests:** añadir Vitest + Vue Test Utils al menos para `gameStore.ts` y `useGameSocket.ts`, y algún test e2e (Playwright) del flujo crear sala, unirse y votar.
- **i18n en un único archivo TS** (`i18n/index.ts`): separar en `locales/es.json` y `locales/en.json` facilita añadir idiomas.
- **Tipos compartidos:** los tipos de eventos y payloads están duplicados entre `backend/src/game/types.ts` y `frontend/src/interfaces/game.interface.ts`. Un paquete o carpeta `shared/` con los tipos del protocolo evitaría desincronizaciones.
- **CI:** el job de frontend ejecuta `build-only`; como ya hay `type-check` antes, está bien, pero conviene añadir `npm run format -- --check` (o `prettier --check`) para el formato.
- **PWA:** hay `manifest.json` pero no service worker; si se quiere instalable/offline, valorar `vite-plugin-pwa`.
- **Archivos generados en el árbol:** `tsconfig.*.tsbuildinfo` y varios `.DS_Store` están en disco (ignorados por git), se pueden limpiar.

### 2.4 Prioridad sugerida

1. Crear `README.md` raíz con inicio rápido y corregir los datos de la tabla 1.2.
2. Eliminar la config de ESLint duplicada y añadir los `.env.example`.
3. Usar el Compose de pruebas en CI para no depender de secretos.
4. Introducir un framework de tests y tests del frontend.
5. Refactorizar los archivos grandes del backend y del frontend.
