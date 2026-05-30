import type {
  AuthUser,
  ChildProfile,
  Session,
  Statement,
  Task,
  TaskAssignment,
  Wallet,
} from '../types/domain';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3333';

type RequestOptions = RequestInit & { skipAuth?: boolean };

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const session = JSON.parse(localStorage.getItem('task-cash-session') || '{}')?.state?.session as
    | Session
    | undefined;

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
      ...(!options.skipAuth && session?.accessToken
        ? { Authorization: `Bearer ${session.accessToken}` }
        : {}),
    },
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message ?? 'Erro inesperado');
  }

  return response.json();
}

export const api = {
  login: (payload: { email: string; password: string }) =>
    request<Session>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    }),
  register: (payload: { name: string; email: string; password: string; familyName: string }) =>
    request<Session>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    }),
  forgotPassword: (payload: { email: string }) =>
    request<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    }),
  resetPassword: (payload: { token: string; password: string }) =>
    request<{ ok: boolean }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    }),
  logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
  me: () => request<AuthUser>('/auth/me'),
  guardianDashboard: () =>
    request<{
      monthKey: string;
      totalsByChild: Array<{
        childId: string;
        name: string;
        avatarUrl?: string | null;
        balanceCents: number;
        goalCents: number;
        level: number;
        streakDays: number;
      }>;
      pendingApprovals: TaskAssignment[];
      totalProjectedCents: number;
      completedToday: number;
      weeklyPerformance: Array<{ day: string; total: number }>;
      paymentHistory: Array<{ id: string; amountCents: number; paidAt: string; child: ChildProfile }>;
    }>('/dashboard/guardian'),
  childDashboard: () =>
    request<{
      child: ChildProfile;
      monthKey: string;
      balanceCents: number;
      goalProgress: number;
      upcomingTasks: TaskAssignment[];
      completedTasks: TaskAssignment[];
      transactions: Array<{ id: string; amountCents: number; description: string; occurredAt: string }>;
      ranking: Array<{ rank: number; childId: string; name: string; balanceCents: number }>;
      motivation: string;
    }>('/dashboard/child'),
  children: () => request<ChildProfile[]>('/families/children'),
  family: () =>
    request<{ id: string; name: string; inviteCode: string; children: ChildProfile[] }>(
      '/families/current',
    ),
  updateFamily: (payload: { name?: string }) =>
    request('/families/current', { method: 'PATCH', body: JSON.stringify(payload) }),
  createChild: (payload: {
    name: string;
    age: number;
    monthlyGoalCents: number;
    email?: string;
    password?: string;
  }) => request<ChildProfile>('/families/children', { method: 'POST', body: JSON.stringify(payload) }),
  tasks: () => request<Array<Task | TaskAssignment>>('/tasks'),
  createTask: (payload: unknown) =>
    request<Task>('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  updateTask: (id: string, payload: unknown) =>
    request<Task>(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteTask: (id: string) => request<Task>(`/tasks/${id}`, { method: 'DELETE' }),
  submitTask: (assignmentId: string, payload: { observation?: string; proofPhotoUrl?: string }) =>
    request<TaskAssignment>(`/tasks/assignments/${assignmentId}/submit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  pendingApprovals: () => request<TaskAssignment[]>('/tasks/approvals/pending'),
  approveTask: (assignmentId: string, payload: { approvedRewardCents?: number; note?: string }) =>
    request<TaskAssignment>(`/tasks/approvals/${assignmentId}/approve`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  rejectTask: (assignmentId: string, payload: { reason: string }) =>
    request<TaskAssignment>(`/tasks/approvals/${assignmentId}/reject`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  wallet: (childId?: string) =>
    request<{ monthKey: string; wallets: Wallet[]; ranking: Array<{ rank: number; childId: string; name: string; balanceCents: number }> }>(
      `/rewards/wallet${childId ? `?childId=${childId}` : ''}`,
    ),
  statements: () => request<Statement[]>('/statements'),
  closeMonth: (childId: string, payload: { monthKey?: string }) =>
    request<Statement>(`/statements/${childId}/close`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  reopenStatement: (statementId: string) =>
    request<Statement>(`/statements/${statementId}/reopen`, {
      method: 'POST',
      body: JSON.stringify({ confirm: true }),
    }),
  markPaid: (statementId: string, payload: { amountCents?: number; method?: string; notes?: string }) =>
    request(`/statements/${statementId}/mark-paid`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
