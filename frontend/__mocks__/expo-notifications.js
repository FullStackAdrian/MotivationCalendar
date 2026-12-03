/**
 * Mock manual del módulo nativo `expo-notifications`.
 * El módulo real requiere código nativo (ExpoNotificationChannelManager)
 * que no existe en el entorno jest, así que cualquier suite que importe
 * (transitivamente) el programador de avisos lo necesita.
 * Las suites que verifican el scheduler lo sustituyen con su propio
 * `jest.mock('expo-notifications', factory)`, que tiene prioridad.
 */
module.exports = {
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
};
