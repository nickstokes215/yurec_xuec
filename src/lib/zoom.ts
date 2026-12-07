/**
 * Шапка. Лупа картинки. Ключа нет: openZoom шлёт CustomEvent «yurec-zoom» и noteFlag('zoom') для зашквара «lupy».
 * В detail — src, необязательная галерея и индекс. Зовут фото героев и пресса. Другое имя события — лупа молчит, флаг может успеть встать.
 */

import { noteFlag } from "@/lib/use-achievements";
/**
 * Полезная нагрузка события. src обязателен по смыслу. Это не запись в localStorage. Чужой учёт с этим не смешивать.
 */

export type ZoomDetail = {
  src: string;
  gallery?: string[];
  index?: number;
};
/**
 * Пустой src выходит сразу, флаг не ставит. Иначе флаг zoom и событие. Слушатель один — компонент лупы. Чужой учёт с этим не смешивать.
 */

export function openZoom(src: string, gallery?: string[], index?: number) {
  if (!src) return;
  try {
    noteFlag("zoom");
  } catch {
    /* ignore */
  }
  window.dispatchEvent(
    new CustomEvent<ZoomDetail>("yurec-zoom", {
      detail: { src, gallery, index },
    }),
  );
}