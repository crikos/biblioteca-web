
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import {
  Autor,
  DatosAutor,
  AutorService
} from '../../core/services/autor.service';

@Component({
  selector: 'app-autores',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './autores.html',
  styleUrl: './autores.css'
})
export class Autores implements OnInit, OnDestroy {

  
  autores: Autor[] = [];

  cargando = false;
  guardando = false;

  mensaje = '';
  error = '';

  private temporizadorMensaje: ReturnType<typeof setTimeout> | null = null;

  
  textoBusqueda = '';
  busquedaActual = '';
  filtroEstado: number | null = 1;

  
  paginaActual = 0;
  totalPaginas = 0;
  totalRegistros = 0;
  tamanoPagina = 15;

  
  mostrarFormulario = false;
  editando = false;
  codigoSeleccionado: number | null = null;

  formulario = {
    nombre: '',
    ap: '',
    am: '',
    genero: ''
  };

  
  mostrarConfirmacionGuardado = false;
  verificandoCoincidencias = false;
  coincidencias: Autor[] = [];
  confirmarHomonimo = false;
  private datosConfirmados: DatosAutor | null = null;
  private suscripcionCoincidencias: Subscription | null = null;

  
  mostrarConfirmacion = false;
  autorSeleccionado: Autor | null = null;
  accionPendiente: 'baja' | 'habilitar' | null = null;

  
  mostrarDetalle = false;
  autorDetalle: Autor | null = null;

  constructor(
    private autorService: AutorService
  ) {}

  ngOnInit(): void {
    this.cargarAutores();
  }

  ngOnDestroy(): void {
    this.limpiarMensaje();
    this.suscripcionCoincidencias?.unsubscribe();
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

  
  cargarAutores(): void {

    this.cargando = true;
    this.error = '';

    this.autorService.buscar(
      this.busquedaActual,
      this.filtroEstado,
      this.paginaActual
    ).subscribe({

      next: (respuesta) => {

        this.autores = respuesta.content;
        this.totalRegistros = respuesta.totalElements;
        this.totalPaginas = respuesta.totalPages;
        this.tamanoPagina = respuesta.size;

        this.cargando = false;
      },

      error: (err) => {

        this.cargando = false;

        this.error = err.error?.mensaje ||
          'No se pudieron cargar los autores.';
      }
    });
  }

  
  buscar(): void {

    this.busquedaActual = this.textoBusqueda.trim();
    this.paginaActual = 0;

    this.limpiarMensaje();
    this.cargarAutores();
  }

  
  cambiarFiltro(estado: number | null): void {

    this.filtroEstado = estado;
    this.paginaActual = 0;

    this.limpiarMensaje();
    this.cargarAutores();
  }

  
  paginaAnterior(): void {

    if (this.paginaActual > 0) {
      this.paginaActual--;
      this.cargarAutores();
    }
  }

  paginaSiguiente(): void {

    if (this.paginaActual + 1 < this.totalPaginas) {
      this.paginaActual++;
      this.cargarAutores();
    }
  }

  irPagina(pagina: number): void {

    if (pagina >= 0 && pagina < this.totalPaginas) {
      this.paginaActual = pagina;
      this.cargarAutores();
    }
  }

  get paginas(): number[] {

    return Array.from(
      { length: this.totalPaginas },
      (_, i) => i
    );
  }

  
  nuevoAutor(): void {

    if (this.guardando) {
      return;
    }

    this.limpiarCoincidencias();

    this.editando = false;
    this.codigoSeleccionado = null;

    this.formulario = {
      nombre: '',
      ap: '',
      am: '',
      genero: ''
    };

    this.mostrarFormulario = true;
    this.mostrarConfirmacionGuardado = false;

    this.error = '';
    this.limpiarMensaje();
  }

  
  editarAutor(autor: Autor): void {

    if (this.guardando) {
      return;
    }

    this.limpiarCoincidencias();

    this.editando = true;
    this.codigoSeleccionado = autor.coda;

    this.formulario = {
      nombre: autor.nombre,
      ap: autor.ap ?? '',
      am: autor.am ?? '',
      genero: autor.genero ?? ''
    };

    this.mostrarFormulario = true;
    this.mostrarConfirmacionGuardado = false;

    this.error = '';
    this.limpiarMensaje();
  }

  
  cerrarFormulario(): void {

    if (this.guardando) {
      return;
    }

    this.mostrarFormulario = false;
    this.mostrarConfirmacionGuardado = false;
    this.limpiarCoincidencias();

    this.editando = false;
    this.codigoSeleccionado = null;
    this.error = '';
  }

  
  guardarAutor(): void {

    if (this.guardando || this.verificandoCoincidencias || this.mostrarConfirmacionGuardado) {
      return;
    }

    this.error = '';
    this.limpiarMensaje();

    if (!this.validarFormulario()) {
      return;
    }

    this.consultarCoincidencias();
  }

  private obtenerDatosFormulario(): DatosAutor {
    return {
      nombre: this.formulario.nombre.trim(),
      ap: this.formulario.ap.trim() || null,
      am: this.formulario.am.trim() || null,
      genero: this.formulario.genero.trim().toUpperCase()
    };
  }

  private limpiarCoincidencias(): void {
    this.suscripcionCoincidencias?.unsubscribe();
    this.suscripcionCoincidencias = null;
    this.verificandoCoincidencias = false;
    this.coincidencias = [];
    this.confirmarHomonimo = false;
    this.datosConfirmados = null;
  }

  private consultarCoincidencias(): void {
    this.limpiarCoincidencias();
    const datos = this.obtenerDatosFormulario();
    this.verificandoCoincidencias = true;

    this.suscripcionCoincidencias = this.autorService.buscarCoincidencias(
      datos,
      this.editando ? this.codigoSeleccionado : null
    ).subscribe({
      next: (coincidencias) => {
        this.verificandoCoincidencias = false;

        if (JSON.stringify(datos) !== JSON.stringify(this.obtenerDatosFormulario())) {
          this.error = 'Los datos cambiaron. Vuelva a guardar para comprobar las coincidencias.';
          return;
        }

        this.coincidencias = coincidencias;
        this.datosConfirmados = datos;
        this.mostrarConfirmacionGuardado = true;
      },
      error: (err) => {
        this.verificandoCoincidencias = false;
        this.error = err.error?.mensaje ||
          'No se pudieron comprobar los posibles duplicados. Intente nuevamente.';
      }
    });
  }

  revisarCoincidencia(autor: Autor): void {
    this.cancelarGuardado();
    this.verAutor(autor);
  }

  habilitarCoincidencia(autor: Autor): void {
    this.cerrarFormulario();
    this.solicitarHabilitacion(autor);
  }

  private validarFormulario(): boolean {

    const nombre = this.formulario.nombre.trim();
    const ap = this.formulario.ap.trim();
    const am = this.formulario.am.trim();
    const genero = this.formulario.genero.trim().toUpperCase();
    const camposFaltantes: string[] = [];

    if (nombre.length === 0) {
      camposFaltantes.push('Ingrese el nombre del autor.');
    }

    if (ap.length === 0 && am.length === 0) {
      camposFaltantes.push('Ingrese al menos un apellido del autor.');
    }

    if (genero.length === 0) {
      camposFaltantes.push('Seleccione el género del autor.');
    }

    if (camposFaltantes.length > 0) {
      this.error = camposFaltantes.join(' ');
      return false;
    }

    if (nombre.length > 60) {
      this.error = 'El nombre no puede superar los 60 caracteres.';
      return false;
    }

    if (ap.length > 40) {
      this.error = 'El apellido paterno no puede superar los 40 caracteres.';
      return false;
    }

    if (am.length > 40) {
      this.error = 'El apellido materno no puede superar los 40 caracteres.';
      return false;
    }

    if (genero !== 'M' && genero !== 'F') {
      this.error = 'El género debe ser Masculino o Femenino.';
      return false;
    }

    return true;
  }

  
  cancelarGuardado(): void {

    if (this.guardando) {
      return;
    }

    this.mostrarConfirmacionGuardado = false;
    this.limpiarCoincidencias();
  }

  
  confirmarGuardado(): void {

    if (!this.mostrarConfirmacionGuardado || this.guardando) {
      return;
    }

    if (!this.validarFormulario()) {
      this.cancelarGuardado();
      return;
    }

    const datos = this.obtenerDatosFormulario();
    if (JSON.stringify(datos) !== JSON.stringify(this.datosConfirmados)) {
      this.cancelarGuardado();
      this.error = 'Los datos cambiaron. Vuelva a guardar para comprobar las coincidencias.';
      return;
    }

    if (this.coincidencias.length > 0 && !this.confirmarHomonimo) {
      this.error = 'Revise las coincidencias y confirme que se trata de otra persona.';
      return;
    }

    const confirmarHomonimo = this.coincidencias.length > 0 && this.confirmarHomonimo;
    this.mostrarConfirmacionGuardado = false;
    this.guardando = true;
    this.error = '';

    if (this.editando) {

      if (this.codigoSeleccionado === null) {
        this.guardando = false;
        this.error = 'No se ha seleccionado un autor válido.';
        return;
      }

      this.autorService.modificar(
        this.codigoSeleccionado,
        datos,
        confirmarHomonimo
      ).subscribe({

        next: () => {

          this.guardando = false;
          this.mostrarFormulario = false;
          this.limpiarCoincidencias();

          this.mostrarMensaje(
            'Autor modificado correctamente.'
          );

          this.cargarAutores();
        },

        error: (err) => {

          this.guardando = false;

          if (err.status === 409) {
            this.guardarAutor();
            return;
          }

          this.error = err.error?.mensaje ||
            'No se pudo modificar el autor.';
        }
      });

    } else {

      this.autorService.registrar(datos, confirmarHomonimo).subscribe({

        next: () => {

          this.guardando = false;
          this.mostrarFormulario = false;
          this.limpiarCoincidencias();
          this.paginaActual = 0;

          this.mostrarMensaje(
            'Autor registrado correctamente.'
          );

          this.cargarAutores();
        },

        error: (err) => {

          this.guardando = false;

          if (err.status === 409) {
            this.guardarAutor();
            return;
          }

          this.error = err.error?.mensaje ||
            'No se pudo registrar el autor.';
        }
      });
    }
  }

  
  solicitarBaja(autor: Autor): void {

    this.autorSeleccionado = autor;
    this.accionPendiente = 'baja';
    this.mostrarConfirmacion = true;

    this.error = '';
    this.limpiarMensaje();
  }

  
  solicitarHabilitacion(autor: Autor): void {

    this.autorSeleccionado = autor;
    this.accionPendiente = 'habilitar';
    this.mostrarConfirmacion = true;

    this.error = '';
    this.limpiarMensaje();
  }

  
  cancelarConfirmacion(): void {

    this.mostrarConfirmacion = false;
    this.autorSeleccionado = null;
    this.accionPendiente = null;
  }

  
  confirmarAccion(): void {

    if (
      !this.autorSeleccionado ||
      !this.accionPendiente ||
      this.cargando
    ) {
      return;
    }

    const codigo = this.autorSeleccionado.coda;
    const accion = this.accionPendiente;

    this.error = '';
    this.limpiarMensaje();
    this.cargando = true;

    this.cancelarConfirmacion();

    const peticion = accion === 'baja'
      ? this.autorService.darDeBaja(codigo)
      : this.autorService.habilitar(codigo);

    peticion.subscribe({

      next: () => {

        this.mostrarMensaje(
          accion === 'baja'
            ? 'Autor dado de baja correctamente.'
            : 'Autor habilitado correctamente.'
        );

        this.cargarAutores();
      },

      error: (err) => {

        this.cargando = false;

        this.error = err.error?.mensaje ||
          'No se pudo realizar la operación.';
      }
    });
  }

  
  verAutor(autor: Autor): void {

    this.autorDetalle = autor;
    this.mostrarDetalle = true;

    this.error = '';
  }

  cerrarDetalle(): void {

    this.mostrarDetalle = false;
    this.autorDetalle = null;
  }

  
  imprimirAutor(): void {

    if (!this.autorDetalle) {
      return;
    }

    window.print();
  }
}
