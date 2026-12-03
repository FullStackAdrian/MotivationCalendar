import * as Notifications from 'expo-notifications';
import { describeNative } from './helpers/projects';
import {
  cancelTaskReminder,
  scheduleTaskReminder,
} from '../src/infrastructure/notifications/task-reminders';
import { getTaskReminderTime } from '../src/domain/notifications';

jest.mock(
  'expo-notifications',
  () => ({
    getPermissionsAsync: jest.fn(),
    requestPermissionsAsync: jest.fn(),
    scheduleNotificationAsync: jest.fn(),
    cancelScheduledNotificationAsync: jest.fn(),
    setNotificationChannelAsync: jest.fn(),
    AndroidImportance: { DEFAULT: 3 },
    SchedulableTriggerInputTypes: { DATE: 'date' },
  }),
  { virtual: true }
);

const mockSchedule = jest.mocked(Notifications.scheduleNotificationAsync);
const mockCancel = jest.mocked(Notifications.cancelScheduledNotificationAsync);
const mockGetPermissions = jest.mocked(Notifications.getPermissionsAsync);
const mockRequestPermissions = jest.mocked(Notifications.requestPermissionsAsync);

beforeEach(() => {
  jest.clearAllMocks();
  mockGetPermissions.mockResolvedValue({ granted: true } as never);
});

describeNative('Task reminders scheduler', () => {
  it('no programa nada sin fecha y hora de vencimiento', async () => {
    const id = await scheduleTaskReminder({ id: 't1', title: 'Sin fecha' });
    expect(id).toBeNull();
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it('pide permiso y programa con identificador estable y trigger exacto', async () => {
    mockGetPermissions.mockResolvedValue({ granted: false } as never);
    mockRequestPermissions.mockResolvedValue({ granted: true } as never);
    mockSchedule.mockResolvedValue('task-t9');
    const when = getTaskReminderTime('2026-12-10', '09:30')!;
    const id = await scheduleTaskReminder({ id: 't9', title: 'Entregar', dueDate: '2026-12-10', dueTime: '09:30' });
    expect(mockRequestPermissions).toHaveBeenCalled();
    expect(mockSchedule).toHaveBeenCalledWith(
      expect.objectContaining({ identifier: 'task-t9', trigger: expect.objectContaining({ date: when }) })
    );
    expect(mockSchedule).toHaveBeenCalledWith(
      expect.objectContaining({ content: expect.objectContaining({ title: expect.stringContaining('Entregar') }) })
    );
    expect(id).toBe('task-t9');
  });

  it('no programa si el permiso se deniega', async () => {
    mockGetPermissions.mockResolvedValue({ granted: false } as never);
    mockRequestPermissions.mockResolvedValue({ granted: false } as never);
    const id = await scheduleTaskReminder({ id: 't1', title: 'X', dueDate: '2026-12-10', dueTime: '09:30' });
    expect(id).toBeNull();
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it('nunca rompe el flujo aunque el programador falle', async () => {
    mockSchedule.mockRejectedValueOnce(new Error('boom'));
    const id = await scheduleTaskReminder({ id: 't1', title: 'X', dueDate: '2026-12-10', dueTime: '09:30' });
    expect(id).toBeNull();
  });

  it('cancela por identificador de tarea sin lanzar errores', async () => {
    mockCancel.mockResolvedValue(undefined as never);
    await expect(cancelTaskReminder('t1')).resolves.toBeUndefined();
    expect(mockCancel).toHaveBeenCalledWith('task-t1');
  });
});
