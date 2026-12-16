/**
 * Categorias de lugar do Lugora: a lista única do app.
 *
 * Cada categoria precisa de um ícone (category-icons.ts) e de um nome
 * (pt-BR.ts); o TypeScript e o teste categories.test.ts acusam se faltar.
 * A correspondência com as categorias do Overture e os grupos da regra D3
 * está no glossário.
 */
export const placeCategories = [
  "cafe",
  "bar",
  "restaurant",
  "bakery",
  "bookstore",
  "ice_cream",
  "pizzeria",
  "burger",
  "brewery",
  "dessert_shop",
  "museum",
  "park",
  "cultural_center",
  "cinema",
  "casual_eatery",
  "fast_food",
  "juice_bar",
  "art_gallery",
  "library",
  "theater",
  "monument",
  "historic_site",
  "plaza",
  "garden",
  "nature_reserve",
  "waterfall",
  "lake",
  "zoo",
  "skate_park",
  "dog_park",
  "stadium",
  "gym",
  "fitness_studio",
  "sports_facility",
  "swimming_pool",
  "shopping_mall",
  "craft_store",
  "amusement_park",
  "hotel",
  "lodging",
  "place_of_worship",
  "religious_organization",
  "hospital",
  "dental_clinic",
  "health_care",
  "residential",
] as const;

export type PlaceCategory = (typeof placeCategories)[number];

/**
 * As categorias que se escolhe ao criar um lugar, por grupo (D3). Residencial
 * fica de fora: não é lugar para visitar. O banco tem a mesma lista
 * (category_map) e decide sozinho o que é visitável e o que é sensível.
 */
export const newPlaceCategoryGroups = {
  food_and_drink: [
    "bar",
    "cafe",
    "casual_eatery",
    "restaurant",
    "bakery",
    "pizzeria",
    "burger",
    "ice_cream",
    "dessert_shop",
    "juice_bar",
    "brewery",
    "fast_food",
  ],
  culture: ["cultural_center", "museum", "theater", "cinema", "library", "art_gallery", "historic_site", "monument"],
  outdoors: [
    "plaza",
    "park",
    "garden",
    "nature_reserve",
    "waterfall",
    "lake",
    "zoo",
    "dog_park",
    "skate_park",
  ],
  sports: ["gym", "fitness_studio", "sports_facility", "swimming_pool", "stadium"],
  leisure_shopping: ["shopping_mall", "bookstore", "craft_store", "amusement_park"],
  lodging: ["hotel", "lodging"],
  religion: ["place_of_worship", "religious_organization"],
  health: ["hospital", "dental_clinic", "health_care"],
} as const satisfies Record<string, readonly PlaceCategory[]>;

export type NewPlaceCategoryGroup = keyof typeof newPlaceCategoryGroups;

/** D5: a visita a estes lugares nasce "só eu". A tela mostra; quem decide é o banco. */
const sensitiveCategories: readonly PlaceCategory[] = [
  ...newPlaceCategoryGroups.religion,
  ...newPlaceCategoryGroups.health,
];

export function isSensitiveCategory(category: PlaceCategory): boolean {
  return sensitiveCategories.includes(category);
}

export function isNewPlaceCategory(value: unknown): value is PlaceCategory {
  return Object.values(newPlaceCategoryGroups).some((group) => (group as readonly unknown[]).includes(value));
}

/** A categoria vem do banco como texto: só as conhecidas ganham ícone e nome. */
export function isPlaceCategory(value: string | null): value is PlaceCategory {
  return (placeCategories as readonly (string | null)[]).includes(value);
}
