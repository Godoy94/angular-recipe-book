export interface Ingredient {
  name: string;
  measure: string;
}

export type RecipeSource = 'api' | 'user';

export interface Recipe {
  /** `api:<idMeal>` ou `user:<uuid>`. */
  id: string;
  source: RecipeSource;
  name: string;
  category: string;
  area: string;
  imageUrl: string;
  instructions: string[];
  ingredients: Ingredient[];
  tags: string[];
  youtubeUrl: string;
  /** Porções base; a escala de porções é relativa a este valor. */
  servings: number;
  createdAt?: string;
}

export interface RecipeSummary {
  id: string;
  name: string;
  imageUrl: string;
  category?: string;
  area?: string;
}

export interface CategoryInfo {
  name: string;
  imageUrl: string;
  description: string;
}

export interface UserRecipeInput {
  name: string;
  category: string;
  area: string;
  imageUrl: string;
  servings: number;
  tags: string[];
  ingredients: Ingredient[];
  instructions: string[];
  youtubeUrl: string;
}

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: string;
  recipes: string[];
  checked: boolean;
}

/** Resposta bruta da TheMealDB (até 20 ingredientes e medidas). */
export type MealDbMeal = Record<string, string | null> & { idMeal: string; strMeal: string };

/** Converte um resumo (listagens da API) em `Recipe` sem detalhes; use o detalhe para ingredientes e instruções. */
export function summaryToRecipe(s: RecipeSummary): Recipe {
  return {
    id: s.id,
    source: s.id.startsWith('user:') ? 'user' : 'api',
    name: s.name,
    category: s.category ?? '',
    area: s.area ?? '',
    imageUrl: s.imageUrl,
    instructions: [],
    ingredients: [],
    tags: [],
    youtubeUrl: '',
    servings: 4,
  };
}
