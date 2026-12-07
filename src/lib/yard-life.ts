/**
 * Шапка. Живой двор: утро по календарю, крик при заходе и стена подъезда.
 * Стена — «yurec-wall», массив {id, text, at}, не больше 40. Крик помнит последний id в «yurec-shout-last» и «уже показали в этой вкладке» в sessionStorage «yurec-shout-seen».
 * isYardHoliday читает только дату: 1 января, 23 февраля и весь июль. Зашквар «sezon» зовёт именно её. Своего ключа у праздника нет — флаг сезона пишет уже use-achievements.
 * takeShout молчит, пока тур «yurec-tour» не «1» и не «2», и молчит второй раз за вкладку. Тексты крика собираются из чужих ключей (полка, победы, концовки, лицензия, стена, «yurec-last», «yurec-svoya-plays»).
 * Зовут главная (утро и открытка реэкспортом), shout, стена, карта (WALK). Перепутать «yurec-wall» с зашкварами — надписи подъезда станут медалями или сотрутся.
 */

import { stories, getCharacter } from "@/data/catalog";
import { CROSSWORDS } from "@/data/crossword";
/**
 * Одна надпись: id (строка времени), text, at. Дольше 40 штук readWall молча режет. Чужой учёт с этим не смешивать.
 */

export type WallNote = { id: string; text: string; at: number };

const WALL_KEY = "yurec-wall";
const SHOUT_LAST = "yurec-shout-last";
const SHOUT_SEEN = "yurec-shout-seen";

const MONTHS = [
  "Январь. Батарея молчит, ор нет.",
  "Февраль. Двор серый, «Путинка» прозрачная.",
  "Март. Снег сдался, линолеум ещё нет.",
  "Апрель. Лужи стали характером.",
  "Май. Ёлка всё ещё в углу. Это уже стиль.",
  "Июнь. Комары и Гоша делят антенну.",
  "Июль. Жара. Бак пахнет сильнее легенды.",
  "Август. Асфальт липнет к тапку.",
  "Сентябрь. Киоск снова шуршит газетой.",
  "Октябрь. Темнеет рано, ор слышно дальше.",
  "Ноябрь. Шотман мокрый. Империя в носках.",
  "Декабрь. Снег на баке. Юрец говорит — это погоны.",
];

const WEEK = [
  "Воскресенье. Двор выходной, Юрец нет.",
  "Понедельник. Сосед уже стучит. Рано.",
  "Вторник. Обычное утро, необычный ор.",
  "Среда. Середина. Рюмка считает себя завтраком.",
  "Четверг. До выходных как до Искровского.",
  "Пятница. Киоск ставит кроссворд посвежее.",
  "Суббота. Помойка богаче, чем в будни.",
];
/**
 * true на 1 января, 23 февраля и любой день июля. Больше никуда в ключи не пишет. Путать с yardMorning нельзя: утро возвращает фразу и в обычный день. Чужой учёт с этим не смешивать.
 */

export function isYardHoliday(d = new Date()) {
  const m = d.getMonth();
  const day = d.getDate();
  if (m === 0 && day === 1) return true;
  if (m === 1 && day === 23) return true;
  if (m === 6) return true;
  return false;
}
/**
 * Фраза шапки. Праздник — особая строка, иначе месяц из MONTHS и день недели из WEEK. Дату не сохраняет. Чужой учёт с этим не смешивать.
 */

export function yardMorning(d = new Date()) {
  const m = d.getMonth();
  const day = d.getDate();
  if (m === 0 && day === 1) return "С Новым, Шотман. Ёлка подождёт. Рюмка — нет.";
  if (m === 1 && day === 23) return "Двадцать третье. Батя салютовал бы дробью. Юрец салютует «Путинкой».";
  if (m === 6) return "Июльская жара. Окно открыто, ор идёт на весь Невский район.";
  return MONTHS[m] + " " + WEEK[d.getDay()];
}

function endings(id: string) {
  try {
    if (id === "crossword" && !localStorage.getItem("yurec-game-endings:crossword")) {
      const old = localStorage.getItem("yurec-game-endings");
      if (old) return Array.isArray(JSON.parse(old)) && JSON.parse(old).length > 0;
    }
    const raw = JSON.parse(localStorage.getItem("yurec-game-endings:" + id) || "[]") as unknown;
    return Array.isArray(raw) && raw.length > 0;
  } catch {
    return false;
  }
}

function wins(key: string): Record<string, number> {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "{}") as unknown;
    return raw && typeof raw === "object" ? (raw as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function readList(key: string): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "[]") as unknown;
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function cwNo(id: string) {
  if (id === "crossword") return 1;
  const m = /^crossword-(\d+)$/.exec(id);
  return m ? Number(m[1]) : 0;
}

type Shout = { id: string; text: string };

function shoutPool(): Shout[] {
  const out: Shout[] = [];
  const read = new Set(readList("yurec-read"));
  const av = wins("yurec-av-wins");
  const ark = wins("yurec-ark-wins");
  const emptyCw = CROSSWORDS.filter((c) => !endings(c.id)).sort((a, b) => cwNo(a.id) - cwNo(b.id));
  if (emptyCw.length) {
    const c = emptyCw[0];
    out.push({ id: "cw-" + c.id, text: c.title + " до сих пор пустой." });
    if (emptyCw.length > 3) {
      out.push({ id: "cw-n", text: "В киоске пустых сеток: " + emptyCw.length + ". Карандаш стынет." });
    }
  } else if (CROSSWORDS.length) {
    out.push({ id: "cw-all", text: "Киоск закрыт. Все кроссворды уже орёт «готово»." });
  }
  if (!(Number(av.yasher) > 0)) out.push({ id: "yasher", text: "Бабку не отбил." });
  if (!(Number(av.batya) > 0)) out.push({ id: "batya", text: "Батя ещё с дробью. Купол не проверял." });
  if (!(Number(av.sveta) > 0)) out.push({ id: "sveta", text: "Светка в Максидоме. Поцелуй так и висит." });
  const arkAny = Object.keys(ark).some((k) => Number(ark[k]) > 0);
  if (!arkAny) out.push({ id: "ark", text: "Харя ещё не ракетка. Алконоид пылится." });
  const left = stories.filter((s) => !read.has(s.slug)).length;
  if (read.size === 0) out.push({ id: "read0", text: "Ни одной серии. Двор думает, ты почтальон." });
  else if (left > 0) out.push({ id: "readn", text: "Недочитано " + left + ". Полка уже орёт." });
  else out.push({ id: "readdone", text: "Сборник дочитан. Юрец не верит и орёт ещё раз." });
  try {
    const ach = JSON.parse(localStorage.getItem("yurec-achievements") || "{}") as Record<string, number>;
    const got = ach && typeof ach === "object" ? Object.keys(ach).length : 0;
    if (got < 50) out.push({ id: "ach", text: "Зашкваров " + got + ". Остальные сами не откроются." });
  } catch {
    /* ignore */
  }
  try {
    if (localStorage.getItem("yurec-license") !== "1" && localStorage.getItem("yurec-dev") !== "1") {
      out.push({ id: "vest", text: "Жилетка не куплена. Двор считает тебя гостем." });
    }
  } catch {
    /* ignore */
  }
  if (!readWall().length) {
    out.push({ id: "wall", text: "Стена в подъезде голая. Мел лежит. Пиши." });
  } else {
    out.push({ id: "wall-n", text: "На стене " + readWall().length + " надписей. Сосед уже читает." });
  }
  try {
    const last = JSON.parse(localStorage.getItem("yurec-last") || "null") as { slug?: string; percent?: number } | null;
    if (last && last.slug && Number(last.percent) > 3 && Number(last.percent) < 99) {
      const st = stories.find((s) => s.slug === last.slug);
      if (st) out.push({ id: "cont", text: "«" + st.title + "» брошен на " + Math.round(Number(last.percent)) + "%." });
    }
  } catch {
    /* ignore */
  }
  try {
    const plays = Number(localStorage.getItem("yurec-svoya-plays") || "0");
    if (!plays) out.push({ id: "svoya", text: "«Юрца игра» пылится. Темы сами не откроются." });
  } catch {
    /* ignore */
  }
  if (!out.length) out.push({ id: "ok", text: "Двор на месте. Ты тоже. Это уже прогресс." });
  return out;
}
/**
 * Один крик за сессию. Без пройденного или отложенного тура («yurec-tour» 1 или 2) вернёт null. Пишет последний id и SHOUT_SEEN. Текст зависит от прогресса, но прогресс не меняет.
 */

export function takeShout(): string | null {
  try {
    if (sessionStorage.getItem(SHOUT_SEEN) === "1") return null;
    const tour = localStorage.getItem("yurec-tour");
    if (tour !== "1" && tour !== "2") return null;
  } catch {
    return null;
  }
  const pool = shoutPool();
  let last = "";
  try {
    last = localStorage.getItem(SHOUT_LAST) || "";
  } catch {
    last = "";
  }
  const fresh = pool.filter((x) => x.id !== last);
  const pick = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length ? fresh.length : pool.length))]!;
  try {
    localStorage.setItem(SHOUT_LAST, pick.id);
    sessionStorage.setItem(SHOUT_SEEN, "1");
  } catch {
    /* ignore */
  }
  return pick.text;
}
/**
 * Читает «yurec-wall». Битый JSON — пустой массив. Чужая форма объекта отфильтровывается. Чужой учёт с этим не смешивать.
 */

export function readWall(): WallNote[] {
  try {
    const raw = JSON.parse(localStorage.getItem(WALL_KEY) || "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((x): x is WallNote => !!x && typeof x === "object" && typeof (x as WallNote).text === "string")
      .slice(0, 40);
  } catch {
    return [];
  }
}

function writeWall(list: WallNote[]) {
  try {
    localStorage.setItem(WALL_KEY, JSON.stringify(list.slice(0, 40)));
  } catch {
    /* ignore */
  }
}
/**
 * Текст схлопывается в одну строку, обрезка 120, пустое не пишется. Новая надпись сверху. Ключ тот же «yurec-wall». Чужой учёт с этим не смешивать.
 */

export function addWall(text: string) {
  const t = text.replace(/\s+/g, " ").trim().slice(0, 120);
  if (!t) return readWall();
  const next = [{ id: String(Date.now()), text: t, at: Date.now() }, ...readWall()].slice(0, 40);
  writeWall(next);
  return next;
}
/**
 * Снимает надпись по id. Не трогает «yurec-shout-last», даже если крик говорил про стену. Чужой учёт с этим не смешивать.
 */

export function removeWall(id: string) {
  const next = readWall().filter((n) => n.id !== id);
  writeWall(next);
  return next;
}
/**
 * Три остановки прогулки карты: ларёк, помойка, трёшка. Голос — mp3 из /quotes. Это не ключ и не стена. Перепутать pin — экскурсия откроет не тот слой.
 */

export const WALK = [
  {
    layer: "yard",
    pin: "larek",
    title: "Ларёк",
    text: "Жёлтая лампочка, окошко 24/7. Пенсионный фонд «Путинки». Юрец берёт сдачу орлом и идёт дальше.",
    voice: "/quotes/yurec-legenda.mp3",
  },
  {
    layer: "yard",
    pin: "pomoyka",
    title: "Помойка",
    text: "Три бака слева. Казна двора. Гоша уже смотрит, кто что выбросил. Отсюда холодильник не закрывается.",
    voice: "/quotes/gosha-revel.mp3",
  },
  {
    layer: "flat",
    pin: "fridge",
    title: "Трёшка",
    text: "Подъезд пройден. Холодильник нараспашку: капуста, кефир, империя. Можно разуваться. Можно не разуваться.",
    voice: "/quotes/yurec-dlya-svetki.mp3",
  },
] as const;
/**
 * Реэкспорт, чтобы главная брала открытку из двора. Логика и ключ «yurec-postcard» живут в postcard.ts. Дублировать сохранение здесь нельзя. Чужой учёт с этим не смешивать.
 */

export { sharePostcard } from "@/lib/postcard";
