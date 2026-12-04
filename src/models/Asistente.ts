import { Usuario, PermisosUsuario } from './Usuario';

export class Asistente extends Usuario {
  constructor(id: number, nombre: string, email: string, passwordHash: string) {
    super(id, nombre, email, passwordHash, 'Asistente');
  }

  public obtenerPermisos(): PermisosUsuario {
    return {
      puedeSubir: true,
      puedeDescargar: true,
      puedeVerAuditoria: false,
      puedeAprobar: false
    };
  }
}