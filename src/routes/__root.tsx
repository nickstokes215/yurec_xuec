/*
 * Корневой роут превью «Жизнь Юрца». Все экраны садятся в Outlet внутри AppShell.
 * Откуда открывается: это оболочка, её не выбирают в меню — она есть всегда.
 * Читает только APP_VERSION из каталога (мета yurec-version) и тему из localStorage.
 * Нельзя сломать: мета yurec-version, инлайн-скрипт data-theme / data-wide, порядок AuthProvider → AppShell → Outlet.
 * data-wide=1 ставится при ширине ≥560 — складной экран. Версию в скрипт не пиши, она уже в мете.
 * Это веб-превью. Телефонный APK живёт отдельно в android/.../www/app.js и отсюда сам не обновится.
 */

import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { AppShell } from "@/components/app-shell";
import { applyTheme } from "@/lib/use-theme";
import { APP_VERSION } from "@/data/catalog";
import appCss from "../styles.css?url";

const APP_NAME = "Жизнь Юрца";

// Корень дерева роутов. head собирает мета и стили ещё до гидрации, чтобы двор не мигнул пустым.
export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: APP_NAME },
      {
        name: "description",
        content:
          "Сборник рассказов комедийной саги «Жизнь Юрца». Рассказы, ролики, песни и игра с улицы Шотмана.",
      },
      { name: "theme-color", content: "#0b0b0c" },
      // Метка сборки для оболочки. APP_VERSION берётся из changelog — не подставляй число руками.
      { name: "yurec-version", content: APP_VERSION },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: APP_NAME },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "apple-touch-icon", href: "/yurec-icon.jpg" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&family=Manrope:wght@500;600;700&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
    ],
  }),
  component: Root,
});

// Живая оболочка документа. Тема и ширина должны лечь раньше первой краски, иначе вспышка чужой темы.
function Root() {
  // На клиенте тема ещё раз сверяется с выбором. На сервере document нет — гидрацию не ломаем.
  if (typeof document !== "undefined") applyTheme();
  return (
    <html lang="ru" className="antialiased" suppressHydrationWarning>
      <head>
        <HeadContent />
        {/* До React: тема и data-wide. Ширина ≥560 — складной, data-wide=1. Ошибку localStorage глотаем, двор всё равно откроется. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('yurec-theme')||'dark';if(t==='system')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';if(t!=='light'&&t!=='dark'&&t!=='black'&&t!=='sepia'&&t!=='negative'&&t!=='eink')t='dark';document.documentElement.setAttribute('data-theme',t);document.documentElement.style.colorScheme=(t==='light'||t==='negative'||t==='eink')?'light':'dark';var w=Math.max(document.documentElement.clientWidth||0,window.innerWidth||0);document.documentElement.setAttribute('data-wide',w>=560?'1':'0');}catch(e){}})();`,
          }}
        />
      </head>
      <body className="bg-void font-sans text-fg">
        {/* Мост к хосту превью. В APK его нет — не переноси эту обвязку в телефонный app.js как обязательную. */}
        <PreviewHostBridge />
        {/* Сессия превью. Рассказы читаются и без входа, но закладки могут привязаться к аккаунту. */}
        <AuthProvider>
          <AppShell>
            <Outlet />
          </AppShell>
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  );
}
