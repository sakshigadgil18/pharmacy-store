import { DatabaseSync } from 'node:sqlite';
import { AuditLogRow } from '../models/facility.model.ts';

export interface CreateAuditLogRecord {
  id: string;
  facilityId: string;
  facilityName: string;
  summary: string;
  actorId: string | null;
  actor: string;
  timestamp: string;
}

export interface ListAuditLogsFilter {
  facilityId?: string;
  limit: number;
  offset: number;
}

export class AuditRepository {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  insert(entry: CreateAuditLogRecord): AuditLogRow {
    this.db
      .prepare(
        `INSERT INTO audit_logs (id, facility_id, facility_name, summary, actor_id, actor, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        entry.id,
        entry.facilityId,
        entry.facilityName,
        entry.summary,
        entry.actorId,
        entry.actor,
        entry.timestamp,
      );

    return this.db
      .prepare('SELECT * FROM audit_logs WHERE id = ?')
      .get(entry.id) as unknown as AuditLogRow;
  }

  findAll(filter: ListAuditLogsFilter): { rows: AuditLogRow[]; total: number } {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (filter.facilityId) {
      conditions.push('facility_id = ?');
      params.push(filter.facilityId);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRow = this.db
      .prepare(`SELECT COUNT(*) AS total FROM audit_logs ${whereClause}`)
      .get(...params) as { total: number };

    const rows = this.db
      .prepare(
        `SELECT * FROM audit_logs ${whereClause}
         ORDER BY timestamp DESC, id DESC
         LIMIT ? OFFSET ?`,
      )
      .all(...params, filter.limit, filter.offset) as unknown as AuditLogRow[];

    return { rows, total: countRow.total };
  }
}
