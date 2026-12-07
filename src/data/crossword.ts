/**
 * Шапка. Сетки киоска из crossword.json. Прогресс игрока здесь не лежит.
 * Заполненные буквы — ключ fillStoreKey: «yurec-cw:v2:» + id + «:fill». Секретное слово — secretStoreKey: «yurec-cw:» + id + «:secret» (без v2).
 * Старые «yurec-cw:id» и «yurec-crossword:*» чистит reset в use-game. Перепутать v2 и старый префикс — сетка откроется пустой, хотя буквы лежат рядом.
 * Концовки сетки живут в «yurec-game-endings:id», не в этих ключах. id «crossword» — первая сетка, дальше crossword-N. Чужой учёт с этим не смешивать.
 */

import data from "./crossword.json";
/**
 * Координата золотой клетки: ряд и столбец. Из неё собирается секрет.
 */

export type CrosswordKey = { r: number; c: number };
/**
 * Слово: номер, направление, старт, ответ, определение. Ответ в json — не показывать его в подписи до победы. Чужой учёт с этим не смешивать.
 */

export type CrosswordWord = {
  n: number;
  dir: "across" | "down";
  r: number;
  c: number;
  answer: string;
  clue: string;
};
/**
 * Вся сетка, включая secret и тексты победы. getCrossword ищет по id. Чужой учёт с этим не смешивать.
 */

export type CrosswordData = {
  id: string;
  shortTitle: string;
  title: string;
  kicker: string;
  cover: string;
  pitch: string;
  rows: number;
  cols: number;
  secret: string;
  endId: string;
  secretHint: string;
  winText: string;
  submitLabel: string;
  keys: CrosswordKey[];
  words: CrosswordWord[];
};
/**
 * Все сетки по порядку. Зашквар киоска ждёт каждую. Дырка в json — дырка в списке.
 */

export const CROSSWORDS = data as CrosswordData[];
/**
 * Сетка по id или undefined. Чужой id — пустой экран, не первая сетка. Чужой учёт с этим не смешивать.
 */

export function getCrossword(id: string) {
  return CROSSWORDS.find((c) => c.id === id);
}
/**
 * Клетка для рисования: буква, номер, золотая ли. null в сетке — дырка. Чужой учёт с этим не смешивать.
 */

export type GridCell = {
  ch: string;
  n?: number;
  key: boolean;
};
/**
 * Попадает ли клетка в секрет. Ошибка координат — золото не подсветится и слово не соберётся.
 */

export function isKeyCell(data: CrosswordData, r: number, c: number) {
  return data.keys.some((k) => k.r === r && k.c === c);
}
/**
 * Собирает двумерную сетку из слов. Пересечения делят букву. Расхождение ответов на пересечении — на экране останется последняя буква. Чужой учёт с этим не смешивать.
 */

export function buildCrosswordGrid(data: CrosswordData) {
  const g: (GridCell | null)[][] = Array.from({ length: data.rows }, () =>
    Array.from({ length: data.cols }, () => null),
  );
  for (const w of data.words) {
    for (let i = 0; i < w.answer.length; i++) {
      const r = w.dir === "down" ? w.r + i : w.r;
      const c = w.dir === "across" ? w.c + i : w.c;
      const prev = g[r][c];
      g[r][c] = {
        ch: w.answer[i],
        n: i === 0 ? w.n : prev?.n,
        key: isKeyCell(data, r, c),
      };
    }
  }
  return g;
}
/**
 * Строка «ряд,столбец» для объекта заполнения. Формат должен совпасть с тем, что уже лежит в fill-ключе. Чужой учёт с этим не смешивать.
 */

export function cellKey(r: number, c: number) {
  return `${r},${c}`;
}
/**
 * Полный ключ букв v2. id сетки внутри. Не путать с secretStoreKey и с таймером «yurec-cw-t:». Чужой учёт с этим не смешивать.
 */

export function fillStoreKey(id: string) {
  return `yurec-cw:v2:${id}:fill`;
}
/**
 * Ключ введённого золотого слова. Префикс без v2. Туда нельзя класть всю сетку букв.
 */

export function secretStoreKey(id: string) {
  return `yurec-cw:${id}:secret`;
}
