import dotenv from 'dotenv';
import app from './app';
import { verificarConexionBD } from './config/database';

dotenv.config();

const PORT = Number(process.env.PORT) || 8080;

async function iniciarServidor(): Promise<void> {
  try {
    await verificarConexionBD();
    app.listen(PORT, () => {
      console.log(`[LexVault Pro] Servidor ejecutándose en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('[LexVault Pro] No se pudo iniciar el servidor:', error);
    process.exit(1);
  }
}

iniciarServidor();