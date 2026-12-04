import { VersionDocumento } from '../src/models/VersionDocumento';
import { Expediente } from '../src/models/Expediente';
import { Socio } from '../src/models/Socio';
import { DominioError } from '../src/models/Usuario';
import { ExpedienteService } from '../src/services/ExpedienteService';
import { AuditoriaService } from '../src/services/AuditoriaService';
import {
  IExpedienteRepository,
  CrearVersionDTO
} from '../src/repositories/IExpedienteRepository';
import { IAuditoriaRepository } from '../src/repositories/IAuditoriaRepository';

describe('Determinismo e Inmutabilidad del Motor de Versionado Documental', () => {
  test('Incremento secuencial desde versión base v1.0 a v2.0', () => {
    expect(VersionDocumento.calcularSiguienteVersion('v1.0')).toBe('v2.0');
  });

  test('Salto de versión mayor desde versión intermedia v2.1 a v3.0', () => {
    expect(VersionDocumento.calcularSiguienteVersion('v2.1')).toBe('v3.0');
    expect(VersionDocumento.calcularSiguienteVersion('v1.3')).toBe('v2.0');
  });

  test('Lanza DominioError ante formatos de versión inválidos', () => {
    expect(() => VersionDocumento.calcularSiguienteVersion('version-uno')).toThrow(DominioError);
  });

  test('Garantía de inmutabilidad: subir nueva versión conserva historial previo y registra auditoría', async () => {
    const expedienteInicial = new Expediente(
      1,
      'CASO-2026-001',
      'Contrato_Arrendamiento_Local_01.pdf',
      'v1.0',
      'Revisión Pendiente',
      1
    );

    const historialVersiones: VersionDocumento[] = [
      new VersionDocumento(
        1,
        1,
        'v1.0',
        'Contrato_Arrendamiento_Local_01.pdf',
        'seed_contrato_v1_0.pdf',
        'uploads/seed_contrato_v1_0.pdf',
        542000,
        1
      )
    ];

    const expedienteRepoMock: jest.Mocked<IExpedienteRepository> = {
      listarTodos: jest.fn(),
      buscarPorId: jest.fn().mockResolvedValue(expedienteInicial),
      generarSiguienteCodigoCaso: jest.fn(),
      crearExpediente: jest.fn(),
      actualizarVersionYEstado: jest.fn().mockResolvedValue(undefined),
      actualizarEstado: jest.fn(),
      registrarVersion: jest.fn().mockImplementation(async (datos: CrearVersionDTO) => {
        const nueva = new VersionDocumento(
          historialVersiones.length + 1,
          datos.expedienteId,
          datos.numeroVersion,
          datos.nombreArchivoOriginal,
          datos.nombreArchivoDisco,
          datos.rutaRelativa,
          datos.tamanoBytes,
          datos.subidoPorId
        );
        historialVersiones.push(nueva);
        return nueva;
      }),
      listarVersionesPorExpediente: jest.fn(),
      buscarVersionPorId: jest.fn()
    };

    const auditoriaRepoMock: jest.Mocked<IAuditoriaRepository> = {
      registrarEvento: jest.fn().mockResolvedValue(undefined),
      listarTodos: jest.fn()
    };

    const auditoriaService = new AuditoriaService(auditoriaRepoMock);
    const expedienteService = new ExpedienteService(expedienteRepoMock, auditoriaService);
    const socio = new Socio(
      1,
      'Dairo Mosquera',
      'socio@firma.com',
      '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'
    );

    const resultado = await expedienteService.cargarDocumento(
      socio,
      {
        originalname: 'Contrato_Arrendamiento_Local_02.pdf',
        filename: '1733350000_ab12cd34.pdf',
        size: 610000
      },
      1
    );

    expect(resultado.version).toBe('v2.0');
    expect(expedienteInicial.getVersionActual()).toBe('v2.0');
    expect(expedienteInicial.getEstado()).toBe('Actualizado');
    expect(historialVersiones).toHaveLength(2);
    expect(historialVersiones[0].getNumeroVersion()).toBe('v1.0');
    expect(historialVersiones[1].getNumeroVersion()).toBe('v2.0');
    expect(auditoriaRepoMock.registrarEvento).toHaveBeenCalledWith(
      1,
      1,
      'ACTUALIZACION_VERSION',
      expect.stringContaining('v1.0 -> v2.0')
    );
  });
});