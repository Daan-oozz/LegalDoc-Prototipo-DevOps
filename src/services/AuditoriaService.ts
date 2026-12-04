import { IAuditoriaRepository } from '../repositories/IAuditoriaRepository';
import { RegistroAuditoria } from '../models/RegistroAuditoria';
import { Usuario, DominioError } from '../models/Usuario';

export class AuditoriaService {
  constructor(private readonly auditoriaRepository: IAuditoriaRepository) {}

  public async registrar(
    usuarioId: number,
    expedienteId: number | null,
    accion: string,
    detalle: string
  ): Promise<void> {
    await this.auditoriaRepository.registrarEvento(
      usuarioId,
      expedienteId,
      accion,
      detalle
    );
  }

  public async consultarHistorial(operador: Usuario): Promise<RegistroAuditoria[]> {
    if (!operador.puedeConsultarAuditoria()) {
      throw new DominioError(
        'Acceso denegado: su rol no posee autorización para consultar la pista de auditoría.',
        403
      );
    }

    return this.auditoriaRepository.listarTodos();
  }
}