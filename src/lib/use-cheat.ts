/**
 * Шапка. Окно читов. Сверка слов — match* из secret-gate. Подсказка CHEAT_BOOK уже лежит в коде ниже, в комментарии слова второй раз не повторяю.
 * unlockAllPlay пишет флаги «yurec-av-all», «yurec-av-batya», «yurec-av-sveta», «yurec-av-kostya», «yurec-ark-all» и открывает все концовки уровней. Это не список медалей.
 * Ворон включает setAchPeek до перезахода и честные медали не трогает. Шутка шлёт «yurec-raven» и больше ничего.
 * Зовут админку настроек. Перепутать слот — откроется лицензия вместо уровней или наоборот.
 */

import { LEVELS } from "@/data/game";
import { matchCheat, matchDev, matchJoke, matchPaid, matchRaven } from "@/lib/secret-gate";
import { setAchPeek } from "@/lib/use-achievements";
import { unlockAllEndings } from "@/lib/use-game";
import { unlockPaid } from "@/lib/use-paid";
import { unlockDeveloper } from "@/lib/use-settings";
/**
 * joke, raven, hack, paid, dev — что ответил applyAdminCheat. Текст для человека лежит в CHEAT_MSG. Чужой учёт с этим не смешивать.
 */

export type CheatKind = "joke" | "raven" | "hack" | "paid" | "dev";
/**
 * Флаги полного прохождения помойкобола и алконоида плюс все концовки LEVELS. Зашквары потом пересчитает вызывающий, сама функция evaluate не зовёт.
 */

export function unlockAllPlay() {
  try {
    localStorage.setItem("yurec-av-all", "1");
    localStorage.setItem("yurec-av-batya", "1");
    localStorage.setItem("yurec-av-sveta", "1");
    localStorage.setItem("yurec-av-kostya", "1");
    localStorage.setItem("yurec-ark-all", "1");
  } catch {
    /* ignore */
  }
  for (const lvl of LEVELS) {
    unlockAllEndings(
      lvl.id,
      (lvl.endings || []).map((e) => e.id),
    );
  }
}
/**
 * Только событие «yurec-raven». Ключей нет. Не путать с setAchPeek. Чужой учёт с этим не смешивать.
 */

export function fireRavenJoke() {
  try {
    window.dispatchEvent(new Event("yurec-raven"));
  } catch {
    /* ignore */
  }
}
/**
 * Порядок проверки жёсткий: шутка, ворон, уровни, разработчик, лицензия. Первое совпадение выигрывает. false — ни один слот не подошёл, хранилище не тронуто.
 */

export function applyAdminCheat(raw: string): CheatKind | false {
  if (matchJoke(raw)) {
    fireRavenJoke();
    return "joke";
  }
  if (matchRaven(raw)) {
    setAchPeek(true);
    return "raven";
  }
  if (matchCheat(raw)) {
    unlockAllPlay();
    try {
      window.dispatchEvent(new Event("yurec-matrix"));
    } catch {
      /* нет окна */
    }
    return "hack";
  }
  if (matchDev(raw)) {
    unlockDeveloper(raw);
    return "dev";
  }
  if (matchPaid(raw)) {
    unlockPaid(raw);
    return "paid";
  }
  return false;
}
/**
 * Фразы после удачного кода. Ключи объекта — CheatKind. Чужой ключ даст пустую подпись. Чужой учёт с этим не смешивать.
 */

export const CHEAT_MSG: Record<CheatKind, string> = {
  joke: "Гоша каркнул. И всё. Двор ржёт.",
  raven: "Все зашквары открыты до перезахода. Честные медали на месте. Жми ОК — откроются зашквары.",
  hack: "Уровни открыты. Даже бабка вышла из бака.",
  paid: "Лицензия стоит. Двор твой.",
  dev: "Режим разработчика. Студия и чат открываются без спроса.",
};

/**
 * Памятка для кнопки «Коды доступа». Слова уже видны здесь в коде, комментарий их не дублирует. Это не запись в localStorage. Чужой учёт с этим не смешивать.
 */
/** Слова, которые принимает окно читов. Для кнопки «Коды доступа», если слова забудутся. */
export const CHEAT_BOOK: { code: string; what: string }[] = [
  { code: "хакер", what: "Открывает уровни игр." },
  { code: "легенда", what: "Включает лицензию." },
  { code: "император", what: "Режим разработчика." },
  { code: "ворон", what: "Все зашквары до перезахода. Честные медали не трогает." },
  { code: "РЕВЭЛ", what: "Шутка. Ворон на весь экран и запись «Гоша — РЕВЭЛ». Больше ничего." },
];
