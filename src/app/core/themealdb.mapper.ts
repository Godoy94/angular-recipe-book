import { CategoryInfo, Ingredient, MealDbMeal, Recipe, RecipeSummary } from './models';

export const DEFAULT_SERVINGS = 4;
export const API_PREFIX = 'api:';

export function mealDbId(id: string) {
  return `${API_PREFIX}${id}`;
}

export function extractIngredients(meal: MealDbMeal): Ingredient[] {
  const list: Ingredient[] = [];
  for (let i = 1; i <= 20; i++) {
    const name = (meal[`strIngredient${i}`] ?? '').trim();
    const measure = (meal[`strMeasure${i}`] ?? '').trim();
    if (name) list.push({ name, measure });
  }
  return list;
}

/** Separa as instruções em passos: quebras de linha e marcadores como "STEP 1". */
export function splitInstructions(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.replace(/^\s*(step\s*\d+\s*[:.-]?|\d+[.)])\s*/i, '').trim())
    .filter((line) => line.length > 0);
}

export function mapMeal(meal: MealDbMeal): Recipe {
  return {
    id: mealDbId(meal.idMeal),
    source: 'api',
    name: meal.strMeal,
    category: meal['strCategory'] ?? '',
    area: meal['strArea'] ?? '',
    imageUrl: meal['strMealThumb'] ?? '',
    instructions: splitInstructions(meal['strInstructions']),
    ingredients: extractIngredients(meal),
    tags: (meal['strTags'] ?? '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
    youtubeUrl: meal['strYoutube'] ?? '',
    servings: DEFAULT_SERVINGS,
  };
}

export function mapSummary(meal: MealDbMeal): RecipeSummary {
  return {
    id: mealDbId(meal.idMeal),
    name: meal.strMeal,
    imageUrl: meal['strMealThumb'] ?? '',
    category: meal['strCategory'] ?? undefined,
    area: meal['strArea'] ?? undefined,
  };
}

export function mapCategory(c: Record<string, string>): CategoryInfo {
  return {
    name: c['strCategory'],
    imageUrl: c['strCategoryThumb'] ?? '',
    description: c['strCategoryDescription'] ?? '',
  };
}
