import { DatabaseSync } from 'node:sqlite';
import { UserRow } from '../models/user.model.ts';

export class UserRepository {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  findByEmail(email: string): UserRow | undefined {
    return this.db
      .prepare('SELECT * FROM users WHERE email = ? LIMIT 1')
      .get(email.toLowerCase()) as UserRow | undefined;
  }

  findActiveById(id: string): UserRow | undefined {
    return this.db
      .prepare('SELECT * FROM users WHERE id = ? AND is_active = 1 LIMIT 1')
      .get(id) as UserRow | undefined;
  }
}
