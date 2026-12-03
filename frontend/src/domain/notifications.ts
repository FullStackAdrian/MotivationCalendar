/**
 * Dominio de avisos de tareas (notificaciones locales del móvil).
 * Funciones puras, sin dependencias de Expo: el cálculo del instante
 * del aviso vive aquí para poder testearse en los 4 proyectos de jest.
 */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Instante local del aviso a partir de `dueDate` (YYYY-MM-DD) y `dueTime` (HH:mm).
 * Devuelve null si falta alguno o no es válido. Sin fecha+hora no se programa
 * nada: mejor no avisar que despertar al usuario a medianoche por defecto.
 */
export function getTaskReminderTime(dueDate?: string | null, dueTime?: string | null): Date | null {
  if (!dueDate || !dueTime) return null;
  const dateMatch = DATE_RE.exec(dueDate.trim());
  const timeMatch = TIME_RE.exec(dueTime.trim());
  if (!dateMatch || !timeMatch) return null;
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const when = new Date(year, month - 1, day, hours, minutes, 0, 0);
  if (when.getFullYear() !== year || when.getMonth() !== month - 1 || when.getDate() !== day) return null;
  return when;
}

/** Identificador estable del aviso de una tarea (permite cancelar sin guardar estado). */
export function reminderIdentifier(taskId: string): string {
  return `task-${taskId}`;
}
