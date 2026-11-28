
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import {
  Devolucion,
  DevolucionService
} from '../../core/services/devolucion.service';

import {
  Prestamo,
  PrestamoService
} from '../../core/services/prestamo.service';

import {
  Texto,
  TextoService
} from '../../core/services/texto.service';

import {
  Ejemplar,
  EjemplarService
} from '../../core/services/ejemplar.service';

@Component({
  selector: 'app-anulaciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './anulaciones.html',
  styleUrls: [
    '../prestamos/prestamos.css',
    './anulaciones.css'
  ]
})
export class Anulaciones implements OnInit {

  devoluciones: Devolucion[] = [];
  prestamos: Prestamo[] = [];
  estudiantes: any[] = [];
  textos: Texto[] = [];
  ejemplares: Ejemplar[] = [];

  detalles: any[] = [];
  devolucionSeleccionada: Devolucion | null = null;

  filtroInicio = '';
  filtroFin = '';
  filtroNombre = '';
  filtroEstado: number | null = 1;

  pagina = 0;
  tamanoPagina = 15;

  cargando = false;
  guardando = false;
  mostrarConfirmacion = false;
  mensaje = '';
  error = '';

  constructor(
    private devolucionService: DevolucionService,
    private prestamoService: PrestamoService,
    private textoService: TextoService,
    private ejemplarService: EjemplarService
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando = true;
    this.error = '';

    forkJoin({
      devoluciones: this.devolucionService.listar(),
      prestamos: this.prestamoService.listar(),
      estudiantes: this.prestamoService.listarEstudiantes(),
      textos: this.textoService.listar()
    }).subscribe({
      next: datos => {
        this.devoluciones = datos.devoluciones;
        this.prestamos = datos.prestamos;
        this.estudiantes = datos.estudiantes;
        this.textos = datos.textos;

        this.cargarEjemplares();

        if (this.devolucionSeleccionada) {
          const actual = this.devoluciones.find(
            d => d.codd === this.devolucionSeleccionada?.codd
          );

          if (actual) {
            this.seleccionarDevolucion(actual);
          }
        }

        this.cargando = false;
      },
      error: error => {
        console.error(error);
        this.cargando = false;
        this.error = 'No se pudieron cargar las devoluciones.';
      }
    });
  }

  cargarEjemplares(): void {
    const consultas = this.textos.map(t =>
      this.ejemplarService.listarPorTexto(t.codt)
    );

    if (consultas.length === 0) {
      this.ejemplares = [];
      return;
    }

    forkJoin(consultas).subscribe({
      next: respuestas => {
        this.ejemplares = respuestas.flat();
      },
      error: error => {
        console.error(error);
        this.error = 'No se pudieron consultar los títulos.';
      }
    });
  }

  obtenerPrestamo(codp: number): Prestamo | undefined {
    return this.prestamos.find(p => p.codp === codp);
  }

  nombreEstudiante(codp: number): string {
    const prestamo = this.obtenerPrestamo(codp);

    if (!prestamo) {
      return String(codp);
    }

    const estudiante = this.estudiantes.find(
      e => Number(e.ci) === Number(prestamo.ci)
    );

    if (!estudiante) {
      return String(prestamo.ci);
    }

    return [
      estudiante.nombre,
      estudiante.ap,
      estudiante.am
    ].filter(Boolean).join(' ');
  }

  tituloEjemplar(codinv: number): string {
    const ejemplar = this.ejemplares.find(
      e => e.codinv === codinv
    );

    if (!ejemplar) {
      return String(codinv);
    }

    const texto = this.textos.find(
      t => t.codt === ejemplar.codt
    );

    return texto ? texto.titulo : String(codinv);
  }

  get devolucionesFiltradas(): Devolucion[] {
    const nombre = this.filtroNombre.trim().toLowerCase();

    return this.devoluciones.filter(d => {
      const cumpleInicio =
        !this.filtroInicio || d.fecha >= this.filtroInicio;

      const cumpleFin =
        !this.filtroFin || d.fecha <= this.filtroFin;

      const cumpleNombre =
        this.nombreEstudiante(d.codp)
          .toLowerCase()
          .includes(nombre);

      const cumpleEstado =
        this.filtroEstado === null ||
        d.estado === this.filtroEstado;

      return cumpleInicio &&
        cumpleFin &&
        cumpleNombre &&
        cumpleEstado;
    });
  }

  get totalPaginas(): number {
    return Math.ceil(
      this.devolucionesFiltradas.length / this.tamanoPagina
    );
  }

  get devolucionesPagina(): Devolucion[] {
    const inicio = this.pagina * this.tamanoPagina;

    return this.devolucionesFiltradas.slice(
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

  seleccionarDevolucion(devolucion: Devolucion): void {
    this.devolucionSeleccionada = devolucion;
    this.detalles = [];
    this.error = '';

    this.devolucionService.listarDetalle(
      devolucion.codd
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

  prepararAnulacion(devolucion: Devolucion): void {
    this.devolucionSeleccionada = devolucion;
    this.error = '';
    this.mensaje = '';
    this.mostrarConfirmacion = true;
  }

  confirmarAnulacion(): void {
    if (!this.devolucionSeleccionada || this.guardando) {
      return;
    }

    this.guardando = true;

    this.devolucionService.anular(
      this.devolucionSeleccionada.codd
    ).subscribe({
      next: () => {
        this.guardando = false;
        this.mostrarConfirmacion = false;
        this.mensaje = 'Devolución anulada correctamente.';
        this.cargarDatos();
      },
      error: error => {
        console.error(error);
        this.guardando = false;
        this.mostrarConfirmacion = false;
        this.error =
          error.error?.message ||
          'No se pudo anular la devolución.';
      }
    });
  }
}
