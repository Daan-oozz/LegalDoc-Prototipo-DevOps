import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Usuario, DominioError } from '../models/Usuario';
import { UsuarioRepository } from '../repositories/UsuarioRepository';

export interface AuthRequest extends Request {
  usuario?: Usuario;
}

interface JwtPayloadLexVault {
  id: number;
  email: string;
  rol: string;
}

const usuarioRepository = new UsuarioRepository();

export async function authMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new DominioError('Token de autenticación no proporcionado.', 401);
    }

    const token = authHeader.split(' ')[1];
    const jwtSecret = process.env.JWT_SECRET || 'lexvault_super_secret_key_2026';

    let payload: JwtPayloadLexVault;
    try {
      payload = jwt.verify(token, jwtSecret) as JwtPayloadLexVault;
    } catch {
      throw new DominioError('Token inválido o expirado. Inicie sesión nuevamente.', 401);
    }

    const usuario = await usuarioRepository.buscarPorId(payload.id);
    if (!usuario) {
      throw new DominioError('El usuario asociado al token no existe.', 401);
    }

    req.usuario = usuario;
    next();
  } catch (error) {
    next(error);
  }
}