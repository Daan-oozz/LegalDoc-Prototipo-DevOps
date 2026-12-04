import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/database';
import { RegistroAuditoria } from '../models/RegistroAuditoria';
import { IAuditoriaRepository } from './IAuditoriaRepository';

interface AuditoriaRow extends RowDataPacket {
  id: number;
  usuario_id: number;
  nombre_usuario: string;
  rol_usuario: string;
  expediente_id: number | null;
  accion: string;
  detalle: string;
  fecha_hora: Date;
}

export class AuditoriaRepository implements IAuditoriaRepository {
  public async registrarEvento(
    usuarioId: number,
    expedienteId: number | null,
    accion: string,
    detalle: string
  ): Promise<void> {
    await pool.execute(
      `INSERT INTO auditoria_logs (usuario_id, expediente_id, accion, detalle)
       VALUES (?, ?, ?, ?)`,
      [usuarioId, expedienteId, accion, detalle]
    );
  }

  public async listarTodos(): Promise<RegistroAuditoria[]> {
    const [rows] = await pool.query<AuditoriaRow[]>(
      `SELECT a.id, a.usuario_id, u.nombre AS nombre_usuario, u.rol AS rol_usuario,
              a.expediente_id, a.accion, a.detalle, a.fecha_hora
       FROM auditoria_logs a
       INNER JOIN usuarios u ON a.usuario_id = u.id
       ORDER BY a.fecha_hora DESC, a.id DESC`
    );

    return rows.map(
      (row) =>
        new RegistroAuditoria(
          row.id,
          row.usuario_id,
          row.nombre_usuario,
          row.rol_usuario,
          row.expediente_id,
          row.accion,
          row.detalle,
          row.fecha_hora
        )
    );
  }
}