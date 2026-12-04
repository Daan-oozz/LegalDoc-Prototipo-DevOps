import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/AuthService';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  public login = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { email, password } = req.body;
      const resultado = await this.authService.autenticar(email, password);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  };
}