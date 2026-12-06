const configuredApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '');
export const API_URL = configuredApiUrl || '/api';

export interface User {
  id: number;
  name: string;
  username?: string;
  phoneNumber?: string | null;
  ageYears?: number | null;
  profilePhotoData?: string | null;
  role: 'CITIZEN' | 'ADMIN_UPTD_PPA' | 'RESCUE_OFFICER' | 'VICTIM_ADVOCATE';
}

export interface Report {
  id: number;
  category: string;
  urgency: 'NORMAL' | 'URGENT';
  status: string;
  notes?: string;
  locationDescription?: string | null;
  lng?: number;
  lat?: number;
  reportedAt: string;
  updatedAt?: string;
  reporterName?: string | null;
  reporterUsername?: string | null;
}

export interface Shelter {
  id: number;
  title: string;
  hotline: string;
  capacity: number;
  occupied: number;
  lng: number;
  lat: number;
  isActive?: boolean;
}

export interface DonationRecord {
  id: number;
  donationCode: string;
  amount: number;
  paymentMethod: 'BNI' | 'BRI' | 'BCA' | 'MANDIRI' | 'QRIS';
  status: 'WAITING_PAYMENT' | 'PAID' | 'CANCELLED';
  createdAt: string;
  confirmedAt: string | null;
}

export interface PublicServicePoint {
  id: number;
  name: string;
  type: 'DPPPAKB' | 'UPTD_PPA' | 'POLICE' | 'HOSPITAL' | 'OTHER';
  address: string;
  hotline: string | null;
  officialUrl: string | null;
  lng: number;
  lat: number;
  isActive?: boolean;
}

export interface Zone {
  id: number;
  label: string;
  riskLevel: 'LOW_RISK' | 'MEDIUM_RISK' | 'HIGH_ALERT_HOTSPOT';
  geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon;
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error('Tidak dapat mengakses API. Periksa server, alamat API, dan pengaturan CORS.');
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Permintaan gagal (${response.status}).`);
  }
  return payload as T;
}
