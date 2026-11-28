
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  Tipo,
  TipoService
} from '../../core/services/tipo.service';

@Component({
  selector: 'app-tipos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tipos.html',
  styleUrl: './tipos.css'
})
export class Tipos implements OnInit, OnDestroy {

  
  tipos: Tipo[] = [];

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
    codtipo: 0,
    nombre: '',
    sw: 0
  };

  
  mostrarConfirmacionGuardado = false;

  
  mostrarConfirmacion = false;
  tipoSeleccionado: Tipo | null = null;
  accionPendiente: 'baja' | 'habilitar' | null = null;

  constructor(
    private tipoService: TipoService
  ) {}

  ngOnInit(): void {
    this.cargarTipos();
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

  
  cargarTipos(): void {

    this.cargando = true;
    this.error = '';

    this.tipoService.buscar(
      this.nombreBusqueda,
      this.filtroEstado,
      this.paginaActual
    ).subscribe({

      next: (respuesta) => {

        this.tipos = respuesta.content;
        this.totalRegistros = respuesta.totalElements;
        this.totalPaginas = respuesta.totalPages;
        this.tamanoPagina = respuesta.size;

        this.cargando = false;
      },

      error: () => {
        this.cargando = false;
        this.error = 'No se pudieron cargar los tipos.';
      }
    });
  }

  buscar(): void {

    this.nombreBusqueda = this.textoBusqueda.trim();
    this.paginaActual = 0;

    this.limpiarMensaje();
    this.cargarTipos();
  }

  cambiarFiltro(estado: number | null): void {

    this.filtroEstado = estado;
    this.paginaActual = 0;

    this.limpiarMensaje();
    this.cargarTipos();
  }

  
  paginaAnterior(): void {

    if (this.paginaActual > 0) {
      this.paginaActual--;
      this.cargarTipos();
    }
  }

  paginaSiguiente(): void {

    if (this.paginaActual + 1 < this.totalPaginas) {
      this.paginaActual++;
      this.cargarTipos();
    }
  }

  irPagina(pagina: number): void {

    if (pagina >= 0 && pagina < this.totalPaginas) {
      this.paginaActual = pagina;
      this.cargarTipos();
    }
  }

  get paginas(): number[] {

    return Array.from(
      { length: this.totalPaginas },
      (_, i) => i
    );
  }

  
  nuevoTipo(): void {

    this.editando = false;
    this.mostrarFormulario = true;
    this.mostrarConfirmacionGuardado = false;

    this.formulario = {
      codtipo: 0,
      nombre: '',
      sw: 0
    };

    this.error = '';
    this.limpiarMensaje();
  }

  
  editarTipo(tipo: Tipo): void {

    this.editando = true;
    this.mostrarFormulario = true;
    this.mostrarConfirmacionGuardado = false;

    this.formulario = {
      codtipo: tipo.codtipo,
      nombre: tipo.nombre,
      sw: tipo.sw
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

  
  guardarTipo(): void {

    if (this.guardando || this.mostrarConfirmacionGuardado) {
      return;
    }

    this.error = '';
    this.limpiarMensaje();

    const nombre = this.formulario.nombre.trim();
    const sw = Number(this.formulario.sw);

    if (nombre.length === 0) {
      this.error = 'Ingrese el nombre del tipo.';
      return;
    }

    if (nombre.length > 40) {
      this.error = 'El nombre no puede superar los 40 caracteres.';
      return;
    }

    if (sw !== 0 && sw !== 1) {
      this.error = 'El campo Con Documento no es válido.';
      return;
    }

    
    if (this.editando) {

      const codigo = Number(this.formulario.codtipo);

      if (!Number.isInteger(codigo) || codigo <= 0) {
        this.error = 'El código del tipo no es válido.';
        return;
      }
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
    this.guardando = true;
    this.error = '';

    const datos = {
      nombre: this.formulario.nombre.trim(),
      sw: Number(this.formulario.sw)
    };

    if (this.editando) {

      
      const codigo = Number(this.formulario.codtipo);

      const tipo: Tipo = {
        codtipo: codigo,
        nombre: datos.nombre,
        estado: 1,
        sw: datos.sw
      };

      this.tipoService.modificar(codigo, tipo).subscribe({

        next: () => {

          this.guardando = false;
          this.mostrarFormulario = false;

          this.mostrarMensaje(
            'Tipo modificado correctamente.'
          );

          this.cargarTipos();
        },

        error: (err) => {

          this.guardando = false;

          this.error = err.error?.mensaje ||
            'No se pudo modificar el tipo.';
        }
      });

    } else {

      
      this.tipoService.registrar(datos).subscribe({

        next: () => {

          this.guardando = false;
          this.mostrarFormulario = false;
          this.paginaActual = 0;

          this.mostrarMensaje(
            'Tipo registrado correctamente.'
          );

          this.cargarTipos();
        },

        error: (err) => {

          this.guardando = false;

          this.error = err.error?.mensaje ||
            'No se pudo registrar el tipo.';
        }
      });
    }
  }

  
  solicitarBaja(tipo: Tipo): void {

    this.tipoSeleccionado = tipo;
    this.accionPendiente = 'baja';
    this.mostrarConfirmacion = true;

    this.error = '';
    this.limpiarMensaje();
  }

  
  solicitarHabilitacion(tipo: Tipo): void {

    this.tipoSeleccionado = tipo;
    this.accionPendiente = 'habilitar';
    this.mostrarConfirmacion = true;

    this.error = '';
    this.limpiarMensaje();
  }

  cancelarConfirmacion(): void {

    this.mostrarConfirmacion = false;
    this.tipoSeleccionado = null;
    this.accionPendiente = null;
  }

  
  confirmarAccion(): void {

    if (
      !this.tipoSeleccionado ||
      !this.accionPendiente ||
      this.cargando
    ) {
      return;
    }

    const codigo = this.tipoSeleccionado.codtipo;
    const accion = this.accionPendiente;

    this.error = '';
    this.limpiarMensaje();
    this.cargando = true;

    this.cancelarConfirmacion();

    const peticion = accion === 'baja'
      ? this.tipoService.darDeBaja(codigo)
      : this.tipoService.habilitar(codigo);

    peticion.subscribe({

      next: () => {

        this.mostrarMensaje(
          accion === 'baja'
            ? 'Tipo dado de baja correctamente.'
            : 'Tipo habilitado correctamente.'
        );

        this.cargarTipos();
      },

      error: (err) => {

        this.cargando = false;

        this.error = err.error?.mensaje ||
          'No se pudo realizar la operación.';
      }
    });
  }
}
