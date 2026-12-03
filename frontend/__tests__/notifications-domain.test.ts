import { describe, expect, it } from '@jest/globals';
import { getTaskReminderTime, reminderIdentifier } from '../src/domain/notifications';

describe('getTaskReminderTime', () => {
  it('combina fecha y hora en un Date local', () => {
    expect(getTaskReminderTime('2026-12-10', '09:30')?.getTime()).toBe(new Date(2026, 11, 10, 9, 30).getTime());
  });

  it('devuelve null sin fecha o sin hora (sin alarmas a medianoche por defecto)', () => {
    expect(getTaskReminderTime(null, '09:30')).toBeNull();
    expect(getTaskReminderTime('2026-12-10', null)).toBeNull();
    expect(getTaskReminderTime('', '')).toBeNull();
  });

  it('rechaza fechas y horas inválidas', () => {
    expect(getTaskReminderTime('2026-13-40', '09:30')).toBeNull();
    expect(getTaskReminderTime('2026-02-29', '09:30')).toBeNull();
    expect(getTaskReminderTime('2024-02-29', '09:30')?.getTime()).toBe(new Date(2024, 1, 29, 9, 30).getTime());
    expect(getTaskReminderTime('2026-12-10', '25:00')).toBeNull();
    expect(getTaskReminderTime('2026-12-10', '9:30')).toBeNull();
    expect(getTaskReminderTime('10/12/2026', '09:30')).toBeNull();
  });
});

describe('reminderIdentifier', () => {
  it('deriva un identificador estable por tarea', () => {
    expect(reminderIdentifier('t1')).toBe('task-t1');
  });
});
