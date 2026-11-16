/**
 * Query expansion for the generic-food search. The Swiss table uses Swiss
 * German names ("Poulet", "Rahm"); the owner searches in Austrian or German
 * terms, or in English. Each word is expanded to a set of alternatives that
 * must match in any of the name fields.
 */
const GROUPS: string[][] = [
  ["huhn", "hähnchen", "haehnchen", "hendl", "poulet", "chicken"],
  ["rind", "rindfleisch", "beef"],
  ["schwein", "schweinefleisch", "pork"],
  ["sahne", "obers", "schlagobers", "rahm", "cream"],
  ["quark", "topfen"],
  ["kartoffel", "kartoffeln", "erdäpfel", "erdaepfel", "potato", "potatoes"],
  ["tomate", "tomaten", "paradeiser", "tomato"],
  ["aprikose", "marille", "marillen", "apricot"],
  ["paprika", "peperoni", "pepper"],
  ["zucchini", "zucchetti", "courgette"],
  ["brötchen", "broetchen", "semmel", "weggli", "roll"],
  ["hackfleisch", "faschiertes", "minced", "ground meat"],
  ["eis", "glace", "ice cream"],
  ["feldsalat", "vogerlsalat", "nüsslisalat", "lamb's lettuce"],
  ["mais", "corn", "maize"],
  ["pilze", "schwammerl", "champignon", "mushroom"],
  ["ei", "eier", "egg", "eggs"],
  ["reis", "rice"],
  ["hafer", "haferflocken", "oat", "oats", "oat flakes"],
  ["milch", "milk"],
  ["erdnussbutter", "erdnussmus", "peanut butter"],
  ["banane", "banana"],
  ["käse", "kaese", "cheese"],
  ["joghurt", "jogurt", "yogurt", "yoghurt"],
  ["lachs", "salmon"],
  ["thunfisch", "tuna"],
  ["brot", "bread"],
  ["nudeln", "pasta", "teigwaren"],
  ["apfel", "äpfel", "apple"],
];

const INDEX = new Map<string, string[]>();
for (const group of GROUPS) for (const term of group) INDEX.set(term, group);

/** Alternatives for one lower-cased query word (always includes the word itself). */
export function expandWord(word: string): string[] {
  const w = word.toLowerCase();
  const group = INDEX.get(w);
  return group ? Array.from(new Set([w, ...group])) : [w];
}

/** Splits a query into words (max 5) and expands each one. */
export function expandQuery(query: string): string[][] {
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5)
    .map(expandWord);
}
