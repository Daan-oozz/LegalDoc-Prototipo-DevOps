import { Expediente, EstadoExpediente } from '../models/Expediente';
import { VersionDocumento } from '../models/VersionDocumento';

export interface ExpedienteConCreador {
  expediente: Expediente;
  creadorNombre: string;
}

export interface VersionConAutor {
  version: VersionDocumento;
  subidoPorNombre: string;
}

export interface CrearVersionDTO {
  expedienteId: number;
  numeroVersion: string;
  nombreArchivoOriginal: string;
  nombreArchivoDisco: string;
  rutaRelativa: string;
  tamanoBytes: number;
  subidoPorId: number;
}

export interface IExpedienteRepository {
  listarTodos(): Promise<ExpedienteConCreador[]>;
  buscarPorId(id: number): Promise<Expediente | null>;
  generarSiguienteCodigoCaso(): Promise<string>;
  crearExpediente(
    codigoCaso: string,
    titulo: string,
    versionInicial: string,
    estadoInicial: EstadoExpediente,
    usuarioCreadorId: number
  ): Promise<Expediente>;
  actualizarVersionYEstado(
    expedienteId: number,
    nuevaVersion: string,
    nuevoEstado: EstadoExpediente
  ): Promise<void>;
  actualizarEstado(expedienteId: number, nuevoEstado: EstadoExpediente): Promise<void>;
  registrarVersion(datos: CrearVersionDTO): Promise<VersionDocumento>;
  listarVersionesPorExpediente(expedienteId: number): Promise<VersionConAutor[]>;
  buscarVersionPorId(versionId: number): Promise<VersionDocumento | null>;
}