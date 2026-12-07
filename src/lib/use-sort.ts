/**
 * Шапка. Хук сортировки полки. Сам ключ живёт в каталоге: «yurec-sort-mode» (old, new, az, za) и наследие «yurec-newest».
 * Хук только читает на маунте и по кругу пишет через writeSortMode. До эффекта режим old, чтобы сервер и клиент не разошлись в первом кадре.
 * Перепутать с порядком игр — полка рассказов начнёт хранить id квестов.
 */

import { useCallback, useEffect, useState } from "react";
import { cycleSortMode, readSortMode, writeSortMode, type SortMode } from "@/data/catalog";
/**
 * Возвращает mode и cycle. cycle берёт следующий из SORT_MODES и пишет оба ключа каталога. Подписки на чужие вкладки нет.
 */

export function useSortMode() {
  const [mode, setMode] = useState<SortMode>("old");

  useEffect(() => {
    setMode(readSortMode());
  }, []);

  const cycle = useCallback(() => {
    setMode((current) => {
      const next = cycleSortMode(current);
      writeSortMode(next);
      return next;
    });
  }, []);

  return { mode, cycle };
}
