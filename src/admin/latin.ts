/** Ćirilica → latinica (sajt se prikazuje latinicom, a deo sadržaja sa starog sajta je ćirilicom) */
const MAP: Record<string, string> = {
  А: 'A', Б: 'B', В: 'V', Г: 'G', Д: 'D', Ђ: 'Đ', Е: 'E', Ж: 'Ž', З: 'Z', И: 'I', Ј: 'J', К: 'K', Л: 'L', Љ: 'Lj', М: 'M', Н: 'N', Њ: 'Nj',
  О: 'O', П: 'P', Р: 'R', С: 'S', Т: 'T', Ћ: 'Ć', У: 'U', Ф: 'F', Х: 'H', Ц: 'C', Ч: 'Č', Џ: 'Dž', Ш: 'Š',
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'đ', е: 'e', ж: 'ž', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj',
  о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'ć', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'č', џ: 'dž', ш: 'š',
}

export const toLatin = (s: string): string =>
  // velika slova koja daju dva znaka (Љ, Њ, Џ) u reči pisanoj velikim slovima ostaju velika: „ЉУБИЦА" → „LJUBICA"
  s.replace(/[ЉЊЏ](?=[А-ЯЂЈЉЊЋЏ])/g, (c) => MAP[c].toUpperCase()).replace(/[Ѐ-ӿ]/g, (c) => MAP[c] ?? c)
