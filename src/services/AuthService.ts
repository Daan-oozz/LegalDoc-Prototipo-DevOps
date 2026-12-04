import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { IUsuarioRepository } from '../repositories/IUsuarioRepository';
import { Usuario, DominioError } from '../models/Usuario';
import { AuditoriaService } from './AuditoriaService';

export interface LoginRespuesta {
  token: string;
  usuario: ReturnType<Usuario['toJSON']>;
}

export class AuthService {
  private readonly jwtSecret: string;

  constructor(
    private readonly usuarioRepository: IUsuarioRepository,
    private readonly auditoriaService: AuditoriaService
  ) {
    this.jwtSecret = process.env.JWT_SECRET || 'lexvault_super_secret_key_2026';
  }

  public async autenticar(email: string, password: string): Promise<LoginRespuesta> {
    if (!email || !password) {
      throw new DominioError('Debe proporcionar correo electrónico y contraseña.', 400);
    }

    const usuario = await this.usuarioRepository.buscarPorEmail(email);
    if (!usuario) {
      throw new DominioError('Credenciales inválidas. Verifique sus datos.', 401);
    }

    const passwordValido = await bcrypt.compare(password, usuario.getPasswordHash());
    if (!passwordValido) {
      throw new DominioError('Credenciales inválidas. Verifique sus datos.', 401);
    }

    const token = jwt.sign(
      {
        id: usuario.getId(),
        email: usuario.getEmail(),
        rol: usuario.getRol()
      },
      this.jwtSecret,
      { expiresIn: '8h' }
    );

    await this.auditoriaService.registrar(
      usuario.getId(),
      null,
      'INICIO_SESION',
      `Autenticación exitosa del usuario ${usuario.getNombre()} (${usuario.getRol()})`
    );

    return {
      token,
      usuario: usuario.toJSON()
    };
  }
}