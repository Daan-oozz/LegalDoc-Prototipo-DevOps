# LexVault Pro — Gestor Documental Legal con Versionado Inmutable y DevOps

Sistema web empresarial orientado a firmas de abogados para centralizar expedientes jurídicos, automatizar el control de versiones sin sobreescritura y registrar una pista de auditoría forense inmutable. Desarrollado bajo el paradigma de **Programación Orientada a Objetos (POO)** en TypeScript, persistencia relacional en **MySQL 8.0** y orquestación mediante **Docker Compose**.

---

## Arquitectura y Stack Tecnológico

* **Backend:** Node.js v20 LTS, TypeScript v5.x, Express v4.x (Arquitectura en capas: Modelos de Dominio, Patrón Repositorio, Servicios, Middlewares y Controladores).
* **Base de Datos:** MySQL 8.0 (Motor transaccional InnoDB con esquema relacional e integridad referencial).
* **Frontend:** HTML5 Semántico, Tailwind CSS y JavaScript ES6+ Modular.
* **Almacenamiento Binario:** Multer sobre volumen persistente `/uploads`.
* **DevOps y Calidad:** Docker, Docker Compose v2, Jest (pruebas unitarias) y GitHub Actions (CI).

---

## Instrucciones de Despliegue Local (Docker Compose)

### Requisitos Previos
* Tener instalado y en ejecución **Docker Desktop**.
* Puertos `8080` y `3306` disponibles en el equipo anfitrión.

### Paso 1: Clonar el repositorio
```bash
git clone https://github.com/Daan-oozz/LegalDoc-Prototipo-DevOps.git
cd LegalDoc-Prototipo-DevOps