import { FormEvent, useEffect, useState } from 'react';
import {
  ENTITLEMENT_DEFINITIONS,
  PLAN_DEFINITIONS,
} from '../data/facilities';
import {
  BillingCycle,
  EntitlementKey,
  FacilityEntitlements,
  FacilityRecord,
  FacilityStatus,
  PlanTierId,
} from '../types/facility';
import { PlanTierBadge } from './PlanTierBadge';

interface ManageFacilityPlanViewProps {
  facility: FacilityRecord;
  onBackToFacilities: () => void;
  onSaveFacility: (updated: FacilityRecord, changeSummary: string) => void;
}

const PLAN_ORDER: PlanTierId[] = ['starter', 'pro', 'enterprise'];

export function ManageFacilityPlanView({
  facility,
  onBackToFacilities,
  onSaveFacility,
}: ManageFacilityPlanViewProps) {
  const [planTier, setPlanTier] = useState<PlanTierId>(facility.planTier);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    facility.billingCycle,
  );
  const [status, setStatus] = useState<FacilityStatus>(facility.status);
  const [doctorQuota, setDoctorQuota] = useState<number>(facility.doctorQuota);
  const [staffQuota, setStaffQuota] = useState<number>(facility.staffQuota);
  const [monthlyBookingCap, setMonthlyBookingCap] = useState<number>(
    facility.monthlyBookingCap,
  );
  const [entitlements, setEntitlements] = useState<FacilityEntitlements>({
    ...facility.entitlements,
  });
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  useEffect(() => {
    setPlanTier(facility.planTier);
    setBillingCycle(facility.billingCycle);
    setStatus(facility.status);
    setDoctorQuota(facility.doctorQuota);
    setStaffQuota(facility.staffQuota);
    setMonthlyBookingCap(facility.monthlyBookingCap);
    setEntitlements({ ...facility.entitlements });
    setSaveNotice(null);
  }, [facility]);

  const isDirty =
    planTier !== facility.planTier ||
    billingCycle !== facility.billingCycle ||
    status !== facility.status ||
    doctorQuota !== facility.doctorQuota ||
    staffQuota !== facility.staffQuota ||
    monthlyBookingCap !== facility.monthlyBookingCap ||
    ENTITLEMENT_DEFINITIONS.some(
      (def) => entitlements[def.key] !== facility.entitlements[def.key],
    );

  const handlePlanSelect = (nextTier: PlanTierId) => {
    const plan = PLAN_DEFINITIONS[nextTier];
    setPlanTier(nextTier);
    setDoctorQuota(Math.max(facility.doctorsCount, plan.defaultDoctorQuota));
    setStaffQuota(Math.max(facility.staffCount, plan.defaultStaffQuota));
    setMonthlyBookingCap(
      Math.max(facility.monthlyBookings, plan.defaultMonthlyBookingCap),
    );
    setSaveNotice(null);
  };

  const handleApplyPlanDefaults = () => {
    const plan = PLAN_DEFINITIONS[planTier];
    const nextEntitlements: FacilityEntitlements = {
      smsReminders: plan.includedEntitlements.includes('smsReminders'),
      signedRxPdf: plan.includedEntitlements.includes('signedRxPdf'),
      whatsappAlerts: plan.includedEntitlements.includes('whatsappAlerts'),
      multiBranchIsolation: plan.includedEntitlements.includes(
        'multiBranchIsolation',
      ),
    };
    setEntitlements(nextEntitlements);
    setDoctorQuota(Math.max(facility.doctorsCount, plan.defaultDoctorQuota));
    setStaffQuota(Math.max(facility.staffCount, plan.defaultStaffQuota));
    setMonthlyBookingCap(
      Math.max(facility.monthlyBookings, plan.defaultMonthlyBookingCap),
    );
    setSaveNotice(null);
  };

  const handleToggleEntitlement = (key: EntitlementKey) => {
    setEntitlements((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
    setSaveNotice(null);
  };

  const handleReset = () => {
    setPlanTier(facility.planTier);
    setBillingCycle(facility.billingCycle);
    setStatus(facility.status);
    setDoctorQuota(facility.doctorQuota);
    setStaffQuota(facility.staffQuota);
    setMonthlyBookingCap(facility.monthlyBookingCap);
    setEntitlements({ ...facility.entitlements });
    setSaveNotice(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const enabledTitles = ENTITLEMENT_DEFINITIONS.filter(
      (def) => entitlements[def.key],
    ).map((def) => def.title.split(' ')[0]);

    const planName = PLAN_DEFINITIONS[planTier].name;
    const enabledCount = ENTITLEMENT_DEFINITIONS.filter(
      (def) => entitlements[def.key],
    ).length;

    const summary =
      planTier !== facility.planTier
        ? `Updated plan to ${planName} (${enabledCount}/4 entitlements active)`
        : `Saved ${planName} entitlements (${enabledTitles.length > 0 ? `${enabledCount} enabled` : 'none enabled'})`;

    const updatedFacility: FacilityRecord = {
      ...facility,
      planTier,
      billingCycle,
      status,
      doctorQuota: Math.max(1, Number(doctorQuota) || 1),
      staffQuota: Math.max(1, Number(staffQuota) || 1),
      monthlyBookingCap: Math.max(100, Number(monthlyBookingCap) || 100),
      entitlements: { ...entitlements },
      updatedAt: new Date().toISOString(),
    };

    onSaveFacility(updatedFacility, summary);
    setSaveNotice(
      `Saved ${planName} plan and ${enabledCount} active entitlement${enabledCount === 1 ? '' : 's'} for ${facility.name}.`,
    );
  };

  const formattedUpdated = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(facility.updatedAt));

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Contextual Task Flow Header */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <button
              type="button"
              onClick={onBackToFacilities}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-label text-label-md hover:border-light-primary transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <span
                className="material-symbols-outlined text-title-md"
                aria-hidden="true"
              >
                arrow_back
              </span>
              <span>Back to Facilities</span>
            </button>
            <div className="min-w-0">
              <h1 className="font-headline text-title-lg text-light-on-surface truncate">
                Manage Facility Plan &amp; Entitlements
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                {facility.name} · {facility.location}
              </p>
            </div>
          </div>

          <span className="font-mono text-mono-sm text-light-primary px-gutter-sm py-gutter-xs rounded bg-light-surface-container whitespace-nowrap shrink-0">
            {facility.id}
          </span>
        </div>
      </header>

      {/* Focused Single-Column Form */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-md">
        {saveNotice && (
          <div
            role="status"
            className="rounded-md bg-light-secondary-container/45 border border-light-secondary/35 px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm"
          >
            <div className="flex items-center gap-gutter-sm text-light-on-secondary-container font-body text-body-md">
              <span
                className="material-symbols-outlined text-title-md text-light-secondary"
                aria-hidden="true"
              >
                check_circle
              </span>
              <span>{saveNotice}</span>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={onBackToFacilities}
                className="font-label text-label-md text-light-secondary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                View in Directory
              </button>
              <button
                type="button"
                onClick={() => setSaveNotice(null)}
                aria-label="Dismiss notification"
                className="text-light-on-secondary-container/70 hover:text-light-on-secondary-container p-1 cursor-pointer"
              >
                <span
                  className="material-symbols-outlined text-title-md"
                  aria-hidden="true"
                >
                  close
                </span>
              </button>
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg"
        >
          {/* Facility Header Summary */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                {facility.name}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                {facility.doctorsCount} Doctors · {facility.staffCount} Staff ·{' '}
                {facility.monthlyBookings.toLocaleString('en-IN')} monthly
                bookings
              </p>
            </div>
            <PlanTierBadge tier={planTier} />
          </div>

          {/* Subscription Plan Selector */}
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <h3 className="font-label text-label-lg text-light-on-surface">
                Subscription Plan
              </h3>
              <div className="flex items-center gap-gutter-md">
                <button
                  type="button"
                  onClick={handleApplyPlanDefaults}
                  className="font-label text-label-md text-light-primary hover:text-light-primary-container hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Apply tier defaults
                </button>
                <div
                  role="group"
                  aria-label="Billing Cycle"
                  className="inline-flex items-center p-0.5 rounded border border-light-outline-variant bg-light-surface"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setBillingCycle('monthly');
                      setSaveNotice(null);
                    }}
                    className={`px-2.5 py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer ${
                      billingCycle === 'monthly'
                        ? 'bg-light-primary text-light-on-primary'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBillingCycle('annual');
                      setSaveNotice(null);
                    }}
                    className={`px-2.5 py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer ${
                      billingCycle === 'annual'
                        ? 'bg-light-primary text-light-on-primary'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    Annual
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              {PLAN_ORDER.map((tierId) => {
                const plan = PLAN_DEFINITIONS[tierId];
                const isSelected = planTier === tierId;
                const displayPrice =
                  billingCycle === 'monthly'
                    ? plan.monthlyPriceInr
                    : Math.round(plan.annualPriceInr / 12);

                return (
                  <button
                    key={tierId}
                    type="button"
                    onClick={() => handlePlanSelect(tierId)}
                    aria-pressed={isSelected}
                    className={`flex flex-col items-start gap-1 p-gutter-md rounded border text-left transition-colors duration-state-change cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                      isSelected
                        ? 'border-light-primary bg-light-surface-container-low'
                        : 'border-light-outline-variant bg-light-surface hover:border-light-outline'
                    }`}
                  >
                    <div className="w-full flex items-center justify-between gap-2">
                      <span className="font-label text-label-md text-light-on-surface">
                        {plan.name}
                      </span>
                      {isSelected && (
                        <span
                          className="material-symbols-outlined text-title-md text-light-primary"
                          aria-hidden="true"
                        >
                          radio_button_checked
                        </span>
                      )}
                      {!isSelected && (
                        <span
                          className="material-symbols-outlined text-title-md text-light-outline"
                          aria-hidden="true"
                        >
                          radio_button_unchecked
                        </span>
                      )}
                    </div>
                    <div className="font-headline text-title-md text-light-primary tabular-nums">
                      ₹{displayPrice.toLocaleString('en-IN')}
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        /mo
                      </span>
                    </div>
                    <div className="font-body text-body-sm text-light-on-surface-variant">
                      {plan.tagline}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feature Entitlements Checklist */}
          <div className="flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-lg text-light-on-surface">
              Feature Entitlements
            </h3>

            {ENTITLEMENT_DEFINITIONS.map((item) => {
              const checked = entitlements[item.key];
              return (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-gutter-md p-gutter-md rounded border border-light-outline-variant bg-light-surface hover:border-light-outline transition-colors duration-state-change cursor-pointer"
                >
                  <div>
                    <div className="font-label text-label-md text-light-on-surface">
                      {item.title}
                    </div>
                    <div className="font-body text-body-sm text-light-on-surface-variant">
                      {item.description}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleEntitlement(item.key)}
                    className="w-4 h-4 rounded border-light-outline accent-light-primary text-light-primary focus:ring-light-primary shrink-0 cursor-pointer"
                  />
                </label>
              );
            })}
          </div>

          {/* Capacity Quotas & Tenant Status */}
          <div className="flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-lg text-light-on-surface">
              Seat Quotas &amp; Tenant Status
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Doctor Quota
                </span>
                <input
                  type="number"
                  min={facility.doctorsCount}
                  max={500}
                  value={doctorQuota}
                  onChange={(e) => {
                    setDoctorQuota(Number(e.target.value));
                    setSaveNotice(null);
                  }}
                  className="w-full px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Staff Quota
                </span>
                <input
                  type="number"
                  min={facility.staffCount}
                  max={500}
                  value={staffQuota}
                  onChange={(e) => {
                    setStaffQuota(Number(e.target.value));
                    setSaveNotice(null);
                  }}
                  className="w-full px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Booking Cap / mo
                </span>
                <input
                  type="number"
                  min={100}
                  step={100}
                  value={monthlyBookingCap}
                  onChange={(e) => {
                    setMonthlyBookingCap(Number(e.target.value));
                    setSaveNotice(null);
                  }}
                  className="w-full px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Billing Status
                </span>
                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value as FacilityStatus);
                    setSaveNotice(null);
                  }}
                  className="w-full px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                >
                  <option value="active">Active</option>
                  <option value="trial">Trial</option>
                  <option value="past_due">Past Due</option>
                </select>
              </label>
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-gutter-md border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm text-body-sm text-light-on-surface-variant tabular-nums">
              {isDirty ? (
                <>
                  <span className="text-warning font-medium">
                    Unsaved changes
                  </span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                </>
              ) : (
                <span>Last updated {formattedUpdated}</span>
              )}
            </div>

            <div className="flex items-center justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={onBackToFacilities}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <span>Save Entitlements</span>
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
