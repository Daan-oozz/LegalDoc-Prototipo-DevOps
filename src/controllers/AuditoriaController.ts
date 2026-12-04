import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { AuditoriaService } from '../services/AuditoriaService';
import { DominioError } from '../models/Usuario';

export class AuditoriaController {
  constructor(private readonly auditoriaService: AuditoriaService) {}

  public listar = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.usuario) {
        throw new DominioError('Usuario no autenticado.', 401);
      }

      const registros = await this.auditoriaService.consultarHistorial(req.usuario);
      res.status(200).json(registros.map((r) => r.toJSON()));
    } catch (error) {
      next(error);
    }
  };
}