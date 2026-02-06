import { AppState } from './types';

const API_BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export async function loadAllData(): Promise<AppState> {
  return request<AppState>('/all-data');
}

export async function loginUser(email: string, password: string) {
  return request('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

function getEndpoint(key: keyof AppState): string {
  const map: Record<string, string> = {
    users: '/users',
    departments: '/departments',
    employees: '/employees',
    stock: '/stock',
    movements: '/movements',
    assets: '/assets',
    equipments: '/equipments',
    certificates: '/certificates',
    ppes: '/ppes',
    ppeDeliveries: '/ppe-deliveries',
  };
  return map[key] || `/${key}`;
}

export async function apiAdd<T>(key: keyof AppState, item: Partial<T>): Promise<T> {
  const { id, ...data } = item as any;
  return request<T>(getEndpoint(key), {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function apiUpdate<T extends { id: string | number }>(key: keyof AppState, item: T): Promise<T> {
  const { id, ...data } = item as any;
  return request<T>(`${getEndpoint(key)}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function apiDelete(key: keyof AppState, id: string | number): Promise<void> {
  await request(`${getEndpoint(key)}/${id}`, { method: 'DELETE' });
}
