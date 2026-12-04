import { Usuario, DominioError } from './Usuario';

export type EstadoExpediente =
  | 'Borrador'
  | 'Revisión Pendiente'
  | 'Actualizado'
  | 'Aprobado';

export class Expediente {
  private readonly id: number;
  private readonly codigoCaso: string;
  private titulo: string;
  private versionActual: string;
  private estado: EstadoExpediente;
  private readonly usuarioCreadorId: number;
  private actualizadoEn: Date;

  constructor(
    id: number,
    codigoCaso: string,
    titulo: string,
    versionActual: string,
    estado: EstadoExpediente,
    usuarioCreadorId: number,
    actualizadoEn?: Date | string
  ) {
    if (!codigoCaso || codigoCaso.trim().length === 0) {
      throw new DominioError('El código de caso del expediente es obligatorio.', 400);
    }
    if (!titulo || titulo.trim().length === 0) {
      throw new DominioError('El título del expediente es obligatorio.', 400);
    }

    this.id = id;
    this.codigoCaso = codigoCaso.trim();
    this.titulo = titulo.trim();
    this.versionActual = versionActual;
    this.estado = estado;
    this.usuarioCreadorId = usuarioCreadorId;
    this.actualizadoEn = actualizadoEn ? new Date(actualizadoEn) : new Date();
  }

  public getId(): number {
    return this.id;
  }

  public getCodigoCaso(): string {
    return this.codigoCaso;
  }

  public getTitulo(): string {
    return this.titulo;
  }

  public getVersionActual(): string {
    return this.versionActual;
  }

  public getEstado(): EstadoExpediente {
    return this.estado;
  }

  public getUsuarioCreadorId(): number {
    return this.usuarioCreadorId;
  }

  public getActualizadoEn(): Date {
    return this.actualizadoEn;
  }

  public actualizarEstado(nuevoEstado: EstadoExpediente, operador: Usuario): void {
    const estadosValidos: EstadoExpediente[] = [
      'Borrador',
      'Revisión Pendiente',
      'Actualizado',
      'Aprobado'
    ];

    if (!estadosValidos.includes(nuevoEstado)) {
      throw new DominioError(`Estado de expediente no válido: ${nuevoEstado}`, 400);
    }

    if (nuevoEstado === 'Aprobado' && !operador.puedeAprobarDocumentos()) {
      throw new DominioError(
        'Privilegios insuficientes: solo el rol Socio puede aprobar expedientes.',
        403
      );
    }

    this.estado = nuevoEstado;
    this.actualizadoEn = new Date();
  }

  public registrarNuevaVersion(nuevaVersion: string): void {
    this.versionActual = nuevaVersion;
    this.estado = 'Actualizado';
    this.actualizadoEn = new Date();
  }

  public toJSON() {
    return {
      id: this.id,
      codigoCaso: this.codigoCaso,
      titulo: this.titulo,
      versionActual: this.versionActual,
      estado: this.estado,
      usuarioCreadorId: this.usuarioCreadorId,
      actualizadoEn: this.actualizadoEn.toISOString()
    };
  }
}