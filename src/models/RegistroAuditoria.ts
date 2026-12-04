import { DominioError } from './Usuario';

export class RegistroAuditoria {
  private readonly id: number;
  private readonly usuarioId: number;
  private readonly nombreUsuario: string;
  private readonly rolUsuario: string;
  private readonly expedienteId: number | null;
  private readonly accion: string;
  private readonly detalle: string;
  private readonly fechaHora: Date;

  constructor(
    id: number,
    usuarioId: number,
    nombreUsuario: string,
    rolUsuario: string,
    expedienteId: number | null,
    accion: string,
    detalle: string,
    fechaHora?: Date | string
  ) {
    if (!accion || accion.trim().length === 0) {
      throw new DominioError('La acción de auditoría es obligatoria.', 400);
    }

    this.id = id;
    this.usuarioId = usuarioId;
    this.nombreUsuario = nombreUsuario;
    this.rolUsuario = rolUsuario;
    this.expedienteId = expedienteId;
    this.accion = accion.trim();
    this.detalle = detalle.trim();
    this.fechaHora = fechaHora ? new Date(fechaHora) : new Date();
  }

  public getId(): number {
    return this.id;
  }

  public getUsuarioId(): number {
    return this.usuarioId;
  }

  public getNombreUsuario(): string {
    return this.nombreUsuario;
  }

  public getRolUsuario(): string {
    return this.rolUsuario;
  }

  public getExpedienteId(): number | null {
    return this.expedienteId;
  }

  public getAccion(): string {
    return this.accion;
  }

  public getDetalle(): string {
    return this.detalle;
  }

  public getFechaHora(): Date {
    return this.fechaHora;
  }

  public toJSON() {
    return {
      id: this.id,
      usuarioId: this.usuarioId,
      usuario: this.nombreUsuario,
      rol: this.rolUsuario,
      expedienteId: this.expedienteId,
      accion: this.accion,
      detalle: this.detalle,
      fechaHora: this.fechaHora.toISOString()
    };
  }
}