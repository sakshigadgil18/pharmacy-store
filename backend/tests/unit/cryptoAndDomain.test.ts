import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { describe, it } from 'node:test';
import { loadEnv } from '../../src/config/env.ts';
import { SEED_FACILITIES } from '../../src/constants/plans.ts';
import {
  calculatePlatformMetrics,
  generateUniqueFacilityId,
} from '../../src/services/facility.service.ts';
import {
  hashPassword,
  signJwt,
  verifyJwt,
  verifyPassword,
} from '../../src/utils/crypto.ts';

describe('env configuration', () => {
  it('rejects weak JWT_SECRET in production', () => {
    assert.throws(
      () => loadEnv({ NODE_ENV: 'production', JWT_SECRET: 'too-short' }),
      /JWT_SECRET/,
    );
  });
});

describe('crypto utilities', () => {
  it('hashes and verifies passwords with per-user salts', () => {
    const hashA = hashPassword('MedCoreAdmin!2026');
    const hashB = hashPassword('MedCoreAdmin!2026');

    assert.notEqual(hashA, hashB);
    assert.equal(verifyPassword('MedCoreAdmin!2026', hashA), true);
    assert.equal(verifyPassword('WrongPassword', hashA), false);
    assert.equal(verifyPassword('MedCoreAdmin!2026', 'malformed'), false);
  });

  it('signs and verifies JWTs and rejects tampered or expired tokens', () => {
    const secret = 'test-secret-key-at-least-32-chars-long';
    const token = signJwt(
      {
        sub: 'usr_admin_001',
        email: 'admin@medcore.in',
        name: 'Platform Admin',
        role: 'platform_admin',
      },
      secret,
      '1h',
    );

    const payload = verifyJwt(token, secret);
    assert.ok(payload);
    assert.equal(payload.sub, 'usr_admin_001');
    assert.equal(payload.role, 'platform_admin');

    const tampered = `${token.slice(0, -4)}xxxx`;
    assert.equal(verifyJwt(tampered, secret), null);
    assert.equal(verifyJwt(token, 'different-secret'), null);

    // Validly signed but expired token (exp in the past)
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const expiredPayload = Buffer.from(
      JSON.stringify({
        sub: 'usr_admin_001',
        email: 'admin@medcore.in',
        name: 'Platform Admin',
        role: 'platform_admin',
        iat: 1000,
        exp: 1001,
      }),
    ).toString('base64url');
    const expiredSig = crypto
      .createHmac('sha256', secret)
      .update(`${header}.${expiredPayload}`)
      .digest('base64url');
    assert.equal(verifyJwt(`${header}.${expiredPayload}.${expiredSig}`, secret), null);
  });
});

describe('facility domain calculations', () => {
  it('generates unique fac_<cityCode>_<nnn> tenant IDs', () => {
    const existing = ['fac_nag_001', 'fac_nag_002', 'fac_nag_003'];
    const id = generateUniqueFacilityId('NAG', existing);
    assert.equal(id, 'fac_nag_004');

    const fallback = generateUniqueFacilityId('123', existing);
    assert.equal(fallback, 'fac_cli_004');
  });

  it('calculates total doctors, bookings, and MRR accurately from seed facilities', () => {
    const rows = SEED_FACILITIES.map((f) => ({
      doctors_count: f.doctorsCount,
      monthly_bookings: f.monthlyBookings,
      plan_tier: f.planTier,
      billing_cycle: f.billingCycle,
    }));

    const metrics = calculatePlatformMetrics(rows);
    assert.equal(metrics.totalFacilities, 8);
    assert.equal(metrics.totalDoctors, 149);
    assert.equal(metrics.totalBookings, 20120);
    // 2 starter monthly (4999*2=9998) + 2 pro monthly (14999*2=29998) + 1 pro annual (round(149990/12)=12499) + 3 enterprise annual (round(399990/12)=33333 * 3 = 99999)
    assert.equal(metrics.totalMrr, 152494);
  });
});
