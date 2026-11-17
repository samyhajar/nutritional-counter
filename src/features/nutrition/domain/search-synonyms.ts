/**
 * Query expansion for the generic-food search. The Swiss table uses Swiss
 * German names ("Poulet", "Rahm"); the owner searches in Austrian or German
 * terms, or in English. Each word is expanded to a set of alternatives that
 * must match in any of the name fields.
 */
const GROUPS: string[][] = [
  ["huhn", "hähnchen", "haehnchen", "hendl", "poulet", "chicken", "دجاج", "دجاجة", "فراخ"],
  ["rind", "rindfleisch", "beef", "بقر", "بقري", "لحم"],
  ["schwein", "schweinefleisch", "pork", "خنزير"],
  ["sahne", "obers", "schlagobers", "rahm", "cream", "قشطة", "كريمة"],
  ["quark", "topfen", "لبنة"],
  ["kartoffel", "kartoffeln", "erdäpfel", "erdaepfel", "potato", "potatoes", "بطاطا", "بطاطس"],
  ["tomate", "tomaten", "paradeiser", "tomato", "طماطم", "بندورة"],
  ["aprikose", "marille", "marillen", "apricot", "مشمش"],
  ["paprika", "peperoni", "pepper", "فلفل"],
  ["zucchini", "zucchetti", "courgette", "كوسا"],
  ["brötchen", "broetchen", "semmel", "weggli", "roll"],
  ["hackfleisch", "faschiertes", "minced", "ground meat", "مفروم"],
  ["eis", "glace", "ice cream", "بوظة", "آيس"],
  ["feldsalat", "vogerlsalat", "nüsslisalat", "lamb's lettuce"],
  ["mais", "corn", "maize", "ذرة"],
  ["pilze", "schwammerl", "champignon", "mushroom", "فطر"],
  ["ei", "eier", "egg", "eggs", "بيض", "بيضة"],
  ["reis", "rice", "أرز", "رز", "ارز"],
  ["hafer", "haferflocken", "oat", "oats", "oat flakes", "شوفان"],
  ["milch", "milk", "حليب", "لبن"],
  ["erdnussbutter", "erdnussmus", "peanut butter"],
  ["erdnuss", "erdnüsse", "peanut", "peanuts", "فول سوداني", "سوداني"],
  ["butter", "زبدة", "زبده"],
  ["banane", "banana", "موز", "موزة"],
  ["käse", "kaese", "cheese", "جبن", "جبنة"],
  ["joghurt", "jogurt", "yogurt", "yoghurt", "زبادي", "روب"],
  ["lachs", "salmon", "سلمون"],
  ["thunfisch", "tuna", "تونة", "تونا"],
  ["brot", "bread", "خبز"],
  ["nudeln", "pasta", "teigwaren", "معكرونة", "مكرونة", "باستا"],
  ["apfel", "äpfel", "apple", "تفاح", "تفاحة"],
  ["fisch", "fish", "سمك"],
  ["lamm", "lamb", "خروف", "ضأن", "غنم"],
  ["orange", "orangen", "برتقال"],
  ["datteln", "dattel", "date", "dates", "تمر", "تمور"],
  ["honig", "honey", "عسل"],
  ["zucker", "sugar", "سكر"],
  ["salat", "salad", "lettuce", "سلطة", "خس"],
  ["gurke", "cucumber", "خيار"],
  ["zwiebel", "onion", "بصل"],
  ["knoblauch", "garlic", "ثوم"],
  ["linsen", "lentils", "عدس"],
  ["kichererbsen", "chickpeas", "حمص"],
  ["bohnen", "beans", "فاصوليا", "فول"],
  ["nüsse", "nuts", "مكسرات"],
  ["mandeln", "almonds", "لوز"],
  ["walnuss", "walnuts", "جوز"],
  ["olivenöl", "olive oil", "زيت"],
  ["wasser", "water", "ماء"],
  ["kaffee", "coffee", "قهوة"],
  ["tee", "tea", "شاي"],
  ["saft", "juice", "عصير"],
  ["schokolade", "chocolate", "شوكولاتة", "شوكولا"],
  ["avocado", "أفوكادو"],
  ["spinat", "spinach", "سبانخ"],
  ["karotte", "karotten", "carrot", "جزر"],
  ["erdbeere", "erdbeeren", "strawberry", "فراولة"],
  ["trauben", "grapes", "عنب"],
  ["wassermelone", "watermelon", "بطيخ"],
  ["mango", "مانجو", "مانغا"],
  ["pute", "truthahn", "turkey", "حبش", "ديك رومي"],
  ["garnelen", "shrimp", "prawns", "جمبري", "روبيان"],
];

/** Arabic: drop the definite article so "الدجاج" finds "دجاج". */
function stripArticle(word: string): string {
  return word.length > 3 && word.startsWith("ال") ? word.slice(2) : word;
}

const INDEX = new Map<string, string[]>();
for (const group of GROUPS) for (const term of group) INDEX.set(term, group);

/** Alternatives for one lower-cased query word (always includes the word itself). */
export function expandWord(word: string): string[] {
  const w = word.toLowerCase();
  const bare = stripArticle(w);
  const group = INDEX.get(w) ?? INDEX.get(bare);
  return group ? Array.from(new Set([w, bare, ...group])) : Array.from(new Set([w, bare]));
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
