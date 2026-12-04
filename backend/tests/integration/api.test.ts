import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { createTestServer, TestContext } from '../fixtures/testApp.ts';

async function jsonRequest<T = unknown>(
  baseUrl: string,
  path: string,
  init: RequestInit = {},
): Promise<{ status: number; body: T }> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const body = (await response.json()) as T;
  return { status: response.status, body };
}

describe('MedCore Backend API integration', () => {
  let ctx: TestContext;
  let adminToken: string;
  let viewerToken: string;

  beforeEach(async () => {
    ctx = await createTestServer();

    const adminLogin = await jsonRequest<{
      success: boolean;
      data: { token: string; user: { role: string } };
    }>(ctx.baseUrl, '/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: ctx.config.adminEmail,
        password: ctx.config.adminPassword,
      }),
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.data.token;

    const viewerLogin = await jsonRequest<{
      success: boolean;
      data: { token: string; user: { role: string } };
    }>(ctx.baseUrl, '/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: ctx.config.viewerEmail,
        password: ctx.config.viewerPassword,
      }),
    });
    assert.equal(viewerLogin.status, 200);
    viewerToken = viewerLogin.body.data.token;
  });

  afterEach(async () => {
    await ctx.close();
  });

  it('serves health check publicly', async () => {
    const res = await jsonRequest<{
      success: boolean;
      data: { status: string; database: string };
    }>(ctx.baseUrl, '/api/v1/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'ok');
    assert.equal(res.body.data.database, 'connected');
  });

  it('rejects unauthenticated requests and invalid credentials', async () => {
    const noAuth = await jsonRequest<{ success: boolean; code: string }>(
      ctx.baseUrl,
      '/api/v1/facilities',
    );
    assert.equal(noAuth.status, 401);
    assert.equal(noAuth.body.code, 'UNAUTHORIZED');

    const badLogin = await jsonRequest<{ success: boolean; code: string }>(
      ctx.baseUrl,
      '/api/v1/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({
          email: ctx.config.adminEmail,
          password: 'wrong-password',
        }),
      },
    );
    assert.equal(badLogin.status, 401);
    assert.equal(badLogin.body.code, 'INVALID_CREDENTIALS');

    const me = await jsonRequest<{
      success: boolean;
      data: { user: { email: string; role: string } };
    }>(ctx.baseUrl, '/api/v1/auth/me', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(me.status, 200);
    assert.equal(me.body.data.user.email, ctx.config.adminEmail);
  });

  it('lists facilities with filtering, search, metrics, and plans catalog', async () => {
    const plansRes = await jsonRequest<{
      success: boolean;
      data: { plans: Record<string, unknown>; entitlements: unknown[] };
    }>(ctx.baseUrl, '/api/v1/plans', {
      headers: { Authorization: `Bearer ${viewerToken}` },
    });
    assert.equal(plansRes.status, 200);
    assert.equal(plansRes.body.data.entitlements.length, 4);

    const listRes = await jsonRequest<{
      success: boolean;
      data: {
        facilities: Array<{ id: string; planTier: string; status: string }>;
        metrics: { totalFacilities: number; totalMrr: number };
      };
    }>(ctx.baseUrl, '/api/v1/facilities?planTier=pro&search=nagpur', {
      headers: { Authorization: `Bearer ${viewerToken}` },
    });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.facilities.length, 1);
    assert.equal(listRes.body.data.facilities[0].id, 'fac_nag_004');
    // Metrics reflect total platform facilities even when table is filtered
    assert.equal(listRes.body.data.metrics.totalFacilities, 8);
  });

  it('enforces RBAC: viewer cannot mutate facilities', async () => {
    const createRes = await jsonRequest<{ success: boolean; code: string }>(
      ctx.baseUrl,
      '/api/v1/facilities',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${viewerToken}` },
        body: JSON.stringify({
          name: 'Blocked Clinic',
          location: 'Pune',
          cityCode: 'pun',
          planTier: 'starter',
          billingCycle: 'monthly',
          status: 'trial',
          doctorsCount: 2,
          staffCount: 2,
        }),
      },
    );
    assert.equal(createRes.status, 403);
    assert.equal(createRes.body.code, 'FORBIDDEN');
  });

  it('provisions a facility and records an atomic audit log entry', async () => {
    const res = await jsonRequest<{
      success: boolean;
      data: {
        facility: {
          id: string;
          doctorQuota: number;
          staffQuota: number;
          monthlyBookings: number;
          entitlements: Record<string, boolean>;
        };
        auditEntry: { facilityId: string; actor: string; summary: string };
      };
    }>(ctx.baseUrl, '/api/v1/facilities', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Wardha Road Heart & Care Clinic',
        location: 'Dharampeth, Nagpur',
        cityCode: 'nag',
        planTier: 'pro',
        billingCycle: 'monthly',
        status: 'active',
        doctorsCount: 25,
        staffCount: 4,
      }),
    });

    assert.equal(res.status, 201);
    assert.match(res.body.data.facility.id, /^fac_nag_\d{3}$/);
    // doctorQuota expands to at least doctorsCount (25 > pro default 20)
    assert.equal(res.body.data.facility.doctorQuota, 25);
    assert.equal(res.body.data.facility.staffQuota, 15);
    assert.equal(res.body.data.facility.monthlyBookings, 0);
    assert.equal(res.body.data.facility.entitlements.signedRxPdf, true);
    assert.equal(res.body.data.facility.entitlements.whatsappAlerts, false);
    assert.equal(res.body.data.auditEntry.actor, ctx.config.adminName);

    const auditRes = await jsonRequest<{
      success: boolean;
      data: { auditLogs: Array<{ facilityId: string }> };
    }>(
      ctx.baseUrl,
      `/api/v1/audit-logs?facilityId=${res.body.data.facility.id}`,
      {
        headers: { Authorization: `Bearer ${adminToken}` },
      },
    );
    assert.equal(auditRes.status, 200);
    assert.equal(auditRes.body.data.auditLogs.length, 1);
  });

  it('updates facility plan and rejects quota below active usage with 422', async () => {
    const invalidQuota = await jsonRequest<{
      success: boolean;
      code: string;
      errors: Array<{ field: string }>;
    }>(ctx.baseUrl, '/api/v1/facilities/fac_nag_004/plan', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        planTier: 'starter',
        billingCycle: 'monthly',
        status: 'active',
        doctorQuota: 5, // fac_nag_004 has 12 active doctors
        staffQuota: 15,
        monthlyBookingCap: 3500,
        entitlements: {
          smsReminders: true,
          signedRxPdf: false,
          whatsappAlerts: false,
          multiBranchIsolation: false,
        },
      }),
    });
    assert.equal(invalidQuota.status, 422);
    assert.equal(invalidQuota.body.code, 'BUSINESS_RULE_VIOLATION');

    const validUpdate = await jsonRequest<{
      success: boolean;
      data: {
        facility: { planTier: string; billingCycle: string; doctorQuota: number };
        auditEntry: { summary: string };
      };
    }>(ctx.baseUrl, '/api/v1/facilities/fac_nag_004/plan', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        planTier: 'enterprise',
        billingCycle: 'annual',
        status: 'active',
        doctorQuota: 60,
        staffQuota: 45,
        monthlyBookingCap: 15000,
        entitlements: {
          smsReminders: true,
          signedRxPdf: true,
          whatsappAlerts: true,
          multiBranchIsolation: true,
        },
      }),
    });
    assert.equal(validUpdate.status, 200);
    assert.equal(validUpdate.body.data.facility.planTier, 'enterprise');
    assert.equal(validUpdate.body.data.facility.billingCycle, 'annual');
    assert.match(validUpdate.body.data.auditEntry.summary, /Enterprise Group/);
  });

  it('toggles single entitlement and records audit entry', async () => {
    const toggleRes = await jsonRequest<{
      success: boolean;
      data: {
        facility: { entitlements: { whatsappAlerts: boolean } };
        auditEntry: { summary: string };
      };
    }>(ctx.baseUrl, '/api/v1/facilities/fac_nag_004/entitlements/whatsappAlerts', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({}),
    });

    assert.equal(toggleRes.status, 200);
    assert.equal(toggleRes.body.data.facility.entitlements.whatsappAlerts, true);
    assert.equal(
      toggleRes.body.data.auditEntry.summary,
      'Enabled WhatsApp Clinical Alerts',
    );
  });

  it('returns consistent 400 and 404 error shapes and supports pagination', async () => {
    const pagedRes = await jsonRequest<{
      success: boolean;
      data: {
        facilities: Array<{ id: string }>;
        pagination: { page: number; limit: number; total: number; totalPages: number };
      };
    }>(ctx.baseUrl, '/api/v1/facilities?page=2&limit=3', {
      headers: { Authorization: `Bearer ${viewerToken}` },
    });
    assert.equal(pagedRes.status, 200);
    assert.equal(pagedRes.body.data.facilities.length, 3);
    assert.equal(pagedRes.body.data.pagination.page, 2);
    assert.equal(pagedRes.body.data.pagination.total, 8);
    assert.equal(pagedRes.body.data.pagination.totalPages, 3);

    const singleRes = await jsonRequest<{
      success: boolean;
      data: { facility: { id: string; name: string } };
    }>(ctx.baseUrl, '/api/v1/facilities/fac_nag_004', {
      headers: { Authorization: `Bearer ${viewerToken}` },
    });
    assert.equal(singleRes.status, 200);
    assert.equal(singleRes.body.data.facility.id, 'fac_nag_004');

    const invalidCreate = await jsonRequest<{
      success: boolean;
      code: string;
      errors: Array<{ field: string }>;
    }>(ctx.baseUrl, '/api/v1/facilities', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'A',
        location: '',
        cityCode: '1234',
        planTier: 'invalid',
        billingCycle: 'weekly',
        status: 'past_due',
        doctorsCount: 0,
        staffCount: 0,
      }),
    });
    assert.equal(invalidCreate.status, 400);
    assert.equal(invalidCreate.body.code, 'VALIDATION_ERROR');
    assert.ok(invalidCreate.body.errors.length >= 6);

    const notFoundFacility = await jsonRequest<{
      success: boolean;
      code: string;
    }>(ctx.baseUrl, '/api/v1/facilities/fac_xyz_999', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(notFoundFacility.status, 404);
    assert.equal(notFoundFacility.body.code, 'NOT_FOUND');

    const badRoute = await jsonRequest<{ success: boolean; code: string }>(
      ctx.baseUrl,
      '/api/v1/nonexistent',
    );
    assert.equal(badRoute.status, 404);
    assert.equal(badRoute.body.code, 'NOT_FOUND');

    const badJsonRes = await fetch(`${ctx.baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad json',
    });
    assert.equal(badJsonRes.status, 400);
    const badJsonBody = (await badJsonRes.json()) as { code: string };
    assert.equal(badJsonBody.code, 'VALIDATION_ERROR');
  });
});

describe('rate limiting', () => {
  it('blocks excessive login attempts with 429', async () => {
    const ctx = await createTestServer({ enableRateLimit: true });
    try {
      let lastStatus = 0;
      for (let i = 0; i < 21; i += 1) {
        const res = await jsonRequest(ctx.baseUrl, '/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: ctx.config.adminEmail,
            password: 'wrong-password',
          }),
        });
        lastStatus = res.status;
      }
      assert.equal(lastStatus, 429);
    } finally {
      await ctx.close();
    }
  });
});
