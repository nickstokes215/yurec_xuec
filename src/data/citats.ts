/**
 * Шапка. Цитаты дня и раздела. Массив из citats.json. «Цитата дня» на самом деле одна на вкладку: первый вызов citatOfDay выбирает случайную не ту, что в «yurec-citat-last», и держит её в памяти модуля.
 * Ключ «yurec-citat-last» — id прошлой, чтобы не повторять сразу. Это не «yurec-postcard» и не счётчик прослушек «quotes» в мете зашкваров.
 * Зовут раздел цитат и открытка (текст дня). Перепутать id цитаты с slug рассказа — ссылка «откуда ор» откроет не ту серию.
 */

import citatsJson from "./citats.json";
/**
 * id, text, speaker, speakerId, slug источника. speakerId кормит лицо открытки. Чужой учёт с этим не смешивать.
 */

export type Citat = {
  id: string;
  text: string;
  speaker: string;
  speakerId: string;
  slug: string;
};
/**
 * Все цитаты. Пустой массив уронит citatOfDay на обращении к элементу — json не должен приезжать пустым. Чужой учёт с этим не смешивать.
 */

export const CITATS: Citat[] = citatsJson as Citat[];
/**
 * Обложка раздела. Версия в query зашита строкой, не из changelog автоматически в этом файле. Чужой учёт с этим не смешивать.
 */
export const CITATS_COVER = "/covers/citats.jpg?v=1.53.8";
/**
 * Текст шапки раздела. Не сама цитата дня. Чужой учёт с этим не смешивать.
 */
export const CITATS_PITCH =
  "Триста три зашкварные фразы двора. Ранние серии, поздние, песни. Нажми цитату — откроется рассказ, откуда ор.";

let sessionCitat: Citat | null = null;
/**
 * Один раз за жизнь модуля выбирает цитату и пишет её id в «yurec-citat-last». Повторный вызов отдаёт ту же, аргумент времени сейчас не используется. Новая вкладка выберет заново.
 */

export function citatOfDay(_now = Date.now()): Citat {
  if (sessionCitat) return sessionCitat;
  let last = "";
  try {
    last = localStorage.getItem("yurec-citat-last") || "";
  } catch {
    last = "";
  }
  const pool = CITATS.filter((c) => c.id !== last);
  const src = pool.length ? pool : CITATS;
  sessionCitat = src[Math.floor(Math.random() * src.length)]!;
  try {
    localStorage.setItem("yurec-citat-last", sessionCitat.id);
  } catch {
    /* ignore */
  }
  return sessionCitat;
}
