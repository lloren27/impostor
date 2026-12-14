const FAMOUS_CHARACTERS: string[] = [
  "Messi",
  "Julio Iglesias",
  "Elon Musk",
  "Spiderman",
  "Harry Potter",
  "Shrek",
  "Mario Bros",
  "Batman",
  "Rosalia",
  "Iron Man",
  "Homer Simpson",
  "Pocahontas",
  "Darth Vader",
  "Ibai",
  "El Rey Juan Carlos",
  "Abalos",
  "Iker Jimenez",
  "Cristiano Ronaldo",
  "Gabriel Rufian",
  "Barcenas",
  "Perico Delgado",
  "Arantxa Sanchez Vicario",
  "David Bisbal",
  "Cristiano Ronaldo",
  "Pau Gasol",
  "Rafa Nadal",
  "Fernando Alonso",
  "Marc Marquez",
  "Kobe Bryant",
  "Lady Gaga",
  "Alexia Putellas",
  "Tadej Pogačar",
  "Michael Phelps",
  "Carlos Alcaraz",
  "Lebron James",
  "Michael Jordan",
  "Kylian Mbappé",
  "Cholo Simeone",
  "Bad Bunny",
  "Mickey Mouse",
  "Michael Jackson",
  "Antonio Banderas",
  "La Reina Leticia",
  "Barack Obama",
  "Vladímir Putin",
  "John Lennon",
  "Steve Jobs",
  "Lady Di (Diana de Gales)",
  "Joaquin Sabina",
  "El pato Lucas",
  "Mohammed Ali",
  "Jorge Lorenzo",
  "Matias Prats",
  "Susana Griso",
  "The Rock (Dwayne Johnson)",
  "Beyoncé",
  "Justin Bieber",
  "Nicolas Maduro",
  "Tom Cruise",
  "Marilyn Monroe",
  "Bizarrap",
  "Leonardo DiCaprio",
  "David Beckham",
  "Lamine Yamal",
  "Pablo Picasso",
  "El Che Guevara",
  "Elvis Presley",
  "Angelina Jolie",
  "Ed Sheeran",
  "Bruno Mars",
  "Pedro Sanchez",
  "Felipe VI",
  "Froilan",
];

export const CHARACTERS = FAMOUS_CHARACTERS;

export const CATEGORIES = [
  {
    id: "famous",
    label: { es: "Famosos", en: "Famous people" },
    characters: FAMOUS_CHARACTERS,
  },
  {
    id: "animals",
    label: { es: "Animales", en: "Animals" },
    characters: [
      "Perro",
      "Gato",
      "León",
      "Elefante",
      "Jirafa",
      "Tigre",
      "Delfín",
      "Pingüino",
      "Águila",
      "Tortuga",
      "Canguro",
      "Oso",
      "Lobo",
      "Zorro",
      "Cebra",
      "Mono",
      "Cocodrilo",
      "Rinoceronte",
      "Koala",
      "Pulpo",
    ],
  },
  {
    id: "things",
    label: { es: "Cosas", en: "Things" },
    characters: [
      "Silla",
      "Mesa",
      "Teléfono",
      "Libro",
      "Reloj",
      "Paraguas",
      "Mochila",
      "Taza",
      "Gafas",
      "Llaves",
      "Bicicleta",
      "Ordenador",
      "Lámpara",
      "Botella",
      "Árbol de Navidad",
      "Estrella de Navidad",
      "Bola de Navidad",
      "Luces de Navidad",
      "Guirnalda navideña",
      "Belén",
      "Trineo",
      "Regalo",
      "Calcetín navideño",
      "Corona de Adviento",
      "Muérdago",
      "Campana",
      "Vela",
      "Turrón",
      "Polvorón",
      "Mazapán",
      "Roscón de Reyes",
      "Bastón de caramelo",
      "Galleta de jengibre",
      "Flor de Pascua",
      "Papel de regalo",
      "Tarjeta navideña",
    ],
  },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"] | "random";

export interface CategoryOption {
  id: CategoryId;
  label: { es: string; en: string };
}

export const CATEGORY_OPTIONS: CategoryOption[] = [
  ...CATEGORIES.map(({ id, label }) => ({ id, label })),
  { id: "random", label: { es: "Aleatorio", en: "Random" } },
];

export function resolveCategoryId(id?: string | null): CategoryId {
  if (id === "random" || CATEGORIES.some(category => category.id === id)) {
    return id as CategoryId;
  }

  return "famous";
}

export function pickCharacter(id?: string | null): string {
  const categoryId = resolveCategoryId(id);
  const fallbackCategory = CATEGORIES[0];
  const category = categoryId === "random"
    ? CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)] ?? fallbackCategory
    : CATEGORIES.find(candidate => candidate.id === categoryId) ?? fallbackCategory;
  const characters = category.characters;

  return characters[Math.floor(Math.random() * characters.length)] ?? FAMOUS_CHARACTERS[0];
}
