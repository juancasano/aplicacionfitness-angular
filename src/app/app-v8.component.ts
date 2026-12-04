import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatosFitnessService } from './services/datos-fitness.service';
import { Categoria } from './models/categoria';
import { Ejercicio } from './models/ejercicio';
import { Rutina } from './models/rutina';

type TabType = 'misrutinas' | 'favoritas' | 'diarias';

@Component({
  standalone: true,
  selector: 'app-v8',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <main class="page">
      <section class="hero">
        <p class="eyebrow">Versión 8</p>
        <h1>{{ title() }}</h1>
        <p class="intro">Fitness Manager con formulario reactivo para crear nuevas rutinas en Supabase.</p>
      </section>

      <section class="planner" aria-labelledby="planner-title">
        <header class="planner-header">
          <div>
            <h2 id="planner-title">Fitness Manager v8</h2>
            <p class="subtext">Añade rutinas desde un formulario reactivo y gestiona tus entrenamientos en la nube.</p>
          </div>
          <div class="summary">
            <span>{{ rutinas().length }}</span> rutinas •
            <span>{{ ejercicios().length }}</span> ejercicios •
            <span>{{ categorias().length }}</span> categorías
          </div>
        </header>

        <section class="new-routine-section">
          <h3>{{ rutinaEditando() ? 'Editar rutina' : 'Crear nueva rutina' }}</h3>
          <form class="workout-form" [formGroup]="rutinasForm" (ngSubmit)="guardarRutina()">
            <label class="field">
              <span class="label-text">Categoría</span>
              <select formControlName="idCategoria">
                <option [ngValue]="null">Selecciona una categoría</option>
                <option *ngFor="let categoria of categorias()" [ngValue]="categoria.id">{{ categoria.nombre }}</option>
              </select>
            </label>

            <label class="field">
              <span class="label-text">Ejercicio</span>
              <select formControlName="idEjercicio">
                <option [ngValue]="null">Selecciona un ejercicio</option>
                <option *ngFor="let ejercicio of ejerciciosFiltrados()" [ngValue]="ejercicio.id">{{ ejercicio.nombre }}</option>
              </select>
            </label>

            <label class="field">
              <span class="label-text">Duración</span>
              <input type="text" formControlName="duracion" placeholder="Ej: 30 min" />
            </label>

            <label class="field">
              <span class="label-text">Tipo de rutina</span>
              <select formControlName="tipoRutina">
                <option value="normal">Normal</option>
                <option value="favorita">Favorita</option>
                <option value="diaria">Diaria</option>
              </select>
            </label>

            <div class="form-actions">
              <ng-container *ngIf="rutinaEditando(); else crearButton">
                <button type="submit" [disabled]="rutinasForm.invalid">Guardar cambios</button>
                <button type="button" class="boton-secundario" (click)="cancelarEdicion()">Cancelar edición</button>
              </ng-container>
              <ng-template #crearButton>
                <button type="submit" [disabled]="rutinasForm.invalid">Crear rutina</button>
              </ng-template>
            </div>

            <p class="error-formulario" *ngIf="rutinasForm.invalid && rutinasForm.touched">
              Completa todos los campos para crear la rutina.
            </p>
          </form>
        </section>

        <div class="status-messages" *ngIf="cargando() || error()">
          <div class="loading-message" *ngIf="cargando()">Cargando datos desde Supabase...</div>
          <div class="error-message" *ngIf="error()">{{ error() }}</div>
        </div>

        <div class="tabs-nav" *ngIf="!cargando()">
          <button 
            class="tab-button"
            [class.active]="tabActual() === 'misrutinas'"
            (click)="tabActual.set('misrutinas')">
            Mis Rutinas
          </button>
          <button 
            class="tab-button"
            [class.active]="tabActual() === 'favoritas'"
            (click)="tabActual.set('favoritas')">
            Rutinas Favoritas
          </button>
          <button 
            class="tab-button"
            [class.active]="tabActual() === 'diarias'"
            (click)="tabActual.set('diarias')">
            Rutinas Diarias
          </button>
        </div>

        <div class="tab-content" *ngIf="tabActual() === 'misrutinas'">
          <div class="tab-header">
            <h3>Mis Rutinas</h3>
            <div class="tab-stats">{{ rutinasV3().length }} rutinas • {{ completedCountV3() }} completadas</div>
          </div>

          <ul class="workout-list">
              <li *ngFor="let rutina of rutinasV3()" class="workout-item" [class.completed]="rutina.completada">
              <button type="button" class="check" [attr.aria-pressed]="rutina.completada" (click)="toggleRutinaV3(rutina.id)">
                {{ rutina.completada ? '✔' : '○' }}
              </button>
              <div class="info">
                <strong>{{ obtenerNombreCategoriaV3(rutina.idCategoria) }} – {{ obtenerNombreEjercicioV3(rutina.idEjercicio) }}</strong>
                <span>Duración: {{ rutina.duracion }}</span>
                <span *ngIf="rutina.completada" class="status-badge">Completada</span>
              </div>
              <button type="button" class="edit-btn" (click)="editarRutinaById(rutina.id)" title="Editar">Editar</button>
              <button type="button" class="delete-btn" (click)="eliminarRutinaV3(rutina.id)" title="Eliminar">×</button>
            </li>
          </ul>
        </div>

        <div class="tab-content" *ngIf="tabActual() === 'favoritas'">
          <div class="tab-header">
            <h3>Rutinas Favoritas</h3>
            <div style="display:flex;gap:0.5rem;align-items:center">
              <div class="tab-stats">{{ rutinasFavoritas().length }} favoritas • {{ completedCountV5a() }} completadas</div>
              <button type="button" class="quick-create" (click)="crearAqui('favorita')" aria-label="Crear rutina favorita">＋ Crear aquí</button>
            </div>
          </div>

          <div class="playlist-section">
            <ul class="playlist-list">
                <li *ngFor="let item of rutinasFavoritas()" class="playlist-item" [class.completed]="item.completada">
                <button type="button" class="check" [attr.aria-pressed]="item.completada" (click)="toggleRutinaFavoritaItem(item.id)">
                  {{ item.completada ? '✔' : '○' }}
                </button>
                <div>
                  <strong>{{ obtenerNombreEjercicioV5a(item.idEjercicio) }}</strong>
                  <span>Agregado: {{ item.fecha | date:'shortDate' }}</span>
                  <span *ngIf="item.completada" class="status-badge">Completado</span>
                </div>
                <button type="button" class="edit-btn" (click)="editarRutinaById(item.id)" title="Editar">Editar</button>
                <button type="button" class="delete-btn" (click)="eliminarRutinaFavoritaItem(item.id)" title="Eliminar">×</button>
              </li>
            </ul>
          </div>
        </div>

        <div class="tab-content" *ngIf="tabActual() === 'diarias'">
          <div class="tab-header">
            <h3>Rutinas Diarias</h3>
            <div style="display:flex;gap:0.5rem;align-items:center">
              <div class="tab-stats">{{ rutinasV5b().length }} programadas • {{ completedCountV5b() }} completadas</div>
              <button type="button" class="quick-create" (click)="crearAqui('diaria')" aria-label="Crear rutina diaria">＋ Crear aquí</button>
            </div>
          </div>

          <div class="goals-card">
            <h3>Meta diaria</h3>
            <p>Completa al menos <strong>3 rutinas</strong> para cerrar el día.</p>
            <div class="progress-bar">
              <div class="progress-fill" [style.width]="progressPercentV5b() + '%'">
              </div>
            </div>
          </div>

          <div class="rutinas-list">
            <ul>
                <li *ngFor="let rutina of rutinasV5b()" [class.completed]="rutina.completada">
                <button type="button" class="check" [attr.aria-pressed]="rutina.completada" (click)="toggleRutinaV5b(rutina.id)">
                  {{ rutina.completada ? '✔' : '○' }}
                </button>
                <div class="rutina-info">
                  <strong>{{ obtenerNombreEjercicioV5b(rutina.idEjercicio) }}</strong>
                  <span>{{ rutina.duracion }}</span>
                  <span>{{ rutina.fecha | date:'shortTime' }}</span>
                  <span *ngIf="rutina.completada" class="status-badge">Completado</span>
                </div>
                <button type="button" class="edit-btn" (click)="editarRutinaById(rutina.id)" title="Editar">Editar</button>
                <button type="button" class="delete-btn" (click)="eliminarRutinaV5b(rutina.id)" title="Eliminar">×</button>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  `,
  styleUrls: [
    "./styles/planificador-clasico.css",
    "./styles/rutinas-compartidas.css",
    "./styles/edicion-rutinas.css",
    "./app-v8.component.css",
  ]
})
export class AppV8 implements OnInit {
  private datosFitnessService = inject(DatosFitnessService);

  protected readonly title = signal('Fitness Manager v8');
  protected readonly rutinaEditando = signal<Rutina | null>(null);
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly ejercicios = signal<Ejercicio[]>([]);
  protected readonly rutinas = signal<Rutina[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');
  protected readonly tabActual = signal<TabType>('misrutinas');

  protected readonly rutinasV3 = signal<Rutina[]>([]);
  protected readonly rutinasFavoritas = signal<RutinaFavoritaItem[]>([]);
  protected readonly rutinasV5b = signal<Array<{ id: number; idEjercicio: number; duracion: string; completada: boolean; fecha: string }>>([]);

  protected readonly rutinasForm = new FormGroup({
    idCategoria: new FormControl<number | null>(null, Validators.required),
    idEjercicio: new FormControl<number | null>(null, Validators.required),
    duracion: new FormControl('30 min', [Validators.required, Validators.minLength(1)]),
    tipoRutina: new FormControl<'normal' | 'favorita' | 'diaria'>('normal')
  });

  protected readonly ejerciciosFiltrados = computed(() =>
    this.ejercicios().filter((ej) => ej.idCategoria === this.rutinasForm.controls.idCategoria.value)
  );

  protected readonly completedCountV3 = computed(() => this.rutinasV3().filter((r) => r.completada).length);
  protected readonly completedCountV5a = computed(() => this.rutinasFavoritas().filter((r) => r.completada).length);
  protected readonly completedCountV5b = computed(() => this.rutinasV5b().filter((r) => r.completada).length);
  protected readonly progressPercentV5b = computed(() => Math.min(100, (this.completedCountV5b() / 3) * 100));

  async ngOnInit(): Promise<void> {
    await this.cargarDatos();
  }

  constructor() {
    effect(() => {
      const r = this.rutinaEditando();
      if (r) {
        this.rutinasForm.patchValue({
          idCategoria: r.idCategoria ?? null,
          idEjercicio: r.idEjercicio ?? null,
          duracion: r.duracion ?? '30 min',
          tipoRutina: r.favorita ? 'favorita' : r.diaria ? 'diaria' : 'normal'
        });
      }
    });
  }

  private async cargarDatos(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');

    try {
      const categorias = await this.datosFitnessService.obtenerCategorias();
      const ejercicios = await this.datosFitnessService.obtenerEjercicios();
      const rutinas = await this.datosFitnessService.obtenerRutinas();

      this.categorias.set(categorias);
      this.ejercicios.set(ejercicios);
      this.rutinas.set(rutinas);

      const rutinasFavoritas = rutinas
        .filter((rutina) => rutina.favorita)
        .map((rutina) => ({
          id: rutina.id,
          idEjercicio: rutina.idEjercicio,
          fecha: rutina.created_at ? String(rutina.created_at) : new Date().toISOString(),
          completada: rutina.completada
        }));

      const rutinasDiarias = rutinas
        .filter((rutina) => rutina.diaria)
        .map((rutina) => ({
          id: rutina.id,
          idEjercicio: rutina.idEjercicio,
          duracion: rutina.duracion,
          completada: rutina.completada,
          fecha: rutina.created_at ? String(rutina.created_at) : new Date().toISOString()
        }));

      const rutinasNormales = rutinas.filter((rutina) => !rutina.favorita && !rutina.diaria);

      this.rutinasV3.set(rutinasNormales);
      this.rutinasFavoritas.set(rutinasFavoritas);
      this.rutinasV5b.set(rutinasDiarias);

      if (categorias.length > 0) {
        this.rutinasForm.controls.idCategoria.setValue(categorias[0].id);
      }
      if (ejercicios.length > 0) {
        this.rutinasForm.controls.idEjercicio.setValue(ejercicios[0].id);
      }
    } catch (err) {
      console.error(err);
      this.error.set('No se han podido cargar los datos desde Supabase.');
    } finally {
      this.cargando.set(false);
    }
  }

  protected crearNuevaRutina(): void {
    if (this.rutinasForm.invalid) {
      this.rutinasForm.markAllAsTouched();
      return;
    }

    const tipo = this.rutinasForm.controls.tipoRutina.value;
    const nuevaRutina: Omit<Rutina, 'id'> = {
      duracion: this.rutinasForm.controls.duracion.value?.trim() ?? '30 min',
      completada: false,
      favorita: tipo === 'favorita',
      diaria: tipo === 'diaria',
      idCategoria: this.rutinasForm.controls.idCategoria.value ?? 1,
      idEjercicio: this.rutinasForm.controls.idEjercicio.value ?? 1
    };

    this.datosFitnessService.crearRutina(nuevaRutina).then((rutina) => {
      this.rutinas.update((items) => [...items, rutina]);
      if (rutina.favorita) {
        this.rutinasFavoritas.update((items) => [
          ...items,
          {
            id: rutina.id,
            idEjercicio: rutina.idEjercicio,
            fecha: rutina.created_at ? String(rutina.created_at) : new Date().toISOString(),
            completada: rutina.completada
          }
        ]);
      } else if (rutina.diaria) {
        this.rutinasV5b.update((items) => [
          ...items,
          {
            id: rutina.id,
            idEjercicio: rutina.idEjercicio,
            duracion: rutina.duracion,
            completada: rutina.completada,
            fecha: rutina.created_at ? String(rutina.created_at) : new Date().toISOString()
          }
        ]);
      } else {
        this.rutinasV3.update((items) => [...items, rutina]);
      }
      this.rutinasForm.controls.duracion.setValue('30 min');
      this.rutinasForm.controls.tipoRutina.setValue('normal');
    }).catch((err) => {
      console.error('Error al crear rutina:', err);
      this.error.set('Error al guardar rutina en Supabase');
    });
  }

  protected toggleRutinaV3(id: number): void {
    const rutina = this.rutinasV3().find((r) => r.id === id);
    if (!rutina) return;

    const updated = { ...rutina, completada: !rutina.completada };
    this.datosFitnessService.actualizarRutina(id, { completada: updated.completada }).then(() => {
      this.rutinasV3.update((items) => items.map((item) => item.id === id ? updated : item));
    }).catch((err) => {
      console.error('Error al actualizar rutina:', err);
      this.error.set('Error al actualizar rutina en Supabase');
    });
  }

  protected eliminarRutinaV3(id: number): void {
    const confirmar = confirm('¿Seguro que quieres borrar esta rutina?');
    if (!confirmar) return;

    this.datosFitnessService.eliminarRutina(id).then(() => {
      this.rutinasV3.update((items) => items.filter((item) => item.id !== id));
    }).catch((err) => {
      console.error('Error al eliminar rutina:', err);
      this.error.set('Error al eliminar rutina de Supabase');
    });
  }

  protected editarRutina(rutina: Rutina): void {
    this.rutinaEditando.set(rutina);
  }

  protected editarRutinaById(id: number): void {
    const r = this.rutinas().find((x) => x.id === id);
    if (r) this.rutinaEditando.set(r);
  }

  protected async guardarRutina(): Promise<void> {
    if (this.rutinasForm.invalid) {
      this.rutinasForm.markAllAsTouched();
      return;
    }

    const tipo = this.rutinasForm.controls.tipoRutina.value;
    const cambios: Partial<Rutina> = {
      duracion: this.rutinasForm.controls.duracion.value?.trim() ?? '30 min',
      favorita: tipo === 'favorita',
      diaria: tipo === 'diaria',
      idCategoria: this.rutinasForm.controls.idCategoria.value ?? 1,
      idEjercicio: this.rutinasForm.controls.idEjercicio.value ?? 1
    };

    const editando = this.rutinaEditando();
    try {
      this.cargando.set(true);
      this.error.set('');

      if (editando) {
        await this.datosFitnessService.actualizarRutina(editando.id, cambios);
        this.rutinaEditando.set(null);
      } else {
        await this.datosFitnessService.crearRutina({
          duracion: cambios.duracion ?? '30 min',
          completada: false,
          favorita: cambios.favorita ?? false,
          diaria: cambios.diaria ?? false,
          idCategoria: cambios.idCategoria ?? 1,
          idEjercicio: cambios.idEjercicio ?? 1
        });
      }

      await this.cargarDatos();
      this.rutinasForm.controls.duracion.setValue('30 min');
      this.rutinasForm.controls.tipoRutina.setValue('normal');
    } catch (err) {
      console.error('Error al guardar rutina:', err);
      this.error.set('Error al guardar rutina en Supabase');
    } finally {
      this.cargando.set(false);
    }
  }

  protected cancelarEdicion(): void {
    this.rutinaEditando.set(null);
    this.rutinasForm.reset({ duracion: '30 min', tipoRutina: 'normal', idCategoria: this.categorias()[0]?.id ?? null, idEjercicio: this.ejercicios()[0]?.id ?? null });
  }

  protected crearAqui(tipo: 'normal' | 'favorita' | 'diaria'): void {
    this.rutinasForm.controls.tipoRutina.setValue(tipo as any);
    // scroll and focus to form
    setTimeout(() => {
      const el = document.querySelector('.new-routine-section');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const input = document.querySelector('input[formcontrolname="duracion"]') as HTMLElement | null;
      input?.focus();
    }, 100);
  }

  protected obtenerNombreCategoriaV3(idCategoria: number): string {
    return this.categorias().find((cat) => cat.id === idCategoria)?.nombre ?? 'Desconocida';
  }

  protected obtenerNombreEjercicioV3(idEjercicio: number): string {
    return this.ejercicios().find((ej) => ej.id === idEjercicio)?.nombre ?? 'Desconocido';
  }

  protected toggleRutinaFavoritaItem(id: number): void {
    const item = this.rutinasFavoritas().find((r) => r.id === id);
    if (!item) return;

    this.datosFitnessService.actualizarRutina(id, { completada: !item.completada }).then(() => {
      this.rutinasFavoritas.update((items) => items.map((i) => i.id === id ? { ...i, completada: !i.completada } : i));
    }).catch((err) => {
      console.error('Error al actualizar favorita:', err);
      this.error.set('Error al actualizar en Supabase');
    });
  }

  protected eliminarRutinaFavoritaItem(id: number): void {
    this.datosFitnessService.eliminarRutina(id).then(() => {
      this.rutinasFavoritas.update((items) => items.filter((item) => item.id !== id));
    }).catch((err) => {
      console.error('Error al eliminar favorita:', err);
      this.error.set('Error al eliminar de Supabase');
    });
  }

  protected obtenerNombreEjercicioV5a(idEjercicio: number): string {
    return this.ejercicios().find((ej) => ej.id === idEjercicio)?.nombre ?? 'Desconocido';
  }

  protected toggleRutinaV5b(id: number): void {
    const rutina = this.rutinasV5b().find((r) => r.id === id);
    if (!rutina) return;

    this.datosFitnessService.actualizarRutina(id, { completada: !rutina.completada }).then((updatedRutina) => {
      this.rutinasV5b.update((items) => items.map((item) => item.id === id ? { ...item, completada: !item.completada } : item));
    }).catch((err) => {
      console.error('Error al actualizar rutina diaria:', err);
      this.error.set('Error al actualizar en Supabase');
    });
  }

  protected eliminarRutinaV5b(id: number): void {
    this.datosFitnessService.eliminarRutina(id).then(() => {
      this.rutinasV5b.update((items) => items.filter((item) => item.id !== id));
    }).catch((err) => {
      console.error('Error al eliminar rutina diaria:', err);
      this.error.set('Error al eliminar de Supabase');
    });
  }

  protected obtenerNombreEjercicioV5b(idEjercicio: number): string {
    return this.ejercicios().find((ej) => ej.id === idEjercicio)?.nombre ?? 'Desconocido';
  }
}

interface RutinaFavoritaItem {
  id: number;
  idEjercicio: number;
  fecha: string;
  completada: boolean;
}
