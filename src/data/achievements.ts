/**
 * Шапка. Каталог зашкваров из achievements.json плюс обложка. Открыты ли они — не здесь, а в «yurec-achievements» (lib/use-achievements).
 * Фото каждой медали собирается как /achievements/id.jpg?v=версия. Файлы не импортятся по одному, путь живой.
 * Менять id в json без правки qualified — медаль навсегда останется серой, потому что код ищет старый id. Чужой учёт с этим не смешивать.
 */

import raw from "./achievements.json";
import changelogJson from "./changelog.json";
/**
 * id, title, flavor, hint, photo. id — ключ в localStorage списка. photo дописывает этот модуль, в json её нет.
 */

export type Achievement = {
  id: string;
  title: string;
  flavor: string;
  hint: string;
  photo: string;
};

type File = {
  cover: string;
  locked: string;
  pitch: string;
  items: Omit<Achievement, "photo">[];
};

const data = raw as File;
const v = changelogJson.version;

function withV(path: string) {
  return `${path}?v=${v}`;
}
/**
 * Обложка раздела с версией в query, чтобы кэш не держал старый jpg. Чужой учёт с этим не смешивать.
 */

export const ACH_COVER = withV(data.cover);
/**
 * Заглушка закрытой медали, тоже с версией. Чужой учёт с этим не смешивать.
 */
export const ACH_LOCKED = withV(data.locked);
/**
 * Короткий текст шапки зашкваров из json. Не подсказка конкретной медали. Чужой учёт с этим не смешивать.
 */
export const ACH_PITCH = data.pitch;
/**
 * Полный список. Порядок — порядок на экране и в achievedCount. Дырка в json дыркой приедет и в UI. Чужой учёт с этим не смешивать.
 */

export const ACHIEVEMENTS: Achievement[] = data.items.map((item) => ({
  ...item,
  photo: withV(`/achievements/${item.id}.jpg`),
}));
/**
 * Длина списка. Паспорт показывает «N из этого». Не равно числу ключей в хранилище. Чужой учёт с этим не смешивать.
 */

export const ACH_TOTAL = ACHIEVEMENTS.length;

