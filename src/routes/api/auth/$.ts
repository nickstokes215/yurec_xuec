/*
 * Серверный роут /api/auth/$ — тонкая дверца ко всей авторизации превью.
 * Откуда бьют: клиент входа (signIn) и колбэки провайдера. Экран это не рисует.
 * Своих данных нет: GET и POST целиком отдаются auth.handler из src/lib/auth/server.
 * Нельзя сломать: ловить надо и GET, и POST, иначе колбэк входа оборвётся на полпути.
 * В телефонный APK этот роут не входит — там свой мир без этого сервера.
 */

import { createFileRoute } from "@tanstack/react-router";
import { auth } from "@/lib/auth/server";

// Звёздочка в пути ловит любой хвост /api/auth/… — так провайдер сам дописывает свои адреса.
export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      // Вход и проверка сессии. Тело запроса не трогаем: разбор живёт в auth.handler.
      GET: ({ request }) => auth.handler(request),
      // Колбэк и смена сессии. Отдельной логики здесь нет — всё ещё у обработчика.
      POST: ({ request }) => auth.handler(request),
    },
  },
});
