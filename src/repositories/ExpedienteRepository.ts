import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { pool } from '../config/database';
import { Expediente, EstadoExpediente } from '../models/Expediente';
import { VersionDocumento } from '../models/VersionDocumento';
import {
  IExpedienteRepository,
  ExpedienteConCreador,
  VersionConAutor,
  CrearVersionDTO
} from './IExpedienteRepository';

interface ExpedienteRow extends RowDataPacket {
  id: number;
  codigo_caso: string;
  titulo: string;
  version_actual: string;
  estado: EstadoExpediente;
  usuario_creador_id: number;
  actualizado_en: Date;
  creador_nombre?: string;
}

interface VersionRow extends RowDataPacket {
  id: number;
  expediente_id: number;
  numero_version: string;
  nombre_archivo_original: string;
  nombre_archivo_disco: string;
  ruta_relativa: string;
  tamano_bytes: number;
  subido_por_id: number;
  creado_en: Date;
  subido_por_nombre?: string;
}

interface NextIdRow extends RowDataPacket {
  next_id: number;
}

export class ExpedienteRepository implements IExpedienteRepository {
  public async listarTodos(): Promise<ExpedienteConCreador[]> {
    const [rows] = await pool.query<ExpedienteRow[]>(
      `SELECT e.id, e.codigo_caso, e.titulo, e.version_actual, e.estado,
              e.usuario_creador_id, e.actualizado_en, u.nombre AS creador_nombre
       FROM expedientes e
       INNER JOIN usuarios u ON e.usuario_creador_id = u.id
       ORDER BY e.actualizado_en DESC, e.id DESC`
    );

    return rows.map((row) => ({
      expediente: new Expediente(
        row.id,
        row.codigo_caso,
        row.titulo,
        row.version_actual,
        row.estado,
        row.usuario_creador_id,
        row.actualizado_en
      ),
      creadorNombre: row.creador_nombre || 'Desconocido'
    }));
  }

  public async buscarPorId(id: number): Promise<Expediente | null> {
    const [rows] = await pool.query<ExpedienteRow[]>(
      `SELECT id, codigo_caso, titulo, version_actual, estado, usuario_creador_id, actualizado_en
       FROM expedientes
       WHERE id = ?
       LIMIT 1`,
      [id]
    );

    if (rows.length === 0) {
      return null;
    }

    const row = rows[0];
    return new Expediente(
      row.id,
      row.codigo_caso,
      row.titulo,
      row.version_actual,
      row.estado,
      row.usuario_creador_id,
      row.actualizado_en
    );
  }

  public async generarSiguienteCodigoCaso(): Promise<string> {
    const [rows] = await pool.query<NextIdRow[]>(
      'SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM expedientes'
    );
    const correlativo = rows[0]?.next_id ?? 1;
    const anio = new Date().getFullYear();
    return `CASO-${anio}-${String(correlativo).padStart(3, '0')}`;
  }

  public async crearExpediente(
    codigoCaso: string,
    titulo: string,
    versionInicial: string,
    estadoInicial: EstadoExpediente,
    usuarioCreadorId: number
  ): Promise<Expediente> {
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO expedientes (codigo_caso, titulo, version_actual, estado, usuario_creador_id)
       VALUES (?, ?, ?, ?, ?)`,
      [codigoCaso, titulo, versionInicial, estadoInicial, usuarioCreadorId]
    );

    return new Expediente(
      result.insertId,
      codigoCaso,
      titulo,
      versionInicial,
      estadoInicial,
      usuarioCreadorId,
      new Date()
    );
  }

  public async actualizarVersionYEstado(
    expedienteId: number,
    nuevaVersion: string,
    nuevoEstado: EstadoExpediente
  ): Promise<void> {
    await pool.execute(
      `UPDATE expedientes
       SET version_actual = ?, estado = ?, actualizado_en = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [nuevaVersion, nuevoEstado, expedienteId]
    );
  }

  public async actualizarEstado(
    expedienteId: number,
    nuevoEstado: EstadoExpediente
  ): Promise<void> {
    await pool.execute(
      `UPDATE expedientes
       SET estado = ?, actualizado_en = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [nuevoEstado, expedienteId]
    );
  }

  public async registrarVersion(datos: CrearVersionDTO): Promise<VersionDocumento> {
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO versiones_documento
       (expediente_id, numero_version, nombre_archivo_original, nombre_archivo_disco, ruta_relativa, tamano_bytes, subido_por_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        datos.expedienteId,
        datos.numeroVersion,
        datos.nombreArchivoOriginal,
        datos.nombreArchivoDisco,
        datos.rutaRelativa,
        datos.tamanoBytes,
        datos.subidoPorId
      ]
    );

    return new VersionDocumento(
      result.insertId,
      datos.expedienteId,
      datos.numeroVersion,
      datos.nombreArchivoOriginal,
      datos.nombreArchivoDisco,
      datos.rutaRelativa,
      datos.tamanoBytes,
      datos.subidoPorId,
      new Date()
    );
  }

  public async listarVersionesPorExpediente(
    expedienteId: number
  ): Promise<VersionConAutor[]> {
    const [rows] = await pool.query<VersionRow[]>(
      `SELECT v.id, v.expediente_id, v.numero_version, v.nombre_archivo_original,
              v.nombre_archivo_disco, v.ruta_relativa, v.tamano_bytes,
              v.subido_por_id, v.creado_en, u.nombre AS subido_por_nombre
       FROM versiones_documento v
       INNER JOIN usuarios u ON v.subido_por_id = u.id
       WHERE v.expediente_id = ?
       ORDER BY v.id DESC`,
      [expedienteId]
    );

    return rows.map((row) => ({
      version: new VersionDocumento(
        row.id,
        row.expediente_id,
        row.numero_version,
        row.nombre_archivo_original,
        row.nombre_archivo_disco,
        row.ruta_relativa,
        Number(row.tamano_bytes),
        row.subido_por_id,
        row.creado_en
      ),
      subidoPorNombre: row.subido_por_nombre || 'Desconocido'
    }));
  }

  public async buscarVersionPorId(versionId: number): Promise<VersionDocumento | null> {
    const [rows] = await pool.query<VersionRow[]>(
      `SELECT id, expediente_id, numero_version, nombre_archivo_original,
              nombre_archivo_disco, ruta_relativa, tamano_bytes, subido_por_id, creado_en
       FROM versiones_documento
       WHERE id = ?
       LIMIT 1`,
      [versionId]
    );

    if (rows.length === 0) {
      return null;
    }

    const row = rows[0];
    return new VersionDocumento(
      row.id,
      row.expediente_id,
      row.numero_version,
      row.nombre_archivo_original,
      row.nombre_archivo_disco,
      row.ruta_relativa,
      Number(row.tamano_bytes),
      row.subido_por_id,
      row.creado_en
    );
  }
}