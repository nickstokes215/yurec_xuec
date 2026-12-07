/**
 * Шапка. Локальный мозг Юрца в браузере. Текст мозга берётся сырьём из public/game/yurec-brain.js и исполняется в песочнице Function, не в глобальном window страницы.
 * Ключа нет. Ответы не пишутся здесь — журнал в yurec-chat-store. Если файл мозга не отдаст YurecBrain, бросает ошибку и чат не встанет.
 * Зовут yurec-chat и хранилище переписки. Перепутать режим yurec и sms — другой тон и другая обрезка.
 */

import brainSource from "../../public/game/yurec-brain.js?raw";
/**
 * «yurec» голосом или «sms» короткой перепиской. Режим не ключ, его держит экран. Чужой учёт с этим не смешивать.
 */

export type ChatMode = "yurec" | "sms";
/**
 * calm, drunk или psycho. Считает detectMood по истории. От настроения зависит обрезка и локальная реплика. Чужой учёт с этим не смешивать.
 */
export type YurecMood = "calm" | "drunk" | "psycho";
/**
 * role user или yurec и text. В журнал кладётся тот же вид. Чужой role при записи отфильтрует уже store.
 */

export type ChatMsg = {
  role: "user" | "yurec";
  text: string;
};

type Brain = {
  detectMood: (messages: ChatMsg[]) => YurecMood;
  trimYurec: (text: string, mode: ChatMode) => string;
  localYurecReply: (mode: ChatMode, userText: string, history?: ChatMsg[]) => string;
  welcomeLine: (mode: ChatMode) => string;
};

let cached: Brain | null = null;

function brain(): Brain {
  if (cached) return cached;
  const sandbox: { YurecBrain?: Brain } = {};
  const run = new Function("window", `${brainSource}\nreturn window.YurecBrain;`) as (
    window: { YurecBrain?: Brain },
  ) => Brain;
  cached = run(sandbox);
  if (!cached) throw new Error("Юрец AI не поднялся");
  return cached;
}
/**
 * Настроение по последним репликам. Само в ключ не пишет. Чужой учёт с этим не смешивать.
 */

export function detectMood(messages: ChatMsg[]): YurecMood {
  return brain().detectMood(messages);
}
/**
 * Обрезает ответ под режим. Слишком длинный sms или монолог сюда не должны уезжать на экран. Чужой учёт с этим не смешивать.
 */

export function trimYurec(text: string, mode: ChatMode): string {
  return brain().trimYurec(text, mode);
}
/**
 * Ответ без сети, из файла мозга. История нужна, чтобы не повторяться. Это не серверный askYurec. Чужой учёт с этим не смешивать.
 */

export function localYurecReply(mode: ChatMode, userText: string, history: ChatMsg[] = []): string {
  return brain().localYurecReply(mode, userText, history);
}
/**
 * Первая фраза пустого чата. Зависит от режима. В журнал её кладёт экран, не эта функция.
 */

export function welcomeLine(mode: ChatMode): string {
  return brain().welcomeLine(mode);
}
