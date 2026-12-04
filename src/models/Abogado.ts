import { Usuario, PermisosUsuario } from './Usuario';

export class Abogado extends Usuario {
  constructor(id: number, nombre: string, email: string, passwordHash: string) {
    super(id, nombre, email, passwordHash, 'Abogado');
  }

  public obtenerPermisos(): PermisosUsuario {
    return {
      puedeSubir: true,
      puedeDescargar: true,
      puedeVerAuditoria: true,
      puedeAprobar: false
    };
  }
}