import type { PublicServicePoint, Report, Shelter, Zone } from './services/api';

export type Screen = 'home' | 'map' | 'about' | 'guide' | 'report' | 'track' | 'auth' | 'account' | 'profile' | 'donate' | 'admin';

export type Category = 'DOMESTIC_VIOLENCE' | 'CHILD_ABUSE' | 'SEXUAL_HARASSMENT' | 'PHYSICAL_ASSAULT' | 'EMERGENCY_PANIC_BUTTON';

export type Status = 'REPORTED' | 'VERIFIED_URGENT' | 'TEAM_DISPATCHED' | 'RESCUED_SAFE' | 'CLOSED_RESOLVED';

export interface MapData {
  servicePoints: PublicServicePoint[];
  zones: Zone[];
}

export interface AdminOverview {
  statusCounts: Array<{ status: string; total: number }>;
  shelters: { total: number; active: number; availableBeds: number };
}

export interface AdminShelter extends Shelter {
  isActive: boolean;
}

export interface SubmissionResult {
  reportId: number;
  status: string;
  message: string;
}

export interface AdminDetail {
  report: Report;
  history: Array<{ status: string; note: string | null; changedAt: string; changedBy: string | null }>;
  operations: Array<{ id: number; teamName: string; shelterName: string | null; summary: string | null; dispatchedAt: string }>;
}

export const categoryLabels: Record<Category, string> = {
  DOMESTIC_VIOLENCE: 'Kekerasan dalam rumah tangga',
  CHILD_ABUSE: 'Kekerasan terhadap anak',
  SEXUAL_HARASSMENT: 'Pelecehan seksual',
  PHYSICAL_ASSAULT: 'Kekerasan fisik',
  EMERGENCY_PANIC_BUTTON: 'Butuh bantuan darurat',
};

export const statusLabels: Record<string, string> = {
  REPORTED: 'Laporan diterima',
  VERIFIED_URGENT: 'Ditinjau sebagai prioritas',
  TEAM_DISPATCHED: 'Tim telah ditugaskan',
  RESCUED_SAFE: 'Korban dalam kondisi aman',
  CLOSED_RESOLVED: 'Penanganan selesai',
};

export const statusSequence: Status[] = [
  'REPORTED',
  'VERIFIED_URGENT',
  'TEAM_DISPATCHED',
  'RESCUED_SAFE',
  'CLOSED_RESOLVED',
];

export function safeDate(value?: string) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export function categoryName(value: string) {
  return categoryLabels[value as Category] || value.replaceAll('_', ' ').toLowerCase();
}
