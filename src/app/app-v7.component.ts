import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { DatosFitnessService } from './services/datos-fitness.service';
import { Categoria } from './models/categoria';
import { Ejercicio } from './models/ejercicio';
import { Rutina } from './models/rutina';

type TabType = 'misrutinas' | 'favoritas' | 'diarias';

interface RutinaFavoritaItem {
  id: number;
  idEjercicio: number;
  fecha: string;
  completada: boolean;
}

@Component({
  standalone: true,
  selector: 'app-v7',
  imports: [CommonModule, FormsModule],
  template: `
    <main class="page">
      <section class="hero">
        <p class="eyebrow">Versión 7</p>
        <h1>{{ title() }}</h1>
        <p class="intro">Todas tus rutinas en un lugar: Mis rutinas, Favoritas y Diarias desde Supabase.</p>
      </section>

      <section class="planner" aria-labelledby="planner-title">
        <header class="planner-header">
          <div>
            <h2 id="planner-title">Fitness Manager</h2>
            <p class="subtext">Gestiona tus entrenamientos desde la nube.</p>
          </div>
          <div class="summary">
            <span>{{ rutinas().length }}</span> rutinas •
            <span>{{ ejercicios().length }}</span> ejercicios •
            <span>{{ categorias().length }}</span> categorías
          </div>
        </header>

        <div class="status-messages" *ngIf="cargando() || error()">
          <div class="loading-message" *ngIf="cargando()">Cargando datos desde Supabase...</div>
          <div class="error-message" *ngIf="error()">{{ error() }}</div>
        </div>

        <!-- TABS NAVIGATION -->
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

        <!-- TAB: MIS RUTINAS (v3 style) -->
        <div class="tab-content" *ngIf="tabActual() === 'misrutinas'">
          <div class="tab-header">
            <h3>Mis Rutinas</h3>
            <div class="tab-stats">{{ rutinasV3().length }} rutinas • {{ completedCountV3() }} completadas</div>
          </div>

          <form class="workout-form" (ngSubmit)="addRutinaV3()">
            <label class="field">
              <span class="label-text">Categoría</span>
              <select [ngModel]="categoriaSeleccionadaV3()" (ngModelChange)="categoriaSeleccionadaV3.set($event)" name="categoriaV3">
                <option *ngFor="let cat of categorias()" [ngValue]="cat.id">{{ cat.nombre }}</option>
              </select>
            </label>

            <label class="field">
              <span class="label-text">Ejercicio</span>
              <select [ngModel]="ejercicioSeleccionadoV3()" (ngModelChange)="ejercicioSeleccionadoV3.set($event)" name="ejercicioV3">
                <option *ngFor="let ej of ejerciciosFiltradosV3()" [ngValue]="ej.id">{{ ej.nombre }}</option>
              </select>
            </label>

            <label class="field">
              <span class="label-text">Duración</span>
              <input type="text" [ngModel]="duracionNuevaV3()" (ngModelChange)="duracionNuevaV3.set($event)" name="duracionV3" placeholder="Ej: 30 min" />
            </label>

            <button type="submit" [disabled]="!duracionNuevaV3().trim()">Añadir rutina</button>
          </form>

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
              <button type="button" class="delete-btn" (click)="eliminarRutinaV3(rutina.id)" title="Eliminar">×</button>
            </li>
          </ul>
        </div>

        <!-- TAB: RUTINAS FAVORITAS (v5a style) -->
        <div class="tab-content" *ngIf="tabActual() === 'favoritas'">
          <div class="tab-header">
            <h3>Rutinas Favoritas - Versión 5A</h3>
            <div class="tab-stats">{{ rutinasFavoritas().length }} favoritas • {{ completedCountV5a() }} completadas</div>
          </div>

          <div class="selector-grid">
            <div class="selector-card">
              <label class="field">
                <span class="label-text">Categoría</span>
                <select [ngModel]="categoriaSeleccionadaV5a()" (ngModelChange)="categoriaSeleccionadaV5a.set($event)" name="categoria">
                  <option *ngFor="let cat of categorias()" [ngValue]="cat.id">{{ cat.nombre }}</option>
                </select>
              </label>
              <label class="field">
                <span class="label-text">Ejercicio</span>
                <select [ngModel]="ejercicioSeleccionadoV5a()" (ngModelChange)="ejercicioSeleccionadoV5a.set($event)" name="ejercicio">
                  <option *ngFor="let ej of ejerciciosFiltradosV5a()" [ngValue]="ej.id">{{ ej.nombre }}</option>
                </select>
              </label>
              <button type="button" (click)="addToRutinasFavoritas()" [disabled]="!ejercicioSeleccionadoV5a()">Agregar a favoritas</button>
            </div>

            <div class="preview-card" *ngIf="ejercicioSeleccionadoPreviewV5a() as ejercicio">
              <div class="preview-content">
                <h3>{{ ejercicio.nombre }}</h3>
              </div>
            </div>
          </div>

          <div class="playlist-section">
            <h3>Rutinas favoritas agregadas</h3>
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
                <button type="button" class="delete-btn" (click)="eliminarRutinaFavoritaItem(item.id)" title="Eliminar">×</button>
              </li>
            </ul>
          </div>
        </div>

        <!-- TAB: RUTINAS DIARIAS (v5b style) -->
        <div class="tab-content" *ngIf="tabActual() === 'diarias'">
          <div class="tab-header">
            <h3>Desafío Diario - Versión 5B</h3>
            <div class="tab-stats">{{ rutinasV5b().length }} programadas • {{ completedCountV5b() }} completadas</div>
          </div>

          <div class="goals-card">
            <h3>Meta diaria</h3>
            <p>Completa al menos <strong>3 rutinas</strong> para cerrar el día.</p>
            <div class="progress-bar">
              <div class="progress-fill" [style.width]="progressPercentV5b() + '%'"></div>
            </div>
          </div>

          <form class="workout-form" (ngSubmit)="addRutinaV5b()">
            <label class="field">
              <span class="label-text">Ejercicio</span>
              <select [ngModel]="ejercicioSeleccionadoV5b()" (ngModelChange)="ejercicioSeleccionadoV5b.set($event)" name="ejercicio">
                <option *ngFor="let ej of ejercicios()" [ngValue]="ej.id">{{ ej.nombre }}</option>
              </select>
            </label>
            <label class="field">
              <span class="label-text">Duración</span>
              <input type="text" [ngModel]="duracionNuevaV5b()" (ngModelChange)="duracionNuevaV5b.set($event)" name="duracion" placeholder="Ej: 20 min" />
            </label>
            <button type="submit" [disabled]="!duracionNuevaV5b().trim()">Añadir rutina</button>
          </form>

          <div class="rutinas-list">
            <h3>Rutinas del día</h3>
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
    "./app-v7.component.css",
  ]
})
export class AppV7 implements OnInit {
  private datosFitnessService = inject(DatosFitnessService);

  protected readonly title = signal('Fitness Manager v7');
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly ejercicios = signal<Ejercicio[]>([]);
  protected readonly rutinas = signal<Rutina[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');
  protected readonly tabActual = signal<TabType>('misrutinas');

  // V3
  protected readonly rutinasV3 = signal<Rutina[]>([]);
  protected readonly categoriaSeleccionadaV3 = signal(1);
  protected readonly ejercicioSeleccionadoV3 = signal(1);
  protected readonly duracionNuevaV3 = signal('30 min');

  // V5A
  protected readonly rutinasFavoritas = signal<RutinaFavoritaItem[]>([]);
  protected readonly categoriaSeleccionadaV5a = signal(1);
  protected readonly ejercicioSeleccionadoV5a = signal(1);

  // V5B
  protected readonly rutinasV5b = signal<Array<{ id: number; idEjercicio: number; duracion: string; completada: boolean; fecha: string }>>([]);
  protected readonly ejercicioSeleccionadoV5b = signal(1);
  protected readonly duracionNuevaV5b = signal('20 min');

  // Computed
  protected readonly ejerciciosFiltradosV3 = computed(() =>
    this.ejercicios().filter((ej) => ej.idCategoria === this.categoriaSeleccionadaV3())
  );

  protected readonly ejerciciosFiltradosV5a = computed(() =>
    this.ejercicios().filter((ej) => ej.idCategoria === this.categoriaSeleccionadaV5a())
  );

  protected readonly ejercicioSeleccionadoPreviewV5a = computed(() =>
    this.ejercicios().find((ej) => ej.id === this.ejercicioSeleccionadoV5a())
  );

  protected readonly completedCountV3 = computed(() =>
    this.rutinasV3().filter((r) => r.completada).length
  );

  protected readonly completedCountV5a = computed(() =>
    this.rutinasFavoritas().filter((r) => r.completada).length
  );

  protected readonly completedCountV5b = computed(() =>
    this.rutinasV5b().filter((r) => r.completada).length
  );

  protected readonly progressPercentV5b = computed(() =>
    Math.min(100, (this.completedCountV5b() / 3) * 100)
  );

  async ngOnInit(): Promise<void> {
    await this.cargarDatos();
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
        this.categoriaSeleccionadaV3.set(categorias[0].id);
        this.categoriaSeleccionadaV5a.set(categorias[0].id);
      }
      if (ejercicios.length > 0) {
        this.ejercicioSeleccionadoV3.set(ejercicios[0].id);
        this.ejercicioSeleccionadoV5a.set(ejercicios[0].id);
        this.ejercicioSeleccionadoV5b.set(ejercicios[0].id);
      }
    } catch (err) {
      console.error(err);
      this.error.set('No se han podido cargar los datos desde Supabase.');
    } finally {
      this.cargando.set(false);
    }
  }

  // V3 METHODS
  protected addRutinaV3(): void {
    const duracion = this.duracionNuevaV3().trim();
    if (!duracion) return;

    const nuevaRutina: Omit<Rutina, 'id'> = {
      duracion,
      completada: false,
      favorita: false,
      diaria: false,
      idCategoria: this.categoriaSeleccionadaV3(),
      idEjercicio: this.ejercicioSeleccionadoV3()
    };

    this.datosFitnessService.crearRutina(nuevaRutina).then((rutina) => {
      this.rutinasV3.update((items) => [...items, rutina]);
      this.duracionNuevaV3.set('30 min');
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
      this.rutinasV3.update((items) =>
        items.map((item) =>
          item.id === id ? updated : item
        )
      );
    }).catch((err) => {
      console.error('Error al actualizar rutina:', err);
      this.error.set('Error al actualizar rutina en Supabase');
    });
  }

  protected eliminarRutinaV3(id: number): void {
    this.datosFitnessService.eliminarRutina(id).then(() => {
      this.rutinasV3.update((items) => items.filter((item) => item.id !== id));
    }).catch((err) => {
      console.error('Error al eliminar rutina:', err);
      this.error.set('Error al eliminar rutina de Supabase');
    });
  }

  protected obtenerNombreCategoriaV3(idCategoria: number): string {
    return this.categorias().find((cat) => cat.id === idCategoria)?.nombre ?? 'Desconocida';
  }

  protected obtenerNombreEjercicioV3(idEjercicio: number): string {
    return this.ejercicios().find((ej) => ej.id === idEjercicio)?.nombre ?? 'Desconocido';
  }

  // V5A METHODS
  protected addToRutinasFavoritas(): void {
    const selectedId = this.ejercicioSeleccionadoV5a();
    const exists = this.rutinasFavoritas().some((item) => item.idEjercicio === selectedId);
    if (exists) return;

    const nuevaRutina: Omit<Rutina, 'id'> = {
      duracion: '---',
      completada: false,
      favorita: true,
      diaria: false,
      idCategoria: this.categoriaSeleccionadaV5a(),
      idEjercicio: selectedId
    };

    this.datosFitnessService.crearRutina(nuevaRutina).then((rutina) => {
      const fecha = rutina.created_at ? String(rutina.created_at) : new Date().toISOString();
      this.rutinasFavoritas.update((items) => [
        ...items,
        {
          id: rutina.id,
          idEjercicio: rutina.idEjercicio,
          fecha,
          completada: rutina.completada
        }
      ]);
      this.rutinas.update((items) => [...items, rutina]);
    }).catch((err) => {
      console.error('Error al agregar favorita:', err);
      this.error.set('Error al guardar en Supabase');
    });
  }

  protected toggleRutinaFavoritaItem(id: number): void {
    const item = this.rutinasFavoritas().find((r) => r.id === id);
    if (!item) return;

    this.datosFitnessService.actualizarRutina(id, { completada: !item.completada }).then(() => {
      this.rutinasFavoritas.update((items) =>
        items.map((i) =>
          i.id === id ? { ...i, completada: !i.completada } : i
        )
      );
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

  // V5B METHODS
  protected addRutinaV5b(): void {
    const duracion = this.duracionNuevaV5b().trim();
    if (!duracion) return;

    const nuevaRutina: Omit<Rutina, 'id'> = {
      idEjercicio: this.ejercicioSeleccionadoV5b(),
      duracion,
      completada: false,
      favorita: false,
      diaria: true,
      idCategoria: 1
    };

    this.datosFitnessService.crearRutina(nuevaRutina).then((rutina) => {
      const fecha = rutina.created_at ? String(rutina.created_at) : new Date().toISOString();
      this.rutinasV5b.update((items) => [
        ...items,
        {
          id: rutina.id,
          idEjercicio: rutina.idEjercicio,
          duracion: rutina.duracion,
          completada: rutina.completada,
          fecha
        }
      ]);
      this.rutinas.update((items) => [...items, rutina]);
      this.duracionNuevaV5b.set('20 min');
    }).catch((err) => {
      console.error('Error al crear rutina diaria:', err);
      this.error.set('Error al guardar en Supabase');
    });
  }

  protected toggleRutinaV5b(id: number): void {
    const rutina = this.rutinasV5b().find((r) => r.id === id);
    if (!rutina) return;

    this.datosFitnessService.actualizarRutina(id, { completada: !rutina.completada }).then((updatedRutina) => {
      this.rutinasV5b.update((items) =>
        items.map((item) =>
          item.id === id ? { ...item, completada: !item.completada } : item
        )
      );
      this.rutinas.update((items) =>
        items.map((item) =>
          item.id === id ? { ...item, completada: updatedRutina.completada } : item
        )
      );
    }).catch((err) => {
      console.error('Error al actualizar rutina diaria:', err);
      this.error.set('Error al actualizar en Supabase');
    });
  }

  protected eliminarRutinaV5b(id: number): void {
    this.datosFitnessService.eliminarRutina(id).then(() => {
      this.rutinasV5b.update((items) => items.filter((item) => item.id !== id));
      this.rutinas.update((items) => items.filter((rutina) => rutina.id !== id));
    }).catch((err) => {
      console.error('Error al eliminar rutina diaria:', err);
      this.error.set('Error al eliminar de Supabase');
    });
  }

  protected obtenerNombreEjercicioV5b(idEjercicio: number): string {
    return this.ejercicios().find((ej) => ej.id === idEjercicio)?.nombre ?? 'Desconocido';
  }
}
