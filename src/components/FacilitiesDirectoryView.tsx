import { useMemo, useState } from 'react';
import {
  ENTITLEMENT_DEFINITIONS,
  PLAN_DEFINITIONS,
} from '../data/facilities';
import {
  AuditLogEntry,
  EntitlementKey,
  FacilityRecord,
  FacilityStatus,
  PlanTierId,
} from '../types/facility';
import { AddFacilityModal } from './AddFacilityModal';
import { PlanTierBadge } from './PlanTierBadge';

type DirectoryTab = 'facilities' | 'matrix' | 'audit';

interface FacilitiesDirectoryViewProps {
  facilities: FacilityRecord[];
  auditLog: AuditLogEntry[];
  onSelectFacility: (facilityId: string) => void;
  onCreateFacility: (facility: FacilityRecord) => void;
  onToggleFacilityEntitlement: (
    facilityId: string,
    key: EntitlementKey,
  ) => void;
}

const STATUS_META: Record<
  FacilityStatus,
  { label: string; icon: string; className: string }
> = {
  active: {
    label: 'Active',
    icon: 'check_circle',
    className: 'text-success',
  },
  trial: {
    label: 'Trial',
    icon: 'schedule',
    className: 'text-warning',
  },
  past_due: {
    label: 'Past Due',
    icon: 'error',
    className: 'text-light-error',
  },
};

export function FacilitiesDirectoryView({
  facilities,
  auditLog,
  onSelectFacility,
  onCreateFacility,
  onToggleFacilityEntitlement,
}: FacilitiesDirectoryViewProps) {
  const [activeTab, setActiveTab] = useState<DirectoryTab>('facilities');
  const [searchQuery, setSearchQuery] = useState('');
  const [planFilter, setPlanFilter] = useState<'all' | PlanTierId>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | FacilityStatus>(
    'all',
  );
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const metrics = useMemo(() => {
    const totalDoctors = facilities.reduce(
      (sum, f) => sum + f.doctorsCount,
      0,
    );
    const totalBookings = facilities.reduce(
      (sum, f) => sum + f.monthlyBookings,
      0,
    );
    const totalMrr = facilities.reduce((sum, f) => {
      const plan = PLAN_DEFINITIONS[f.planTier];
      const monthlyRate =
        f.billingCycle === 'monthly'
          ? plan.monthlyPriceInr
          : Math.round(plan.annualPriceInr / 12);
      return sum + monthlyRate;
    }, 0);

    return {
      totalFacilities: facilities.length,
      totalDoctors,
      totalBookings,
      totalMrr,
    };
  }, [facilities]);

  const filteredFacilities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return facilities.filter((facility) => {
      const matchesPlan =
        planFilter === 'all' || facility.planTier === planFilter;
      const matchesStatus =
        statusFilter === 'all' || facility.status === statusFilter;
      const matchesSearch =
        !q ||
        facility.name.toLowerCase().includes(q) ||
        facility.location.toLowerCase().includes(q) ||
        facility.id.toLowerCase().includes(q);
      return matchesPlan && matchesStatus && matchesSearch;
    });
  }, [facilities, searchQuery, planFilter, statusFilter]);

  const clearFilters = () => {
    setSearchQuery('');
    setPlanFilter('all');
    setStatusFilter('all');
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Three-Zone Top Bar */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-gutter-lg py-gutter-md flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('facilities')}
            className="font-headline text-title-lg text-light-on-surface whitespace-nowrap shrink-0 cursor-pointer text-left"
          >
            MedCore Platform Admin
          </button>

          <nav
            aria-label="Admin sections"
            className="hidden md:flex items-center gap-6 text-label-lg"
          >
            <button
              type="button"
              onClick={() => setActiveTab('facilities')}
              className={`font-label py-1 border-b-2 transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'facilities'
                  ? 'border-light-primary text-light-primary'
                  : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Facilities Directory
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('matrix')}
              className={`font-label py-1 border-b-2 transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'matrix'
                  ? 'border-light-primary text-light-primary'
                  : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Entitlement Matrix
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('audit')}
              className={`font-label py-1 border-b-2 transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'audit'
                  ? 'border-light-primary text-light-primary'
                  : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Plan Audit Log
            </button>
          </nav>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <span
              className="material-symbols-outlined text-title-md"
              aria-hidden="true"
            >
              add
            </span>
            <span>Add Facility</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
        {/* Mobile section tabs */}
        <div className="flex md:hidden items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveTab('facilities')}
            className={`px-3 py-1.5 rounded border font-label text-label-md whitespace-nowrap shrink-0 ${
              activeTab === 'facilities'
                ? 'bg-light-primary text-light-on-primary border-light-primary'
                : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant'
            }`}
          >
            Facilities Directory
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('matrix')}
            className={`px-3 py-1.5 rounded border font-label text-label-md whitespace-nowrap shrink-0 ${
              activeTab === 'matrix'
                ? 'bg-light-primary text-light-on-primary border-light-primary'
                : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant'
            }`}
          >
            Entitlement Matrix
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`px-3 py-1.5 rounded border font-label text-label-md whitespace-nowrap shrink-0 ${
              activeTab === 'audit'
                ? 'bg-light-primary text-light-on-primary border-light-primary'
                : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant'
            }`}
          >
            Plan Audit Log
          </button>
        </div>

        {/* Page Title & Platform Metrics Strip */}
        <div className="flex flex-col gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Facilities &amp; Subscription Plans
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Configure tenant tiers, doctor seat quotas, and feature
              entitlements across clinical facilities.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            <div className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Total Facilities
              </span>
              <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                {metrics.totalFacilities}
              </span>
            </div>
            <div className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Active Doctors
              </span>
              <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                {metrics.totalDoctors.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Monthly Bookings
              </span>
              <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                {metrics.totalBookings.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Monthly Recurring Revenue
              </span>
              <span className="font-headline text-headline-md text-light-primary tabular-nums">
                ₹{metrics.totalMrr.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        {/* Directory View */}
        {activeTab === 'facilities' && (
          <section className="flex flex-col gap-gutter-md">
            {/* Search & Filters */}
            <div className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="relative flex-1 min-w-[240px]">
                <span
                  className="material-symbols-outlined text-title-md text-light-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search facility name, city, or tenant ID..."
                  className="w-full pl-9 pr-3 py-2 rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary"
                />
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <div
                  role="group"
                  aria-label="Filter by plan tier"
                  className="inline-flex items-center p-1 rounded border border-light-outline-variant bg-light-surface"
                >
                  {(
                    [
                      { id: 'all', label: 'All Plans' },
                      { id: 'starter', label: 'Starter' },
                      { id: 'pro', label: 'Pro' },
                      { id: 'enterprise', label: 'Enterprise' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPlanFilter(item.id)}
                      className={`px-3 py-1 rounded-sm font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer ${
                        planFilter === item.id
                          ? 'bg-light-primary text-light-on-primary'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <select
                  aria-label="Filter by billing status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'all' | FacilityStatus)
                  }
                  className="px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface font-label text-label-md text-light-on-surface focus:outline-none focus:border-light-primary cursor-pointer"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="trial">Trial</option>
                  <option value="past_due">Past Due</option>
                </select>
              </div>
            </div>

            {/* Facilities Table */}
            <div className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
              {filteredFacilities.length === 0 ? (
                <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                  <span
                    className="material-symbols-outlined text-headline-lg text-light-outline"
                    aria-hidden="true"
                  >
                    domain_disabled
                  </span>
                  <h2 className="font-headline text-title-lg text-light-on-surface">
                    No matching facilities found
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
                    Try adjusting your search query or clearing the plan and
                    status filters.
                  </p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-1 px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-label text-label-md hover:border-light-primary cursor-pointer"
                  >
                    Clear Filters
                  </button>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant bg-light-surface-container-low/60 font-label text-label-md text-light-on-surface-variant">
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">
                        Facility
                      </th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">
                        Tenant ID
                      </th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">
                        Plan Tier
                      </th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap text-right">
                        Doctors / Staff
                      </th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap text-right">
                        Monthly Bookings
                      </th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">
                        Entitlements
                      </th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">
                        Status
                      </th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {filteredFacilities.map((facility) => {
                      const enabledCount = ENTITLEMENT_DEFINITIONS.filter(
                        (def) => facility.entitlements[def.key],
                      ).length;
                      const statusMeta = STATUS_META[facility.status];

                      return (
                        <tr
                          key={facility.id}
                          className="hover:bg-light-surface-container-low/50 transition-colors duration-state-change"
                        >
                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => onSelectFacility(facility.id)}
                              className="text-left group cursor-pointer"
                            >
                              <div className="font-label text-label-lg text-light-on-surface group-hover:text-light-primary transition-colors">
                                {facility.name}
                              </div>
                              <div className="font-body text-body-sm text-light-on-surface-variant">
                                {facility.location}
                              </div>
                            </button>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-mono text-mono-sm text-light-primary px-2 py-0.5 rounded bg-light-surface-container whitespace-nowrap">
                              {facility.id}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <PlanTierBadge tier={facility.planTier} />
                          </td>
                          <td className="py-3.5 px-4 text-right font-body text-body-md text-light-on-surface tabular-nums whitespace-nowrap">
                            {facility.doctorsCount}{' '}
                            <span className="text-light-on-surface-variant">
                              / {facility.doctorQuota}
                            </span>{' '}
                            · {facility.staffCount} staff
                          </td>
                          <td className="py-3.5 px-4 text-right font-body text-body-md text-light-on-surface tabular-nums whitespace-nowrap">
                            {facility.monthlyBookings.toLocaleString('en-IN')}
                            <span className="text-light-on-surface-variant text-body-sm">
                              {' '}
                              / {facility.monthlyBookingCap.toLocaleString('en-IN')}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-body text-body-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                            {enabledCount} of {ENTITLEMENT_DEFINITIONS.length}{' '}
                            enabled
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 font-label text-label-md ${statusMeta.className}`}
                            >
                              <span
                                className="material-symbols-outlined text-title-md"
                                aria-hidden="true"
                              >
                                {statusMeta.icon}
                              </span>
                              <span>{statusMeta.label}</span>
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onSelectFacility(facility.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-label text-label-md hover:border-light-primary hover:text-light-primary transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <span>Manage Plan</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}

        {/* Entitlement Matrix View */}
        {activeTab === 'matrix' && (
          <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low/60 font-label text-label-md text-light-on-surface-variant">
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">
                    Facility
                  </th>
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">
                    Plan
                  </th>
                  {ENTITLEMENT_DEFINITIONS.map((def) => (
                    <th
                      key={def.key}
                      className="py-3 px-4 font-semibold text-center"
                    >
                      {def.title}
                    </th>
                  ))}
                  <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">
                    Configure
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {facilities.map((facility) => (
                  <tr
                    key={facility.id}
                    className="hover:bg-light-surface-container-low/50 transition-colors duration-state-change"
                  >
                    <td className="py-3 px-4">
                      <div className="font-label text-label-md text-light-on-surface">
                        {facility.name}
                      </div>
                      <div className="font-mono text-mono-sm text-light-on-surface-variant">
                        {facility.id}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <PlanTierBadge tier={facility.planTier} />
                    </td>
                    {ENTITLEMENT_DEFINITIONS.map((def) => (
                      <td key={def.key} className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          aria-label={`${def.title} for ${facility.name}`}
                          checked={facility.entitlements[def.key]}
                          onChange={() =>
                            onToggleFacilityEntitlement(facility.id, def.key)
                          }
                          className="w-4 h-4 rounded border-light-outline accent-light-primary text-light-primary focus:ring-light-primary cursor-pointer"
                        />
                      </td>
                    ))}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectFacility(facility.id)}
                        className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
                      >
                        Edit Plan
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* Plan Audit Log View */}
        {activeTab === 'audit' && (
          <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low/60 font-label text-label-md text-light-on-surface-variant">
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">
                    Timestamp
                  </th>
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">
                    Facility
                  </th>
                  <th className="py-3 px-4 font-semibold">Change Summary</th>
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">
                    Actor
                  </th>
                  <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">
                    Facility Plan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {auditLog.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-light-surface-container-low/50 transition-colors duration-state-change"
                  >
                    <td className="py-3 px-4 font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                      {new Intl.DateTimeFormat('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }).format(new Date(entry.timestamp))}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-label text-label-md text-light-on-surface">
                        {entry.facilityName}
                      </div>
                      <div className="font-mono text-mono-sm text-light-primary">
                        {entry.facilityId}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-body text-body-md text-light-on-surface">
                      {entry.summary}
                    </td>
                    <td className="py-3 px-4 font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">
                      {entry.actor}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectFacility(entry.facilityId)}
                        className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </main>

      <AddFacilityModal
        isOpen={isAddModalOpen}
        existingIds={facilities.map((f) => f.id)}
        onClose={() => setIsAddModalOpen(false)}
        onCreateFacility={(newFacility) => {
          onCreateFacility(newFacility);
          setIsAddModalOpen(false);
        }}
      />
    </div>
  );
}
