/**
 * Шапка. Учёт «Юрца игры», без расклада клеток. Расклад лежит отдельно в «yurec-svoya-run» (его пишет svoya-store).
 * Здесь: зал «yurec-svoya-hall» (не больше HALL_CAP записей), число партий «yurec-svoya-plays», перья «yurec-svoya-feathers», использованные вопросы «yurec-svoya-used».
 * Ключи ещё экспортируются внизу файла — svoya-store пишет ими же. Переименовать одну сторону — партия, зал и перья разъедутся, зашквары «perya», «porog», «magistr» ослепнут.
 * emitSvoya шлёт «yurec-svoya» и «yurec-progress». Перья после записи ещё дергают evaluateAchievements.
 * Зовут svoya-store, паспорт, зашквары (bestScore, playsCount, readFeathers) и двор (счётчик партий читает напрямую).
 */

const RUN_KEY = "yurec-svoya-run";
const USED_KEY = "yurec-svoya-used";
const HALL_KEY = "yurec-svoya-hall";
const PLAYS_KEY = "yurec-svoya-plays";
const FEATHER_KEY = "yurec-svoya-feathers";
const HALL_CAP = 10;
const PRIZE_IDS = ["yurec", "gosha", "tolik", "shotman", "nlo", "sveta", "zina", "lysy", "tsar", "batya"] as const;
/**
 * Десять id перьев, тот же набор, что PRIZE_IDS. Чужой id rememberFeather отвергнет. Чужой учёт с этим не смешивать.
 */
export type SvoyaPrizeId = (typeof PRIZE_IDS)[number];
/**
 * Строка зала: имя, очки, время at. Сортировка: очки по убыванию, время по возрастанию. Чужой учёт с этим не смешивать.
 */

export type SvoyaHall = { name: string; score: number; at: number };
/**
 * Два события окна. Подписчики партии и лента прогресса. В ключ не пишет. Чужой учёт с этим не смешивать.
 */

export function emitSvoya() {
  try {
    window.dispatchEvent(new Event("yurec-svoya"));
    window.dispatchEvent(new Event("yurec-progress"));
  } catch {
    /* ignore */
  }
}
/**
 * Общий разбор JSON по любому ключу с запасным значением. Битый JSON не бросает, отдаёт fallback. Не путать ключи, которые в него передают.
 */

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
/**
 * Топ зала, уже срезанный до HALL_CAP. Мусорные элементы выкидывает. Чужой учёт с этим не смешивать.
 */

export function readHall(): SvoyaHall[] {
  const list = readJson<unknown>(HALL_KEY, []);
  if (!Array.isArray(list)) return [];
  return list
    .filter((x): x is SvoyaHall => !!x && typeof x === "object" && typeof (x as SvoyaHall).score === "number")
    .sort((a, b) => b.score - a.score || a.at - b.at)
    .slice(0, HALL_CAP);
}
/**
 * Какие перья из десятки уже лежат в «yurec-svoya-feathers», в порядке PRIZE_IDS, не в порядке записи. Чужой учёт с этим не смешивать.
 */

export function readFeathers(): SvoyaPrizeId[] {
  const list = readJson<unknown>(FEATHER_KEY, []);
  if (!Array.isArray(list)) return [];
  return PRIZE_IDS.filter((id) => list.includes(id));
}
/**
 * Все десять перьев на месте. От этого снаружи зависит подпись кота и аукциона. Само поле мастера в ключ не пишет. Чужой учёт с этим не смешивать.
 */

export function isMaster(): boolean {
  return readFeathers().length >= PRIZE_IDS.length;
}
/**
 * Добавляет перо, если id из десятки и его ещё не было. Потом emit и пересчёт зашкваров. Повтор не дублирует строку.
 */

export function rememberFeather(id: string) {
  if (!PRIZE_IDS.includes(id as SvoyaPrizeId)) return;
  const cur = readFeathers();
  if (cur.includes(id as SvoyaPrizeId)) return;
  try {
    localStorage.setItem(FEATHER_KEY, JSON.stringify(cur.concat(id as SvoyaPrizeId)));
  } catch {
    /* ignore */
  }
  emitSvoya();
  import("@/lib/use-achievements")
    .then((m) => m.evaluateAchievements())
    .catch(() => {});
}
/**
 * Очки верхней строки зала или 0. Зашквары «porog» и «magistr» смотрят это, не текущий run. Чужой учёт с этим не смешивать.
 */

export function bestScore(): number {
  return readHall()[0]?.score ?? 0;
}
/**
 * Число из «yurec-svoya-plays». Его увеличивает bumpPlays в svoya-store, не эта функция. Зашквар «pyatpartiy» и «svoya» считают отсюда. Чужой учёт с этим не смешивать.
 */

export function playsCount(): number {
  try {
    return Number(localStorage.getItem(PLAYS_KEY) || "0") || 0;
  } catch {
    return 0;
  }
}
/**
 * Кладёт все десять id сразу. Чит или отладка. Зашквары пересчитаются. Зал и партию не трогает.
 */

export function unlockAllFeathers() {
  try {
    localStorage.setItem(FEATHER_KEY, JSON.stringify(PRIZE_IDS.slice()));
  } catch {
    /* ignore */
  }
  emitSvoya();
  import("@/lib/use-achievements")
    .then((m) => m.evaluateAchievements())
    .catch(() => {});
}
/**
 * Снимает run, used, hall, plays и перья. Пять ключей. Чужие игры (av, ark, квест) не стирает. После этого emit. Чужой учёт с этим не смешивать.
 */

export function wipeSvoya() {
  try {
    localStorage.removeItem(RUN_KEY);
    localStorage.removeItem(USED_KEY);
    localStorage.removeItem(HALL_KEY);
    localStorage.removeItem(PLAYS_KEY);
    localStorage.removeItem(FEATHER_KEY);
  } catch {
    /* ignore */
  }
  emitSvoya();
}
/**
 * Те же строки ключей, чтобы svoya-store не заводил второй набор имён. Менять значение здесь — ломать оба файла.
 */

export { RUN_KEY, USED_KEY, HALL_KEY, PLAYS_KEY, FEATHER_KEY, HALL_CAP };
