# Frontend

Cliente web del juego del impostor, construido con Vue 3, TypeScript, Vite, Pinia, Vue Router y Vue I18n. Para la visión general, las reglas y el entorno Docker, consulta el [README principal](../README.md).

## Requisitos

Node.js `^20.19.0 || ^22.13.0 || >=24.0.0` (Node 23 no está soportado) y npm. Necesitas un backend en marcha; lo más sencillo es `docker compose up --build` desde la raíz.

## Desarrollo

```sh
cd frontend
npm install
npm run dev
```

La aplicación queda en `http://localhost:5173`, que es el origen que el backend permite por defecto en desarrollo.

## Variables de entorno

| Variable | Uso |
| --- | --- |
| `VITE_BACKEND_URL` | Origen del backend (HTTP y Socket.IO). En desarrollo, si no se define, se usa `http://localhost:4000`. Al compilar (`npm run build` o `build-only`) es **obligatoria** y debe ser un origen HTTPS sin ruta ni credenciales. No es un secreto: queda incluida en el código del navegador. |

El archivo `frontend/.env` incluido contiene `VITE_BACKEND_URL=http://localhost:4000`, válido para `npm run dev` pero no para compilar. Para generar el build, pasa la URL de producción:

```sh
VITE_BACKEND_URL=https://tu-backend.example.com npm run build
```

Si cambias el puerto del backend (por ejemplo con `BACKEND_PORT=4001` en Docker), actualiza también `VITE_BACKEND_URL`.

## Comandos

| Comando | Uso |
| --- | --- |
| `npm run dev` | Servidor de desarrollo Vite. |
| `npm run type-check` | Comprobación de tipos Vue y TypeScript (`vue-tsc`). |
| `npm run lint` | ESLint sobre el frontend. |
| `npm run format` | Formatea `src/` con Prettier. |
| `npm run build` | Ejecuta type-check y genera el build de producción en `dist/`. |
| `npm run build-only` | Genera el build sin type-check. |
| `npm run preview` | Sirve localmente el build generado. |

## Estructura

| Ubicación | Contenido |
| --- | --- |
| `src/main.ts`, `src/App.vue` | Arranque de la app: Pinia, router, `@unhead/vue` (metadatos SEO), i18n y Font Awesome. |
| `src/router/index.ts` | Rutas de la aplicación. |
| `src/views/` | Pantallas: `HomeView`, `JoinRoomView`, `LobbyView`, `GameView`, `NotFound`, más `seo/` y `legal/`. |
| `src/components/` | Componentes de interfaz (`ui/`) y renderizado de contenido Markdown (`seo/`, `legal/`). |
| `src/stores/` | `gameStore` (estado de la partida) y `uiStore` (estado de interfaz). |
| `src/composables/useGameSocket.ts` | Conecta los eventos Socket.IO con `gameStore`. |
| `src/services/` | `backendUrl.ts` (URL del backend), `socket.ts` (cliente Socket.IO) y `categories.ts` (carga de temáticas). |
| `src/interfaces/` | Tipos de partida, jugadores y resultados. |
| `src/i18n/index.ts` | Textos de la interfaz en español (`es`) e inglés (`en`), incluidos los mensajes de los códigos de error del backend. |
| `src/content/` | Textos en Markdown de las páginas SEO (`seo/`) y legales (`legal/`). |
| `src/assets/` | Estilos SCSS, fuentes e imágenes de roles. |
| `public/` | Favicons, iconos, `manifest.json`, `robots.txt`, `sitemap.xml` e imágenes Open Graph. |

## Rutas

| Ruta | Pantalla |
| --- | --- |
| `/` | Inicio: crear sala o unirse. |
| `/join/:roomCode` | Unirse a una sala por enlace. |
| `/room/:code/lobby` | Sala de espera. |
| `/room/:code/game` | Partida. |
| `/como-jugar`, `/reglas`, `/faq`, `/jugar-impostor-online` | Páginas informativas (SEO). |
| `/legal-notice`, `/privacy-policy`, `/cookie-policy` | Páginas legales. |

Si añades una página pública, actualiza también `public/sitemap.xml`.

## Notas

- El estado de la partida lo decide el backend; el frontend solo refleja los snapshots y eventos que recibe.
- Las temáticas se piden a `GET /categories`. Si la petición falla, se puede crear la sala igualmente y se usa `Famosos`.
- Para añadir un texto o un mensaje de error, añádelo en `es` y en `en` dentro de `src/i18n/index.ts`.
