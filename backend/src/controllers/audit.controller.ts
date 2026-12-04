import { Request, Response } from 'express';
import { AuditService, ListAuditLogsInput } from '../services/audit.service.ts';

export class AuditController {
  private readonly auditService: AuditService;

  constructor(auditService: AuditService) {
    this.auditService = auditService;
  }

  list = (_req: Request, res: Response): void => {
    const query = res.locals.validatedAuditQuery as ListAuditLogsInput;
    const data = this.auditService.listAuditLogs(query);
    res.status(200).json({
      success: true,
      data,
    });
  };
}
