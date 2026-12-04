import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'lexvault_user',
  password: process.env.DB_PASSWORD || 'lexvault_password',
  database: process.env.DB_NAME || 'lexvault_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  allowPublicKeyRetrieval: true
});

export async function verificarConexionBD(): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    console.log('[MySQL] Conexión establecida correctamente con lexvault_db');
  } finally {
    connection.release();
  }
}