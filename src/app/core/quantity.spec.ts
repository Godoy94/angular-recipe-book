import { addMeasures, formatQuantity, parseQuantity, scaleMeasure } from './quantity';

describe('quantity', () => {
  describe('parseQuantity', () => {
    it('parses integers, decimals, fractions, mixed numbers and vulgar fractions', () => {
      expect(parseQuantity('2')).toBe(2);
      expect(parseQuantity('1.5')).toBe(1.5);
      expect(parseQuantity('1,5')).toBe(1.5);
      expect(parseQuantity('1/2')).toBe(0.5);
      expect(parseQuantity('1 1/2')).toBe(1.5);
      expect(parseQuantity('½')).toBe(0.5);
      expect(parseQuantity('2 ¼')).toBe(2.25);
    });
    it('returns null for text', () => {
      expect(parseQuantity('pinch')).toBeNull();
      expect(parseQuantity('')).toBeNull();
    });
  });

  describe('formatQuantity', () => {
    it('uses culinary fractions', () => {
      expect(formatQuantity(0.5)).toBe('½');
      expect(formatQuantity(1.5)).toBe('1 ½');
      expect(formatQuantity(0.25)).toBe('¼');
      expect(formatQuantity(2)).toBe('2');
      expect(formatQuantity(1 / 3)).toBe('⅓');
    });
    it('falls back to a rounded decimal with comma', () => {
      expect(formatQuantity(0.55)).toBe('0,55');
    });
  });

  describe('scaleMeasure', () => {
    it('scales the first quantity and keeps the unit', () => {
      expect(scaleMeasure('2 cups', 1.5)).toBe('3 cups');
      expect(scaleMeasure('1/2 tsp', 2)).toBe('1 tsp');
      expect(scaleMeasure('1 ½ tbsp', 2)).toBe('3 tbsp');
      expect(scaleMeasure('250g', 0.5)).toBe('125g');
    });
    it('scales ranges', () => {
      expect(scaleMeasure('2-3 cloves', 2)).toBe('4-6 cloves');
    });
    it('leaves text without numbers untouched', () => {
      expect(scaleMeasure('a pinch', 3)).toBe('a pinch');
      expect(scaleMeasure('', 3)).toBe('');
    });
    it('returns the original when factor is 1', () => {
      expect(scaleMeasure('2 cups', 1)).toBe('2 cups');
    });
    it('does not scale numbers after the first one', () => {
      expect(scaleMeasure('1 can (400g)', 2)).toBe('2 can (400g)');
    });
  });

  describe('addMeasures', () => {
    it('adds compatible units', () => {
      expect(addMeasures('2 cups', '1 cup')).toBe('3 cups');
      expect(addMeasures('100g', '50 g')).toBe('150 g');
      expect(addMeasures('1/2 tsp', '1/4 tsp')).toBe('¾ tsp');
    });
    it('joins incompatible measures with +', () => {
      expect(addMeasures('1 cup', 'a pinch')).toBe('1 cup + a pinch');
      expect(addMeasures('2 tbsp', '100g')).toBe('2 tbsp + 100g');
    });
    it('handles empty measures', () => {
      expect(addMeasures('', '2 cups')).toBe('2 cups');
      expect(addMeasures('2 cups', '')).toBe('2 cups');
    });
  });
});
