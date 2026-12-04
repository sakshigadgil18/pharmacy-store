import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SEED_AUDIT_LOGS, SEED_FACILITIES } from '../constants/plans.ts';
import { hashPassword } from '../utils/crypto.ts';
import { EnvConfig } from './env.ts';

export function runInTransaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function createDatabase(databasePath: string): DatabaseSync {
  if (databasePath !== ':memory:') {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  }

  const db = new DatabaseSync(databasePath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (databasePath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  return db;
}

export function applySchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('platform_admin', 'viewer')),
      password_hash TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS facilities (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      location TEXT NOT NULL,
      city_code TEXT NOT NULL,
      doctors_count INTEGER NOT NULL CHECK (doctors_count >= 1),
      staff_count INTEGER NOT NULL CHECK (staff_count >= 1),
      monthly_bookings INTEGER NOT NULL DEFAULT 0 CHECK (monthly_bookings >= 0),
      doctor_quota INTEGER NOT NULL CHECK (doctor_quota >= doctors_count),
      staff_quota INTEGER NOT NULL CHECK (staff_quota >= staff_count),
      monthly_booking_cap INTEGER NOT NULL CHECK (monthly_booking_cap >= 100),
      plan_tier TEXT NOT NULL CHECK (plan_tier IN ('starter', 'pro', 'enterprise')),
      billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('monthly', 'annual')),
      status TEXT NOT NULL CHECK (status IN ('active', 'trial', 'past_due')),
      ent_sms_reminders INTEGER NOT NULL DEFAULT 0 CHECK (ent_sms_reminders IN (0, 1)),
      ent_signed_rx_pdf INTEGER NOT NULL DEFAULT 0 CHECK (ent_signed_rx_pdf IN (0, 1)),
      ent_whatsapp_alerts INTEGER NOT NULL DEFAULT 0 CHECK (ent_whatsapp_alerts IN (0, 1)),
      ent_multi_branch_isolation INTEGER NOT NULL DEFAULT 0 CHECK (ent_multi_branch_isolation IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      facility_id TEXT NOT NULL REFERENCES facilities(id) ON DELETE CASCADE,
      facility_name TEXT NOT NULL,
      summary TEXT NOT NULL,
      actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      actor TEXT NOT NULL,
      timestamp TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_facilities_plan_status
      ON facilities(plan_tier, status);

    CREATE INDEX IF NOT EXISTS idx_facilities_updated_at
      ON facilities(updated_at DESC);

    CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp
      ON audit_logs(timestamp DESC);

    CREATE INDEX IF NOT EXISTS idx_audit_logs_facility_id
      ON audit_logs(facility_id, timestamp DESC);
  `);
}

export function seedDatabase(db: DatabaseSync, config: EnvConfig): void {
  const now = new Date().toISOString();

  runInTransaction(db, () => {
    const userCountRow = db
      .prepare('SELECT COUNT(*) AS count FROM users')
      .get() as { count: number };

    if (userCountRow.count === 0) {
      const insertUser = db.prepare(`
        INSERT INTO users (id, email, name, role, password_hash, is_active, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 1, ?, ?)
      `);

      insertUser.run(
        'usr_admin_001',
        config.adminEmail.toLowerCase(),
        config.adminName,
        'platform_admin',
        hashPassword(config.adminPassword),
        now,
        now,
      );

      insertUser.run(
        'usr_viewer_001',
        config.viewerEmail.toLowerCase(),
        config.viewerName,
        'viewer',
        hashPassword(config.viewerPassword),
        now,
        now,
      );
    }

    const facilityCountRow = db
      .prepare('SELECT COUNT(*) AS count FROM facilities')
      .get() as { count: number };

    if (facilityCountRow.count === 0) {
      const insertFacility = db.prepare(`
        INSERT INTO facilities (
          id, name, location, city_code,
          doctors_count, staff_count, monthly_bookings,
          doctor_quota, staff_quota, monthly_booking_cap,
          plan_tier, billing_cycle, status,
          ent_sms_reminders, ent_signed_rx_pdf, ent_whatsapp_alerts, ent_multi_branch_isolation,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const f of SEED_FACILITIES) {
        insertFacility.run(
          f.id,
          f.name,
          f.location,
          f.cityCode,
          f.doctorsCount,
          f.staffCount,
          f.monthlyBookings,
          f.doctorQuota,
          f.staffQuota,
          f.monthlyBookingCap,
          f.planTier,
          f.billingCycle,
          f.status,
          f.entitlements.smsReminders ? 1 : 0,
          f.entitlements.signedRxPdf ? 1 : 0,
          f.entitlements.whatsappAlerts ? 1 : 0,
          f.entitlements.multiBranchIsolation ? 1 : 0,
          f.updatedAt,
          f.updatedAt,
        );
      }
    }

    const auditCountRow = db
      .prepare('SELECT COUNT(*) AS count FROM audit_logs')
      .get() as { count: number };

    if (auditCountRow.count === 0) {
      const insertAudit = db.prepare(`
        INSERT INTO audit_logs (id, facility_id, facility_name, summary, actor_id, actor, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      for (const a of SEED_AUDIT_LOGS) {
        insertAudit.run(
          a.id,
          a.facilityId,
          a.facilityName,
          a.summary,
          'usr_admin_001',
          a.actor,
          a.timestamp,
        );
      }
    }
  });
}

export function initDatabase(config: EnvConfig): DatabaseSync {
  const db = createDatabase(config.databasePath);
  applySchema(db);
  seedDatabase(db, config);
  return db;
}
