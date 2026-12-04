import {
  AuditLogEntry,
  BillingCycle,
  EntitlementKey,
  FacilityEntitlements,
  FacilityRecord,
  FacilityStatus,
  PlanTierId,
} from '../types/facility';

const TOKEN_STORAGE_KEY = 'medcore_admin_token_v1';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'platform_admin' | 'viewer';
}

interface ApiSuccess<T> {
  success: true;
  data: T;
}

interface ApiFailure {
  success: false;
  message: string;
  code: string;
  errors?: Array<{ field: string; message: string }>;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function getStoredToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  const responseBody = await response.text();
  let json: ApiSuccess<T> | ApiFailure;

  try {
    json = JSON.parse(responseBody) as ApiSuccess<T> | ApiFailure;
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }

    const responseType = response.headers.get('content-type') || 'unknown content type';
    const responseMessage = responseBody.trim()
      ? `non-JSON (${responseType})`
      : 'an empty response';
    throw new ApiClientError(
      response.status,
      'INVALID_API_RESPONSE',
      `The API returned ${responseMessage} (HTTP ${response.status}). Check that VITE_API_BASE_URL points to the running backend.`,
    );
  }

  if (!response.ok || !json.success) {
    const failure = json as ApiFailure;
    throw new ApiClientError(
      response.status,
      failure.code || 'API_ERROR',
      failure.message || 'Request failed',
    );
  }

  return json.data;
}

export async function loginAdmin(
  email: string,
  password: string,
): Promise<{ token: string; user: AuthUser }> {
  const data = await apiRequest<{ token: string; user: AuthUser }>(
    '/api/v1/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    },
  );
  setStoredToken(data.token);
  return data;
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const data = await apiRequest<{ user: AuthUser }>('/api/v1/auth/me');
  return data.user;
}

export async function fetchFacilities(): Promise<FacilityRecord[]> {
  const data = await apiRequest<{ facilities: FacilityRecord[] }>(
    '/api/v1/facilities?limit=100',
  );
  return data.facilities;
}

export async function fetchAuditLogs(): Promise<AuditLogEntry[]> {
  const data = await apiRequest<{ auditLogs: AuditLogEntry[] }>(
    '/api/v1/audit-logs?limit=50',
  );
  return data.auditLogs;
}

export interface CreateFacilityPayload {
  name: string;
  location: string;
  cityCode: string;
  planTier: PlanTierId;
  billingCycle: BillingCycle;
  status: 'active' | 'trial';
  doctorsCount: number;
  staffCount: number;
}

export async function createFacilityApi(
  payload: CreateFacilityPayload,
): Promise<{ facility: FacilityRecord; auditEntry: AuditLogEntry }> {
  return apiRequest<{ facility: FacilityRecord; auditEntry: AuditLogEntry }>(
    '/api/v1/facilities',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export interface UpdateFacilityPlanPayload {
  planTier: PlanTierId;
  billingCycle: BillingCycle;
  status: FacilityStatus;
  doctorQuota: number;
  staffQuota: number;
  monthlyBookingCap: number;
  entitlements: FacilityEntitlements;
}

export async function updateFacilityPlanApi(
  facilityId: string,
  payload: UpdateFacilityPlanPayload,
): Promise<{ facility: FacilityRecord; auditEntry: AuditLogEntry }> {
  return apiRequest<{ facility: FacilityRecord; auditEntry: AuditLogEntry }>(
    `/api/v1/facilities/${encodeURIComponent(facilityId)}/plan`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  );
}

export async function toggleFacilityEntitlementApi(
  facilityId: string,
  key: EntitlementKey,
): Promise<{ facility: FacilityRecord; auditEntry: AuditLogEntry }> {
  return apiRequest<{ facility: FacilityRecord; auditEntry: AuditLogEntry }>(
    `/api/v1/facilities/${encodeURIComponent(facilityId)}/entitlements/${encodeURIComponent(key)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({}),
    },
  );
}
