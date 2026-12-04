import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { DominioError } from '../models/Usuario';

const uploadDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const nombreSanitizado = `${Date.now()}_${uuidv4().slice(0, 8)}${extension}`;
    cb(null, nombreSanitizado);
  }
});

const extensionesPermitidas = ['.pdf', '.doc', '.docx'];
const mimesPermitidos = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: 20 * 1024 * 1024 // 20 MB máximo
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (
      extensionesPermitidas.includes(ext) &&
      mimesPermitidos.includes(file.mimetype)
    ) {
      cb(null, true);
    } else {
      cb(
        new DominioError(
          'Tipo de archivo no permitido. Solo se aceptan documentos PDF o Word (.pdf, .doc, .docx).',
          400
        )
      );
    }
  }
});