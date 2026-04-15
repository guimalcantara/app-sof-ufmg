/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type QuestionType = 'likert' | 'simNao';

export interface Question {
  id: string;
  cat: string;
  texto: string;
  tipo: QuestionType;
}

export interface CategoryResult {
  soma: number;
  totalPerguntas: number;
  pct: number;
}

export interface QuizResult {
  total: number;
  categories: Record<string, CategoryResult>;
  respostas: Record<string, number>;
  timestamp: number;
}

export type UserRole = 'admin' | 'sof_consultant' | 'consultant' | 'user';

export interface UserData {
  uid?: string;
  nome: string;
  email: string;
  celular: string;
  role?: UserRole;
}

export type SlotStatus = 
  | 'aberto' 
  | 'reservado' 
  | 'aguardando_aceite_consultor' 
  | 'confirmado' 
  | 'indisponivel' 
  | 'cancelado';

export interface Slot {
  id: string;
  label: string;
  timestamp: number;
  status: SlotStatus;
  consultantEmails: string[];
  confirmedBy?: string[];
  dia: string;
  inicio: string;
  fim: string;
  eventoId?: string;
  logs?: string[];
  bookings?: Record<string, SlotStatus>;
  calculatedDate?: Date;
}

export type AppointmentStatus = 
  | 'pendente' 
  | 'aprovado' 
  | 'confirmado' 
  | 'cancelado' 
  | 'email_enviado' 
  | 'evento_criado' 
  | 'falha_envio';

export interface Appointment {
  id: string;
  userId: string;
  slotId: string;
  date?: string;
  status: AppointmentStatus;
  consultorEmail?: string;
  timestamp: number;
  logs?: string[];
  waitlistPreferences?: string;
}
