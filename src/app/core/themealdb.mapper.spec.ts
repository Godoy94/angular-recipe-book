import { extractIngredients, mapCategory, mapMeal, mapSummary, splitInstructions } from './themealdb.mapper';
import { ARRABIATA } from '../testing/meal-fixtures';

describe('TheMealDB mapper', () => {
  it('maps a meal to the app recipe model with prefixed id', () => {
    const recipe = mapMeal(ARRABIATA);
    expect(recipe.id).toBe('api:52771');
    expect(recipe.source).toBe('api');
    expect(recipe.name).toBe('Spicy Arrabiata Penne');
    expect(recipe.category).toBe('Vegetarian');
    expect(recipe.area).toBe('Italian');
    expect(recipe.tags).toEqual(['Pasta', 'Curry']);
    expect(recipe.youtubeUrl).toContain('youtube.com');
    expect(recipe.servings).toBe(4);
  });

  it('extracts only filled ingredients with their measures', () => {
    expect(extractIngredients(ARRABIATA)).toEqual([
      { name: 'penne rigate', measure: '1 pound' },
      { name: 'olive oil', measure: '1/4 cup' },
      { name: 'garlic', measure: '3 cloves' },
    ]);
  });

  it('splits instructions into clean steps', () => {
    expect(splitInstructions(ARRABIATA['strInstructions'])).toEqual(['Boil the pasta.', 'Make the sauce.', 'Serve.']);
    expect(splitInstructions(null)).toEqual([]);
  });

  it('maps summaries and categories', () => {
    expect(mapSummary(ARRABIATA)).toMatchObject({ id: 'api:52771', name: 'Spicy Arrabiata Penne' });
    expect(mapCategory({ strCategory: 'Beef', strCategoryThumb: 'b.png', strCategoryDescription: 'desc' })).toEqual({ name: 'Beef', imageUrl: 'b.png', description: 'desc' });
  });
});
