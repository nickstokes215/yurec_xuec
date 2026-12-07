// Роутер «Жизнь Юрца». Его берёт точка входа и отдаёт всё дерево TanStack.
// Нельзя сломать scrollRestoration и defaultErrorComponent: без них скролл и экран ошибки живут сами по себе.
import { createRouter } from "@tanstack/react-router";
import { AppErrorComponent } from "@/lib/error-component";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  // Маршруты берутся из сгенерированного routeTree.gen. Этот файл руками не правят.
  return createRouter({ routeTree, defaultErrorComponent: AppErrorComponent, scrollRestoration: true });
}
