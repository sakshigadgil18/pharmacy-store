import { EnvConfig } from '../config/env.ts';
import { PublicUser, toPublicUser } from '../models/user.model.ts';
import { UserRepository } from '../repositories/user.repository.ts';
import { signJwt, verifyPassword } from '../utils/crypto.ts';
import { UnauthorizedError } from '../utils/errors.ts';

export interface LoginResult {
  token: string;
  user: PublicUser;
}

export class AuthService {
  private readonly userRepo: UserRepository;
  private readonly config: EnvConfig;

  constructor(userRepo: UserRepository, config: EnvConfig) {
    this.userRepo = userRepo;
    this.config = config;
  }

  login(email: string, password: string): LoginResult {
    const user = this.userRepo.findByEmail(email);
    if (!user || user.is_active !== 1) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const valid = verifyPassword(password, user.password_hash);
    if (!valid) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const publicUser = toPublicUser(user);
    const token = signJwt(
      {
        sub: publicUser.id,
        email: publicUser.email,
        name: publicUser.name,
        role: publicUser.role,
      },
      this.config.jwtSecret,
      this.config.jwtExpiresIn,
    );

    return { token, user: publicUser };
  }
}
