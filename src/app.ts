import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import multer from 'multer';
import apiRoutes from './routes/apiRoutes';
import { DominioError } from './models/Usuario';

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos del frontend en public/
const publicPath = path.resolve(process.cwd(), 'public');
app.use(express.static(publicPath));

// Rutas REST API
app.use('/api', apiRoutes);

// Manejador centralizado de errores de dominio y HTTP
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof DominioError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (err instanceof multer.MulterError) {
    res.status(400).json({ error: `Error al procesar el archivo: ${err.message}` });
    return;
  }

  console.error('[Error Interno]:', err);
  res.status(500).json({ error: 'Error interno del servidor.' });
});

export default app;