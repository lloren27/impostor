# Frontend

Cliente web del juego del impostor, construido con Vue 3, TypeScript y Vite. Para la arquitectura completa, reglas del juego y configuración de ambos módulos, consulta la [guía principal del proyecto](../backend/README.md).

## Requisitos

Node.js `^20.19.0 || ^22.13.0 || >=24.0.0` y npm.

## Desarrollo

Desde este directorio instala las dependencias e inicia Vite:

```sh
npm install
npm run dev
```

`VITE_BACKEND_URL` configura el origen del backend. En desarrollo, si no se define, se usa `http://localhost:4000`; para compilar en producción es obligatorio indicar un origen HTTPS.

## Comprobaciones

```sh
npm run type-check
npm run lint
npm run build
```

`npm run build` comprueba los tipos y genera los archivos de producción.
