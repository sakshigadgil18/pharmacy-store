import { toAuditLogEntry } from '../models/facility.model.ts';
import { AuditRepository } from '../repositories/audit.repository.ts';

export interface ListAuditLogsInput {
  facilityId?: string;
  page: number;
  limit: number;
}

export class AuditService {
  private readonly auditRepo: AuditRepository;

  constructor(auditRepo: AuditRepository) {
    this.auditRepo = auditRepo;
  }

  listAuditLogs(input: ListAuditLogsInput) {
    const offset = (input.page - 1) * input.limit;
    const { rows, total } = this.auditRepo.findAll({
      facilityId: input.facilityId,
      limit: input.limit,
      offset,
    });

    return {
      auditLogs: rows.map(toAuditLogEntry),
      pagination: {
        page: input.page,
        limit: input.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / input.limit)),
      },
    };
  }
}
