
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import {
  Prestamo,
  DetallePrestamo,
  PrestamoService
} from '../../core/services/prestamo.service';

import {
  DevolucionService
} from '../../core/services/devolucion.service';

import {
  EjemplarService,
  Ejemplar
} from '../../core/services/ejemplar.service';

import {
  TextoService,
  Texto
} from '../../core/services/texto.service';

@Component({
  selector: 'app-devoluciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './devoluciones.html',
  styleUrls: [
    '../prestamos/prestamos.css',
    './devoluciones.css'
  ]
})
export class Devoluciones implements OnInit {

  prestamos: Prestamo[] = [];
  estudiantes: any[] = [];
  textos: Texto[] = [];
  ejemplares: Ejemplar[] = [];

  detallesPorPrestamo: {
    [codp: number]: DetallePrestamo[]
  } = {};

  prestamoSeleccionado: Prestamo | null = null;
  detalles: DetallePrestamo[] = [];
  seleccionados: number[] = [];

  filtroInicio = '';
  filtroFin = '';
  filtroNombre = '';
  filtroPrestamo = '';
  filtroInventario = '';
  filtroEstado = 'prestados';
  pagina = 0;
  readonly tamanoPagina = 15;

  cargando = false;
  guardando = false;
  confirmar = false;
  error = '';
  mensaje = '';

  constructor(
    private prestamoService: PrestamoService,
    private devolucionService: DevolucionService,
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

        const consultas = this.prestamos.map(p =>
          this.prestamoService.listarDetalle(p.codp)
        );

        if (consultas.length === 0) {
          this.detallesPorPrestamo = {};
          this.cargarEjemplares();
          this.cargando = false;
          return;
        }

        forkJoin(consultas).subscribe({
          next: resultados => {
            this.detallesPorPrestamo = {};

            this.prestamos.forEach((p, i) => {
              this.detallesPorPrestamo[p.codp] = resultados[i];
            });

            this.pagina = Math.min(this.pagina, Math.max(0, this.totalPaginas - 1));
            this.cargarEjemplares();
            this.cargando = false;

            if (this.prestamoSeleccionado) {
              this.seleccionarPrestamo(
                this.prestamoSeleccionado
              );
            }
          },
          error: error => {
            console.error(error);
            this.error = 'No se cargaron los detalles.';
            this.cargando = false;
          }
        });
      },
      error: error => {
        console.error(error);
        this.error = 'No se cargaron los préstamos.';
        this.cargando = false;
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
      next: datos => {
        this.ejemplares = datos.flat();
      },
      error: error => {
        console.error(error);
        this.error = 'No se cargaron los títulos.';
      }
    });
  }

  nombreEstudiante(ci: number): string {
    const persona = this.estudiantes.find(
      e => Number(e.ci) === Number(ci)
    );

    if (!persona) {
      return String(ci);
    }

    return [
      persona.nombre,
      persona.ap,
      persona.am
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

  get prestamosFiltrados(): Prestamo[] {
    const nombre = this.filtroNombre.toLowerCase().trim();
    const prestamo = this.filtroPrestamo.trim();
    const inventario = this.filtroInventario.trim();

    return this.prestamos.filter(p => {
      if (p.estado !== 1 || (prestamo && !String(p.codp).includes(prestamo))) {
        return false;
      }

      if (this.filtroInicio && p.fecha < this.filtroInicio) {
        return false;
      }

      if (this.filtroFin && p.fecha > this.filtroFin) {
        return false;
      }

      if (!this.nombreEstudiante(p.ci)
        .toLowerCase().includes(nombre)) {
        return false;
      }

      const detalles = this.detallesPorPrestamo[p.codp] || [];

      if (inventario &&
          !detalles.some(d =>
            String(d.codinv).includes(inventario))) {
        return false;
      }

      if (this.filtroEstado === 'prestados') {
        return detalles.some(d => d.estado === 1);
      }

      if (this.filtroEstado === 'devueltos') {
        return detalles.some(d => d.estado === 0);
      }

      return true;
    });
  }

  get totalPaginas(): number {
    return Math.ceil(this.prestamosFiltrados.length / this.tamanoPagina);
  }

  get prestamosPagina(): Prestamo[] {
    const inicio = this.pagina * this.tamanoPagina;
    return this.prestamosFiltrados.slice(inicio, inicio + this.tamanoPagina);
  }

  get paginasVisibles(): number[] {
    const total = this.totalPaginas;
    const cantidad = Math.min(5, total);
    const inicio = Math.max(0, Math.min(this.pagina - 2, total - cantidad));
    return Array.from({ length: cantidad }, (_, indice) => inicio + indice);
  }

  cambiarPagina(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPaginas) {
      this.pagina = pagina;
    }
  }

  seleccionarPrestamo(prestamo: Prestamo): void {
    this.prestamoSeleccionado = prestamo;
    this.detalles = [
      ...(this.detallesPorPrestamo[prestamo.codp] || [])
    ];

    this.seleccionados = [];
    this.error = '';
  }

  seleccionarEjemplar(
    codinv: number,
    marcado: boolean
  ): void {
    if (marcado) {
      if (!this.seleccionados.includes(codinv)) {
        this.seleccionados.push(codinv);
      }
    } else {
      this.seleccionados = this.seleccionados.filter(
        codigo => codigo !== codinv
      );
    }
  }

  prepararDevolucion(): void {
    this.error = '';
    this.mensaje = '';

    if (!this.prestamoSeleccionado) {
      this.error = 'Debe seleccionar un préstamo.';
      return;
    }

    if (this.seleccionados.length === 0) {
      this.error = 'Seleccione ejemplares para devolver.';
      return;
    }

    this.confirmar = true;
  }

  guardarDevolucion(): void {
    if (!this.prestamoSeleccionado || this.guardando) {
      return;
    }

    this.guardando = true;

    this.devolucionService.registrar({
      codp: this.prestamoSeleccionado.codp,
      ejemplares: [...this.seleccionados]
    }).subscribe({
      next: () => {
        this.guardando = false;
        this.confirmar = false;
        this.seleccionados = [];
        this.mensaje = 'Devolución registrada correctamente.';
        this.cargarDatos();
      },
      error: error => {
        console.error(error);
        this.guardando = false;
        this.confirmar = false;
        this.error =
          error.error?.message ||
          'No se pudo registrar la devolución.';
      }
    });
  }
}
