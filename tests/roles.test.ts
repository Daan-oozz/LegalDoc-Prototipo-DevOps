import { Socio } from '../src/models/Socio';
import { Abogado } from '../src/models/Abogado';
import { Asistente } from '../src/models/Asistente';
import { UsuarioFactory } from '../src/models/UsuarioFactory';
import { Expediente } from '../src/models/Expediente';
import { DominioError } from '../src/models/Usuario';
import { AuditoriaService } from '../src/services/AuditoriaService';
import { IAuditoriaRepository } from '../src/repositories/IAuditoriaRepository';

describe('Validación Polimórfica de Roles (RBAC) y Reglas de Negocio', () => {
  const hashDummy = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

  test('Instancia Socio debe tener permisos completos incluyendo aprobación', () => {
    const socio = new Socio(1, 'Dairo Mosquera', 'socio@firma.com', hashDummy);
    const permisos = socio.obtenerPermisos();

    expect(socio.getRol()).toBe('Socio');
    expect(permisos).toEqual({
      puedeSubir: true,
      puedeDescargar: true,
      puedeVerAuditoria: true,
      puedeAprobar: true
    });
    expect(socio.puedeAprobarDocumentos()).toBe(true);
    expect(socio.puedeConsultarAuditoria()).toBe(true);
  });

  test('Instancia Abogado puede ver auditoría pero no aprobar expedientes', () => {
    const abogado = new Abogado(2, 'Carlos Mendoza', 'abogado@firma.com', hashDummy);
    const permisos = abogado.obtenerPermisos();

    expect(abogado.getRol()).toBe('Abogado');
    expect(permisos).toEqual({
      puedeSubir: true,
      puedeDescargar: true,
      puedeVerAuditoria: true,
      puedeAprobar: false
    });
    expect(abogado.puedeAprobarDocumentos()).toBe(false);
    expect(abogado.puedeConsultarAuditoria()).toBe(true);
  });

  test('Instancia Asistente tiene restringida la auditoría y la aprobación', () => {
    const asistente = new Asistente(3, 'Laura Sánchez', 'asistente@firma.com', hashDummy);
    const permisos = asistente.obtenerPermisos();

    expect(asistente.getRol()).toBe('Asistente');
    expect(permisos).toEqual({
      puedeSubir: true,
      puedeDescargar: true,
      puedeVerAuditoria: false,
      puedeAprobar: false
    });
    expect(asistente.puedeAprobarDocumentos()).toBe(false);
    expect(asistente.puedeConsultarAuditoria()).toBe(false);
  });

  test('UsuarioFactory instancia la subclase correcta según el rol de base de datos', () => {
    const socio = UsuarioFactory.crearDesdeRegistro({
      id: 1,
      nombre: 'Dairo Mosquera',
      email: 'socio@firma.com',
      password_hash: hashDummy,
      rol: 'Socio'
    });
    const asistente = UsuarioFactory.crearDesdeRegistro({
      id: 3,
      nombre: 'Laura Sánchez',
      email: 'asistente@firma.com',
      password_hash: hashDummy,
      rol: 'Asistente'
    });

    expect(socio).toBeInstanceOf(Socio);
    expect(asistente).toBeInstanceOf(Asistente);
    expect(() =>
      UsuarioFactory.crearDesdeRegistro({
        id: 99,
        nombre: 'Invitado',
        email: 'invitado@firma.com',
        password_hash: hashDummy,
        rol: 'Externo'
      })
    ).toThrow(DominioError);
  });

  test('Expediente rechaza aprobación ejecutada por instancia Asistente o Abogado', () => {
    const asistente = new Asistente(3, 'Laura Sánchez', 'asistente@firma.com', hashDummy);
    const abogado = new Abogado(2, 'Carlos Mendoza', 'abogado@firma.com', hashDummy);
    const socio = new Socio(1, 'Dairo Mosquera', 'socio@firma.com', hashDummy);

    const expediente = new Expediente(
      1,
      'CASO-2026-001',
      'Contrato_Arrendamiento_Local_01.pdf',
      'v1.0',
      'Revisión Pendiente',
      1
    );

    expect(() => expediente.actualizarEstado('Aprobado', asistente)).toThrow(DominioError);
    expect(() => expediente.actualizarEstado('Aprobado', abogado)).toThrow(DominioError);

    expediente.actualizarEstado('Aprobado', socio);
    expect(expediente.getEstado()).toBe('Aprobado');
  });

  test('AuditoriaService bloquea consulta histórica a rol Asistente', async () => {
    const repoMock: IAuditoriaRepository = {
      registrarEvento: jest.fn().mockResolvedValue(undefined),
      listarTodos: jest.fn().mockResolvedValue([])
    };
    const auditoriaService = new AuditoriaService(repoMock);
    const asistente = new Asistente(3, 'Laura Sánchez', 'asistente@firma.com', hashDummy);
    const socio = new Socio(1, 'Dairo Mosquera', 'socio@firma.com', hashDummy);

    await expect(auditoriaService.consultarHistorial(asistente)).rejects.toThrow(DominioError);
    await expect(auditoriaService.consultarHistorial(socio)).resolves.toEqual([]);
  });
});