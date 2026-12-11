/**
 * Escala de quantidades em textos de medida ("2 cups", "1/2 tsp", "1 ½ tbsp", "2-3 cloves").
 * Textos sem número ("a pinch", "to taste") são mantidos como estão.
 */

const VULGAR: Record<string, number> = {
  '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅕': 0.2, '⅖': 0.4, '⅗': 0.6, '⅘': 0.8,
  '⅙': 1 / 6, '⅚': 5 / 6, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875,
};

const FRACTIONS: [number, string][] = [
  [1 / 8, '⅛'], [1 / 6, '⅙'], [1 / 4, '¼'], [1 / 3, '⅓'], [3 / 8, '⅜'], [1 / 2, '½'],
  [5 / 8, '⅝'], [2 / 3, '⅔'], [3 / 4, '¾'], [5 / 6, '⅚'], [7 / 8, '⅞'],
];

const NUMBER = String.raw`\d+\s+\d+/\d+|\d+/\d+|\d+(?:[.,]\d+)?\s*[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]|[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]|\d+(?:[.,]\d+)?`;
const QUANTITY_RE = new RegExp(`(${NUMBER})(\\s*(?:-|–|to)\\s*(${NUMBER}))?`, 'g');

export function parseQuantity(text: string): number | null {
  const t = text.trim().replace(',', '.');
  if (!t) return null;
  const mixed = t.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const fraction = t.match(/^(\d+)\/(\d+)$/);
  if (fraction) return Number(fraction[1]) / Number(fraction[2]);
  const vulgar = t.match(/^(\d+)?\s*([½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])$/);
  if (vulgar) return Number(vulgar[1] ?? 0) + VULGAR[vulgar[2]];
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Formata um número usando frações culinárias quando próximas (ex.: 1.5 → "1 ½"). */
export function formatQuantity(value: number): string {
  if (!Number.isFinite(value)) return '';
  const whole = Math.floor(value + 1e-9);
  const frac = value - whole;
  if (frac < 0.02) return String(whole);
  let best: string | null = null;
  let bestDiff = 0.03;
  for (const [f, symbol] of FRACTIONS) {
    const diff = Math.abs(frac - f);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = symbol;
    }
  }
  if (best) return whole > 0 ? `${whole} ${best}` : best;
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace('.', ',');
}

/** Multiplica a primeira quantidade (ou intervalo) encontrada no texto pelo fator. */
export function scaleMeasure(measure: string, factor: number): string {
  if (!measure || !Number.isFinite(factor) || Math.abs(factor - 1) < 1e-9) return measure;
  let replaced = false;
  return measure.replace(QUANTITY_RE, (match, first: string, _range: string | undefined, second: string | undefined) => {
    if (replaced) return match;
    const a = parseQuantity(first);
    if (a === null) return match;
    replaced = true;
    if (second) {
      const b = parseQuantity(second);
      if (b !== null) {
        const sep = match.slice(first.length, match.length - second.length);
        return `${formatQuantity(a * factor)}${sep}${formatQuantity(b * factor)}`;
      }
    }
    return formatQuantity(a * factor);
  });
}

/**
 * Soma duas medidas do mesmo ingrediente quando são compatíveis (mesma unidade);
 * caso contrário, junta com "+". Ex.: "2 cups" + "1 cup" → "3 cups"; "1 cup" + "a pinch" → "1 cup + a pinch".
 */
export function addMeasures(a: string, b: string): string {
  const ta = a.trim();
  const tb = b.trim();
  if (!ta) return tb;
  if (!tb) return ta;
  const split = (s: string) => {
    const m = s.match(new RegExp(`^\\s*(${NUMBER})\\s*(.*)$`));
    if (!m) return null;
    const value = parseQuantity(m[1]);
    return value === null ? null : { value, unit: m[2].trim() };
  };
  const pa = split(ta);
  const pb = split(tb);
  if (pa && pb && normalizeUnit(pa.unit) === normalizeUnit(pb.unit)) {
    const unit = pa.unit || pb.unit;
    if (!unit) return formatQuantity(pa.value + pb.value);
    const tight = pa.unit && pb.unit ? glued(ta) && glued(tb) : glued(ta) || glued(tb);
    return `${formatQuantity(pa.value + pb.value)}${tight ? '' : ' '}${unit}`;
  }
  return `${ta} + ${tb}`;
}

const UNIT_ALIASES: Record<string, string> = {
  cups: 'cup', cup: 'cup', xicara: 'cup', xícaras: 'cup', xic: 'cup',
  tbsp: 'tbsp', tbsps: 'tbsp', tbs: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', colheres_de_sopa: 'tbsp',
  tsp: 'tsp', tsps: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp',
  g: 'g', gram: 'g', grams: 'g', gramas: 'g',
  kg: 'kg',
  ml: 'ml', l: 'l', litre: 'l', liter: 'l',
  oz: 'oz', lb: 'lb', lbs: 'lb',
  clove: 'clove', cloves: 'clove', dente: 'clove', dentes: 'clove',
};

/** Verdadeiro quando o número e a unidade estão colados, como em "250g". */
function glued(text: string): boolean {
  return /\d[a-zA-Z]/.test(text.trim()) || /[½⅓⅔¼¾⅛][a-zA-Z]/.test(text.trim());
}

function normalizeUnit(unit: string): string {
  const u = unit
    .toLowerCase()
    .replace(/\./g, '')
    .trim();
  return UNIT_ALIASES[u] ?? u.replace(/s$/, '');
}
