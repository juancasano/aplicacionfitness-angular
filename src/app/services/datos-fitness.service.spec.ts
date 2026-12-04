import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import {
  DatosFitnessService,
  FITNESS_BACKEND_CONFIG,
  FitnessBackendConfig
} from './datos-fitness.service';

describe('DatosFitnessService', () => {
  const remoteConfig: FitnessBackendConfig = {
    useRemote: true,
    supabaseUrl: 'https://demo-remoto.supabase.test',
    supabaseAnonKey: 'test-anon-key'
  };

  const demoConfig: FitnessBackendConfig = {
    useRemote: false,
    supabaseUrl: 'https://tu-proyecto.supabase.co',
    supabaseAnonKey: 'tu-clave-publica-aqui'
  };

  function setup(config: FitnessBackendConfig) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: FITNESS_BACKEND_CONFIG, useValue: config }
      ]
    });

    return {
      service: TestBed.inject(DatosFitnessService),
      httpMock: TestBed.inject(HttpTestingController)
    };
  }

  describe('modo remoto con fallo 503', () => {
    it('propaga el error en todas las lecturas sin devolver datos simulados', async () => {
      const { service, httpMock } = setup(remoteConfig);
      expect(service.usandoDatosLocales).toBe(false);

      const pCategorias = service.obtenerCategorias();
      httpMock
        .expectOne('https://demo-remoto.supabase.test/rest/v1/categorias?select=*&order=id.asc')
        .flush('Service Unavailable', { status: 503, statusText: 'Service Unavailable' });
      await expect(pCategorias).rejects.toMatchObject({ status: 503 });

      const pEjercicios = service.obtenerEjercicios();
      httpMock
        .expectOne('https://demo-remoto.supabase.test/rest/v1/ejercicios?select=*&order=id.asc')
        .flush('Service Unavailable', { status: 503, statusText: 'Service Unavailable' });
      await expect(pEjercicios).rejects.toMatchObject({ status: 503 });

      const pRutinas = service.obtenerRutinas();
      httpMock
        .expectOne('https://demo-remoto.supabase.test/rest/v1/rutinas?select=*&order=id.asc')
        .flush('Service Unavailable', { status: 503, statusText: 'Service Unavailable' });
      await expect(pRutinas).rejects.toMatchObject({ status: 503 });

      httpMock.verify();
    });

    it('propaga el error en alta, edicion y borrado sin mutar mocks locales', async () => {
      const { service, httpMock } = setup(remoteConfig);

      const pCrear = service.crearRutina({
        duracion: '25 min',
        completada: false,
        idCategoria: 1,
        idEjercicio: 2
      });
      const reqCrear = httpMock.expectOne('https://demo-remoto.supabase.test/rest/v1/rutinas');
      expect(reqCrear.request.method).toBe('POST');
      reqCrear.flush('Service Unavailable', { status: 503, statusText: 'Service Unavailable' });
      await expect(pCrear).rejects.toMatchObject({ status: 503 });

      const pActualizar = service.actualizarRutina(1, { duracion: '50 min' });
      const reqActualizar = httpMock.expectOne(
        'https://demo-remoto.supabase.test/rest/v1/rutinas?id=eq.1'
      );
      expect(reqActualizar.request.method).toBe('PATCH');
      reqActualizar.flush('Service Unavailable', { status: 503, statusText: 'Service Unavailable' });
      await expect(pActualizar).rejects.toMatchObject({ status: 503 });

      const pEliminar = service.eliminarRutina(1);
      const reqEliminar = httpMock.expectOne(
        'https://demo-remoto.supabase.test/rest/v1/rutinas?id=eq.1'
      );
      expect(reqEliminar.request.method).toBe('DELETE');
      reqEliminar.flush('Service Unavailable', { status: 503, statusText: 'Service Unavailable' });
      await expect(pEliminar).rejects.toMatchObject({ status: 503 });

      httpMock.verify();
    });
  });

  describe('modo demo explicito', () => {
    it('permite lectura, alta, edicion y borrado locales sin peticiones HTTP', async () => {
      const { service, httpMock } = setup(demoConfig);
      expect(service.usandoDatosLocales).toBe(true);

      const categorias = await service.obtenerCategorias();
      const ejercicios = await service.obtenerEjercicios();
      const iniciales = await service.obtenerRutinas();

      expect(categorias.length).toBe(4);
      expect(ejercicios.length).toBe(25);
      expect(iniciales.length).toBe(5);

      const creada = await service.crearRutina({
        duracion: '25 min',
        completada: false,
        idCategoria: 1,
        idEjercicio: 2
      });
      expect(creada.id).toBe(6);

      const actualizada = await service.actualizarRutina(creada.id, {
        duracion: '40 min',
        completada: true
      });
      expect(actualizada.duracion).toBe('40 min');
      expect(actualizada.completada).toBe(true);

      await service.eliminarRutina(creada.id);
      const finales = await service.obtenerRutinas();
      expect(finales.length).toBe(5);
      expect(finales.some((r) => r.id === creada.id)).toBe(false);

      httpMock.verify();
    });
  });
});
