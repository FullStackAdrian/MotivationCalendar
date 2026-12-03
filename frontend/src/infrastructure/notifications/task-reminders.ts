/**
 * Programador de avisos locales (expo-notifications).
 * Nunca lanza: si no hay fecha/hora, no hay permiso o falla el
 * programador, devuelve null / no hace nada para no romper el flujo
 * de la tarea (crear/borrar/completar).
 */
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getTaskReminderTime, reminderIdentifier } from '@/domain/notifications';

export interface TaskReminderInput {
  id: string;
  title: string;
  dueDate?: string | null;
  dueTime?: string | null;
}

async function ensurePermissions(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const next = await Notifications.requestPermissionsAsync();
    return next.granted;
  } catch {
    return false;
  }
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Recordatorios',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  } catch {
    // Sin canal el aviso puede no mostrarse, pero no debe romper el flujo.
  }
}

/**
 * Programa el aviso de una tarea en su fecha+hora. Devuelve el identificador
 * del aviso o null si no se programó nada (sin fecha, sin permiso o error).
 */
export async function scheduleTaskReminder(task: TaskReminderInput): Promise<string | null> {
  try {
    const when = getTaskReminderTime(task.dueDate ?? null, task.dueTime ?? null);
    if (!when) return null;
    if (!(await ensurePermissions())) return null;
    await ensureAndroidChannel();
    const identifier = reminderIdentifier(task.id);
    const dateLabel = task.dueDate ?? '';
    const timeLabel = task.dueTime ? ` a las ${task.dueTime}` : '';
    return await Notifications.scheduleNotificationAsync({
      identifier,
      content: { title: task.title, body: `Vence el ${dateLabel}${timeLabel}` },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
    });
  } catch {
    return null;
  }
}

/** Cancela el aviso de una tarea. Nunca lanza. */
export async function cancelTaskReminder(taskId: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(reminderIdentifier(taskId));
  } catch {
    // Sin aviso pendiente no hay nada que cancelar.
  }
}
