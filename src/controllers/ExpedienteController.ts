import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import { ExpedienteService } from '../services/ExpedienteService';
import { EstadoExpediente } from '../models/Expediente';
import { DominioError } from '../models/Usuario';

export class ExpedienteController {
  constructor(private readonly expedienteService: ExpedienteService) {}

  public listar = async (
    _req: AuthRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const expedientes = await this.expedienteService.listarExpedientes();
      res.status(200).json(expedientes);
    } catch (error) {
      next(error);
    }
  };

  public subirDocumento = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.usuario) {
        throw new DominioError('Usuario no autenticado.', 401);
      }
      if (!req.file) {
        throw new DominioError(
          'Debe seleccionar un documento válido (.pdf, .doc, .docx).',
          400
        );
      }

      const expedienteIdRaw = req.body.expedienteId;
      const expedienteId =
        expedienteIdRaw !== undefined && String(expedienteIdRaw).trim() !== ''
          ? Number(expedienteIdRaw)
          : undefined;
      const tituloNuevo = req.body.titulo as string | undefined;

      const resultado = await this.expedienteService.cargarDocumento(
        req.usuario,
        {
          originalname: req.file.originalname,
          filename: req.file.filename,
          size: req.file.size
        },
        expedienteId,
        tituloNuevo
      );

      res.status(201).json(resultado);
    } catch (error) {
      next(error);
    }
  };

  public listarVersiones = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const expedienteId = Number(req.params.id);
      if (Number.isNaN(expedienteId)) {
        throw new DominioError('El identificador del expediente no es válido.', 400);
      }

      const versiones =
        await this.expedienteService.obtenerHistorialVersiones(expedienteId);
      res.status(200).json(versiones);
    } catch (error) {
      next(error);
    }
  };

  public descargarVersion = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.usuario) {
        throw new DominioError('Usuario no autenticado.', 401);
      }

      const versionId = Number(req.params.versionId);
      if (Number.isNaN(versionId)) {
        throw new DominioError('El identificador de la versión no es válido.', 400);
      }

      const { rutaAbsoluta, nombreArchivoOriginal } =
        await this.expedienteService.prepararDescargaVersion(versionId, req.usuario);

      res.download(rutaAbsoluta, nombreArchivoOriginal);
    } catch (error) {
      next(error);
    }
  };

  public cambiarEstado = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.usuario) {
        throw new DominioError('Usuario no autenticado.', 401);
      }

      const expedienteId = Number(req.params.id);
      if (Number.isNaN(expedienteId)) {
        throw new DominioError('El identificador del expediente no es válido.', 400);
      }

      const { estado } = req.body as { estado?: EstadoExpediente };
      if (!estado) {
        throw new DominioError('Debe especificar el nuevo estado del expediente.', 400);
      }

      const resultado = await this.expedienteService.cambiarEstadoExpediente(
        expedienteId,
        estado,
        req.usuario
      );

      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  };
}