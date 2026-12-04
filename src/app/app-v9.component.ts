import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatosFitnessService } from './services/datos-fitness.service';
import { Categoria } from './models/categoria';
import { Ejercicio } from './models/ejercicio';
import { Rutina } from './models/rutina';

type TabType = 'misrutinas' | 'favoritas' | 'diarias' | 'semana';

interface DiaSemana {
  id: number;
  nombre: string;
  ejercicio: string;
  duracion: string;
  completado: boolean;
}

@Component({
  standalone: true,
  selector: 'app-v9',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <main class="page">
      <section class="hero">
        <h1>{{ title() }}</h1>
        <p class="intro">App final: rutinas, favoritas, diarias y plan semanal en un solo sitio.</p>
        <p class="demo-banner" *ngIf="usandoDatosLocales">
          Modo demo: datos locales de prueba · no hay base de datos conectada
        </p>
      </section>

      <section class="planner" aria-labelledby="planner-title">
        <header class="planner-header">
          <div>
            <h2 id="planner-title">Fitness Manager</h2>
            <p class="subtext">Crea y edita rutinas; usa las pestañas para favoritas, reto diario y semana.</p>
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
              <span class="label-text">Ejercicio ({{ ejerciciosFiltrados().length }})</span>
              <select formControlName="idEjercicio">
                <option [ngValue]="null">Selecciona un ejercicio</option>
                <option *ngFor="let ejercicio of ejerciciosFiltrados()" [ngValue]="ejercicio.id">{{ ejercicio.nombre }}</option>
              </select>
              <small class="field-hint" *ngIf="selectedCategoria() && ejerciciosFiltrados().length === 0">
                No hay ejercicios en esta categoría.
              </small>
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
                <button type="submit" [disabled]="rutinasForm.invalid || guardando()">Guardar cambios</button>
                <button type="button" class="boton-secundario" (click)="cancelarEdicion()">Cancelar edición</button>
              </ng-container>
              <ng-template #crearButton>
                <button type="submit" [disabled]="rutinasForm.invalid || guardando()">Crear rutina</button>
              </ng-template>
            </div>

            <p class="error-formulario" *ngIf="rutinasForm.invalid && rutinasForm.touched">
              Completa todos los campos para crear la rutina.
            </p>
          </form>
        </section>

        <div class="status-messages" *ngIf="cargando() || error()">
          <div class="loading-message" *ngIf="cargando()">Cargando datos...</div>
          <div class="error-message" *ngIf="error()">{{ error() }}</div>
        </div>

        <div class="tabs-nav" *ngIf="!cargando()">
          <button 
            class="tab-button"
            [class.active]="tabActual() === 'misrutinas'"
            (click)="tabActual.set('misrutinas')">
            Mis rutinas
          </button>
          <button 
            class="tab-button"
            [class.active]="tabActual() === 'favoritas'"
            (click)="tabActual.set('favoritas')">
            Favoritas
          </button>
          <button 
            class="tab-button"
            [class.active]="tabActual() === 'diarias'"
            (click)="tabActual.set('diarias')">
            Diarias
          </button>
          <button
            class="tab-button"
            [class.active]="tabActual() === 'semana'"
            (click)="tabActual.set('semana')">
            Semana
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
              <button
                type="button"
                class="fav-btn"
                (click)="marcarComoFavorita(rutina.id)"
                title="Añadir a favoritas"
                aria-label="Añadir a favoritas">
                ★
              </button>
              <button type="button" class="edit-btn" (click)="editarRutinaById(rutina.id)" title="Editar">Editar</button>
              <button type="button" class="delete-btn" (click)="eliminarRutinaV3(rutina.id)" title="Eliminar">×</button>
            </li>
          </ul>
        </div>

        <div class="tab-content" *ngIf="tabActual() === 'favoritas'">
          <div class="tab-header">
            <h3>Rutinas Favoritas</h3>
            <div class="tab-stats">{{ rutinasFavoritas().length }} favoritas • {{ completedCountV5a() }} completadas</div>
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
                <button
                  type="button"
                  class="fav-btn fav-btn-on"
                  (click)="quitarDeFavoritas(item.id)"
                  title="Quitar de favoritas"
                  aria-label="Quitar de favoritas">
                  ★
                </button>
                <button type="button" class="edit-btn" (click)="editarRutinaById(item.id)" title="Editar">Editar</button>
                <button type="button" class="delete-btn" (click)="eliminarRutinaFavoritaItem(item.id)" title="Eliminar">×</button>
              </li>
            </ul>
          </div>
        </div>

        <div class="tab-content" *ngIf="tabActual() === 'diarias'">
          <div class="tab-header">
            <h3>Reto diario</h3>
            <div class="tab-stats">{{ rutinasV5b().length }} programadas • {{ completedCountV5b() }} completadas</div>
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

        <div class="tab-content" *ngIf="tabActual() === 'semana'">
          <div class="tab-header">
            <h3>Plan semanal</h3>
            <div class="tab-stats">
              {{ weekPlan().length }} días • {{ completedDaysCount() }} completados • {{ completionPercentSemana() }}%
            </div>
          </div>
          <p class="semana-hint">Organiza el entreno de cada día (fuerza, cardio, recuperación…) y marca lo completado.</p>

          <div class="week-grid">
            <button
              *ngFor="let dia of weekPlan()"
              type="button"
              class="day-card"
              [class.active]="selectedDay() === dia.id"
              [class.completed]="dia.completado"
              (click)="selectedDay.set(dia.id)">
              <strong>{{ dia.nombre }}</strong>
              <span>{{ dia.ejercicio }}</span>
              <span>{{ dia.duracion }}</span>
            </button>
          </div>

          <div class="day-details" *ngIf="selectedDayPlan() as dia">
            <h3>Detalle — {{ dia.nombre }}</h3>
            <p class="detail-text">Hoy toca <strong>{{ dia.ejercicio }}</strong> · {{ dia.duracion }}.</p>

            <label class="field">
              <span class="label-text">Modificar entrenamiento</span>
              <input
                type="text"
                [value]="dia.ejercicio"
                (input)="updateDayExercise($any($event.target).value)"
                aria-label="Ejercicio del día"
              />
            </label>

            <label class="field">
              <span class="label-text">Duración</span>
              <input
                type="text"
                [value]="dia.duracion"
                (input)="updateDayDuration($any($event.target).value)"
                aria-label="Duración del día"
              />
            </label>

            <button type="button" class="mark-button" (click)="toggleDayCompleted(dia.id)">
              {{ dia.completado ? 'Marcar como no completado' : 'Marcar como completado' }}
            </button>

            <div class="progress-card">
              <p>Progreso de la semana</p>
              <div class="progress-bar">
                <div class="progress-fill" [style.width]="completionPercentSemana() + '%'"></div>
              </div>
              <span>{{ completionPercentSemana() }}%</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  `,
  styleUrls: [
    "./styles/rutinas-compartidas.css",
    "./styles/edicion-rutinas.css",
    "./styles/semana.css",
    "./app-v9.component.css",
  ]
})
export class AppV9 implements OnInit {
  private datosFitnessService = inject(DatosFitnessService);
  protected readonly usandoDatosLocales = this.datosFitnessService.usandoDatosLocales;

  protected readonly title = signal('Fitness Manager');
  protected readonly rutinaEditando = signal<Rutina | null>(null);
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly ejercicios = signal<Ejercicio[]>([]);
  protected readonly rutinas = signal<Rutina[]>([]);
  protected readonly cargando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly error = signal('');
  protected readonly tabActual = signal<TabType>('misrutinas');

  private readonly fechaFallback = new Date().toISOString();

  protected readonly rutinasV3 = computed(() =>
    this.rutinas().filter((rutina) => !rutina.favorita && !rutina.diaria)
  );
  protected readonly rutinasFavoritas = computed<RutinaFavoritaItem[]>(() =>
    this.rutinas()
      .filter((rutina) => rutina.favorita)
      .map((rutina) => ({
        id: rutina.id,
        idEjercicio: rutina.idEjercicio,
        fecha: rutina.created_at ? String(rutina.created_at) : this.fechaFallback,
        completada: rutina.completada
      }))
  );
  protected readonly rutinasV5b = computed(() =>
    this.rutinas()
      .filter((rutina) => rutina.diaria)
      .map((rutina) => ({
        id: rutina.id,
        idEjercicio: rutina.idEjercicio,
        duracion: rutina.duracion,
        completada: rutina.completada,
        fecha: rutina.created_at ? String(rutina.created_at) : this.fechaFallback
      }))
  );

  protected readonly weekPlan = signal<DiaSemana[]>([
    { id: 1, nombre: 'Lunes', ejercicio: 'Pierna y fuerza', duracion: '40 min', completado: false },
    { id: 2, nombre: 'Martes', ejercicio: 'Cardio intenso', duracion: '30 min', completado: false },
    { id: 3, nombre: 'Miércoles', ejercicio: 'Yoga y recuperación', duracion: '35 min', completado: false },
    { id: 4, nombre: 'Jueves', ejercicio: 'Core y estabilidad', duracion: '30 min', completado: false },
    { id: 5, nombre: 'Viernes', ejercicio: 'Circuito completo', duracion: '45 min', completado: false },
    { id: 6, nombre: 'Sábado', ejercicio: 'Caminata activa', duracion: '25 min', completado: false },
    { id: 7, nombre: 'Domingo', ejercicio: 'Descanso activo', duracion: '20 min', completado: false }
  ]);
  protected readonly selectedDay = signal(1);
  protected readonly selectedDayPlan = computed(() =>
    this.weekPlan().find((dia) => dia.id === this.selectedDay())
  );
  protected readonly completedDaysCount = computed(
    () => this.weekPlan().filter((dia) => dia.completado).length
  );

  protected readonly rutinasForm = new FormGroup({
    idCategoria: new FormControl<number | null>(null, Validators.required),
    idEjercicio: new FormControl<number | null>(null, Validators.required),
    duracion: new FormControl('30 min', [Validators.required, Validators.minLength(1)]),
    tipoRutina: new FormControl<'normal' | 'favorita' | 'diaria'>('normal')
  });

  // Señal que representa la categoría seleccionada (hace reactivo el filtrado)
  protected readonly selectedCategoria = signal<number | null>(null);

  protected readonly ejerciciosFiltrados = computed(() =>
    this.ejercicios().filter((ej) => ej.idCategoria === this.selectedCategoria())
  );

  protected readonly completedCountV3 = computed(() => this.rutinasV3().filter((r) => r.completada).length);
  protected readonly completedCountV5a = computed(() => this.rutinasFavoritas().filter((r) => r.completada).length);
  protected readonly completedCountV5b = computed(() => this.rutinasV5b().filter((r) => r.completada).length);
  protected readonly progressPercentV5b = computed(() => Math.min(100, (this.completedCountV5b() / 3) * 100));

  async ngOnInit(): Promise<void> {
    await this.cargarDatos();
  }

  constructor() {
    // sincronizar la señal con el FormControl para hacer reactivo el filtrado
    this.rutinasForm.controls.idCategoria.valueChanges.subscribe((val) => {
      const catId = val ?? null;
      this.selectedCategoria.set(catId);
      // al cambiar de categoría, seleccionar por defecto el primer ejercicio de esa categoría
      if (catId != null) {
        const primerEj = this.ejercicios().find((ej) => ej.idCategoria === catId)?.id ?? null;
        if (primerEj != null) {
          this.rutinasForm.controls.idEjercicio.setValue(primerEj);
        } else {
          this.rutinasForm.controls.idEjercicio.setValue(null);
        }
      } else {
        this.rutinasForm.controls.idEjercicio.setValue(null);
      }
    });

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

  private async cargarDatos(options: { resetForm?: boolean } = {}): Promise<void> {
    const resetForm = options.resetForm ?? true;
    this.cargando.set(true);
    this.error.set('');

    try {
      const [categorias, ejercicios, rutinas] = await Promise.all([
        this.datosFitnessService.obtenerCategorias(),
        this.datosFitnessService.obtenerEjercicios(),
        this.datosFitnessService.obtenerRutinas()
      ]);

      this.categorias.set(categorias);
      this.ejercicios.set(ejercicios);
      this.rutinas.set(rutinas);

      if (resetForm) {
        if (categorias.length > 0) {
          this.rutinasForm.controls.idCategoria.setValue(categorias[0].id);
          this.selectedCategoria.set(categorias[0].id);
        }
        const categoriaAct = this.rutinasForm.controls.idCategoria.value;
        const primerPorCategoria =
          ejercicios.find((ej) => ej.idCategoria === categoriaAct)?.id ?? ejercicios[0]?.id ?? null;
        this.rutinasForm.controls.idEjercicio.setValue(primerPorCategoria);
      } else {
        const catId = this.rutinasForm.controls.idCategoria.value;
        this.selectedCategoria.set(catId);
        const ejercicioActual = this.rutinasForm.controls.idEjercicio.value;
        const sigueValido = ejercicios.some(
          (ej) => ej.id === ejercicioActual && ej.idCategoria === catId
        );
        if (!sigueValido) {
          const primer = ejercicios.find((ej) => ej.idCategoria === catId)?.id ?? null;
          this.rutinasForm.controls.idEjercicio.setValue(primer);
        }
      }
    } catch (err) {
      console.error(err);
      this.error.set('No se han podido cargar los datos.');
    } finally {
      this.cargando.set(false);
    }
  }

  protected async toggleRutinaV3(id: number): Promise<void> {
    const rutina = this.rutinasV3().find((r) => r.id === id);
    if (!rutina) return;

    this.error.set('');
    try {
      const actualizada = await this.datosFitnessService.actualizarRutina(id, {
        completada: !rutina.completada
      });
      this.rutinas.update((items) =>
        items.map((item) => (item.id === id ? actualizada : item))
      );
    } catch (err) {
      console.error('Error al actualizar rutina:', err);
      this.error.set('No se pudo actualizar la rutina.');
    }
  }

  protected async eliminarRutinaV3(id: number): Promise<void> {
    if (!confirm('¿Seguro que quieres borrar esta rutina?')) return;
    this.error.set('');
    try {
      await this.datosFitnessService.eliminarRutina(id);
      this.rutinas.update((items) => items.filter((item) => item.id !== id));
      if (this.rutinaEditando()?.id === id) {
        this.cancelarEdicion();
      }
    } catch (err) {
      console.error('Error al eliminar rutina:', err);
      this.error.set('No se pudo eliminar la rutina.');
    }
  }

  protected editarRutina(rutina: Rutina): void {
    this.rutinaEditando.set(rutina);
  }

  protected editarRutinaById(id: number): void {
    const r = this.rutinas().find((x) => x.id === id);
    if (r) this.rutinaEditando.set(r);
  }

  protected async guardarRutina(): Promise<void> {
    if (this.guardando()) return;
    if (this.rutinasForm.invalid) {
      this.rutinasForm.markAllAsTouched();
      return;
    }

    const tipo = this.rutinasForm.controls.tipoRutina.value ?? "normal";
    const cambios: Omit<Rutina, "id"> = {
      duracion: this.rutinasForm.controls.duracion.value?.trim() || "30 min",
      completada: false,
      favorita: tipo === "favorita",
      diaria: tipo === "diaria",
      idCategoria: this.rutinasForm.controls.idCategoria.value ?? 1,
      idEjercicio: this.rutinasForm.controls.idEjercicio.value ?? 1,
    };

    const editando = this.rutinaEditando();
    this.guardando.set(true);
    this.error.set("");
    try {
      if (editando) {
        const actualizada = await this.datosFitnessService.actualizarRutina(
          editando.id,
          {
            duracion: cambios.duracion,
            favorita: cambios.favorita,
            diaria: cambios.diaria,
            idCategoria: cambios.idCategoria,
            idEjercicio: cambios.idEjercicio,
          },
        );
        this.rutinas.update((items) =>
          items.map((item) =>
            item.id === actualizada.id ? actualizada : item,
          ),
        );
        this.rutinaEditando.set(null);
      } else {
        const creada = await this.datosFitnessService.crearRutina(cambios);
        this.rutinas.update((items) => [...items, creada]);
      }

      this.rutinasForm.controls.duracion.setValue("30 min");
      this.rutinasForm.controls.tipoRutina.setValue("normal");

      if (tipo === "favorita") this.tabActual.set("favoritas");
      else if (tipo === "diaria") this.tabActual.set("diarias");
      else this.tabActual.set("misrutinas");
    } catch (err) {
      console.error("Error al guardar rutina:", err);
      this.error.set("No se pudo guardar la rutina.");
    } finally {
      this.guardando.set(false);
    }
  }

  protected cancelarEdicion(): void {
    this.rutinaEditando.set(null);
    this.rutinasForm.reset({ duracion: '30 min', tipoRutina: 'normal', idCategoria: this.categorias()[0]?.id ?? null, idEjercicio: this.ejercicios()[0]?.id ?? null });
  }

  protected async marcarComoFavorita(id: number): Promise<void> {
    this.error.set('');
    try {
      const actualizada = await this.datosFitnessService.actualizarRutina(id, {
        favorita: true,
        diaria: false
      });
      this.rutinas.update((items) =>
        items.map((item) => (item.id === id ? actualizada : item))
      );
      this.tabActual.set('favoritas');
    } catch (err) {
      console.error('Error al marcar favorita:', err);
      this.error.set('No se pudo añadir a favoritas.');
    }
  }

  protected async quitarDeFavoritas(id: number): Promise<void> {
    this.error.set('');
    try {
      const actualizada = await this.datosFitnessService.actualizarRutina(id, { favorita: false });
      this.rutinas.update((items) =>
        items.map((item) => (item.id === id ? actualizada : item))
      );
      this.tabActual.set('misrutinas');
    } catch (err) {
      console.error('Error al quitar favorita:', err);
      this.error.set('No se pudo quitar de favoritas.');
    }
  }

  protected obtenerNombreCategoriaV3(idCategoria: number): string {
    return this.categorias().find((cat) => cat.id === idCategoria)?.nombre ?? 'Desconocida';
  }

  protected obtenerNombreEjercicioV3(idEjercicio: number): string {
    return this.ejercicios().find((ej) => ej.id === idEjercicio)?.nombre ?? 'Desconocido';
  }

  protected async toggleRutinaFavoritaItem(id: number): Promise<void> {
    const item = this.rutinasFavoritas().find((r) => r.id === id);
    if (!item) return;

    this.error.set('');
    try {
      const actualizada = await this.datosFitnessService.actualizarRutina(id, {
        completada: !item.completada
      });
      this.rutinas.update((items) =>
        items.map((rutina) => (rutina.id === id ? actualizada : rutina))
      );
    } catch (err) {
      console.error('Error al actualizar favorita:', err);
      this.error.set('No se pudo actualizar la rutina.');
    }
  }

  protected async eliminarRutinaFavoritaItem(id: number): Promise<void> {
    if (!confirm('¿Seguro que quieres borrar esta rutina?')) return;
    this.error.set('');
    try {
      await this.datosFitnessService.eliminarRutina(id);
      this.rutinas.update((items) => items.filter((item) => item.id !== id));
      if (this.rutinaEditando()?.id === id) {
        this.cancelarEdicion();
      }
    } catch (err) {
      console.error('Error al eliminar favorita:', err);
      this.error.set('No se pudo eliminar la rutina.');
    }
  }

  protected obtenerNombreEjercicioV5a(idEjercicio: number): string {
    return this.ejercicios().find((ej) => ej.id === idEjercicio)?.nombre ?? 'Desconocido';
  }

  protected async toggleRutinaV5b(id: number): Promise<void> {
    const rutina = this.rutinasV5b().find((r) => r.id === id);
    if (!rutina) return;

    this.error.set('');
    try {
      const actualizada = await this.datosFitnessService.actualizarRutina(id, {
        completada: !rutina.completada
      });
      this.rutinas.update((items) =>
        items.map((item) => (item.id === id ? actualizada : item))
      );
    } catch (err) {
      console.error('Error al actualizar rutina diaria:', err);
      this.error.set('No se pudo actualizar la rutina.');
    }
  }

  protected async eliminarRutinaV5b(id: number): Promise<void> {
    if (!confirm('¿Seguro que quieres borrar esta rutina?')) return;
    this.error.set('');
    try {
      await this.datosFitnessService.eliminarRutina(id);
      this.rutinas.update((items) => items.filter((item) => item.id !== id));
      if (this.rutinaEditando()?.id === id) {
        this.cancelarEdicion();
      }
    } catch (err) {
      console.error('Error al eliminar rutina diaria:', err);
      this.error.set('No se pudo eliminar la rutina.');
    }
  }

  protected obtenerNombreEjercicioV5b(idEjercicio: number): string {
    return this.ejercicios().find((ej) => ej.id === idEjercicio)?.nombre ?? 'Desconocido';
  }

  protected completionPercentSemana(): number {
    const total = this.weekPlan().length;
    if (total === 0) return 0;
    return Math.round((this.completedDaysCount() / total) * 100);
  }

  protected toggleDayCompleted(id: number): void {
    this.weekPlan.update((items) =>
      items.map((dia) => (dia.id === id ? { ...dia, completado: !dia.completado } : dia))
    );
  }

  protected updateDayExercise(value: string): void {
    this.weekPlan.update((items) =>
      items.map((dia) => (dia.id === this.selectedDay() ? { ...dia, ejercicio: value } : dia))
    );
  }

  protected updateDayDuration(value: string): void {
    this.weekPlan.update((items) =>
      items.map((dia) => (dia.id === this.selectedDay() ? { ...dia, duracion: value } : dia))
    );
  }
}

interface RutinaFavoritaItem {
  id: number;
  idEjercicio: number;
  fecha: string;
  completada: boolean;
}
