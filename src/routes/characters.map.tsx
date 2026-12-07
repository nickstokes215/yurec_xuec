/*
 * Роут /characters/map — карта двора на Шотмана.
 * Откуда открывается: тизер «Открыть карту» на списке героев.
 * Сам экран — компонент YardMap. Точки и подписи берёт из src/data/yard-map, не из этого файла.
 * Тонкая обёртка: роут только подключает карту. Логику огней и зума правь в компоненте, не здесь.
 * Нельзя сломать: путь /characters/map и то, что карточка героя умеет вернуться сюда по метке yurec-char-from.
 */

import { createFileRoute } from "@tanstack/react-router";
import { YardMap } from "@/components/yard-map";

// Вся карта живёт в YardMap. Этот файл — только дверь роута, чтобы превью знало адрес.
export const Route = createFileRoute("/characters/map")({ component: YardMap });
