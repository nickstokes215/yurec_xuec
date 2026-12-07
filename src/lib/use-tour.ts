/**
 * Шапка. Экскурсия по двору. Ключ «yurec-tour». Версия тура сейчас «2»: tourSeen истинен только на «2».
 * Старое «1» всё ещё считается «тур уже показывали, но надо доиграть автоматом» — shouldAutoTour это отличает. Крик двора пускает и «1», и «2».
 * Пустой ключ у нового игрока: автотур, если нет следов жизни (last, полка, победы, лицензия). Иначе человека не учат заново.
 * Зовут оболочку. Перепутать «1» и «2» — тур либо заорёт каждый заход, либо никогда.
 */

const KEY = "yurec-tour";
const TOUR_VER = "2";
const listeners = new Set<() => void>();

function emit() {
  for (const fn of listeners) fn();
}
/**
 * Ключ равен текущей версии «2». Ошибка чтения считается «уже видели», чтобы не зациклить тур без хранилища. Чужой учёт с этим не смешивать.
 */

export function tourSeen(): boolean {
  try {
    return localStorage.getItem(KEY) === TOUR_VER;
  } catch {
    return true;
  }
}
/**
 * Пишет «2». Старую единицу затирает. Снимает необходимость автотура. Чужой учёт с этим не смешивать.
 */

export function markTourSeen() {
  try {
    localStorage.setItem(KEY, TOUR_VER);
  } catch {
    /* ignore */
  }
  emit();
}
/**
 * Нужно ли открыть тур самому. Уже «2» — нет. «1» — да. Иначе да только на пустом дворе. Чужой учёт с этим не смешивать.
 */

export function shouldAutoTour(): boolean {
  if (tourSeen()) return false;
  try {
    if (localStorage.getItem(KEY) === "1") return true;
    const last = localStorage.getItem("yurec-last");
    if (last) return false;
    const read = JSON.parse(localStorage.getItem("yurec-read") || "[]") as unknown;
    if (Array.isArray(read) && read.length) return false;
    const av = localStorage.getItem("yurec-av-wins");
    if (av && av !== "{}") return false;
    const license = localStorage.getItem("yurec-license");
    if (license === "1") return false;
  } catch {
    return false;
  }
  return true;
}
/**
 * Событие окна «yurec-tour-open». Ключ само не пишет — отметку ставит экран, когда тур досмотрели. Подписчик — компонент тура. Чужой учёт с этим не смешивать.
 */

export function startTour() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  emit();
  try {
    window.dispatchEvent(new Event("yurec-tour-start"));
  } catch {
    /* ignore */
  }
}
/**
 * Хук tourSeen. Серверный снимок true, чтобы пререндер не мигал туром. Чужой учёт с этим не смешивать.
 */

export function useTourSeen() {
  return tourSeen();
}
