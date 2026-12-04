import { DominioError } from './Usuario';

export class VersionDocumento {
  private readonly id: number;
  private readonly expedienteId: number;
  private readonly numeroVersion: string;
  private readonly nombreArchivoOriginal: string;
  private readonly nombreArchivoDisco: string;
  private readonly rutaRelativa: string;
  private readonly tamanoBytes: number;
  private readonly subidoPorId: number;
  private readonly creadoEn: Date;

  constructor(
    id: number,
    expedienteId: number,
    numeroVersion: string,
    nombreArchivoOriginal: string,
    nombreArchivoDisco: string,
    rutaRelativa: string,
    tamanoBytes: number,
    subidoPorId: number,
    creadoEn?: Date | string
  ) {
    if (!numeroVersion || numeroVersion.trim().length === 0) {
      throw new DominioError('El número de versión es obligatorio.', 400);
    }
    if (!nombreArchivoOriginal || nombreArchivoOriginal.trim().length === 0) {
      throw new DominioError('El nombre del archivo original es obligatorio.', 400);
    }
    if (tamanoBytes < 0) {
      throw new DominioError('El tamaño del archivo no puede ser negativo.', 400);
    }

    this.id = id;
    this.expedienteId = expedienteId;
    this.numeroVersion = numeroVersion.trim();
    this.nombreArchivoOriginal = nombreArchivoOriginal.trim();
    this.nombreArchivoDisco = nombreArchivoDisco.trim();
    this.rutaRelativa = rutaRelativa.trim();
    this.tamanoBytes = tamanoBytes;
    this.subidoPorId = subidoPorId;
    this.creadoEn = creadoEn ? new Date(creadoEn) : new Date();
  }

  public getId(): number {
    return this.id;
  }

  public getExpedienteId(): number {
    return this.expedienteId;
  }

  public getNumeroVersion(): string {
    return this.numeroVersion;
  }

  public getNombreArchivoOriginal(): string {
    return this.nombreArchivoOriginal;
  }

  public getNombreArchivoDisco(): string {
    return this.nombreArchivoDisco;
  }

  public getRutaRelativa(): string {
    return this.rutaRelativa;
  }

  public getTamanoBytes(): number {
    return this.tamanoBytes;
  }

  public getSubidoPorId(): number {
    return this.subidoPorId;
  }

  public getCreadoEn(): Date {
    return this.creadoEn;
  }

  public static calcularSiguienteVersion(versionPrevia: string): string {
    const match = versionPrevia.trim().match(/^v?(\d+)\.(\d+)$/i);
    if (!match) {
      throw new DominioError(`Formato de versión inválido: ${versionPrevia}`, 400);
    }

    const mayor = parseInt(match[1], 10);
    return `v${mayor + 1}.0`;
  }

  public toJSON() {
    return {
      id: this.id,
      expedienteId: this.expedienteId,
      numeroVersion: this.numeroVersion,
      nombreArchivoOriginal: this.nombreArchivoOriginal,
      tamanoBytes: this.tamanoBytes,
      subidoPorId: this.subidoPorId,
      creadoEn: this.creadoEn.toISOString()
    };
  }
}