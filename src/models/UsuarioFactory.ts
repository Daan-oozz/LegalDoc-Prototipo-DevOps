import { Usuario, DominioError } from './Usuario';
import { Socio } from './Socio';
import { Abogado } from './Abogado';
import { Asistente } from './Asistente';

export interface RegistroUsuarioBD {
  id: number;
  nombre: string;
  email: string;
  password_hash: string;
  rol: string;
}

export class UsuarioFactory {
  public static crearDesdeRegistro(registro: RegistroUsuarioBD): Usuario {
    switch (registro.rol) {
      case 'Socio':
        return new Socio(
          registro.id,
          registro.nombre,
          registro.email,
          registro.password_hash
        );
      case 'Abogado':
        return new Abogado(
          registro.id,
          registro.nombre,
          registro.email,
          registro.password_hash
        );
      case 'Asistente':
        return new Asistente(
          registro.id,
          registro.nombre,
          registro.email,
          registro.password_hash
        );
      default:
        throw new DominioError(`Rol de usuario no reconocido: ${registro.rol}`, 400);
    }
  }
}