
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import {
  Ejemplar,
  EjemplarService
} from '../../core/services/ejemplar.service';

import {
  Texto,
  TextoService
} from '../../core/services/texto.service';

import {
  Area,
  AreaService
} from '../../core/services/area.service';

import {
  Editorial,
  EditorialService
} from '../../core/services/editorial.service';

import {
  Tipo,
  TipoService
} from '../../core/services/tipo.service';

@Component({
  selector: 'app-ejemplares',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ejemplares.html',
  styleUrl: './ejemplares.css'
})
export class Ejemplares implements OnInit {

  textos: Texto[] = [];
  ejemplares: Ejemplar[] = [];

  areas: Area[] = [];
  editoriales: Editorial[] = [];
  tipos: Tipo[] = [];

  relacionesTipos: Record<number, number[]> = {};

  textoSeleccionado: Texto | null = null;
  ejemplarSeleccionado: Ejemplar | null = null;

  filtroTitulo = '';
  filtroEditorial = 0;
  filtroArea = 0;
  filtroTipo = 0;
  filtroEstadoTexto: number | null = 1;

  filtroEstadoEjemplar = 1;

  paginaTextos = 0;
  paginaEjemplares = 0;
  tamanoPagina = 10;

  cargando = false;
  cargandoEjemplares = false;
  guardando = false;

  mensaje = '';
  error = '';

  mostrarFormulario = false;
  mostrarConfirmacion = false;

  editando = false;

  codinvAnterior = 0;
  codinvNuevo: number | null = null;

  accion: 'guardar' | 'baja' | 'habilitar' = 'guardar';

  constructor(
    private ejemplarService: EjemplarService,
    private textoService: TextoService,
    private areaService: AreaService,
    private editorialService: EditorialService,
    private tipoService: TipoService
  ) {}

  ngOnInit(): void {
    this.cargarTextos();
  }

  cargarTextos(): void {
    this.cargando = true;
    this.error = '';

    forkJoin({
      textos: this.textoService.listar(),
      areas: this.areaService.listar(),
      editoriales: this.editorialService.listar(),
      tipos: this.tipoService.listar()
    }).subscribe({
      next: datos => {
        this.textos = datos.textos;
        this.areas = datos.areas;
        this.editoriales = datos.editoriales;
        this.tipos = datos.tipos;

        this.relacionesTipos = {};

        if (this.textos.length === 0) {
          this.cargando = false;
          return;
        }

        const consultas = this.textos.map(texto =>
          this.textoService.obtenerTipos(texto.codt)
        );

        forkJoin(consultas).subscribe({
          next: relaciones => {
            relaciones.forEach((relacion, i) => {
              const codt = this.textos[i].codt;

              this.relacionesTipos[codt] =
                relacion.map(tipo => tipo.codtipo);
            });

            this.cargando = false;
          },
          error: () => {
            this.cargando = false;
            this.error =
              'No se pudieron consultar los tipos de los textos.';
          }
        });
      },
      error: () => {
        this.cargando = false;
        this.error = 'No se pudieron cargar los textos.';
      }
    });
  }

  get textosFiltrados(): Texto[] {
    const palabra = this.filtroTitulo.trim().toLowerCase();

    return this.textos.filter(texto => {
      const cumpleTitulo =
        texto.titulo.toLowerCase().includes(palabra);

      const cumpleEditorial =
        this.filtroEditorial === 0 ||
        texto.code === this.filtroEditorial;

      const cumpleArea =
        this.filtroArea === 0 ||
        texto.coda === this.filtroArea;

      const cumpleTipo =
        this.filtroTipo === 0 ||
        (this.relacionesTipos[texto.codt] || [])
          .includes(this.filtroTipo);

      const cumpleEstado =
        this.filtroEstadoTexto === null ||
        texto.estado === this.filtroEstadoTexto;

      return cumpleTitulo &&
        cumpleEditorial &&
        cumpleArea &&
        cumpleTipo &&
        cumpleEstado;
    });
  }

  paginasVisibles(pagina: number, total: number): number[] {
    const cantidad = Math.min(5, total);
    const inicio = Math.max(0, Math.min(pagina - 2, total - cantidad));
    return Array.from({ length: cantidad }, (_, indice) => inicio + indice);
  }

  get totalPaginasTextos(): number {
    return Math.ceil(
      this.textosFiltrados.length / this.tamanoPagina
    );
  }

  get textosPagina(): Texto[] {
    const inicio = this.paginaTextos * this.tamanoPagina;

    return this.textosFiltrados.slice(
      inicio,
      inicio + this.tamanoPagina
    );
  }

  aplicarFiltros(): void {
    this.paginaTextos = 0;
  }

  cambiarPaginaTextos(pagina: number): void {
    if (
      pagina >= 0 &&
      pagina < this.totalPaginasTextos
    ) {
      this.paginaTextos = pagina;
    }
  }

  nombreArea(coda: number): string {
    return this.areas.find(
      area => area.coda === coda
    )?.nombre || '';
  }

  nombreEditorial(code: number): string {
    return this.editoriales.find(
      editorial => editorial.code === code
    )?.nombre || '';
  }

  nombresTipos(codt: number): string {
    return (this.relacionesTipos[codt] || [])
      .map(codtipo =>
        this.tipos.find(
          tipo => tipo.codtipo === codtipo
        )?.nombre || ''
      )
      .filter(nombre => nombre !== '')
      .join(', ');
  }

  seleccionarTexto(texto: Texto): void {
    this.textoSeleccionado = texto;
    this.ejemplarSeleccionado = null;

    this.paginaEjemplares = 0;
    this.filtroEstadoEjemplar = 1;

    this.mensaje = '';
    this.error = '';

    this.cargarEjemplares();
  }

  cargarEjemplares(): void {
    if (!this.textoSeleccionado) {
      this.ejemplares = [];
      return;
    }

    this.cargandoEjemplares = true;

    this.ejemplarService.listarPorTexto(
      this.textoSeleccionado.codt
    ).subscribe({
      next: datos => {
        this.ejemplares = datos;
        this.cargandoEjemplares = false;
      },
      error: () => {
        this.ejemplares = [];
        this.cargandoEjemplares = false;
        this.error = 'No se pudieron cargar los ejemplares.';
      }
    });
  }

  get ejemplaresFiltrados(): Ejemplar[] {
    return this.ejemplares.filter(
      ejemplar =>
        ejemplar.estado === this.filtroEstadoEjemplar
    );
  }

  get totalPaginasEjemplares(): number {
    return Math.ceil(
      this.ejemplaresFiltrados.length / this.tamanoPagina
    );
  }

  get ejemplaresPagina(): Ejemplar[] {
    const inicio = this.paginaEjemplares * this.tamanoPagina;

    return this.ejemplaresFiltrados.slice(
      inicio,
      inicio + this.tamanoPagina
    );
  }

  cambiarFiltroEjemplares(estado: number): void {
    this.filtroEstadoEjemplar = estado;
    this.paginaEjemplares = 0;
  }

  cambiarPaginaEjemplares(pagina: number): void {
    if (
      pagina >= 0 &&
      pagina < this.totalPaginasEjemplares
    ) {
      this.paginaEjemplares = pagina;
    }
  }

  nuevoEjemplar(): void {
    if (
      !this.textoSeleccionado ||
      this.textoSeleccionado.estado !== 1
    ) {
      this.error = 'Seleccione un texto activo.';
      return;
    }

    this.editando = false;
    this.codinvAnterior = 0;
    this.codinvNuevo = null;

    this.error = '';
    this.mostrarFormulario = true;
  }

  modificarEjemplar(ejemplar: Ejemplar): void {
    if (ejemplar.estado !== 1) {
      return;
    }

    this.editando = true;
    this.codinvAnterior = ejemplar.codinv;
    this.codinvNuevo = ejemplar.codinv;

    this.error = '';
    this.mostrarFormulario = true;
  }

  prepararGuardado(): void {
    this.error = '';

    if (
      this.codinvNuevo === null ||
      !Number.isInteger(this.codinvNuevo) ||
      this.codinvNuevo <= 0
    ) {
      this.error =
        'Ingrese un número de inventario válido.';
      return;
    }

    if (
      !this.editando &&
      this.ejemplares.some(
        ejemplar => ejemplar.codinv === this.codinvNuevo
      )
    ) {
      this.error =
        'Este número de inventario ya existe.';
      return;
    }

    this.accion = 'guardar';
    this.mostrarConfirmacion = true;
  }

  prepararEstado(
    ejemplar: Ejemplar,
    accion: 'baja' | 'habilitar'
  ): void {
    this.ejemplarSeleccionado = ejemplar;
    this.accion = accion;
    this.error = '';
    this.mostrarConfirmacion = true;
  }

  confirmarAccion(): void {
    if (this.guardando) {
      return;
    }

    if (this.accion === 'guardar') {
      this.guardar();
      return;
    }

    if (!this.ejemplarSeleccionado) {
      return;
    }

    const codinv = this.ejemplarSeleccionado.codinv;

    const peticion = this.accion === 'baja'
      ? this.ejemplarService.darBaja(codinv)
      : this.ejemplarService.habilitar(codinv);

    this.guardando = true;

    peticion.subscribe({
      next: () => {
        this.finalizar('Estado actualizado correctamente.');
      },
      error: error => {
        this.mostrarError(error);
      }
    });
  }

  guardar(): void {
    if (
      this.guardando ||
      !this.textoSeleccionado ||
      this.codinvNuevo === null
    ) {
      return;
    }

    this.guardando = true;

    const peticion = this.editando
      ? this.ejemplarService.modificar(
          this.codinvAnterior,
          this.codinvNuevo
        )
      : this.ejemplarService.registrar(
          this.textoSeleccionado.codt,
          this.codinvNuevo
        );

    peticion.subscribe({
      next: () => {
        this.finalizar(
          this.editando
            ? 'Inventario modificado correctamente.'
            : 'Ejemplar registrado correctamente.'
        );
      },
      error: error => {
        this.mostrarError(error);
      }
    });
  }

  mostrarError(error: any): void {
    this.guardando = false;
    this.mostrarConfirmacion = false;

    if (error.status === 409) {
      this.error = 'El número de inventario ya existe.';
    } else if (error.status === 400) {
      this.error =
        error.error?.message ||
        'Los datos ingresados no son válidos.';
    } else if (error.status === 403) {
      this.error =
        'No tiene permiso para realizar esta operación.';
    } else {
      this.error = 'No se pudo completar la operación.';
    }
  }

  finalizar(mensaje: string): void {
    this.guardando = false;
    this.mostrarFormulario = false;
    this.mostrarConfirmacion = false;

    this.error = '';
    this.mensaje = mensaje;

    this.paginaEjemplares = 0;
    this.cargarEjemplares();
  }

  cerrarFormulario(): void {
    if (!this.guardando) {
      this.mostrarFormulario = false;
      this.error = '';
    }
  }

  cancelarConfirmacion(): void {
    if (!this.guardando) {
      this.mostrarConfirmacion = false;
    }
  }
}
