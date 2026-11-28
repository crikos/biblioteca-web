
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import {
  Prestamo,
  DetallePrestamo,
  RegistroPrestamo,
  PrestamoService
} from '../../core/services/prestamo.service';

import {
  Ejemplar,
  EjemplarService
} from '../../core/services/ejemplar.service';

import {
  Texto,
  TextoService
} from '../../core/services/texto.service';

@Component({
  selector: 'app-prestamos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './prestamos.html',
  styleUrl: './prestamos.css'
})
export class Prestamos implements OnInit {

  prestamos: Prestamo[] = [];
  estudiantes: any[] = [];
  textos: Texto[] = [];

  ejemplares: Ejemplar[] = [];
  todosEjemplares: Ejemplar[] = [];

  detalles: DetallePrestamo[] = [];
  prestamoSeleccionado: Prestamo | null = null;

  filtroNombre = '';
  filtroFechaInicio = '';
  filtroFechaFin = '';
  filtroEstado: number | null = 1;

  pagina = 0;
  tamanoPagina = 15;

  cargando = false;
  guardando = false;
  mensaje = '';
  error = '';

  mostrarFormulario = false;
  mostrarConfirmacion = false;
  mostrarComprobante = false;

  accion: 'guardar' | 'baja' = 'guardar';

  formulario = {
    fecha: '',
    fini: '',
    ffin: '',
    tipopres: 1,
    ci: 0
  };

  busquedaEstudiante = '';
  estudiantesFiltrados: any[] = [];

  filasEjemplares: (number | null)[] = [null];

  constructor(
    private prestamoService: PrestamoService,
    private ejemplarService: EjemplarService,
    private textoService: TextoService
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando = true;
    this.error = '';

    forkJoin({
      prestamos: this.prestamoService.listar(),
      estudiantes: this.prestamoService.listarEstudiantes(),
      textos: this.textoService.listar()
    }).subscribe({
      next: datos => {
        this.prestamos = datos.prestamos;
        this.estudiantes = datos.estudiantes;
        this.textos = datos.textos;

        this.filtrarEstudiantes();
        this.cargarEjemplaresLibres();

        this.cargando = false;
      },
      error: error => {
        console.error(error);
        this.cargando = false;
        this.error = 'No se pudieron cargar los préstamos.';
      }
    });
  }

  filtrarEstudiantes(): void {
    const texto = this.busquedaEstudiante
      .trim()
      .toLowerCase();

    this.estudiantesFiltrados = this.estudiantes.filter(e => {
      const nombre =
        `${e.nombre || ''} ${e.ap || ''} ${e.am || ''}`
          .toLowerCase();

      return nombre.includes(texto);
    });
  }

  nombreEstudiante(ci: number): string {
    const estudiante = this.estudiantes.find(
      e => Number(e.ci) === Number(ci)
    );

    if (!estudiante) {
      return String(ci);
    }

    return [
      estudiante.nombre,
      estudiante.ap,
      estudiante.am
    ].filter(Boolean).join(' ');
  }

  get prestamosFiltrados(): Prestamo[] {
    const texto = this.filtroNombre.trim().toLowerCase();

    return this.prestamos.filter(p => {
      const cumpleNombre =
        this.nombreEstudiante(p.ci)
          .toLowerCase()
          .includes(texto);

      const cumpleInicio =
        !this.filtroFechaInicio ||
        p.fecha >= this.filtroFechaInicio;

      const cumpleFin =
        !this.filtroFechaFin ||
        p.fecha <= this.filtroFechaFin;

      const cumpleEstado =
        this.filtroEstado === null ||
        p.estado === this.filtroEstado;

      return cumpleNombre &&
        cumpleInicio &&
        cumpleFin &&
        cumpleEstado;
    });
  }

  get totalPaginas(): number {
    return Math.ceil(
      this.prestamosFiltrados.length / this.tamanoPagina
    );
  }

  get prestamosPagina(): Prestamo[] {
    const inicio = this.pagina * this.tamanoPagina;

    return this.prestamosFiltrados.slice(
      inicio,
      inicio + this.tamanoPagina
    );
  }

  aplicarFiltros(): void {
    this.pagina = 0;
  }

  cambiarPagina(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPaginas) {
      this.pagina = pagina;
    }
  }

  nuevoPrestamo(): void {
    const hoy = new Date();

    const fecha = [
      hoy.getFullYear(),
      String(hoy.getMonth() + 1).padStart(2, '0'),
      String(hoy.getDate()).padStart(2, '0')
    ].join('-');

    this.formulario = {
      fecha,
      fini: fecha,
      ffin: fecha,
      tipopres: 1,
      ci: 0
    };

    this.busquedaEstudiante = '';
    this.estudiantesFiltrados = [...this.estudiantes];
    this.filasEjemplares = [null];

    this.error = '';
    this.mensaje = '';
    this.mostrarFormulario = true;

    this.cargarEjemplaresLibres();
  }

  cargarEjemplaresLibres(): void {
    this.ejemplares = [];

    const textosActivos = this.textos.filter(
      t => t.estado === 1
    );

    if (textosActivos.length === 0) {
      this.todosEjemplares = [];
      return;
    }

    const consultas = textosActivos.map(texto =>
      this.ejemplarService.listarPorTexto(texto.codt)
    );

    forkJoin(consultas).subscribe({
      next: respuestas => {
        this.todosEjemplares = respuestas.flat();

        this.ejemplares = this.todosEjemplares.filter(
          e => e.estado === 1 && e.disponible === 1
        );
      },
      error: error => {
        console.error(error);
        this.error =
          'No se pudieron consultar los ejemplares libres.';
      }
    });
  }

  tituloEjemplar(codinv: number): string {
    const ejemplar = this.todosEjemplares.find(
      e => e.codinv === codinv
    );

    if (ejemplar) {
      const texto = this.textos.find(
        t => t.codt === ejemplar.codt
      );

      if (texto) {
        return texto.titulo;
      }
    }

    return String(codinv);
  }

  get ejemplaresSeleccionados(): number[] {
    return this.filasEjemplares.filter(codigo => codigo !== null);
  }

  agregarFilaEjemplar(): void {
    if (this.filasEjemplares.length < this.ejemplares.length) {
      this.filasEjemplares.push(null);
    }
  }

  quitarFilaEjemplar(indice: number): void {
    if (this.filasEjemplares.length === 1) {
      this.filasEjemplares[0] = null;
    } else {
      this.filasEjemplares.splice(indice, 1);
    }
  }

  seleccionarPrestamo(prestamo: Prestamo): void {
    this.prestamoSeleccionado = prestamo;
    this.detalles = [];
    this.error = '';

    this.prestamoService.listarDetalle(
      prestamo.codp
    ).subscribe({
      next: datos => {
        this.detalles = datos;
      },
      error: error => {
        console.error(error);
        this.error = 'No se pudo consultar el detalle.';
      }
    });
  }

  prepararGuardado(): void {
    this.error = '';

    if (
      !this.formulario.fecha ||
      !this.formulario.fini ||
      !this.formulario.ffin
    ) {
      this.error = 'Debe completar las tres fechas.';
      return;
    }

    if (this.formulario.ffin < this.formulario.fini) {
      this.error =
        'La fecha final no puede ser anterior a la inicial.';
      return;
    }

    if (!this.formulario.ci) {
      this.error = 'Debe seleccionar un estudiante.';
      return;
    }

    if (this.ejemplaresSeleccionados.length === 0) {
      this.error = 'Debe seleccionar al menos un ejemplar.';
      return;
    }

    this.accion = 'guardar';
    this.mostrarConfirmacion = true;
  }

  prepararBaja(prestamo: Prestamo): void {
    this.prestamoSeleccionado = prestamo;
    this.accion = 'baja';
    this.error = '';
    this.mostrarConfirmacion = true;
  }

  confirmarAccion(): void {
    if (this.guardando) {
      return;
    }

    if (this.accion === 'baja') {
      if (!this.prestamoSeleccionado) {
        return;
      }

      this.guardando = true;

      this.prestamoService.darBaja(
        this.prestamoSeleccionado.codp
      ).subscribe({
        next: () => {
          this.finalizar('Préstamo dado de baja correctamente.');
          this.detalles = [];
          this.prestamoSeleccionado = null;
        },
        error: error => this.mostrarError(error)
      });

      return;
    }

    this.guardar();
  }

  guardar(): void {
    if (this.guardando) {
      return;
    }

    const datos: RegistroPrestamo = {
      fecha: this.formulario.fecha,
      fini: this.formulario.fini,
      ffin: this.formulario.ffin,
      tipopres: Number(this.formulario.tipopres),
      ci: Number(this.formulario.ci),
      ejemplares: [...this.ejemplaresSeleccionados]
    };

    this.guardando = true;

    this.prestamoService.registrar(datos).subscribe({
      next: () => {
        this.finalizar('Préstamo registrado correctamente.');
      },
      error: error => this.mostrarError(error)
    });
  }

  mostrarError(error: any): void {
    console.error(error);

    this.guardando = false;
    this.mostrarConfirmacion = false;

    if (error.status === 409) {
      this.error = 'Uno de los ejemplares ya está ocupado.';
    } else if (error.status === 400) {
      this.error =
        error.error?.message ||
        'Revise los datos del préstamo.';
    } else if (error.status === 403) {
      this.error = 'No tiene permiso para esta operación.';
    } else {
      this.error = 'No se pudo completar la operación.';
    }
  }

  finalizar(mensaje: string): void {
    this.guardando = false;
    this.mostrarFormulario = false;
    this.mostrarConfirmacion = false;

    this.mensaje = mensaje;
    this.error = '';

    this.cargarDatos();
  }

  abrirComprobante(prestamo: Prestamo): void {
    this.prestamoSeleccionado = prestamo;
    this.detalles = [];

    this.prestamoService.listarDetalle(
      prestamo.codp
    ).subscribe({
      next: datos => {
        this.detalles = datos;
        this.mostrarComprobante = true;
      },
      error: error => {
        console.error(error);
        this.error = 'No se pudo cargar el comprobante.';
      }
    });
  }

  imprimirComprobante(): void {
    window.print();
  }

  cerrarFormulario(): void {
    if (!this.guardando) {
      this.mostrarFormulario = false;
    }
  }

  cancelarConfirmacion(): void {
    if (!this.guardando) {
      this.mostrarConfirmacion = false;
    }
  }
}
