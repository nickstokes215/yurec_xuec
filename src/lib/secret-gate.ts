/**
 * Шапка. Ворота кодов. Сами слова в этом файле открытым текстом не лежат — только соль SALT и заранее посчитанные SHA-256 в HASH.
 * Механизм: digest = sha256hex(SALT + «|» + ввод). match* сравнивает хеш со своим слотом. Это не сейф: клиент всё равно можно обойти, зато поиском по репозиторию слово не читается.
 * Нормализация: trim; для читов ещё нижний регистр и ё→е; для лицензии и разработчика дополнительно пробуют исходный trim и вариант с заглавной первой буквой.
 * Слоты разные: paid, dev, cheat, sticky, life, raven, joke. Перепутать matchPaid и matchDev — откроется не та дверь, ключ «yurec-license» или «yurec-dev» запишет уже вызывающий, не этот файл.
 * Своего localStorage здесь нет. window.YurecGate отдаёт те же функции в превью, чтобы кнопка кода не тащила лишний импорт. Серверный APK этот модуль не «исполняет на сервере» — сверка идёт в WebView.
 * Слова, которые уже напечатаны в use-cheat.ts в массиве подсказки, здесь повторно не раскрываются.
 */

/**
 * Слова-ключи в исходниках не хранятся.
 * Сверяем SHA-256(соль + ввод) с заранее посчитанными хешами.
 *
 * Это не банковский сейф: клиентское приложение всегда можно обойти.
 * Зато grep по репозиторию больше не выдаёт заветное слово одним взглядом.
 */

const SALT = "shotman.dvor.2021";

const HASH = {
  paid: "7230259e85191679f3a49e3733bb8832e4b55a6448e3878d81372241d19e6a14",
  dev: "d0e40de8149446e6c06f9e70e7e9cf8d32834ab6e842d5a3112fae0b151896ba",
  cheat: "6afa1fe1be0ed6d03d9821ea68ac1e53c55afad51a567d6942fd1912dfb7a900",
  sticky: "3f11fe3bb8da21265933dc605210cfd4b91a568c58f59886f0e62c80b976cb53",
  life: "f7d1db7622822a84084a78e935bf1ac486bb42e508200a7ac73b76d7be96dbf6",
  raven: "2d964f6d570f767f792afb0dbdb5abb0c8f620135bf8c5cb0bb487032f3679e2",
  joke: "e85d1dec079d8350d011edd34444f361daf59aaa5b9bf2264dc21d4be0643a98",
} as const;

function utf8Bytes(s: string): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    else if (c >= 0xd800 && c <= 0xdbff) {
      const c2 = s.charCodeAt(++i);
      const cp = 0x10000 + ((c & 0x3ff) << 10) + (c2 & 0x3ff);
      out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
  }
  return new Uint8Array(out);
}

function sha256hex(message: string): string {
  const bytes = utf8Bytes(message);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const bitLen = bytes.length * 8;
  const blockCount = Math.ceil((bytes.length + 1 + 8) / 64);
  const buf = new Uint8Array(blockCount * 64);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(buf.length - 8, Math.floor(bitLen / 0x100000000));
  view.setUint32(buf.length - 4, bitLen >>> 0);
  const W = new Uint32Array(64);
  const rr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let i = 0; i < buf.length; i += 64) {
    for (let t = 0; t < 16; t++) W[t] = view.getUint32(i + t * 4);
    for (let t = 16; t < 64; t++) {
      const s0 = rr(W[t - 15], 7) ^ rr(W[t - 15], 18) ^ (W[t - 15] >>> 3);
      const s1 = rr(W[t - 2], 17) ^ rr(W[t - 2], 19) ^ (W[t - 2] >>> 10);
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0;
    }
    let a = H[0],
      b = H[1],
      c = H[2],
      d = H[3],
      e = H[4],
      f = H[5],
      g = H[6],
      h = H[7];
    for (let t = 0; t < 64; t++) {
      const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[t] + W[t]) >>> 0;
      const S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }
  let out = "";
  for (let i = 0; i < 8; i++) out += H[i].toString(16).padStart(8, "0");
  return out;
}

function digest(value: string): string {
  return sha256hex(SALT + "|" + value);
}

function trim(s: string): string {
  return String(s ?? "").trim();
}

function cheatNorm(s: string): string {
  return trim(s)
    .toLowerCase()
    .replace(/ё/g, "е");
}

function titleNorm(s: string): string {
  const n = cheatNorm(s);
  if (!n) return n;
  return n.charAt(0).toUpperCase() + n.slice(1);
}
/**
 * Слот HASH.paid. Три формы ввода: trim, нижний регистр с ё→е, и та же с заглавной первой. Истина не пишет «yurec-license» — это делает unlockPaid.
 */

export function matchPaid(input: string): boolean {
  return digest(trim(input)) === HASH.paid || digest(cheatNorm(input)) === HASH.paid || digest(titleNorm(input)) === HASH.paid;
}
/**
 * Слот HASH.dev, те же три формы, что у лицензии. unlockDeveloper пишет «yurec-dev» только после истины. Не путать со слотом paid. Чужой учёт с этим не смешивать.
 */

export function matchDev(input: string): boolean {
  return digest(trim(input)) === HASH.dev || digest(cheatNorm(input)) === HASH.dev || digest(titleNorm(input)) === HASH.dev;
}
/**
 * Слот HASH.cheat, только нормализация читов (нижний регистр, ё→е). Открытие уровней делает use-cheat, не эта функция.
 */

export function matchCheat(input: string): boolean {
  return digest(cheatNorm(input)) === HASH.cheat;
}
/**
 * Слот HASH.sticky, та же нормализация читов. Кто слушает успех — экран, который импортировал функцию. Своего ключа нет. Чужой учёт с этим не смешивать.
 */

export function matchSticky(input: string): boolean {
  return digest(cheatNorm(input)) === HASH.sticky;
}
/**
 * Слот HASH.life. Не путать с sticky и joke: хеши разные, жест другой. Чужой учёт с этим не смешивать.
 */

export function matchLife(input: string): boolean {
  return digest(cheatNorm(input)) === HASH.life;
}
/**
 * Слот HASH.raven. Успех снаружи включает setAchPeek, медали в «yurec-achievements» не пишет. Чужой учёт с этим не смешивать.
 */

export function matchRaven(input: string): boolean {
  return digest(cheatNorm(input)) === HASH.raven;
}
/**
 * Слот HASH.joke. Снаружи шлёт событие «yurec-raven» и больше ничего не открывает.
 */

export function matchJoke(input: string): boolean {
  return digest(cheatNorm(input)) === HASH.joke;
}
/**
 * Форма объекта window.YurecGate: те же семь проверок. Менять имена полей нельзя — превью уже зовёт их по этим ключам.
 */

export type YurecGateApi = {
  paid: (s: string) => boolean;
  dev: (s: string) => boolean;
  cheat: (s: string) => boolean;
  sticky: (s: string) => boolean;
  life: (s: string) => boolean;
  raven: (s: string) => boolean;
  joke: (s: string) => boolean;
};

declare global {
  interface Window {
    YurecGate?: YurecGateApi;
  }
}

if (typeof window !== "undefined") {
  window.YurecGate = {
    paid: matchPaid,
    dev: matchDev,
    cheat: matchCheat,
    sticky: matchSticky,
    life: matchLife,
    raven: matchRaven,
    joke: matchJoke,
  };
}

