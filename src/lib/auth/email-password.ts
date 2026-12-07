/**
 * Шапка. Тумблер локального email/password. Сейчас выключен. Сервер читает этот флаг и сам файл server.ts ради почты не правят.
 * В APK не исполняется. Включать — только этот флаг и формы клиента. Схему Better Auth не трогать. Чужой учёт с этим не смешивать.
 */

/**
 * false. Пока ложь, сервер не поднимает почтовый вход. Это не «yurec-license». Чужой учёт с этим не смешивать.
 */
/**
 * Local email/password sign-in (this app's Better Auth DB — not the broker).
 *
 * Off by default. To enable: set `emailAndPasswordEnabled` to `true` below,
 * then build sign-up / sign-in forms with `authClient.signUp.email` /
 * `authClient.signIn.email` from `@/lib/auth/client` (see the auth skill).
 *
 * Do NOT edit `server.ts` for this — that file is frozen pre-wired config.
 */
export const emailAndPasswordEnabled = false;
