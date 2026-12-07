/**
 * Шапка. Запасной экран, если роут упал. Ключей нет, прогресс не трогает. Показывает message ошибки.
 * Зовут роутер как errorComponent. Прятать текст нельзя: иначе двор молча белый. Чужой учёт с этим не смешивать.
 */

import type { ErrorComponentProps } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";
/**
 * Верстка «Что-то сломалось» и message. Не пишет localStorage и не делает reload сам. Чужой учёт с этим не смешивать.
 */

export function AppErrorComponent({ error }: ErrorComponentProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-bg px-6 text-center text-fg">
      <span className="text-muted" aria-hidden="true">
        <TriangleAlert className="size-10" strokeWidth={2} />
      </span>
      <h1 className="font-sans text-lg font-semibold">Что-то сломалось</h1>
      <p className="max-w-md text-sm break-words text-muted">
        {error instanceof Error ? error.message : "Неожиданная ошибка. Обновите экран."}
      </p>
    </main>
  );
}
