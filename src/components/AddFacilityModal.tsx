import { FormEvent, useState } from 'react';
import { PLAN_DEFINITIONS } from '../data/facilities';
import {
  BillingCycle,
  FacilityRecord,
  FacilityStatus,
  PlanTierId,
} from '../types/facility';

interface AddFacilityModalProps {
  isOpen: boolean;
  existingIds: string[];
  onClose: () => void;
  onCreateFacility: (facility: FacilityRecord) => void;
}

export function AddFacilityModal({
  isOpen,
  existingIds,
  onClose,
  onCreateFacility,
}: AddFacilityModalProps) {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [cityCode, setCityCode] = useState('nag');
  const [planTier, setPlanTier] = useState<PlanTierId>('pro');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [status, setStatus] = useState<FacilityStatus>('active');
  const [doctorsCount, setDoctorsCount] = useState(6);
  const [staffCount, setStaffCount] = useState(4);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const generateUniqueId = (code: string) => {
    const cleanCode =
      code
        .toLowerCase()
        .replace(/[^a-z]/g, '')
        .slice(0, 3) || 'cli';
    let index = existingIds.length + 1;
    let candidate = `fac_${cleanCode}_${String(index).padStart(3, '0')}`;
    while (existingIds.includes(candidate)) {
      index += 1;
      candidate = `fac_${cleanCode}_${String(index).padStart(3, '0')}`;
    }
    return candidate;
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedLocation = location.trim();

    if (!trimmedName || !trimmedLocation) {
      setError('Please enter both a facility name and neighborhood/city.');
      return;
    }

    const plan = PLAN_DEFINITIONS[planTier];
    const safeDoctors = Math.max(1, Number(doctorsCount) || 1);
    const safeStaff = Math.max(1, Number(staffCount) || 1);

    const newFacility: FacilityRecord = {
      id: generateUniqueId(cityCode),
      name: trimmedName,
      location: trimmedLocation,
      cityCode: cityCode.toLowerCase().slice(0, 3) || 'cli',
      doctorsCount: safeDoctors,
      staffCount: safeStaff,
      monthlyBookings: 0,
      doctorQuota: Math.max(safeDoctors, plan.defaultDoctorQuota),
      staffQuota: Math.max(safeStaff, plan.defaultStaffQuota),
      monthlyBookingCap: plan.defaultMonthlyBookingCap,
      planTier,
      billingCycle,
      status,
      entitlements: {
        smsReminders: plan.includedEntitlements.includes('smsReminders'),
        signedRxPdf: plan.includedEntitlements.includes('signedRxPdf'),
        whatsappAlerts: plan.includedEntitlements.includes('whatsappAlerts'),
        multiBranchIsolation: plan.includedEntitlements.includes(
          'multiBranchIsolation',
        ),
      },
      updatedAt: new Date().toISOString(),
    };

    onCreateFacility(newFacility);
    setName('');
    setLocation('');
    setCityCode('nag');
    setPlanTier('pro');
    setBillingCycle('monthly');
    setStatus('active');
    setDoctorsCount(6);
    setStaffCount(4);
    setError(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-facility-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/40 p-gutter-md"
    >
      <div className="w-full max-w-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between border-b border-light-outline-variant pb-gutter-sm">
          <div>
            <h2
              id="add-facility-title"
              className="font-headline text-title-lg text-light-on-surface"
            >
              Provision New Facility Tenant
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Create a MedCore clinic record and assign its initial plan tier.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-lg">
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          {error && (
            <div className="rounded bg-light-error-container px-gutter-sm py-gutter-xs text-light-on-error-container font-body text-body-sm">
              {error}
            </div>
          )}

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface">
              Facility Name
            </span>
            <input
              type="text"
              placeholder="e.g. Wardha Road Heart & Care Clinic"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              className="w-full px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
            <label className="sm:col-span-2 flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">
                Neighborhood &amp; City
              </span>
              <input
                type="text"
                placeholder="e.g. Dharampeth, Nagpur"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setError(null);
                }}
                className="w-full px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">
                Region Code
              </span>
              <select
                value={cityCode}
                onChange={(e) => setCityCode(e.target.value)}
                className="w-full px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface font-mono text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary"
              >
                <option value="nag">nag (Nagpur)</option>
                <option value="pun">pun (Pune)</option>
                <option value="mum">mum (Mumbai)</option>
                <option value="blr">blr (Bengaluru)</option>
                <option value="hyd">hyd (Hyderabad)</option>
                <option value="nsk">nsk (Nashik)</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">
                Plan Tier
              </span>
              <select
                value={planTier}
                onChange={(e) => setPlanTier(e.target.value as PlanTierId)}
                className="w-full px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              >
                <option value="starter">Starter Clinic</option>
                <option value="pro">Pro Clinic</option>
                <option value="enterprise">Enterprise Group</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">
                Billing Cycle
              </span>
              <select
                value={billingCycle}
                onChange={(e) =>
                  setBillingCycle(e.target.value as BillingCycle)
                }
                className="w-full px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              >
                <option value="monthly">Monthly</option>
                <option value="annual">Annual</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">
                Initial Status
              </span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as FacilityStatus)}
                className="w-full px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              >
                <option value="active">Active</option>
                <option value="trial">Trial</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">
                Doctors Onboarding
              </span>
              <input
                type="number"
                min={1}
                max={200}
                value={doctorsCount}
                onChange={(e) => setDoctorsCount(Number(e.target.value))}
                className="w-full px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">
                Support Staff
              </span>
              <input
                type="number"
                min={1}
                max={200}
                value={staffCount}
                onChange={(e) => setStaffCount(Number(e.target.value))}
                className="w-full px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary"
              />
            </label>
          </div>

          <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={onClose}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
            >
              Create Facility
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
