/**
 * Шапка. Нарезки голосов из quotes.json. Имя файла «Кто - название.mp3» режется по « - ».
 * Своего ключа нет. Прослушка для зашквара идёт через noteQuotePlay, не через этот модуль. Порядок крутилки — shuffleQuoteOrder в памяти плеера.
 * Перепутать src и file — плеер пойдёт по битому пути, а подпись останется верной.
 */

import quotesJson from "./quotes.json";
/**
 * file, src, speaker, title. speaker берётся из имени файла, не из отдельного поля json.
 */

export type QuoteClip = {
  file: string;
  src: string;
  speaker: string;
  title: string;
};

/** Автор — всё до « - » в имени файла. После тире — название нарезки. */
function parseQuoteFile(file: string) {
  const base = file.replace(/\.mp3$/i, "");
  const dash = base.indexOf(" - ");
  if (dash === -1) return { speaker: base.trim(), title: "" };
  return {
    speaker: base.slice(0, dash).trim(),
    title: base.slice(dash + 3).trim(),
  };
}
/**
 * Все нарезки уже разобранные. Пустой title, если в имени не было тире. Чужой учёт с этим не смешивать.
 */

export const QUOTES: QuoteClip[] = (quotesJson as { file: string; src: string }[]).map((q) => ({
  file: q.file,
  src: q.src,
  ...parseQuoteFile(q.file),
}));
/**
 * Перемешивает индексы. avoidFirst не даёт той же первой, что только что играла. В ключ не пишет.
 */

export function shuffleQuoteOrder(count: number, avoidFirst?: number) {
  const ids = Array.from({ length: count }, (_, i) => i);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = ids[i];
    ids[i] = ids[j];
    ids[j] = tmp;
  }
  if (avoidFirst != null && ids.length > 1 && ids[0] === avoidFirst) {
    const tmp = ids[0];
    ids[0] = ids[1];
    ids[1] = tmp;
  }
  return ids;
}
/**
 * Секунды в подпись времени плеера. Отрицательное не ожидается. Чужой учёт с этим не смешивать.
 */

export function formatQuoteTime(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m + ":" + String(r).padStart(2, "0");
}
