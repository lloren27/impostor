Plan: temáticas para el personaje secreto

## Objetivo

Que quien crea una sala elija la temática del personaje secreto: `Famosos` (la lista actual), `Animales` o `Aleatorio`. Añadir una categoría nueva debe requerir tocar solo el catálogo del backend.

## Criterios de aceptación

- El creador elige la temática al crear la sala.
- La temática se guarda en la sala y se usa al iniciar y al reiniciar.
- Todos los jugadores ven la temática en el lobby y durante la partida.
- `Aleatorio` sortea primero una categoría (todas con la misma probabilidad) y después un personaje de ella.
- En `Aleatorio` no se revela qué categoría ha salido.
- Si falla la carga de categorías, se puede crear la sala igualmente (se usa `Famosos`).
- Los clientes antiguos y las salas sin temática siguen usando `Famosos`.
- Los modos `classic` y `manual` no cambian.

## Diseño

### Catálogo (`backend/src/game/characters.ts`)

Única fuente de verdad. IDs: `famous` y `animals`. `random` es una opción especial, sin lista propia.

```ts
export const CATEGORIES = [
  {
    id: "famous",
    label: { es: "Famosos", en: "Famous people" },
    characters: [
      /* lista actual */
    ],
  },
  {
    id: "animals",
    label: { es: "Animales", en: "Animals" },
    characters: [
      /* lista nueva */
    ],
  },
];
```

Dos funciones concentran la lógica:

- `resolveCategoryId(id)`: devuelve el ID guardado si es válido (incluido `random`). Si falta o ya no existe, devuelve `famous`.
- `pickCharacter(categoryId)`: resuelve el ID, sortea la categoría si es `random` y devuelve un personaje.

### Sala y validación

- `categoryId` se añade a `Room` (`types.ts`), opcional por las salas antiguas.
- `createRoom`: si no llega `categoryId`, se usa `famous`. Si llega un ID desconocido, **se rechaza**.
- El respaldo a `famous` para IDs desconocidos solo se aplica a salas ya guardadas.
- `categoryId` se incluye en el snapshot público. El personaje y la categoría sorteada en `random` no.

### `GET /categories`

Devuelve solo IDs y etiquetas, nunca personajes:

```json
[
  { "id": "famous", "label": { "es": "Famosos", "en": "Famous people" } },
  { "id": "animals", "label": { "es": "Animales", "en": "Animals" } },
  { "id": "random", "label": { "es": "Aleatorio", "en": "Random" } }
]
```

### Frontend

- `HomeView.vue`: selector de temática, independiente del selector de modo.
- Lobby y partida: mostrar la temática de la sala.
- Si falla `GET /categories`: ocultar el selector y no enviar `categoryId`.
- `game.interface.ts`: tipos de categoría y `categoryId`.

## Por comprobar antes de empezar

- [ ] Qué idiomas tiene configurados Vue I18n, para ajustar las etiquetas.
- [ ] Si los nombres de los personajes (sobre todo animales) deben traducirse.
- [ ] Que `roomStore.ts` y `lua.ts` conservan el campo nuevo al leer y escribir.
- [ ] Cómo se construye el snapshot público, para añadir `categoryId`.

## Pasos

### ✓ Step 1: Catálogo y sorteo (backend)

- Convertir `characters.ts` en catálogo y añadir `Animales`.
- Crear `resolveCategoryId` y `pickCharacter`.
- Añadir `categoryId` a `Room` y usar `pickCharacter` en `assignRoles`.

### ✓ Step 2: API y validación (backend)

- Validar `categoryId` en `validation.ts` y pasarlo a `createRoom`.
- Añadir `GET /categories` en `index.ts`.
- Incluir `categoryId` en el snapshot público.

### ✓ Step 3: Interfaz (frontend)

- Selector en `HomeView.vue` con su caso de fallo.
- Mostrar la temática en lobby y partida.

### ✓ Step 4: Pruebas y documentación

- Cada categoría asigna solo personajes de su lista.
- `random` sortea categoría y después personaje.
- Se rechazan IDs inválidos al crear la sala.
- Salas sin `categoryId` o con uno eliminado usan `famous`.
- Ni `GET /categories` ni los snapshots filtran personajes.
- Ejecutar `npm run test:regressions`, y type-check y build en backend y frontend.
- Actualizar `backend/README.md`.
