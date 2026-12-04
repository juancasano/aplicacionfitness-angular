import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { DatosFitnessService } from './services/datos-fitness.service';
import { Categoria } from './models/categoria';
import { Ejercicio } from './models/ejercicio';
import { Rutina } from './models/rutina';

@Component({
  standalone: true,
  selector: 'app-v4',
  imports: [CommonModule, FormsModule],
  template: `
    <main class="page">
      <section class="hero">
        <p class="eyebrow">Versión 4 - Multimedia</p>
        <h1>{{ title() }}</h1>
        <p class="intro">Versión avanzada con galería de ejercicios, videos explicativos y seguimiento visual del progreso.</p>
      </section>

      <section class="planner" aria-labelledby="planner-title">
        <header class="planner-header">
          <div>
            <h2 id="planner-title">Rutinas Fitness v4</h2>
            <p class="subtext">Galería de ejercicios con imágenes y videos explicativos.</p>
          </div>
          <div class="summary">
            <span>{{ rutinas().length }}</span> rutinas •
            <span>{{ completedCount() }}</span> completadas
          </div>
        </header>

        <!-- Galería de categorías -->
        <div class="categorias-gallery">
          <h3>Categorías de Ejercicio</h3>
          <div class="categorias-grid">
            <div 
              *ngFor="let categoria of categorias()" 
              class="categoria-card"
              [class.active]="categoriaSeleccionada() === categoria.id"
              (click)="categoriaSeleccionada.set(categoria.id)">
              <div class="categoria-icon">
                <span *ngIf="categoria.id === 1">💪</span>
                <span *ngIf="categoria.id === 2">🧘</span>
                <span *ngIf="categoria.id === 3">🏃</span>
                <span *ngIf="categoria.id === 4">翯</span>
              </div>
              <h4>{{ categoria.nombre }}</h4>
            </div>
          </div>
        </div>

        <!-- Selector de ejercicio con galería -->
        <div class="ejercicio-selector">
          <h3>Ejercicios</h3>
          <div class="ejercicios-grid">
            <div 
              *ngFor="let ejercicio of ejerciciosFiltrados()" 
              class="ejercicio-card"
              [class.selected]="ejercicioSeleccionado() === ejercicio.id"
              (click)="ejercicioSeleccionado.set(ejercicio.id)">
              <div class="ejercicio-imagen">
                <img [src]="ejercicio.imagenUrl || 'https://placehold.co/200x150?text=' + ejercicio.nombre" 
                     [alt]="ejercicio.nombre"
                     (error)="onImageError($event)">
              </div>
              <h4>{{ ejercicio.nombre }}</h4>
              <p>{{ ejercicio.descripcion }}</p>
              <div class="ejercicio-video-indicator" *ngIf="ejercicio.videoUrl">
                🎥 Video disponible
              </div>
            </div>
          </div>
        </div>

        <!-- Reproductor de video para el ejercicio seleccionado -->
        <div class="video-section" *ngIf="ejercicioSeleccionadoVideo()">
          <h3>Video Explicativo</h3>
          <div class="video-container">
            <iframe
              width="100%"
              height="100%"
              [src]="ejercicioSeleccionadoVideoUrl()"
              title="Video explicativo de ejercicio"
              frameborder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen
            ></iframe>
          </div>
        </div>

        <form class="workout-form" (ngSubmit)="addRutina();">
          <label class="field">
            <span class="label-text">Categoría</span>
            <select [ngModel]="categoriaSeleccionada()" (ngModelChange)="categoriaSeleccionada.set($event)" name="categoria">
              <option *ngFor="let categoria of categorias()" [ngValue]="categoria.id">
                {{ categoria.nombre }}
              </option>
            </select>
          </label>

          <label class="field">
            <span class="label-text">Ejercicio</span>
            <select [ngModel]="ejercicioSeleccionado()" (ngModelChange)="ejercicioSeleccionado.set($event)" name="ejercicio">
              <option *ngFor="let ejercicio of ejerciciosFiltrados()" [ngValue]="ejercicio.id">
                {{ ejercicio.nombre }}
              </option>
            </select>
          </label>

          <label class="field">
            <span class="label-text">Duración</span>
            <input
              type="text"
              [ngModel]="duracionNueva()"
              (ngModelChange)="duracionNueva.set($event)"
              name="duracion"
              placeholder="Ej: 30 min"
              aria-label="Duración de la rutina" />
          </label>

          <button type="submit" [disabled]="!duracionNueva().trim()">Añadir Rutina</button>
        </form>

        <!-- Lista de rutinas -->
        <div class="rutinas-section">
          <h3>Mis Rutinas</h3>
          <ul class="workout-list">
            <li class="workout-item" *ngFor="let rutina of rutinas()" [class.completed]="rutina.completada">
              <button
                type="button"
                class="check"
                [attr.aria-pressed]="rutina.completada"
                (click)="toggleRutina(rutina.id)">
                {{ rutina.completada ? '✔' : '○' }}
              </button>
              <div class="info">
                <strong>{{ obtenerNombreCategoria(rutina.idCategoria) }} - {{ obtenerNombreEjercicio(rutina.idEjercicio) }}</strong>
                <span>Duración: {{ rutina.duracion }}</span>
                <span>Fecha: {{ rutina.created_at | date:'short' }}</span>
              </div>
            </li>
          </ul>
        </div>
      </section>
    </main>
  `,
  styleUrls: ["./styles/planificador-clasico.css", "./app-v4.component.css"]
})
export class AppV4 implements OnInit {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly datosFitnessService = inject(DatosFitnessService);

  protected readonly title = signal('Rutinas Fitness v4');

  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly ejercicios = signal<Ejercicio[]>([]);
  protected readonly rutinas = signal<Rutina[]>([]);

  protected readonly duracionNueva = signal('30 min');
  protected readonly categoriaSeleccionada = signal(1);
  protected readonly ejercicioSeleccionado = signal(1);

  async ngOnInit(): Promise<void> {
    try {
      const [categorias, ejercicios, rutinas] = await Promise.all([
        this.datosFitnessService.obtenerCategorias(),
        this.datosFitnessService.obtenerEjercicios(),
        this.datosFitnessService.obtenerRutinas()
      ]);
      this.categorias.set(categorias);
      this.ejercicios.set(ejercicios);
      this.rutinas.set(rutinas);

      if (categorias.length > 0) this.categoriaSeleccionada.set(categorias[0].id);
      if (ejercicios.length > 0) this.ejercicioSeleccionado.set(ejercicios[0].id);
    } catch (err) {
      console.error('Error cargando datos:', err);
    }
  }

  protected readonly ejerciciosFiltrados = computed(() =>
    this.ejercicios().filter((ejercicio) => ejercicio.idCategoria === this.categoriaSeleccionada())
  );

  protected readonly ejercicioSeleccionadoVideo = computed(() =>
    this.ejercicios().find((ejercicio) => ejercicio.id === this.ejercicioSeleccionado())
  );

  protected readonly ejercicioSeleccionadoVideoUrl = computed<SafeResourceUrl | undefined>(() => {
    const ejercicio = this.ejercicioSeleccionadoVideo();
    const videoUrl = (ejercicio as any)?.videoUrl;
    return videoUrl ? this.sanitizer.bypassSecurityTrustResourceUrl(videoUrl) : undefined;
  });

  protected readonly completedCount = computed(
    () => this.rutinas().filter((rutina) => rutina.completada).length
  );

  protected addRutina(): void {
    const duracion = this.duracionNueva().trim();
    if (!duracion) return;

    const nuevaRutina: Omit<Rutina, 'id'> = {
      duracion,
      completada: false,
      idCategoria: this.categoriaSeleccionada(),
      idEjercicio: this.ejercicioSeleccionado()
    };

    this.datosFitnessService.crearRutina(nuevaRutina).then((rutina) => {
      this.rutinas.update((items) => [...items, rutina]);
      this.duracionNueva.set('30 min');
    }).catch((err) => {
      console.error('Error al crear rutina:', err);
    });
  }

  protected toggleRutina(id: number): void {
    const rutina = this.rutinas().find((r) => r.id === id);
    if (!rutina) return;

    const updated = { ...rutina, completada: !rutina.completada };
    this.datosFitnessService.actualizarRutina(id, { completada: updated.completada }).then(() => {
      this.rutinas.update((items) =>
        items.map((item) =>
          item.id === id ? updated : item
        )
      );
    }).catch((err) => {
      console.error('Error al actualizar rutina:', err);
    });
  }

  protected eliminarRutina(id: number): void {
    this.datosFitnessService.eliminarRutina(id).then(() => {
      this.rutinas.update((items) => items.filter((item) => item.id !== id));
    }).catch((err) => {
      console.error('Error al eliminar rutina:', err);
    });
  }

  protected obtenerNombreCategoria(idCategoria: number): string {
    const categoria = this.categorias().find((item) => item.id === idCategoria);
    return categoria ? categoria.nombre : 'Categoría no encontrada';
  }

  protected obtenerNombreEjercicio(idEjercicio: number): string {
    const ejercicio = this.ejercicios().find((item) => item.id === idEjercicio);
    return ejercicio ? ejercicio.nombre : 'Ejercicio no encontrado';
  }

  protected onImageError(event: any): void {
    event.target.src = 'https://placehold.co/200x150?text=Imagen+no+disponible';
  }
}