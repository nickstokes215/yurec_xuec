/**
 * Шапка. Слои карты двора из yard-map.json. Прогресс «где уже был» в этом файле не пишется: пины мира лежат в ключах «yurec-world-*», их читает зашквар.
 * getYardLayer по id слоя. Нет id — первый слой, чтобы карта не стала пустой. Обложка YARD_COVER — jpg с версией в query, файл по пути /maps/yard.jpg живой.
 * Перепутать id слоя yard и flat — откроется трёшка вместо двора.
 */

import data from "./yard-map.json";
/**
 * goto — переход на другой слой или маршрут, look — просто посмотреть. Путать нельзя: клик уедет не туда. Чужой учёт с этим не смешивать.
 */

export type YardKind = "goto" | "look";
/**
 * Цвет пина. Не тема приложения «yurec-theme». Чужой учёт с этим не смешивать.
 */
export type YardTone = "gold" | "copper" | "teal" | "violet" | "hero";
/**
 * Точка на слое: координаты в процентах, подпись, куда ведёт, чей герой, облачко. id пина — тот, что ждёт прогулка WALK.
 */

export type YardPin = {
  id: string;
  label: string;
  x: number;
  y: number;
  kind: YardKind;
  goto?: string;
  char?: string;
  blurb: string;
  offscreen?: boolean;
  cloud?: boolean;
  thumb?: string;
  tone?: YardTone;
};
/**
 * Один слой: картинка, широкая ли, пины. id слоя — аргумент getYardLayer. Чужой учёт с этим не смешивать.
 */

export type YardLayer = {
  id: string;
  title: string;
  kicker: string;
  hint: string;
  src: string;
  wide: boolean;
  pins: YardPin[];
};
/**
 * Все слои как в json. Порядок — запасной, если id не найден. Чужой учёт с этим не смешивать.
 */

export const YARD_LAYERS = data.layers as YardLayer[];
/**
 * Слой по id или первый. Поэтому опечатка id не бросает, а показывает двор — это легко не заметить. Чужой учёт с этим не смешивать.
 */

export function getYardLayer(id: string) {
  return YARD_LAYERS.find((l) => l.id === id) || YARD_LAYERS[0];
}
/**
 * Обложка карты. Версия в query зашита в этой строке. Чужой учёт с этим не смешивать.
 */

export const YARD_COVER = "/maps/yard.jpg?v=1.53.8";
