
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  Area,
  AreaService
} from '../../core/services/area.service';

@Component({
  selector: 'app-areas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './areas.html',
  styleUrl: './areas.css'
})
export class Areas implements OnInit, OnDestroy {

  
  areas: Area[] = [];

  cargando = false;
  mensaje = '';
  error = '';

  
  private temporizadorMensaje: ReturnType<typeof setTimeout> | null = null;

  
  textoBusqueda = '';
  nombreBusqueda = '';

  filtroEstado: number | null = 1;

  
  paginaActual = 0;
  totalPaginas = 0;
  totalRegistros = 0;
  tamanoPagina = 10;

  
  mostrarFormulario = false;
  editando = false;
  guardando = false;

  formulario: { coda: number; nombre: string } = {
    coda: 0,
    nombre: ''
  };

  
  mostrarConfirmacion = false;
  mostrarConfirmacionGuardado = false;
  areaSeleccionada: Area | null = null;
  accionPendiente: 'baja' | 'habilitar' | null = null;

  constructor(private areaService: AreaService) {}

  ngOnInit(): void {
    this.cargarAreas();
  }

  ngOnDestroy(): void {
    this.limpiarMensaje();
  }

  
  mostrarMensaje(texto: string): void {

    this.limpiarMensaje();

    this.mensaje = texto;

    this.temporizadorMensaje = setTimeout(() => {
      this.mensaje = '';
      this.temporizadorMensaje = null;
    }, 3000);
  }

  
  limpiarMensaje(): void {

    if (this.temporizadorMensaje !== null) {
      clearTimeout(this.temporizadorMensaje);
      this.temporizadorMensaje = null;
    }

    this.mensaje = '';
  }

  
  cargarAreas(): void {

    this.cargando = true;
    this.error = '';

    this.areaService.buscar(
      this.nombreBusqueda,
      this.filtroEstado,
      this.paginaActual
    ).subscribe({

      next: (respuesta) => {

        this.areas = respuesta.content;
        this.totalRegistros = respuesta.totalElements;
        this.totalPaginas = respuesta.totalPages;
        this.tamanoPagina = respuesta.size;

        this.cargando = false;
      },

      error: () => {
        this.error = 'No se pudieron cargar las áreas.';
        this.cargando = false;
      }

    });
  }

  
  buscar(): void {

    this.nombreBusqueda = this.textoBusqueda.trim();
    this.paginaActual = 0;

    this.limpiarMensaje();
    this.cargarAreas();
  }

  
  cambiarFiltro(estado: number | null): void {

    this.filtroEstado = estado;
    this.paginaActual = 0;

    this.limpiarMensaje();
    this.cargarAreas();
  }

  
  paginaAnterior(): void {

    if (this.paginaActual > 0) {
      this.paginaActual--;
      this.cargarAreas();
    }
  }

  paginaSiguiente(): void {

    if (this.paginaActual + 1 < this.totalPaginas) {
      this.paginaActual++;
      this.cargarAreas();
    }
  }

  irPagina(pagina: number): void {

    if (pagina >= 0 && pagina < this.totalPaginas) {
      this.paginaActual = pagina;
      this.cargarAreas();
    }
  }

  get paginas(): number[] {

    return Array.from(
      { length: this.totalPaginas },
      (_, i) => i
    );
  }

  
  nuevaArea(): void {
    this.mostrarConfirmacionGuardado = false;

    this.editando = false;
    this.mostrarFormulario = true;

    this.formulario = {
      coda: 0,
      nombre: ''
    };

    this.error = '';
    this.limpiarMensaje();
  }

  
  editarArea(area: Area): void {
    this.mostrarConfirmacionGuardado = false;

    this.editando = true;
    this.mostrarFormulario = true;

    this.formulario = {
      coda: area.coda,
      nombre: area.nombre
    };

    this.error = '';
    this.limpiarMensaje();
  }

  
  cerrarFormulario(): void {

    if (this.guardando) {
      return;
    }

    this.mostrarFormulario = false;
    this.mostrarConfirmacionGuardado = false;
    this.editando = false;
    this.error = '';
  }

  
  guardarArea(): void {

    if (this.guardando || this.mostrarConfirmacionGuardado) {
      return;
    }

    this.error = '';
    this.limpiarMensaje();

    const codigo = Number(this.formulario.coda);
    const nombre = this.formulario.nombre.trim();

    if (this.editando && (!Number.isInteger(codigo) || codigo <= 0)) {
      this.error = 'Ingrese un código válido.';
      return;
    }

    if (nombre.length === 0) {
      this.error = 'Ingrese el nombre del área.';
      return;
    }

    if (nombre.length > 40) {
      this.error = 'El nombre no puede superar los 40 caracteres.';
      return;
    }

    this.mostrarConfirmacionGuardado = true;
  }

  cancelarGuardado(): void {
    if (this.guardando) {
      return;
    }
    this.mostrarConfirmacionGuardado = false;
  }

  confirmarGuardado(): void {
    if (!this.mostrarConfirmacionGuardado || this.guardando) {
      return;
    }

    this.mostrarConfirmacionGuardado = false;

    const codigo = Number(this.formulario.coda);
    const nombre = this.formulario.nombre.trim();

    const area: Area = {
      coda: codigo,
      nombre: nombre,
      estado: 1
    };

    this.guardando = true;

    if (this.editando) {

      this.areaService.modificar(
        codigo,
        area
      ).subscribe({

        next: () => {

          this.guardando = false;
          this.mostrarFormulario = false;

          this.mostrarMensaje(
            'Área modificada correctamente.'
          );

          this.cargarAreas();
        },

        error: (err) => {
          this.guardando = false;
          this.error = err.error?.mensaje || 'No se pudo modificar el área.';
        }

      });

    } else {

      this.areaService.registrar({ nombre }).subscribe({

        next: () => {

          this.guardando = false;
          this.mostrarFormulario = false;
          this.paginaActual = 0;

          this.mostrarMensaje(
            'Área registrada correctamente.'
          );

          this.cargarAreas();
        },

        error: (err) => {

          this.guardando = false;

          if (err.status === 400) {
            this.error =
              'No se pudo guardar. Verifique el nombre del área.';
          } else {
            this.error = err.error?.mensaje || 'No se pudo registrar el área.';
          }
        }

      });
    }
  }

  
  solicitarBaja(area: Area): void {

    this.areaSeleccionada = area;
    this.accionPendiente = 'baja';
    this.mostrarConfirmacion = true;

    this.error = '';
    this.limpiarMensaje();
  }

  
  solicitarHabilitacion(area: Area): void {

    this.areaSeleccionada = area;
    this.accionPendiente = 'habilitar';
    this.mostrarConfirmacion = true;

    this.error = '';
    this.limpiarMensaje();
  }

  
  cancelarConfirmacion(): void {

    this.mostrarConfirmacion = false;
    this.areaSeleccionada = null;
    this.accionPendiente = null;
  }

  
  confirmarAccion(): void {

    if (
      !this.areaSeleccionada ||
      !this.accionPendiente ||
      this.cargando
    ) {
      return;
    }

    const codigo = this.areaSeleccionada.coda;
    const accion = this.accionPendiente;

    this.error = '';
    this.limpiarMensaje();

    this.cargando = true;
    this.cancelarConfirmacion();

    const peticion = accion === 'baja'
      ? this.areaService.darDeBaja(codigo)
      : this.areaService.habilitar(codigo);

    peticion.subscribe({

      next: () => {

        this.mostrarMensaje(
          accion === 'baja'
            ? 'Área dada de baja correctamente.'
            : 'Área habilitada correctamente.'
        );

        this.cargarAreas();
      },

      error: () => {
        this.cargando = false;
        this.error = 'No se pudo realizar la operación.';
      }

    });
  }
}
