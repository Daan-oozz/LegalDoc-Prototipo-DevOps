import fs from 'fs';
import path from 'path';
import { IExpedienteRepository } from '../repositories/IExpedienteRepository';
import { Expediente, EstadoExpediente } from '../models/Expediente';
import { VersionDocumento } from '../models/VersionDocumento';
import { Usuario, DominioError } from '../models/Usuario';
import { AuditoriaService } from './AuditoriaService';

export interface ArchivoSubido {
  originalname: string;
  filename: string;
  size: number;
}

export class ExpedienteService {
  constructor(
    private readonly expedienteRepository: IExpedienteRepository,
    private readonly auditoriaService: AuditoriaService
  ) {}

  public async listarExpedientes() {
    const registros = await this.expedienteRepository.listarTodos();
    return registros.map(({ expediente, creadorNombre }) => ({
      ...expediente.toJSON(),
      creadorNombre
    }));
  }

  public async cargarDocumento(
    operador: Usuario,
    archivo: ArchivoSubido,
    expedienteId?: number,
    tituloNuevo?: string
  ) {
    const rutaRelativa = `uploads/${archivo.filename}`;

    if (expedienteId && !Number.isNaN(expedienteId)) {
      const expediente = await this.expedienteRepository.buscarPorId(expedienteId);
      if (!expediente) {
        throw new DominioError('El expediente especificado no existe.', 404);
      }

      const versionAnterior = expediente.getVersionActual();
      const nuevaVersion = VersionDocumento.calcularSiguienteVersion(versionAnterior);

      const versionGuardada = await this.expedienteRepository.registrarVersion({
        expedienteId: expediente.getId(),
        numeroVersion: nuevaVersion,
        nombreArchivoOriginal: archivo.originalname,
        nombreArchivoDisco: archivo.filename,
        rutaRelativa,
        tamanoBytes: archivo.size,
        subidoPorId: operador.getId()
      });

      expediente.registrarNuevaVersion(nuevaVersion);
      await this.expedienteRepository.actualizarVersionYEstado(
        expediente.getId(),
        expediente.getVersionActual(),
        expediente.getEstado()
      );

      await this.auditoriaService.registrar(
        operador.getId(),
        expediente.getId(),
        'ACTUALIZACION_VERSION',
        `Carga de archivo "${archivo.originalname}" en ${expediente.getCodigoCaso()} (${versionAnterior} -> ${nuevaVersion})`
      );

      return {
        mensaje: `Documento versionado exitosamente (${versionAnterior} -> ${nuevaVersion})`,
        expedienteId: expediente.getId(),
        version: nuevaVersion,
        expediente: expediente.toJSON(),
        versionDocumento: versionGuardada.toJSON()
      };
    }

    const codigoCaso = await this.expedienteRepository.generarSiguienteCodigoCaso();
    const tituloFinal =
      tituloNuevo && tituloNuevo.trim().length > 0
        ? tituloNuevo.trim()
        : archivo.originalname;
    const versionInicial = 'v1.0';
    const estadoInicial: EstadoExpediente = 'Borrador';

    const nuevoExpediente = await this.expedienteRepository.crearExpediente(
      codigoCaso,
      tituloFinal,
      versionInicial,
      estadoInicial,
      operador.getId()
    );

    const versionGuardada = await this.expedienteRepository.registrarVersion({
      expedienteId: nuevoExpediente.getId(),
      numeroVersion: versionInicial,
      nombreArchivoOriginal: archivo.originalname,
      nombreArchivoDisco: archivo.filename,
      rutaRelativa,
      tamanoBytes: archivo.size,
      subidoPorId: operador.getId()
    });

    await this.auditoriaService.registrar(
      operador.getId(),
      nuevoExpediente.getId(),
      'CREACION_EXPEDIENTE',
      `Apertura de expediente ${codigoCaso} ("${tituloFinal}") con documento inicial en versión ${versionInicial}`
    );

    return {
      mensaje: 'Expediente creado y documento cargado en v1.0 exitosamente',
      expedienteId: nuevoExpediente.getId(),
      version: versionInicial,
      expediente: nuevoExpediente.toJSON(),
      versionDocumento: versionGuardada.toJSON()
    };
  }

  public async obtenerHistorialVersiones(expedienteId: number) {
    const expediente = await this.expedienteRepository.buscarPorId(expedienteId);
    if (!expediente) {
      throw new DominioError('El expediente solicitado no existe.', 404);
    }

    const historial =
      await this.expedienteRepository.listarVersionesPorExpediente(expedienteId);
    return historial.map(({ version, subidoPorNombre }) => ({
      ...version.toJSON(),
      subidoPor: subidoPorNombre
    }));
  }

  public async prepararDescargaVersion(versionId: number, operador: Usuario) {
    const version = await this.expedienteRepository.buscarVersionPorId(versionId);
    if (!version) {
      throw new DominioError('La versión de documento solicitada no existe.', 404);
    }

    const rutaAbsoluta = path.resolve(process.cwd(), version.getRutaRelativa());
    if (!fs.existsSync(rutaAbsoluta)) {
      throw new DominioError(
        'El archivo físico no fue encontrado en el almacenamiento del servidor.',
        404
      );
    }

    await this.auditoriaService.registrar(
      operador.getId(),
      version.getExpedienteId(),
      'DESCARGA_DOCUMENTO',
      `Descarga del archivo "${version.getNombreArchivoOriginal()}" (${version.getNumeroVersion()})`
    );

    return {
      rutaAbsoluta,
      nombreArchivoOriginal: version.getNombreArchivoOriginal()
    };
  }

  public async cambiarEstadoExpediente(
    expedienteId: number,
    nuevoEstado: EstadoExpediente,
    operador: Usuario
  ) {
    const expediente = await this.expedienteRepository.buscarPorId(expedienteId);
    if (!expediente) {
      throw new DominioError('El expediente solicitado no existe.', 404);
    }

    const estadoAnterior = expediente.getEstado();
    expediente.actualizarEstado(nuevoEstado, operador);

    await this.expedienteRepository.actualizarEstado(
      expediente.getId(),
      expediente.getEstado()
    );

    await this.auditoriaService.registrar(
      operador.getId(),
      expediente.getId(),
      'CAMBIO_ESTADO',
      `Cambio de estado en ${expediente.getCodigoCaso()}: ${estadoAnterior} -> ${nuevoEstado}`
    );

    return {
      mensaje: `Estado actualizado exitosamente a "${nuevoEstado}"`,
      nuevoEstado: expediente.getEstado(),
      expediente: expediente.toJSON()
    };
  }
}