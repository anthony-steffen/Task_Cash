import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { AssignmentStatus, Difficulty, Frequency, TaskCategory } from '../types/domain';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function currency(cents: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100);
}

export function dateShort(value?: string | null) {
  if (!value) return 'Sem prazo';
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(new Date(value));
}

export const frequencyLabel: Record<Frequency, string> = {
  ONCE: 'Unica',
  DAILY: 'Diaria',
  WEEKLY: 'Semanal',
  MONTHLY: 'Mensal',
};

export const categoryLabel: Record<TaskCategory, string> = {
  HOUSE: 'Casa',
  STUDIES: 'Estudos',
  BEHAVIOR: 'Comportamento',
  HEALTH: 'Saude',
  RESPONSIBILITY: 'Responsabilidade',
  EXTRA: 'Extra',
};

export const difficultyLabel: Record<Difficulty, string> = {
  EASY: 'Facil',
  MEDIUM: 'Media',
  HARD: 'Dificil',
  EPIC: 'Epica',
};

export const statusLabel: Record<AssignmentStatus, string> = {
  PENDING: 'Pendente',
  SUBMITTED: 'Em aprovacao',
  APPROVED: 'Aprovada',
  REJECTED: 'Rejeitada',
  EXPIRED: 'Expirada',
};

export const statusTone: Record<AssignmentStatus, 'neutral' | 'warning' | 'success' | 'danger'> = {
  PENDING: 'neutral',
  SUBMITTED: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  EXPIRED: 'danger',
};
