/**
 * Шапка. Пустая оболочка входа у корня роутера. Better Auth на клиенте и так работает без контекста, провайдер оставлен, чтобы корень не переписывать.
 * Это не сервер и не APK-мост. Сессию сам не хранит. Детей рендерит как есть. Чужой учёт с этим не смешивать.
 */

import type { ReactNode } from "react";

/**
 * Пропускает children. Зовут __root. Убирать узел нельзя, даже пока он прозрачный: на него сядут будущие клиентские обёртки.
 */
/**
 * App-wide client provider mounted once near the root (in `src/routes/__root.tsx`):
 *
 *   <AuthProvider><Outlet /></AuthProvider>
 *
 * Better Auth's React client (`@/lib/auth/client`) needs NO context provider —
 * its `useSession()` works standalone — so this is a passthrough today. It's
 * kept as the single, stable mount point for any future client-side providers
 * (e.g. a toast or theme provider) without churning the root shell.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
