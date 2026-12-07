/**
 * Шапка. Одно поле ввода на два кода: сначала пробует разработчика, потом платную лицензию. Слова не хранит — их сверки в secret-gate.
 * Успех разработчика уже включает лицензию внутри unlockDeveloper, до unlockPaid дело не доходит. Чужой ввод — false, ключи не меняются.
 * Зовут экран кода. Перепутать порядок — код разработчика запишется только как «yurec-license» и не откроет «yurec-dev». Чужой учёт с этим не смешивать.
 */

import { unlockPaid } from "@/lib/use-paid";
import { unlockDeveloper } from "@/lib/use-settings";
/**
 * trim, пустое — false. Иначе unlockDeveloper, и только при провале unlockPaid. Оба сами пишут свои ключи. Чужой учёт с этим не смешивать.
 */

export function applyLicenseKey(value: string): boolean {
  const v = value.trim();
  if (!v) return false;
  if (unlockDeveloper(v)) return true;
  return unlockPaid(v);
}
