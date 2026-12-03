import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import axios from 'axios';
import { useAuth } from '../src/contexts/auth-context';
import { describeNative } from './helpers/projects';
import KanbanScreen from '../src/screens/kanban-screen';
import {
  cancelTaskReminder,
  scheduleTaskReminder,
} from '../src/infrastructure/notifications/task-reminders';

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn(), back: jest.fn() }),
}));

jest.mock('../src/contexts/auth-context', () => ({
  useAuth: jest.fn(),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../src/infrastructure/notifications/task-reminders', () => ({
  scheduleTaskReminder: jest.fn(),
  cancelTaskReminder: jest.fn(),
}));

jest.mock('axios', () => {
  const instance = {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
    interceptors: { request: { use: jest.fn() }, response: { use: jest.fn() } },
  };
  return { create: jest.fn(() => instance), __instance: instance };
});

const mockUseAuth = jest.mocked(useAuth);
const mockSchedule = jest.mocked(scheduleTaskReminder);
const mockCancel = jest.mocked(cancelTaskReminder);
const http = (): { get: jest.Mock; post: jest.Mock; patch: jest.Mock; delete: jest.Mock } =>
  (axios as unknown as { __instance: { get: jest.Mock; post: jest.Mock; patch: jest.Mock; delete: jest.Mock } }).__instance;

function authState(overrides: Partial<ReturnType<typeof useAuth>> = {}): ReturnType<typeof useAuth> {
  return {
    user: { id: 'u1', username: 'alice', email: 'a@b.com' },
    loading: false,
    sessionExpired: false,
    login: jest.fn(),
    register: jest.fn(),
    logout: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

const board = {
  id: 'b1',
  name: 'Sprint',
  columns: [{ id: 'c1', name: 'Todo', color: '#64748b', position: 0, isDone: false, isPaused: false }],
  tasks: [{ id: 't1', title: 'Vieja', columnId: 'c1', priority: 'medium' as const, tags: [] }],
};

function mockBoard() {
  http().get.mockImplementation((url: string) => {
    if (url === '/api/kanban/boards') return Promise.resolve({ data: [{ id: 'b1', name: 'Sprint', columns: [] }] });
    if (url === '/api/kanban/boards/b1') return Promise.resolve({ data: board });
    return Promise.resolve({ data: [] });
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockUseAuth.mockReturnValue(authState());
});

describeNative('Task reminders wiring', () => {
  it('crear una tarea con fecha y hora programa su aviso con el id creado', async () => {
    mockBoard();
    http().post.mockResolvedValue({ data: { id: 't9' } });
    mockSchedule.mockResolvedValue('task-t9');
    const { getByText, getByPlaceholderText, getAllByDisplayValue, findByText } = render(<KanbanScreen />);
    await findByText('Vieja');
    fireEvent.press(getByText('Nueva tarea'));
    fireEvent.changeText(getAllByDisplayValue('')[0], 'Entregar informe');
    fireEvent.changeText(getByPlaceholderText('YYYY-MM-DD'), '2026-12-10');
    fireEvent.changeText(getByPlaceholderText('HH:mm'), '09:30');
    fireEvent.press(getByText('Crear tarea'));
    await waitFor(() =>
      expect(mockSchedule).toHaveBeenCalledWith(
        expect.objectContaining({ id: 't9', title: 'Entregar informe', dueDate: '2026-12-10', dueTime: '09:30' })
      )
    );
  });

  it('crear una tarea sin fecha no programa nada', async () => {
    mockBoard();
    http().post.mockResolvedValue({ data: { id: 't9' } });
    const { getByText, getAllByDisplayValue, findByText } = render(<KanbanScreen />);
    await findByText('Vieja');
    fireEvent.press(getByText('Nueva tarea'));
    fireEvent.changeText(getAllByDisplayValue('')[0], 'Sin fecha');
    fireEvent.press(getByText('Crear tarea'));
    await waitFor(() => expect(http().post).toHaveBeenCalled());
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it('borrar una tarea cancela su aviso', async () => {
    mockBoard();
    http().delete.mockResolvedValue({ data: {} });
    const { getByTestId, findByText } = render(<KanbanScreen />);
    await findByText('Vieja');
    fireEvent.press(getByTestId('task-detail-t1'));
    await findByText('Detalle de tarea');
    fireEvent.press(getByTestId('task-delete'));
    fireEvent.press(getByTestId('task-delete-confirm'));
    await waitFor(() => expect(http().delete).toHaveBeenCalledWith('/api/kanban/tasks/t1', undefined));
    await waitFor(() => expect(mockCancel).toHaveBeenCalledWith('t1'));
  });

  it('completar una tarea cancela su aviso', async () => {
    mockBoard();
    http().post.mockResolvedValue({ data: {} });
    const { getByTestId, getByText, findByText } = render(<KanbanScreen />);
    await findByText('Vieja');
    fireEvent.press(getByTestId('task-detail-t1'));
    await findByText('Detalle de tarea');
    fireEvent.press(getByText('Completar'));
    await waitFor(() => expect(http().post).toHaveBeenCalledWith('/api/kanban/tasks/t1/complete', {}, undefined));
    await waitFor(() => expect(mockCancel).toHaveBeenCalledWith('t1'));
  });
});
