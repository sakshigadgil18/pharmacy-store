import { useEffect, useState } from 'react';
import { FacilitiesDirectoryView } from './components/FacilitiesDirectoryView';
import { ManageFacilityPlanView } from './components/ManageFacilityPlanView';
import {
  ENTITLEMENT_DEFINITIONS,
  INITIAL_AUDIT_LOG,
  INITIAL_FACILITIES,
} from './data/facilities';
import { AuditLogEntry, EntitlementKey, FacilityRecord } from './types/facility';

const STORAGE_FACILITIES_KEY = 'medcore_admin_facilities_v1';
const STORAGE_AUDIT_KEY = 'medcore_admin_audit_v1';

type ActiveRoute =
  | { view: 'manage'; facilityId: string }
  | { view: 'directory' };

function loadFacilities(): FacilityRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_FACILITIES_KEY);
    if (!raw) return INITIAL_FACILITIES;
    const parsed = JSON.parse(raw) as FacilityRecord[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : INITIAL_FACILITIES;
  } catch {
    return INITIAL_FACILITIES;
  }
}

function loadAuditLog(): AuditLogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_AUDIT_KEY);
    if (!raw) return INITIAL_AUDIT_LOG;
    const parsed = JSON.parse(raw) as AuditLogEntry[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : INITIAL_AUDIT_LOG;
  } catch {
    return INITIAL_AUDIT_LOG;
  }
}

export default function App() {
  const [facilities, setFacilities] = useState<FacilityRecord[]>(loadFacilities);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>(loadAuditLog);
  const [route, setRoute] = useState<ActiveRoute>({
    view: 'manage',
    facilityId: 'fac_nag_004',
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FACILITIES_KEY, JSON.stringify(facilities));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }, [facilities]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_AUDIT_KEY, JSON.stringify(auditLog));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }, [auditLog]);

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

  const appendAudit = (
    facilityId: string,
    facilityName: string,
    summary: string,
  ) => {
    const entry: AuditLogEntry = {
      id: `aud_${Date.now()}`,
      facilityId,
      facilityName,
      summary,
      actor: 'Platform Admin',
      timestamp: new Date().toISOString(),
    };
    setAuditLog((prev) => [entry, ...prev].slice(0, 50));
  };

  const handleSaveFacility = (
    updated: FacilityRecord,
    changeSummary: string,
  ) => {
    setFacilities((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    );
    appendAudit(updated.id, updated.name, changeSummary);
  };

  const handleCreateFacility = (created: FacilityRecord) => {
    setFacilities((prev) => [created, ...prev]);
    appendAudit(
      created.id,
      created.name,
      `Provisioned new tenant on ${created.planTier.toUpperCase()} plan`,
    );
    setRoute({ view: 'manage', facilityId: created.id });
  };

  const handleToggleFacilityEntitlement = (
    facilityId: string,
    key: EntitlementKey,
  ) => {
    const target = facilities.find((f) => f.id === facilityId);
    if (!target) return;

    const nextValue = !target.entitlements[key];
    const entitlementLabel =
      ENTITLEMENT_DEFINITIONS.find((def) => def.key === key)?.title ?? key;

    const updated: FacilityRecord = {
      ...target,
      entitlements: {
        ...target.entitlements,
        [key]: nextValue,
      },
      updatedAt: new Date().toISOString(),
    };

    setFacilities((prev) =>
      prev.map((item) => (item.id === facilityId ? updated : item)),
    );
    appendAudit(
      target.id,
      target.name,
      `${nextValue ? 'Enabled' : 'Disabled'} ${entitlementLabel}`,
    );
  };

  if (route.view === 'manage') {
    const selectedFacility =
      facilities.find((f) => f.id === route.facilityId) ?? facilities[0];

    return (
      <ManageFacilityPlanView
        facility={selectedFacility}
        onBackToFacilities={() => setRoute({ view: 'directory' })}
        onSaveFacility={handleSaveFacility}
      />
    );
  }

  return (
    <FacilitiesDirectoryView
      facilities={facilities}
      auditLog={auditLog}
      onSelectFacility={(facilityId) =>
        setRoute({ view: 'manage', facilityId })
      }
      onCreateFacility={handleCreateFacility}
      onToggleFacilityEntitlement={handleToggleFacilityEntitlement}
    />
  );
}
