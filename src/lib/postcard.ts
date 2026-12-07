/**
 * Шапка. Открытка дня: холст 1080×1440, настройки в localStorage «yurec-postcard» (JSON PostcardPrefs).
 * Пути лица и фона кодом собираются, файлы в public/postcards не «мёртвые»: их не импортируют, но loadImg тянет их по URL в рантайме.
 * yurecFaceSrc: n = |roll| % 7. Ноль — фото героя yurec из каталога. Иначе «/postcards/face-N.jpg», N от 1 до 6. Файлы face-1.jpg … face-6.jpg должны лежать по этому пути.
 * postcardSceneSrc: «/postcards/scene-K.jpg», K = (|seed| % 4) + 1, то есть scene-1.jpg … scene-4.jpg. drawPostcardPreview и sharePostcard оба грузят этот кадр и отдают его в paintPostcard как подложку.
 * Если jpg не открылся, loadImg резолвит null и открытка всё равно рисуется, но путь всё равно живой — 404 не значит, что ссылка забыта.
 * Папка сохранения — Pictures/ плюс path из настроек (по умолчанию Yurec_Xuec), в галерею через YurecNative.savePostcard. Зовут настройки и главная (через re-export yard-life).
 * Перепутать face-N со scene-N — на открытке окажется портрет вместо двора или наоборот. Ключ «yurec-postcard» не путать с папкой path внутри JSON.
 */

import { getCharacter } from "@/data/catalog";
/**
 * Шрифт цитаты на холсте. «random» выбирается заново от seed. В ключ пишется id, не css-строка. Чужой учёт с этим не смешивать.
 */

export type PostFont = "random" | "serif" | "mono" | "script" | "sans" | "book";
/**
 * «day» — цитата дня, «custom» — свой текст не длиннее 280. Пустой custom всё равно падает обратно на day в postcardBody.
 */
export type PostText = "day" | "custom";
/**
 * Чьё лицо: speaker (герой цитаты), yurec (лица face-N), custom (data:image), none. custom без data:image при записи стирается.
 */
export type PostImage = "speaker" | "yurec" | "custom" | "none";
/**
 * jpg или png. Влияет на mime и расширение файла shotman-otkrytka, не на путь face/scene. Чужой учёт с этим не смешивать.
 */
export type PostFormat = "jpg" | "png";
/**
 * Бумага. «random» берёт любую из PAPERS от seed. id должен быть из POST_PAPERS, иначе readPostcard оставит умолчание.
 */
export type PostPaperId = "random" | "night" | "chalk" | "news" | "rain" | "rust" | "fridge" | "soviet" | "lino";
/**
 * Узор поверх бумаги. «random» — один из PATTERNS. quiet почти ничего не рисует, это тоже живой режим. Чужой учёт с этим не смешивать.
 */
export type PostPattern = "random" | "stars" | "dust" | "lines" | "rain" | "blots" | "bars" | "sun" | "grid" | "quiet";
/**
 * Весь JSON ключа «yurec-postcard»: включена ли открытка, шрифт, текст, лицо, формат, папка, бумага, узор, roll и проценты масштаба. Чужое поле при чтении игнорируется. Чужой учёт с этим не смешивать.
 */

export type PostcardPrefs = {
  on: boolean;
  font: PostFont;
  textMode: PostText;
  customText: string;
  image: PostImage;
  customImage: string;
  format: PostFormat;
  path: string;
  paper: PostPaperId;
  pattern: PostPattern;
  roll: number;
  quote: number;
  author: number;
  caption: number;
  stamp: number;
  photo: number;
  plate: number;
  frame: number;
};

const KEY = "yurec-postcard";
/**
 * Подписи шрифтов для настроек. id обязан совпасть с PostFont, иначе выбор не сохранится. Чужой учёт с этим не смешивать.
 */

export const POST_FONTS: { id: PostFont; label: string }[] = [
  { id: "random", label: "Случайный" },
  { id: "serif", label: "Антиква" },
  { id: "book", label: "Книжный" },
  { id: "script", label: "Рукопись" },
  { id: "mono", label: "Машинопись" },
  { id: "sans", label: "Гротеск" },
];
/**
 * Подписи бумаг. Случайный — отдельный id, не отсутствие ключа. Чужой учёт с этим не смешивать.
 */

export const POST_PAPERS: { id: PostPaperId; label: string }[] = [
  { id: "random", label: "Случайный" },
  { id: "night", label: "Ночь" },
  { id: "chalk", label: "Мел" },
  { id: "news", label: "Газета" },
  { id: "rain", label: "Дождь" },
  { id: "rust", label: "Ржавчина" },
  { id: "fridge", label: "Холодильник" },
  { id: "soviet", label: "Советский" },
  { id: "lino", label: "Линолеум" },
];
/**
 * Подписи узоров, включая «Тихо». Чужой учёт с этим не смешивать.
 */

export const POST_PATTERNS: { id: PostPattern; label: string }[] = [
  { id: "random", label: "Случайный" },
  { id: "stars", label: "Звёзды" },
  { id: "dust", label: "Пыль" },
  { id: "lines", label: "Линейка" },
  { id: "rain", label: "Дождь" },
  { id: "blots", label: "Пятна" },
  { id: "bars", label: "Полосы" },
  { id: "sun", label: "Солнце" },
  { id: "grid", label: "Клетка" },
  { id: "quiet", label: "Тихо" },
];

type Paper = { id: string; a: string; b: string; ink: string; mute: string; stamp: string };

const PAPERS: Paper[] = [
  { id: "night", a: "#14110c", b: "#3a2a16", ink: "#f6f0e4", mute: "#e8c547", stamp: "#c43b6e" },
  { id: "chalk", a: "#1a2618", b: "#31422c", ink: "#e7f0d8", mute: "#d5e4c4", stamp: "#e8c547" },
  { id: "news", a: "#f4ead6", b: "#e2d0ae", ink: "#241910", mute: "#7a2e2e", stamp: "#9a3030" },
  { id: "rain", a: "#0d2233", b: "#1c4664", ink: "#e8f4fb", mute: "#9ad4ea", stamp: "#e8c547" },
  { id: "rust", a: "#3b2214", b: "#8a4b28", ink: "#fff4e8", mute: "#f0c27a", stamp: "#1a120c" },
  { id: "fridge", a: "#d7eef3", b: "#8fb9c6", ink: "#102830", mute: "#14586e", stamp: "#c43b6e" },
  { id: "soviet", a: "#6d1c28", b: "#2c0c12", ink: "#f8e7c4", mute: "#f0d78c", stamp: "#f4efe4" },
  { id: "lino", a: "#241c16", b: "#4a3a28", ink: "#f4efe4", mute: "#c9a227", stamp: "#c43b6e" },
  { id: "night", a: "#12101a", b: "#2c2640", ink: "#f4efe8", mute: "#d8c6f2", stamp: "#e8c547" },
  { id: "rain", a: "#10211c", b: "#0c1412", ink: "#e7f3ec", mute: "#b7d7c4", stamp: "#c9a227" },
];

const FONT_TPL: Record<Exclude<PostFont, "random">, string> = {
  serif: "italic {s}px Georgia, 'Times New Roman', serif",
  mono: "{s}px 'Courier New', ui-monospace, monospace",
  script: "{s}px 'Segoe Print', 'Comic Sans MS', cursive",
  sans: "700 {s}px Manrope, ui-sans-serif, sans-serif",
  book: "italic 600 {s}px Palatino, Georgia, serif",
};

const PATTERNS: Exclude<PostPattern, "random">[] = ["stars", "dust", "lines", "rain", "blots", "bars", "sun", "grid", "quiet"];
/**
 * Заводские prefs: открытка включена, случайные шрифт, бумага и узор, лицо говорящего, jpg, папка Yurec_Xuec, roll 1, масштабы 100. Это не чтение ключа. Чужой учёт с этим не смешивать.
 */

export function defaultPostcard(): PostcardPrefs {
  return {
    on: true,
    font: "random",
    textMode: "day",
    customText: "",
    image: "speaker",
    customImage: "",
    format: "jpg",
    path: "Yurec_Xuec",
    paper: "random",
    pattern: "random",
    roll: 1,
    quote: 100,
    author: 100,
    caption: 100,
    stamp: 100,
    photo: 100,
    plate: 100,
    frame: 100,
  };
}
/**
 * Режет путь папки: без .., без ведущих слэшей, без чужих символов, не длиннее 80. Пустое становится Yurec_Xuec. Букву ё в имени папки оставляет.
 */

export function cleanPostPath(raw: string) {
  let s = String(raw || "").replace(/\\/g, "/").trim().replace(/^\/+/, "").replace(/\.\./g, "");
  s = s.replace(/[^0-9A-Za-zА-Яа-яЁё _./-]/g, "").replace(/\/+/g, "/").replace(/\/$/, "");
  s = s.slice(0, 80).trim();
  return s || "Yurec_Xuec";
}
/**
 * Читает «yurec-postcard». Битый JSON — defaultPostcard. Проценты зажимает в свои рамки. Не путать с записью: эта функция ключ не меняет. Чужой учёт с этим не смешивать.
 */

export function readPostcard(): PostcardPrefs {
  const d = defaultPostcard();
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || "null") as Partial<PostcardPrefs> | null;
    if (!o || typeof o !== "object") return d;
    if (o.on === false) d.on = false;
    if (POST_FONTS.some((x) => x.id === o.font)) d.font = o.font as PostFont;
    if (o.textMode === "custom" || o.textMode === "day") d.textMode = o.textMode;
    if (typeof o.customText === "string") d.customText = o.customText.slice(0, 280);
    if (o.image === "speaker" || o.image === "yurec" || o.image === "custom" || o.image === "none") d.image = o.image;
    if (typeof o.customImage === "string" && o.customImage.startsWith("data:image/")) d.customImage = o.customImage;
    if (o.format === "png" || o.format === "jpg") d.format = o.format;
    if (typeof o.path === "string") d.path = cleanPostPath(o.path);
    if (POST_PAPERS.some((x) => x.id === o.paper)) d.paper = o.paper as PostPaperId;
    if (POST_PATTERNS.some((x) => x.id === o.pattern)) d.pattern = o.pattern as PostPattern;
    if (typeof o.roll === "number" && o.roll > 0) d.roll = Math.floor(o.roll);
    d.quote = clampPct(o.quote, 50, 180);
    d.author = clampPct(o.author, 50, 200);
    d.caption = clampPct(o.caption, 50, 200);
    d.stamp = clampPct(o.stamp, 40, 200);
    d.photo = clampPct(o.photo, 40, 150);
    d.plate = clampPct(o.plate, 60, 170);
    d.frame = clampPct(o.frame, 30, 220);
  } catch {
    /* ignore */
  }
  return d;
}
/**
 * Сливает patch с прочитанным и пишет ключ. Если data-url лица не влез, второй раз пишет уже без него. Возвращает то, что попыталась сохранить. Чужой учёт с этим не смешивать.
 */

export function writePostcard(patch: Partial<PostcardPrefs>) {
  const next = { ...readPostcard(), ...patch };
  next.path = cleanPostPath(next.path);
  next.customText = String(next.customText || "").slice(0, 280);
  if (!next.customImage.startsWith("data:image/")) next.customImage = "";
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    next.customImage = "";
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }
  return next;
}
/**
 * Строка «Pictures/» + чистый path. Её показывает UI и возвращает sharePostcard. Это не сам ключ.
 */

export function postcardFolder(prefs = readPostcard()) {
  return "Pictures/" + cleanPostPath(prefs.path);
}

function rngOf(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function one<T>(list: readonly T[], rng: () => number): T {
  return list[Math.floor(rng() * list.length)]!;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  function pushChunks(word: string) {
    if (ctx.measureText(word).width <= max) {
      lines.push(word);
      return;
    }
    let cur = "";
    for (const ch of word) {
      const next = cur + ch;
      if (ctx.measureText(next).width > max && cur) {
        lines.push(cur);
        cur = ch;
      } else cur = next;
    }
    if (cur) lines.push(cur);
  }
  for (const w of words) {
    const tryLine = line ? line + " " + w : w;
    if (ctx.measureText(tryLine).width <= max) {
      line = tryLine;
      continue;
    }
    if (line) lines.push(line);
    if (ctx.measureText(w).width <= max) line = w;
    else {
      line = "";
      pushChunks(w);
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [text];
}

function paintPattern(ctx: CanvasRenderingContext2D, name: string, ink: string, rng: () => number) {
  ctx.save();
  if (name === "stars") {
    ctx.fillStyle = ink;
    for (let i = 0; i < 42; i++) {
      ctx.globalAlpha = 0.18 + rng() * 0.45;
      const x = 30 + rng() * 1020;
      const y = 30 + rng() * 1380;
      ctx.fillRect(x, y, 2, 9);
      ctx.fillRect(x - 3.5, y + 3.5, 9, 2);
    }
  } else if (name === "dust") {
    ctx.fillStyle = ink;
    for (let i = 0; i < 160; i++) {
      ctx.globalAlpha = 0.05 + rng() * 0.16;
      ctx.beginPath();
      ctx.arc(rng() * 1080, rng() * 1440, 1 + rng() * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (name === "lines") {
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.14;
    ctx.lineWidth = 1;
    for (let y = 90; y < 1380; y += 34) {
      ctx.beginPath();
      ctx.moveTo(80, y);
      ctx.lineTo(1000, y);
      ctx.stroke();
    }
  } else if (name === "rain") {
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 2;
    for (let i = 0; i < 64; i++) {
      const x = rng() * 1080;
      const y = rng() * 1440;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 16, y + 42);
      ctx.stroke();
    }
  } else if (name === "blots") {
    ctx.fillStyle = ink;
    for (let i = 0; i < 10; i++) {
      ctx.globalAlpha = 0.06 + rng() * 0.08;
      ctx.beginPath();
      ctx.arc(rng() * 1080, rng() * 1440, 24 + rng() * 80, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (name === "bars") {
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.08;
    for (let i = 0; i < 7; i++) ctx.fillRect(0, rng() * 1440, 1080, 6 + rng() * 16);
  } else if (name === "sun") {
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.12;
    ctx.beginPath();
    ctx.arc(860, 240, 170, 0, Math.PI * 2);
    ctx.fill();
  } else if (name === "grid") {
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.1;
    ctx.lineWidth = 2;
    for (let i = -6; i < 16; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 100, 0);
      ctx.lineTo(i * 100 + 640, 1440);
      ctx.moveTo(i * 100, 1440);
      ctx.lineTo(i * 100 + 640, 0);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function clampPct(v: unknown, min: number, max: number) {
  const n = Number(v);
  if (!n || Number.isNaN(n)) return 100;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height);
  const dw = img.width * s;
  const dh = img.height * s;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function containFrame(img: HTMLImageElement, photoK: number) {
  const maxW = Math.min(980, Math.round(920 * Math.max(0.55, photoK)));
  const maxH = Math.min(760, Math.round(700 * Math.max(0.55, photoK)));
  const aw = img.width || 1;
  const ah = img.height || 1;
  let w = maxW;
  let h = Math.round((w * ah) / aw);
  if (h > maxH) {
    h = maxH;
    w = Math.round((h * aw) / ah);
  }
  return { w: Math.max(120, w), h: Math.max(120, h) };
}

function stampSpot(
  rng: () => number,
  plate: { x: number; y: number; w: number; h: number },
  photo: { x: number; y: number; w: number; h: number } | null,
  r: number,
  inset: number,
): [number, number] {
  const cands: Array<[number, number]> = [];
  if (photo) {
    cands.push([photo.x + r * 0.7, photo.y + r * 0.7]);
    cands.push([photo.x + photo.w - r * 0.7, photo.y + r * 0.7]);
    cands.push([photo.x + r * 0.85, photo.y + Math.min(photo.h * 0.22, r * 1.3)]);
    cands.push([photo.x + photo.w - r * 0.85, photo.y + Math.min(photo.h * 0.22, r * 1.3)]);
  }
  cands.push([150, 160], [930, 160], [160, 1280]);
  for (let i = cands.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = cands[i]!;
    cands[i] = cands[j]!;
    cands[j] = tmp;
  }
  const hits = (x: number, y: number, rect: { x: number; y: number; w: number; h: number }, pad: number) => {
    const nx = Math.max(rect.x - pad, Math.min(x, rect.x + rect.w + pad));
    const ny = Math.max(rect.y - pad, Math.min(y, rect.y + rect.h + pad));
    const dx = x - nx;
    const dy = y - ny;
    return dx * dx + dy * dy < (r + 4) * (r + 4);
  };
  const cap = { x: 640, y: 1440 - inset - 90, w: 440, h: 120 };
  for (const [x, y] of cands) {
    if (x < r + 10 || y < r + 10 || x > 1080 - r - 10 || y > 1440 - r - 10) continue;
    if (hits(x, y, plate, 10)) continue;
    if (hits(x, y, cap, 0)) continue;
    return [x, y];
  }
  return [Math.max(r + 16, inset + 24), Math.max(r + 16, inset + 24)];
}
/**
 * Рисует холст. scene, если картинка пришла, кладётся подложкой с прозрачностью, потом бумага поверх. img — лицо. seed задаёт бумагу, узор и штамп. Размер холста должен быть уже 1080×1440.
 */

export function paintPostcard(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  text: string,
  speaker: string,
  prefs: PostcardPrefs,
  seed: number,
  scene?: HTMLImageElement | null,
) {
  const rng = rngOf(seed);
  const pool = prefs.paper === "random" ? PAPERS : PAPERS.filter((p) => p.id === prefs.paper);
  const paper = one(pool.length ? pool : PAPERS, rng);
  const pattern = prefs.pattern === "random" ? one(PATTERNS, rng) : prefs.pattern;
  const fontKey = prefs.font === "random" ? one(["serif", "book", "script", "mono", "sans"] as const, rng) : prefs.font;
  const fontTpl = FONT_TPL[fontKey];
  const ang = rng() * Math.PI * 2;
  const g = ctx.createLinearGradient(540 - Math.cos(ang) * 800, 720 - Math.sin(ang) * 900, 540 + Math.cos(ang) * 800, 720 + Math.sin(ang) * 900);
  g.addColorStop(0, paper.a);
  g.addColorStop(1, paper.b);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1080, 1440);
  if (scene) {
    ctx.save();
    ctx.globalAlpha = 0.42;
    cover(ctx, scene, 0, 0, 1080, 1440);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = paper.a;
    ctx.fillRect(0, 0, 1080, 1440);
    ctx.restore();
  }
  paintPattern(ctx, pattern, paper.ink, rng);
  const vig = ctx.createRadialGradient(540, 700, 380, 540, 720, 980);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1080, 1440);

  const frameK = (prefs.frame || 100) / 100;
  const inset = Math.round(40 * Math.max(0.45, Math.min(frameK, 1.8)));
  ctx.strokeStyle = paper.mute;
  ctx.lineWidth = Math.max(2, 8 * frameK);
  ctx.strokeRect(inset, inset, 1080 - inset * 2, 1440 - inset * 2);
  if (rng() < 0.55) {
    ctx.lineWidth = Math.max(1, 2 * frameK);
    ctx.strokeRect(inset + 18, inset + 18, 1080 - (inset + 18) * 2, 1440 - (inset + 18) * 2);
  }

  const photoK = (prefs.photo || 100) / 100;
  const hasImg = !!img;
  const fitted = hasImg && img ? containFrame(img, photoK) : { w: Math.round(840 * Math.min(photoK, 1.2)), h: Math.round(500 * Math.min(photoK, 1.2)) };
  const photoW = fitted.w;
  const photoH = fitted.h;
  const photoX = Math.round((1080 - photoW) / 2);
  const photoY = Math.round(110 + 36 * Math.min(photoK, 1.3));

  if (hasImg && img) {
    ctx.save();
    roundRect(ctx, photoX, photoY, photoW, photoH, 28);
    ctx.clip();
    ctx.drawImage(img, photoX, photoY, photoW, photoH);
    ctx.restore();
    ctx.strokeStyle = paper.mute;
    ctx.lineWidth = 8;
    roundRect(ctx, photoX, photoY, photoW, photoH, 28);
    ctx.stroke();
  }

  const zoneTop = hasImg ? photoY + photoH + 36 : 280;
  const zoneH = Math.max(220, 1380 - zoneTop);
  const maxW = Math.min(900, Math.round(840 * Math.max(0.7, photoK)));
  const quoted = "«" + String(text || "").trim() + "»";
  const qK = (prefs.quote || 100) / 100;
  let size = Math.round((hasImg ? 64 : 86) * qK);
  if (size < 18) size = 18;
  if (size > 150) size = 150;
  ctx.font = fontTpl.replace("{s}", String(size));
  const lines = wrapLines(ctx, quoted, maxW);
  const step = Math.round(size * 1.28);
  const block = lines.length * step;
  const plateK = (prefs.plate || 100) / 100;
  let plateH = Math.round(Math.min(zoneH, Math.max(block + 88, hasImg ? 280 : block + 72)) * plateK);
  if (plateH > zoneH) plateH = zoneH;
  const plateY = hasImg ? zoneTop : zoneTop + Math.max(0, (zoneH - plateH) / 2);
  const plateX = Math.round((1080 - maxW) / 2) - 20;
  const plateW = maxW + 40;
  ctx.save();
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = paper.a;
  roundRect(ctx, plateX, plateY, plateW, plateH, 28);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = paper.mute;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  roundRect(ctx, plateX, plateY, plateW, plateH, 28);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const authorPx = Math.max(16, Math.round(36 * ((prefs.author || 100) / 100)));
  ctx.save();
  roundRect(ctx, plateX, plateY, plateW, plateH, 28);
  ctx.clip();
  ctx.fillStyle = paper.mute;
  ctx.textAlign = "center";
  ctx.font = `600 ${authorPx}px Manrope, sans-serif`;
  const who = String(speaker || "Юрец").toUpperCase();
  ctx.fillText(who, 540, plateY + authorPx + 16);

  ctx.fillStyle = paper.ink;
  ctx.font = fontTpl.replace("{s}", String(size));
  const textTop = plateY + authorPx + 16 + Math.max(18, (plateH - authorPx - 16 - block) / 2) + size;
  const textBottom = plateY + plateH - 12;
  lines.forEach((row, i) => {
    const y = textTop + i * step;
    if (y > textBottom) return;
    ctx.fillText(row, 540, y);
  });
  ctx.restore();

  const stampK = (prefs.stamp || 100) / 100;
  const stampR = 118 * stampK;
  const spot = stampSpot(
    rng,
    { x: plateX, y: plateY, w: plateW, h: plateH },
    hasImg ? { x: photoX, y: photoY, w: photoW, h: photoH } : null,
    stampR,
    inset,
  );
  ctx.save();
  ctx.translate(spot[0], spot[1]);
  ctx.rotate(-0.7 + rng() * 1.4);
  ctx.beginPath();
  ctx.arc(0, 0, 118 * stampK, 0, Math.PI * 2);
  ctx.strokeStyle = paper.stamp;
  ctx.lineWidth = Math.max(3, 8 * stampK);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 96 * stampK, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = paper.stamp;
  ctx.textAlign = "center";
  ctx.font = `700 ${Math.round(28 * stampK)}px Manrope, sans-serif`;
  ctx.fillText("ШОТМАН", 0, Math.round(6 * stampK));
  ctx.font = `600 ${Math.round(16 * stampK)}px Manrope, sans-serif`;
  ctx.fillText(one(["НЕВСКИЙ", "ДВОР", "ОРЁТ", "147", String(new Date().getFullYear())], rng), 0, Math.round(32 * stampK));
  ctx.restore();

  const capPx = Math.max(16, Math.round(42 * ((prefs.caption || 100) / 100)));
  ctx.fillStyle = paper.mute;
  ctx.font = `700 ${capPx}px Manrope, sans-serif`;
  ctx.textAlign = "right";
  ctx.fillText("Жизнь Юрца", 1080 - inset - 28, 1440 - inset - Math.round(capPx * 0.32));
}

function loadImg(src: string | null) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => resolve(null);
    el.src = src;
  });
}
/**
 * Собирает URL лица Юрца. |roll| % 7: 0 — фото из каталога, 1…6 — /postcards/face-N.jpg. Файлы не импортируются, путь живой. Чужой roll не выйдет за шесть лиц. Чужой учёт с этим не смешивать.
 */

export function yurecFaceSrc(roll: number) {
  const n = Math.abs(Number(roll) || 1) % 7;
  if (n === 0) return getCharacter("yurec")?.photo || "/characters/yurec.jpg";
  return `/postcards/face-${n}.jpg`;
}
/**
 * Собирает URL двора: /postcards/scene-1.jpg … scene-4.jpg от |seed| % 4. Эти jpg не мёртвый хлам: preview и share оба делают loadImg по этой строке.
 */

export function postcardSceneSrc(seed: number) {
  return `/postcards/scene-${(Math.abs(seed) % 4) + 1}.jpg`;
}
/**
 * Какое лицо грузить. none → null. custom → data-url. yurec или говорящий yurec → yurecFaceSrc(roll). Иначе фото героя из каталога, а если его нет — опять лицо Юрца. Чужой учёт с этим не смешивать.
 */

export function postcardImageSrc(prefs: PostcardPrefs, speakerId: string) {
  if (prefs.image === "none") return null;
  if (prefs.image === "custom") return prefs.customImage || null;
  if (prefs.image === "yurec" || speakerId === "yurec") return yurecFaceSrc(prefs.roll);
  return getCharacter(speakerId)?.photo || yurecFaceSrc(prefs.roll);
}
/**
 * Текст на картоне. Свой непустой текст, только если textMode custom. Иначе цитата дня, которую передали снаружи. Чужой учёт с этим не смешивать.
 */

export function postcardBody(prefs: PostcardPrefs, dayText: string) {
  if (prefs.textMode === "custom" && prefs.customText.trim()) return prefs.customText.trim();
  return dayText;
}
/**
 * Сжимает файл пользователя в jpeg data-url не шире 720 по длинной стороне. Это заготовка custom-лица, не сама открытка. В ключ само не пишет. Чужой учёт с этим не смешивать.
 */

export async function shrinkPostcardFile(file: File) {
  const data = await file.arrayBuffer();
  const blob = new Blob([data]);
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImg(url);
    if (!img) return "";
    const max = 720;
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * s));
    canvas.height = Math.max(1, Math.round(img.height * s));
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}
/**
 * Превью в настройках. Холст 1080×1440, seed от roll, грузит и лицо, и scene-N.jpg. Если сцена не открылась, paint идёт без неё.
 */

export async function drawPostcardPreview(canvas: HTMLCanvasElement, prefs: PostcardPrefs, sample: { text: string; speaker: string; speakerId: string }) {
  canvas.width = 1080;
  canvas.height = 1440;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const seed = (prefs.roll * 10007 + 3) >>> 0;
  const img = await loadImg(postcardImageSrc(prefs, sample.speakerId));
  const scene = await loadImg(postcardSceneSrc(seed));
  paintPostcard(ctx, img, postcardBody(prefs, sample.text), sample.speaker, prefs, seed, scene);
}
/**
 * Боевая открытка. Если prefs.on выкл — сразу how:off и папку, файл не рисует. Иначе холст, blob, savePostcard моста, иначе share с файлом, иначе скачивание shotman-otkrytka. Сцену берёт postcardSceneSrc от seed времени и roll.
 */

export async function sharePostcard(opts: { text: string; speaker: string; speakerId: string }) {
  const prefs = readPostcard();
  if (!prefs.on) return { how: "off" as const, folder: postcardFolder(prefs) };
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1440;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Нет холста");
  const body = postcardBody(prefs, opts.text);
  const seed = (Date.now() ^ (prefs.roll * 997)) >>> 0;
  const img = await loadImg(postcardImageSrc(prefs, opts.speakerId));
  const scene = await loadImg(postcardSceneSrc(seed));
  paintPostcard(ctx, img, body, opts.speaker, prefs, seed, scene);
  const mime = prefs.format === "png" ? "image/png" : "image/jpeg";
  const ext = prefs.format === "png" ? "png" : "jpg";
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, prefs.format === "png" ? undefined : 0.92));
  if (!blob) throw new Error("Пустая открытка");
  const b64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || "").split(",")[1] || "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  const folder = postcardFolder(prefs);
  const meta = JSON.stringify({ folder: cleanPostPath(prefs.path), ext, mime });
  const native = (window as Window & { YurecNative?: { savePostcard?: (data: string, meta?: string) => string } }).YurecNative;
  let saved = false;
  if (native && typeof native.savePostcard === "function") {
    try {
      saved = native.savePostcard(b64, meta) === "ok";
    } catch {
      try {
        saved = native.savePostcard(b64) === "ok";
      } catch {
        saved = false;
      }
    }
  }
  const file = new File([blob], "shotman-otkrytka." + ext, { type: mime });
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  let shared = false;
  if (!saved && nav.canShare && nav.canShare({ files: [file] }) && navigator.share) {
    try {
      await navigator.share({ files: [file], title: "Открытка со Шотмана", text: body });
      shared = true;
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      if (name !== "AbortError" && !saved) throw e;
    }
  }
  if (saved) return { how: "gallery" as const, folder };
  if (shared) return { how: "shared" as const, folder };
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "shotman-otkrytka." + ext;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  return { how: "file" as const, folder };
}
