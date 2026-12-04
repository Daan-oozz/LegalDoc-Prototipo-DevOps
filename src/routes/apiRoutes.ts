import { Router } from 'express';
import { UsuarioRepository } from '../repositories/UsuarioRepository';
import { ExpedienteRepository } from '../repositories/ExpedienteRepository';
import { AuditoriaRepository } from '../repositories/AuditoriaRepository';
import { AuditoriaService } from '../services/AuditoriaService';
import { AuthService } from '../services/AuthService';
import { ExpedienteService } from '../services/ExpedienteService';
import { AuthController } from '../controllers/AuthController';
import { ExpedienteController } from '../controllers/ExpedienteController';
import { AuditoriaController } from '../controllers/AuditoriaController';
import { authMiddleware } from '../middlewares/authMiddleware';
import { uploadMiddleware } from '../middlewares/uploadMiddleware';

const router = Router();

// Inyección de dependencias manual (SOLID - Inversión de Dependencias)
const usuarioRepository = new UsuarioRepository();
const expedienteRepository = new ExpedienteRepository();
const auditoriaRepository = new AuditoriaRepository();

const auditoriaService = new AuditoriaService(auditoriaRepository);
const authService = new AuthService(usuarioRepository, auditoriaService);
const expedienteService = new ExpedienteService(expedienteRepository, auditoriaService);

const authController = new AuthController(authService);
const expedienteController = new ExpedienteController(expedienteService);
const auditoriaController = new AuditoriaController(auditoriaService);

// Endpoint de salud del servicio
router.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'LexVault Pro API' });
});

// Rutas públicas de autenticación
router.post('/auth/login', authController.login);

// Rutas protegidas de expedientes y versiones
router.get('/expedientes', authMiddleware, expedienteController.listar);
router.post(
  '/expedientes/upload',
  authMiddleware,
  uploadMiddleware.single('archivo'),
  expedienteController.subirDocumento
);
router.get('/expedientes/:id/versiones', authMiddleware, expedienteController.listarVersiones);
router.get('/versiones/:versionId/descargar', authMiddleware, expedienteController.descargarVersion);
router.patch('/expedientes/:id/estado', authMiddleware, expedienteController.cambiarEstado);

// Ruta protegida de auditoría forense
router.get('/auditoria', authMiddleware, auditoriaController.listar);

export default router;