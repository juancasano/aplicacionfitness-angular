import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { vi } from 'vitest';

import { AppV9 } from './app-v9.component';
import {
  FITNESS_BACKEND_CONFIG,
  FitnessBackendConfig
} from './services/datos-fitness.service';
import { Categoria } from './models/categoria';
import { Ejercicio } from './models/ejercicio';
import { Rutina } from './models/rutina';

describe('AppV9', () => {
  const remoteBase = 'https://demo-remoto.supabase.test/rest/v1';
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

  const sampleCategorias: Categoria[] = [
    { id: 1, nombre: 'Fuerza' },
    { id: 2, nombre: 'Cardio' }
  ];
  const sampleEjercicios: Ejercicio[] = [
    { id: 1, nombre: 'Sentadilla', idCategoria: 1, descripcion: 'Piernas' },
    { id: 2, nombre: 'Press banca', idCategoria: 1, descripcion: 'Pecho' },
    { id: 9, nombre: 'Carrera continua', idCategoria: 2, descripcion: 'Resistencia' }
  ];
  const sampleRutinas: Rutina[] = [
    { id: 10, duracion: '45 min', completada: false, idCategoria: 1, idEjercicio: 1 },
    { id: 11, duracion: '30 min', completada: true, idCategoria: 2, idEjercicio: 9, favorita: true }
  ];

  async function setup(config: FitnessBackendConfig) {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [AppV9],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: FITNESS_BACKEND_CONFIG, useValue: config }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(AppV9);
    const httpMock = TestBed.inject(HttpTestingController);
    return { fixture, component: fixture.componentInstance as any, httpMock };
  }

  function flushInitialRemoteLoad(httpMock: HttpTestingController) {
    httpMock.expectOne(`${remoteBase}/categorias?select=*&order=id.asc`).flush(sampleCategorias);
    httpMock.expectOne(`${remoteBase}/ejercicios?select=*&order=id.asc`).flush(sampleEjercicios);
    httpMock.expectOne(`${remoteBase}/rutinas?select=*&order=id.asc`).flush(sampleRutinas);
  }

  async function flushMicrotasks(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("envía una sola alta mientras espera la respuesta y permite volver a guardar", async () => {
    const { fixture, httpMock } = await setup(remoteConfig);
    fixture.detectChanges();
    flushInitialRemoteLoad(httpMock);
    await flushMicrotasks();
    fixture.detectChanges();

    const form: HTMLFormElement =
      fixture.nativeElement.querySelector(".workout-form");
    const button = form.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    )!;
    const submit = () =>
      form.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true }),
      );
    submit();
    submit();
    const create = httpMock.expectOne({
      method: "POST",
      url: `${remoteBase}/rutinas`,
    });
    fixture.detectChanges();
    expect(button.disabled).toBe(true);
    create.flush([{ ...create.request.body, id: 12 }]);
    await flushMicrotasks();
    fixture.detectChanges();
    expect(button.disabled).toBe(false);
    httpMock.verify();
  });

  it('en remoto muestra error y no carga datos simulados cuando la lectura inicial devuelve 503', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { fixture, component, httpMock } = await setup(remoteConfig);

    fixture.detectChanges();
    httpMock
      .expectOne(`${remoteBase}/categorias?select=*&order=id.asc`)
      .flush('Service Unavailable', { status: 503, statusText: 'Service Unavailable' });
    httpMock
      .expectOne(`${remoteBase}/ejercicios?select=*&order=id.asc`)
      .flush('Service Unavailable', { status: 503, statusText: 'Service Unavailable' });
    httpMock
      .expectOne(`${remoteBase}/rutinas?select=*&order=id.asc`)
      .flush('Service Unavailable', { status: 503, statusText: 'Service Unavailable' });

    await flushMicrotasks();
    fixture.detectChanges();

    expect(component.rutinas()).toEqual([]);
    expect(component.categorias()).toEqual([]);
    expect(component.ejercicios()).toEqual([]);
    expect(component.error()).toContain('No se han podido cargar los datos');
    expect(fixture.nativeElement.querySelector('.error-message')?.textContent).toContain(
      'No se han podido cargar los datos'
    );
    expect(consoleSpy).toHaveBeenCalled();
    httpMock.verify();
  });

  it('en remoto conserva el ultimo estado confirmado si fallan alta, edicion, marcado y borrado con 503', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(globalThis, 'confirm').mockReturnValue(true);

    const { fixture, component, httpMock } = await setup(remoteConfig);
    fixture.detectChanges();
    flushInitialRemoteLoad(httpMock);
    await flushMicrotasks();
    fixture.detectChanges();

    expect(component.rutinas().length).toBe(2);
    expect(component.rutinasV3().length).toBe(1);

    // 1. Alta fallida (503)
    component.rutinasForm.patchValue({
      idCategoria: 1,
      idEjercicio: 2,
      duracion: '20 min',
      tipoRutina: 'normal'
    });
    const pCreate = component.guardarRutina();
    const reqCreate = httpMock.expectOne(`${remoteBase}/rutinas`);
    expect(reqCreate.request.method).toBe('POST');
    reqCreate.flush('Service Unavailable', { status: 503, statusText: 'Service Unavailable' });
    await pCreate;
    fixture.detectChanges();

    expect(component.rutinas().length).toBe(2);
    expect(component.error()).toContain('No se pudo guardar');
    expect(component.rutinasForm.controls.duracion.value).toBe('20 min');
    expect(fixture.nativeElement.querySelector('.tabs-nav')).toBeTruthy();

    // 2. Edicion fallida (503): conserva rutinaEditando y estado confirmado
    component.editarRutinaById(10);
    fixture.detectChanges();
    component.rutinasForm.controls.duracion.setValue('99 min');
    const pEdit = component.guardarRutina();
    const reqEdit = httpMock.expectOne(`${remoteBase}/rutinas?id=eq.10`);
    expect(reqEdit.request.method).toBe('PATCH');
    reqEdit.flush('Service Unavailable', { status: 503, statusText: 'Service Unavailable' });
    await pEdit;
    fixture.detectChanges();

    expect(component.rutinas().find((r: Rutina) => r.id === 10)?.duracion).toBe('45 min');
    expect(component.rutinaEditando()?.id).toBe(10);
    expect(component.error()).toContain('No se pudo guardar');

    // 3. Toggle completada fallido (503)
    const pToggle = component.toggleRutinaV3(10);
    const reqToggle = httpMock.expectOne(`${remoteBase}/rutinas?id=eq.10`);
    expect(reqToggle.request.method).toBe('PATCH');
    reqToggle.flush('Service Unavailable', { status: 503, statusText: 'Service Unavailable' });
    await pToggle;
    fixture.detectChanges();

    expect(component.rutinas().find((r: Rutina) => r.id === 10)?.completada).toBe(false);
    expect(component.error()).toContain('No se pudo actualizar');

    // 4. Borrado fallido (503)
    const pDelete = component.eliminarRutinaV3(10);
    const reqDelete = httpMock.expectOne(`${remoteBase}/rutinas?id=eq.10`);
    expect(reqDelete.request.method).toBe('DELETE');
    reqDelete.flush('Service Unavailable', { status: 503, statusText: 'Service Unavailable' });
    await pDelete;
    fixture.detectChanges();

    expect(component.rutinas().length).toBe(2);
    expect(component.rutinas().some((r: Rutina) => r.id === 10)).toBe(true);
    expect(component.error()).toContain('No se pudo eliminar');
    expect(fixture.nativeElement.querySelector('.tabs-nav')).toBeTruthy();

    httpMock.verify();
  });

  it('en modo demo ejecuta lectura, alta, edicion, marcado y borrado sin errores', async () => {
    vi.spyOn(globalThis, 'confirm').mockReturnValue(true);

    const { fixture, component, httpMock } = await setup(demoConfig);
    fixture.detectChanges();
    await flushMicrotasks();
    fixture.detectChanges();

    expect(component.usandoDatosLocales).toBe(true);
    expect(component.rutinas().length).toBe(5);
    expect(component.error()).toBe('');

    // Alta
    component.rutinasForm.patchValue({
      idCategoria: 1,
      idEjercicio: 2,
      duracion: '25 min',
      tipoRutina: 'normal'
    });
    await component.guardarRutina();
    fixture.detectChanges();

    expect(component.rutinas().length).toBe(6);
    const creada = component.rutinas().find((r: Rutina) => r.duracion === '25 min');
    expect(creada).toBeTruthy();

    // Edicion
    component.editarRutinaById(creada.id);
    fixture.detectChanges();
    component.rutinasForm.controls.duracion.setValue('55 min');
    await component.guardarRutina();
    fixture.detectChanges();

    expect(component.rutinas().find((r: Rutina) => r.id === creada.id)?.duracion).toBe('55 min');
    expect(component.rutinaEditando()).toBeNull();

    // Toggle completada
    await component.toggleRutinaV3(creada.id);
    fixture.detectChanges();
    expect(component.rutinas().find((r: Rutina) => r.id === creada.id)?.completada).toBe(true);

    // Borrado
    await component.eliminarRutinaV3(creada.id);
    fixture.detectChanges();
    expect(component.rutinas().length).toBe(5);
    expect(component.rutinas().some((r: Rutina) => r.id === creada.id)).toBe(false);
    expect(component.error()).toBe('');

    httpMock.verify();
  });
});
