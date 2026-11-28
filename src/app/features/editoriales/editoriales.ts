
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  Editorial,
  EditorialService
} from '../../core/services/editorial.service';

@Component({
  selector: 'app-editoriales',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './editoriales.html',
  styleUrl: './editoriales.css'
})
export class Editoriales implements OnInit, OnDestroy {

  
  editoriales: Editorial[] = [];

  cargando = false;
  guardando = false;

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

  formulario = {
    code: 0,
    nombre: ''
  };

  
  mostrarConfirmacion = false;
  mostrarConfirmacionGuardado = false;
  editorialSeleccionada: Editorial | null = null;
  accionPendiente: 'baja' | 'habilitar' | null = null;

  constructor(
    private editorialService: EditorialService
  ) {}

  ngOnInit(): void {
    this.cargarEditoriales();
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

  
  cargarEditoriales(): void {

    this.cargando = true;
    this.error = '';

    this.editorialService.buscar(
      this.nombreBusqueda,
      this.filtroEstado,
      this.paginaActual
    ).subscribe({

      next: (respuesta) => {

        this.editoriales = respuesta.content;
        this.totalRegistros = respuesta.totalElements;
        this.totalPaginas = respuesta.totalPages;
        this.tamanoPagina = respuesta.size;

        this.cargando = false;
      },

      error: () => {
        this.cargando = false;
        this.error = 'No se pudieron cargar las editoriales.';
      }

    });
  }

  
  buscar(): void {

    this.nombreBusqueda = this.textoBusqueda.trim();
    this.paginaActual = 0;

    this.limpiarMensaje();
    this.cargarEditoriales();
  }

  
  cambiarFiltro(estado: number | null): void {

    this.filtroEstado = estado;
    this.paginaActual = 0;

    this.limpiarMensaje();
    this.cargarEditoriales();
  }

  
  paginaAnterior(): void {

    if (this.paginaActual > 0) {
      this.paginaActual--;
      this.cargarEditoriales();
    }
  }

  paginaSiguiente(): void {

    if (this.paginaActual + 1 < this.totalPaginas) {
      this.paginaActual++;
      this.cargarEditoriales();
    }
  }

  irPagina(pagina: number): void {

    if (pagina >= 0 && pagina < this.totalPaginas) {
      this.paginaActual = pagina;
      this.cargarEditoriales();
    }
  }

  get paginas(): number[] {

    return Array.from(
      { length: this.totalPaginas },
      (_, i) => i
    );
  }

  
  nuevaEditorial(): void {
    this.mostrarConfirmacionGuardado = false;

    this.editando = false;
    this.mostrarFormulario = true;

    this.formulario = {
      code: 0,
      nombre: ''
    };

    this.error = '';
    this.limpiarMensaje();
  }

  
  editarEditorial(editorial: Editorial): void {
    this.mostrarConfirmacionGuardado = false;

    this.editando = true;
    this.mostrarFormulario = true;

    this.formulario = {
      code: editorial.code,
      nombre: editorial.nombre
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

  
  guardarEditorial(): void {

    if (this.guardando || this.mostrarConfirmacionGuardado) {
      return;
    }

    this.error = '';
    this.limpiarMensaje();

    const codigo = Number(this.formulario.code);
    const nombre = this.formulario.nombre.trim();

    if (this.editando && (!Number.isInteger(codigo) || codigo <= 0)) {
      this.error = 'Ingrese un código válido.';
      return;
    }

    if (nombre.length === 0) {
      this.error = 'Ingrese el nombre de la editorial.';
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

    const codigo = Number(this.formulario.code);
    const nombre = this.formulario.nombre.trim();

    const editorial: Editorial = {
      code: codigo,
      nombre: nombre,
      estado: 1
    };

    this.guardando = true;

    if (this.editando) {

      this.editorialService.modificar(
        codigo,
        editorial
      ).subscribe({

        next: () => {

          this.guardando = false;
          this.mostrarFormulario = false;

          this.mostrarMensaje(
            'Editorial modificada correctamente.'
          );

          this.cargarEditoriales();
        },

        error: () => {

          this.guardando = false;
          this.error = 'No se pudo modificar la editorial.';
        }

      });

    } else {

      this.editorialService.registrar(
        { nombre }
      ).subscribe({

        next: () => {

          this.guardando = false;
          this.mostrarFormulario = false;

          this.paginaActual = 0;

          this.mostrarMensaje(
            'Editorial registrada correctamente.'
          );

          this.cargarEditoriales();
        },

        error: (err) => {

          this.guardando = false;

          if (err.status === 400) {
            this.error =
              'No se pudo guardar. Verifique el nombre de la editorial.';
          } else {
            this.error = 'No se pudo registrar la editorial.';
          }
        }

      });
    }
  }

  
  solicitarBaja(editorial: Editorial): void {

    this.editorialSeleccionada = editorial;
    this.accionPendiente = 'baja';
    this.mostrarConfirmacion = true;

    this.error = '';
    this.limpiarMensaje();
  }

  
  solicitarHabilitacion(editorial: Editorial): void {

    this.editorialSeleccionada = editorial;
    this.accionPendiente = 'habilitar';
    this.mostrarConfirmacion = true;

    this.error = '';
    this.limpiarMensaje();
  }

  
  cancelarConfirmacion(): void {

    this.mostrarConfirmacion = false;
    this.editorialSeleccionada = null;
    this.accionPendiente = null;
  }

  
  confirmarAccion(): void {

    if (
      !this.editorialSeleccionada ||
      !this.accionPendiente ||
      this.cargando
    ) {
      return;
    }

    const codigo = this.editorialSeleccionada.code;
    const accion = this.accionPendiente;

    this.error = '';
    this.limpiarMensaje();

    this.cargando = true;
    this.cancelarConfirmacion();

    const peticion = accion === 'baja'
      ? this.editorialService.darDeBaja(codigo)
      : this.editorialService.habilitar(codigo);

    peticion.subscribe({

      next: () => {

        this.mostrarMensaje(
          accion === 'baja'
            ? 'Editorial dada de baja correctamente.'
            : 'Editorial habilitada correctamente.'
        );

        this.cargarEditoriales();
      },

      error: () => {

        this.cargando = false;
        this.error = 'No se pudo realizar la operación.';
      }

    });
  }
}
