/*
 * Каркас роута /characters. Сам экран пустой: рисует только Outlet.
 * Откуда открывается: вкладка «Герои». Внутри — список (/characters/), карта и карточка героя.
 * Данные не читает. Тонкая обёртка нужна, чтобы вложенные роуты делили один путь.
 * Нельзя сломать: не подменяй Outlet своей вёрсткой, иначе список, карта и карточка пропадут вместе.
 * Превью. Телефонный APK живёт отдельно и этот файл сам не подхватит.
 */

import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/characters")({ component: CharactersLayout });

// Общий выход для списка, карты и карточки. Свою шапку сюда не клади — она у каждого ребёнка своя.
function CharactersLayout() {
  return <Outlet />;
}
