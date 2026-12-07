/*
 * Роут /offline — оффлайн-доступ к роликам и звонкам.
 * Откуда открывается: кнопка на экране лицензии, когда ключ уже принят.
 * Сам список и закачка живут в OfflineAccessPage и src/lib/offline. Здесь только калитка.
 * Читает флаг оплаты из usePaid. Без лицензии уводит на /donate, чтобы бесплатный двор не качал архив.
 * Нельзя сломать: редирект до отрисовки страницы. Иначе загрузка начнётся у того, у кого ключа нет.
 */

import { createFileRoute, Navigate } from "@tanstack/react-router";
import { OfflineAccessPage } from "@/components/offline-manager";
import { usePaid } from "@/lib/use-paid";

export const Route = createFileRoute("/offline")({ component: OfflineRoute });

// Калитка. Страница закачки не должна даже смонтироваться, пока лицензии нет.
function OfflineRoute() {
  const { paid } = usePaid();
  // Нет ключа — на лицензию. Не показывай заглушку здесь: человек должен увидеть, как ключ берётся.
  if (!paid) return <Navigate to="/donate" />;
  return <OfflineAccessPage />;
}
