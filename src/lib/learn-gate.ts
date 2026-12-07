/**
 * Шапка. Это не коды разработчика и не secret-gate. Здесь только «урок уже видели» и «урок больше не показывать».
 * Ключи собираются строкой: «yurec-learn-done-» + id и «yurec-learn-off-» + id. Значение «1» или для выключения урока «0».
 * Старые флаги, если нового done ещё нет: ark → «yurec-ark-lesson», av → «yurec-av-lesson», svoya → «yurec-svoya-lesson», yt → «yurec-yt-seen-tut». Их читает и зашквар, поэтому стирать «наследие» нельзя.
 * Событие «yurec-learn» будит карточки. localStorage чужой игры сюда класть нельзя: learnOff без done сразу выходит, и тумблер «не показывать» не запомнится.
 * Зовут learn-card и «Юрца игра». Перепутать id урока (ark / av / svoya / yt / sto) — зачёт урока уедет в чужой зашквар.
 */

const DONE = "yurec-learn-done-";
const OFF = "yurec-learn-off-";

function legacyDone(id: string): boolean {
  try {
    if (id === "ark") return localStorage.getItem("yurec-ark-lesson") === "1";
    if (id === "av") return localStorage.getItem("yurec-av-lesson") === "1";
    if (id === "svoya") return localStorage.getItem("yurec-svoya-lesson") === "1";
    if (id === "yt") return localStorage.getItem("yurec-yt-seen-tut") === "1";
  } catch {
    return false;
  }
  return false;
}
/**
 * Урок пройден: новый ключ done либо старый флаг наследия. Наследие не пишет новый ключ само — только чтение. Чужой учёт с этим не смешивать.
 */

export function learnDone(id: string): boolean {
  try {
    if (localStorage.getItem(DONE + id) === "1") return true;
  } catch {
    /* память закрыта */
  }
  return legacyDone(id);
}
/**
 * Урок спрятан. Сначала обязан быть done, иначе всегда false, даже если off-ключ уже «1». Чужой учёт с этим не смешивать.
 */

export function learnOff(id: string): boolean {
  if (!learnDone(id)) return false;
  try {
    return localStorage.getItem(OFF + id) === "1";
  } catch {
    return false;
  }
}
/**
 * Пишет done=«1» и шлёт «yurec-learn». Старый ключ наследия не дублирует. Повтор безопасен.
 */

export function learnMark(id: string) {
  try {
    localStorage.setItem(DONE + id, "1");
  } catch {
    /* память закрыта */
  }
  pingLearn();
}
/**
 * Пишет off «1» или «0», но только после done. Иначе молча выходит и событие не шлёт. Не путать с learnMark.
 */

export function learnSetOff(id: string, off: boolean) {
  if (!learnDone(id)) return;
  try {
    localStorage.setItem(OFF + id, off ? "1" : "0");
  } catch {
    /* память закрыта */
  }
  pingLearn();
}

function pingLearn() {
  try {
    window.dispatchEvent(new Event("yurec-learn"));
  } catch {
    /* нет окна */
  }
}
