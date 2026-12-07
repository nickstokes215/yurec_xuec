/**
 * Шапка. Кто сейчас вошёл в превью. Хук читает сессию клиента. При VITE_AUTH_ENABLED=false отдаёт DEV_USER с id «dev-user» — тот же id, что verify.server на сервере.
 * В APK серверная сессия не исполняется; этот хук нужен превью и вебу. Не путать с «yurec-dev»: то режим двора в localStorage, это пользователь Better Auth.
 */

import { authClient, authEnabled } from "./client";

/**
 * Нормализованный пользователь: id, имя, почта, картинка, флаг isDevFallback. Схему полей не ломать — её ждут экраны.
 */
/** Normalized user shape used across the app, auth on or off. */
export type AppUser = {
  id: string;
  displayName: string | null;
  primaryEmail: string | null;
  profileImageUrl: string | null;
  /** True when this is the sandbox/dev fallback (auth not configured). */
  isDevFallback: boolean;
};

/**
 * Запасной пользователь только когда вход выключен. id «dev-user». Включённый вход его не подставляет.
 */
/**
 * Stable fallback user, used ONLY when auth is explicitly disabled
 * (`VITE_AUTH_ENABLED=false`). By default auth is on — the sandbox live preview
 * does real sign-in via the baked preview client. Its id is
 * `"dev-user"` — the SAME id `verify.server.ts` returns server-side — so per-user
 * rows written in that mode belong to one consistent owner.
 */
export const DEV_USER: AppUser = {
  id: "dev-user",
  displayName: "Dev User",
  primaryEmail: "dev@example.com",
  profileImageUrl: null,
  isDevFallback: true,
};

/**
 * user и isPending. null бывает и при загрузке, и при выходе — их различает флаг. Чужой учёт с этим не смешивать.
 */
/** `useCurrentUserState()` result: the user plus the session-loading flag. */
export type CurrentUserState = {
  /** The user — `null` BOTH while the session loads and when signed out. */
  user: AppUser | null;
  /** True while the session is still resolving — don't treat `user: null` as signed out yet. */
  isPending: boolean;
};

/**
 * Полное состояние. Пока isPending, нельзя считать гостя вышедшим. Зовут ворота и закладки. Чужой учёт с этим не смешивать.
 */
/**
 * Current user + loading state. Same behavior in live preview and when deployed:
 *   - Auth enabled (default) -> the real signed-in user; `user` is `null` while
 *                            the session resolves (`isPending: true`) and when
 *                            signed out (`isPending: false`). Session comes from
 *                            Better Auth `useSession()` → `/api/auth/get-session`
 *                            (cookie when deployed; bearer in live preview).
 *   - Auth disabled (`VITE_AUTH_ENABLED=false`) -> `DEV_USER`, never pending.
 *
 * Protect a route by waiting out `isPending` before acting on `user` —
 * redirecting on `user: null` alone bounces signed-in visitors to sign-in on
 * every hard reload:
 *
 *   import { RedirectToSignIn } from "@/lib/auth/gates";
 *   const { user, isPending } = useCurrentUserState();
 *   if (isPending) return null;              // still resolving — don't redirect yet
 *   if (!user) return <RedirectToSignIn />;  // definitely signed out
 *
 * `authEnabled` is a module-level constant fixed at load, so the guarded hook
 * call keeps a stable hook order across every render of a given component.
 */
export function useCurrentUserState(): CurrentUserState {
  if (!authEnabled) return { user: DEV_USER, isPending: false };
  const { data, isPending } = authClient.useSession();
  const user = data?.user;
  return {
    user: user
      ? {
          id: user.id,
          displayName: user.name ?? null,
          primaryEmail: user.email ?? null,
          profileImageUrl: user.image ?? null,
          isDevFallback: false,
        }
      : null,
    isPending,
  };
}

/**
 * Только user или null, без флага загрузки. Где важна вспышка гостя — берите состояние, не этот хук. Чужой учёт с этим не смешивать.
 */
/**
 * Convenience view of `useCurrentUserState().user` for display (e.g.
 * `user?.displayName ?? "Guest"`). NOTE: `null` means *loading OR signed out* —
 * for redirects/guards use `useCurrentUserState()` and check `isPending`.
 */
export function useCurrentUser(): AppUser | null {
  return useCurrentUserState().user;
}
