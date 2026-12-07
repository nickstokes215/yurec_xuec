/*
 * Роут /login — вход в сборник превью.
 * Откуда открывается: когда закладки хотят привязаться к аккаунту. Чтение рассказов вход не требует.
 * Провайдеры берутся из src/lib/auth/client. Если authEnabled выключен, кнопок нет — так и задумано.
 * После входа колбэк ведёт на /saved, не на главную: человек пришёл за своими закладками.
 * Нельзя сломать: ветку «вход выключен». Не показывай мёртвые кнопки провайдера.
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { GROK_PROVIDERS, authEnabled, signIn } from "@/lib/auth/client";

export const Route = createFileRoute("/login")({ component: Login });

// Экран без своей сессии. Успех входа решает клиент auth, эта страница только зовёт signIn.
function Login() {
  return (
    <main className="flex min-h-dvh flex-col justify-center px-6">
      <p className="text-[11px] font-medium tracking-[0.16em] text-muted uppercase">Жизнь Юрца</p>
      <h1 className="mt-2 font-sans text-2xl font-semibold">Вход в сборник</h1>
      <p className="mt-2 text-sm text-muted">
        Закладки привяжутся к аккаунту. Рассказы можно читать и без входа.
      </p>

      {/* После входа — закладки. На главную не кидай: иначе человек не увидит, что аккаунт их подхватил. */}
      {/* Провайдер не подключён. Не рисуй фальшивую кнопку — входа всё равно не будет. */}
      <div className="mt-8 space-y-3">
        {authEnabled ? (
          GROK_PROVIDERS.map((p) => (
            <button
              key={p.providerId}
              type="button"
              onClick={() => signIn(p.providerId, { callbackURL: "/saved" })}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-accent text-sm font-medium text-accent-fg transition-transform duration-150 active:scale-[0.96]"
            >
              Продолжить через {p.label}
            </button>
          ))
        ) : (
          <p className="text-sm text-muted">Вход сейчас выключен.</p>
        )}
      </div>

      <Link to="/" className="mt-8 text-center text-sm text-muted hover:text-fg">
        Читать без аккаунта
      </Link>
    </main>
  );
}
