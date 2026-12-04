import { RegistroAuditoria } from '../models/RegistroAuditoria';

export interface IAuditoriaRepository {
  registrarEvento(
    usuarioId: number,
    expedienteId: number | null,
    accion: string,
    detalle: string
  ): Promise<void>;
  listarTodos(): Promise<RegistroAuditoria[]>;
}