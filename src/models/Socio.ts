import { Usuario, PermisosUsuario } from './Usuario';

export class Socio extends Usuario {
  constructor(id: number, nombre: string, email: string, passwordHash: string) {
    super(id, nombre, email, passwordHash, 'Socio');
  }

  public obtenerPermisos(): PermisosUsuario {
    return {
      puedeSubir: true,
      puedeDescargar: true,
      puedeVerAuditoria: true,
      puedeAprobar: true
    };
  }
}