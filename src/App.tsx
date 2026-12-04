import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ApiClientError,
  AuthUser,
  createFacilityApi,
  fetchAuditLogs,
  fetchCurrentUser,
  fetchFacilities,
  getStoredToken,
  loginAdmin,
  setStoredToken,
  toggleFacilityEntitlementApi,
  updateFacilityPlanApi,
} from './api/client';
import { FacilitiesDirectoryView } from './components/FacilitiesDirectoryView';
import { ManageFacilityPlanView } from './components/ManageFacilityPlanView';
import { AuditLogEntry, EntitlementKey, FacilityRecord } from './types/facility';

type ActiveRoute =
  | { view: 'manage'; facilityId: string }
  | { view: 'directory' };

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [facilities, setFacilities] = useState<FacilityRecord[]>([]);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [route, setRoute] = useState<ActiveRoute>({
    view: 'manage',
    facilityId: 'fac_nag_004',
  });

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const loadConsoleData = useCallback(async () => {
    setIsLoadingData(true);
    setApiError(null);
    try {
      const [loadedFacilities, loadedAuditLogs] = await Promise.all([
        fetchFacilities(),
        fetchAuditLogs(),
      ]);
      setFacilities(loadedFacilities);
      setAuditLog(loadedAuditLogs);
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 401) {
        setStoredToken(null);
        setUser(null);
        return;
      }
      setApiError(
        error instanceof Error
          ? error.message
          : 'Failed to load MedCore platform data.',
      );
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecked(true);
      return;
    }

    fetchCurrentUser()
      .then((currentUser) => {
        setUser(currentUser);
        return loadConsoleData();
      })
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => {
        setAuthChecked(true);
      });
  }, [loadConsoleData]);

  useEffect(() => {
    if (route.view === 'manage') {
      const activeFacility = facilities.find((f) => f.id === route.facilityId);
      document.title = activeFacility
        ? `Manage Facility Plan (${activeFacility.name}) — MedCore Platform Admin`
        : 'Manage Facility Plan — MedCore Platform Admin';
    } else {
      document.title = 'Facilities & Plans — MedCore Platform Admin';
    }
  }, [route, facilities]);

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    setLoginError(null);
    setIsSigningIn(true);
    try {
      const result = await loginAdmin(email.trim(), password);
      setUser(result.user);
      setPassword('');
      await loadConsoleData();
    } catch (error) {
      setLoginError(
        error instanceof Error ? error.message : 'Unable to sign in.',
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = () => {
    setStoredToken(null);
    setUser(null);
    setFacilities([]);
    setAuditLog([]);
    setApiError(null);
  };

  const handleSaveFacility = async (
    updated: FacilityRecord,
    _changeSummary: string,
  ) => {
    setApiError(null);
    try {
      const result = await updateFacilityPlanApi(updated.id, {
        planTier: updated.planTier,
        billingCycle: updated.billingCycle,
        status: updated.status,
        doctorQuota: updated.doctorQuota,
        staffQuota: updated.staffQuota,
        monthlyBookingCap: updated.monthlyBookingCap,
        entitlements: updated.entitlements,
      });

      setFacilities((prev) =>
        prev.map((item) =>
          item.id === result.facility.id ? result.facility : item,
        ),
      );
      setAuditLog((prev) => [result.auditEntry, ...prev].slice(0, 50));
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : 'Failed to save facility plan.',
      );
    }
  };

  const handleCreateFacility = async (draft: FacilityRecord) => {
    setApiError(null);
    try {
      const result = await createFacilityApi({
        name: draft.name,
        location: draft.location,
        cityCode: draft.cityCode,
        planTier: draft.planTier,
        billingCycle: draft.billingCycle,
        status: draft.status === 'trial' ? 'trial' : 'active',
        doctorsCount: draft.doctorsCount,
        staffCount: draft.staffCount,
      });

      setFacilities((prev) => [result.facility, ...prev]);
      setAuditLog((prev) => [result.auditEntry, ...prev].slice(0, 50));
      setRoute({ view: 'manage', facilityId: result.facility.id });
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : 'Failed to provision facility.',
      );
    }
  };

  const handleToggleFacilityEntitlement = async (
    facilityId: string,
    key: EntitlementKey,
  ) => {
    setApiError(null);
    try {
      const result = await toggleFacilityEntitlementApi(facilityId, key);
      setFacilities((prev) =>
        prev.map((item) =>
          item.id === facilityId ? result.facility : item,
        ),
      );
      setAuditLog((prev) => [result.auditEntry, ...prev].slice(0, 50));
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : 'Failed to update entitlement.',
      );
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface text-light-on-surface-variant font-body text-body-md">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface px-gutter-md">
        <div className="w-full max-w-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              MedCore Platform Admin
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">
              Sign in with your platform administrator account to manage facility
              plans and entitlements.
            </p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-gutter-md">
            {loginError && (
              <div
                role="alert"
                className="rounded bg-light-error-container px-gutter-sm py-gutter-xs text-light-on-error-container font-body text-body-sm"
              >
                {loginError}
              </div>
            )}

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">
                Admin Email
              </span>
              <input
                type="email"
                required
                autoComplete="username"
                placeholder="admin@medcore.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">
                Password
              </span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </label>

            <button
              type="submit"
              disabled={isSigningIn}
              className="w-full px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer disabled:opacity-60"
            >
              {isSigningIn ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (isLoadingData && facilities.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface text-light-on-surface-variant font-body text-body-md">
        Loading facility records...
      </div>
    );
  }

  const errorBanner = apiError ? (
    <div
      role="alert"
      className="bg-light-error-container text-light-on-error-container px-gutter-lg py-gutter-xs font-body text-body-sm flex items-center justify-between gap-4"
    >
      <span>{apiError}</span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setApiError(null)}
          className="font-label text-label-sm underline cursor-pointer"
        >
          Dismiss
        </button>
        <button
          type="button"
          onClick={handleSignOut}
          className="font-label text-label-sm underline cursor-pointer"
        >
          Sign Out
        </button>
      </div>
    </div>
  ) : null;

  if (route.view === 'manage' && facilities.length > 0) {
    const selectedFacility =
      facilities.find((f) => f.id === route.facilityId) ?? facilities[0];

    return (
      <>
        {errorBanner}
        <ManageFacilityPlanView
          facility={selectedFacility}
          onBackToFacilities={() => setRoute({ view: 'directory' })}
          onSaveFacility={handleSaveFacility}
        />
      </>
    );
  }

  return (
    <>
      {errorBanner}
      <FacilitiesDirectoryView
        facilities={facilities}
        auditLog={auditLog}
        onSelectFacility={(facilityId) =>
          setRoute({ view: 'manage', facilityId })
        }
        onCreateFacility={handleCreateFacility}
        onToggleFacilityEntitlement={handleToggleFacilityEntitlement}
      />
    </>
  );
}
