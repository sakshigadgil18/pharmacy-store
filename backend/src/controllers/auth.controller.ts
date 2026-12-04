import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service.ts';

export class AuthController {
  private readonly authService: AuthService;

  constructor(authService: AuthService) {
    this.authService = authService;
  }

  login = (req: Request, res: Response): void => {
    const { email, password } = req.body as { email: string; password: string };
    const result = this.authService.login(email, password);
    res.status(200).json({
      success: true,
      data: result,
    });
  };

  me = (req: Request, res: Response): void => {
    res.status(200).json({
      success: true,
      data: {
        user: req.user,
      },
    });
  };
}
