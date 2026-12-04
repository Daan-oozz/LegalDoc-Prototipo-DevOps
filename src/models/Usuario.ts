export type RolUsuario = 'Socio' | 'Abogado' | 'Asistente';

export interface PermisosUsuario {
  puedeSubir: boolean;
  puedeDescargar: boolean;
  puedeVerAuditoria: boolean;
  puedeAprobar: boolean;
}

export class DominioError extends Error {
  public readonly statusCode: number;

  constructor(mensaje: string, statusCode: number = 403) {
    super(mensaje);
    this.name = 'DominioError';
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, DominioError.prototype);
  }
}

export abstract class Usuario {
  private readonly id: number;
  private nombre: string;
  private email: string;
  private passwordHash: string;
  protected readonly rol: RolUsuario;

  constructor(
    id: number,
    nombre: string,
    email: string,
    passwordHash: string,
    rol: RolUsuario
  ) {
    if (!nombre || nombre.trim().length === 0) {
      throw new DominioError('El nombre del usuario es obligatorio.', 400);
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      throw new DominioError('El formato del correo electrónico no es válido.', 400);
    }

    this.id = id;
    this.nombre = nombre.trim();
    this.email = email.trim().toLowerCase();
    this.passwordHash = passwordHash;
    this.rol = rol;
  }

  public getId(): number {
    return this.id;
  }

  public getNombre(): string {
    return this.nombre;
  }

  public getEmail(): string {
    return this.email;
  }

  public getPasswordHash(): string {
    return this.passwordHash;
  }

  public getRol(): RolUsuario {
    return this.rol;
  }

  public abstract obtenerPermisos(): PermisosUsuario;

  public puedeAprobarDocumentos(): boolean {
    return this.obtenerPermisos().puedeAprobar;
  }

  public puedeConsultarAuditoria(): boolean {
    return this.obtenerPermisos().puedeVerAuditoria;
  }

  public toJSON() {
    return {
      id: this.id,
      nombre: this.nombre,
      email: this.email,
      rol: this.rol,
      permisos: this.obtenerPermisos()
    };
  }
}