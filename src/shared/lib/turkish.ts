/**
 * Türkçe duyarlı, büyük-küçük harf ve aksan farkı gözetmeyen karşılaştırma biçimi:
 * "ÇAMLI", "çamlı" ve "camli" aynı aramaya düşer.
 */
export function foldForSearch(text: string): string {
  return text
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ı", "i")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const PLACE_WORDS: ReadonlySet<string> = new Set(["koy", "koyu", "mahalle", "mahallesi", "mah"]);

/** Aranan metnin kelimeleri; yerin türünü söyleyenler ("köyü", "mahallesi") atlanır. */
export function searchWords(query: string): string[] {
  const words = foldForSearch(query).split(" ").filter(Boolean);
  const names = words.filter((word) => !PLACE_WORDS.has(word));
  return names.length > 0 ? names : words;
}

const collator = new Intl.Collator("tr");

export function byName(a: { readonly name: string }, b: { readonly name: string }): number {
  return collator.compare(a.name, b.name);
}
