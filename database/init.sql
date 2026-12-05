SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

CREATE DATABASE IF NOT EXISTS lexvault_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lexvault_db;

CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    rol ENUM('Socio', 'Abogado', 'Asistente') NOT NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS expedientes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo_caso VARCHAR(30) NOT NULL UNIQUE,
    titulo VARCHAR(200) NOT NULL,
    version_actual VARCHAR(20) NOT NULL DEFAULT 'v1.0',
    estado ENUM('Borrador', 'Revisión Pendiente', 'Actualizado', 'Aprobado') NOT NULL DEFAULT 'Borrador',
    usuario_creador_id INT NOT NULL,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_expedientes_usuario FOREIGN KEY (usuario_creador_id) REFERENCES usuarios(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS versiones_documento (
    id INT AUTO_INCREMENT PRIMARY KEY,
    expediente_id INT NOT NULL,
    numero_version VARCHAR(20) NOT NULL,
    nombre_archivo_original VARCHAR(255) NOT NULL,
    nombre_archivo_disco VARCHAR(255) NOT NULL,
    ruta_relativa VARCHAR(255) NOT NULL,
    tamano_bytes BIGINT NOT NULL,
    subido_por_id INT NOT NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_versiones_expediente FOREIGN KEY (expediente_id) REFERENCES expedientes(id) ON DELETE RESTRICT,
    CONSTRAINT fk_versiones_usuario FOREIGN KEY (subido_por_id) REFERENCES usuarios(id) ON DELETE RESTRICT,
    CONSTRAINT uq_expediente_version UNIQUE (expediente_id, numero_version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auditoria_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    expediente_id INT NULL,
    accion VARCHAR(60) NOT NULL,
    detalle TEXT NOT NULL,
    fecha_hora TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_auditoria_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT,
    CONSTRAINT fk_auditoria_expediente FOREIGN KEY (expediente_id) REFERENCES expedientes(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Usuarios iniciales (contraseña para los 3: secret)
INSERT INTO usuarios (id, nombre, email, password_hash, rol) VALUES
(1, 'Dr. Alejandro Gómez', 'socio@firma.com', '$2a$10$zxeivKD6ODlIZUMsINJQDOofTGMNhzt1EF5VANioCQoRKfTXYVCWi', 'Socio'),
(2, 'Carlos Mendoza', 'abogado@firma.com', '$2a$10$zxeivKD6ODlIZUMsINJQDOofTGMNhzt1EF5VANioCQoRKfTXYVCWi', 'Abogado'),
(3, 'Laura Sánchez', 'asistente@firma.com', '$2a$10$zxeivKD6ODlIZUMsINJQDOofTGMNhzt1EF5VANioCQoRKfTXYVCWi', 'Asistente');

-- Expedientes iniciales
INSERT INTO expedientes (id, codigo_caso, titulo, version_actual, estado, usuario_creador_id) VALUES
(1, 'CASO-2026-001', 'Contrato_Arrendamiento_Local_01.pdf', 'v1.0', 'Revisión Pendiente', 1),
(2, 'CASO-2026-002', 'Poder_General_Representacion.pdf', 'v2.1', 'Aprobado', 2),
(3, 'CASO-2026-003', 'Demanda_Laboral_Caso405.docx', 'v1.3', 'Borrador', 3);

-- Versiones históricas iniciales (vinculadas a archivos reales en uploads/seed_*)
INSERT INTO versiones_documento (id, expediente_id, numero_version, nombre_archivo_original, nombre_archivo_disco, ruta_relativa, tamano_bytes, subido_por_id) VALUES
(1, 1, 'v1.0', 'Contrato_Arrendamiento_Local_01.pdf', 'seed_contrato_v1_0.pdf', 'uploads/seed_contrato_v1_0.pdf', 1024, 1),
(2, 2, 'v1.0', 'Poder_General_Representacion_Base.pdf', 'seed_poder_v1_0.pdf', 'uploads/seed_poder_v1_0.pdf', 1024, 2),
(3, 2, 'v2.1', 'Poder_General_Representacion.pdf', 'seed_poder_v2_1.pdf', 'uploads/seed_poder_v2_1.pdf', 1024, 2),
(4, 3, 'v1.0', 'Demanda_Laboral_Borrador.docx', 'seed_demanda_v1_0.docx', 'uploads/seed_demanda_v1_0.docx', 2048, 3),
(5, 3, 'v1.3', 'Demanda_Laboral_Caso405.docx', 'seed_demanda_v1_3.docx', 'uploads/seed_demanda_v1_3.docx', 2048, 3);

-- Registros iniciales de auditoría
INSERT INTO auditoria_logs (usuario_id, expediente_id, accion, detalle) VALUES
(1, 1, 'CREACION_EXPEDIENTE', 'Apertura inicial de expediente y radicación de versión v1.0'),
(2, 2, 'ACTUALIZACION_VERSION', 'Subida de versión final v2.1 para revisión'),
(1, 2, 'CAMBIO_ESTADO', 'Aprobación definitiva de minuta por parte del Socio'),
(3, 3, 'CREACION_EXPEDIENTE', 'Radicación de borrador inicial de demanda laboral');