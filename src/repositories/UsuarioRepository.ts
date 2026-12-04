import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/database';
import { Usuario } from '../models/Usuario';
import { UsuarioFactory, RegistroUsuarioBD } from '../models/UsuarioFactory';
import { IUsuarioRepository } from './IUsuarioRepository';

interface UsuarioRow extends RowDataPacket, RegistroUsuarioBD {}

export class UsuarioRepository implements IUsuarioRepository {
  public async buscarPorEmail(email: string): Promise<Usuario | null> {
    const [rows] = await pool.query<UsuarioRow[]>(
      'SELECT id, nombre, email, password_hash, rol FROM usuarios WHERE email = ? LIMIT 1',
      [email.trim().toLowerCase()]
    );

    if (rows.length === 0) {
      return null;
    }

    return UsuarioFactory.crearDesdeRegistro(rows[0]);
  }

  public async buscarPorId(id: number): Promise<Usuario | null> {
    const [rows] = await pool.query<UsuarioRow[]>(
      'SELECT id, nombre, email, password_hash, rol FROM usuarios WHERE id = ? LIMIT 1',
      [id]
    );

    if (rows.length === 0) {
      return null;
    }

    return UsuarioFactory.crearDesdeRegistro(rows[0]);
  }
}