
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  DomSanitizer,
  SafeResourceUrl
} from '@angular/platform-browser';
import { forkJoin } from 'rxjs';

import {
  BusquedaDigitalService,
  TextoDigital,
  AreaDigital,
  EditorialDigital,
  TipoDigital,
  FiltrosDigitales
} from '../../core/services/busqueda-digital.service';

@Component({
  selector: 'app-busqueda-digital',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './busqueda-digital.html',
  styleUrls: [
    '../prestamos/prestamos.css',
    './busqueda-digital.css'
  ]
})
export class BusquedaDigital implements OnInit, OnDestroy {

  resultados: TextoDigital[] = [];
  areas: AreaDigital[] = [];
  editoriales: EditorialDigital[] = [];
  tipos: TipoDigital[] = [];

  filtros: FiltrosDigitales = {
    titulo: '',
    autor: '',
    area: 0,
    editorial: 0,
    tipo: 0
  };

  pagina = 0;
  tamanoPagina = 10;

  cargando = false;
  abriendo = false;

  error = '';

  mostrarVisor = false;
  textoSeleccionado: TextoDigital | null = null;

  pdfSeguro: SafeResourceUrl | null = null;
  pdfUrl = '';

  constructor(
    private busquedaService: BusquedaDigitalService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  ngOnDestroy(): void {
    this.liberarPDF();
  }

  cargarDatos(): void {
    this.cargando = true;
    this.error = '';

    forkJoin({
      areas: this.busquedaService.listarAreas(),
      editoriales: this.busquedaService.listarEditoriales(),
      tipos: this.busquedaService.listarTipos()
    }).subscribe({
      next: datos => {
        this.areas = datos.areas;
        this.editoriales = datos.editoriales;
        this.tipos = datos.tipos;

        this.buscar();
      },
      error: error => {
        console.error(error);
        this.cargando = false;
        this.error = 'No se pudieron cargar los filtros.';
      }
    });
  }

  buscar(): void {
    this.cargando = true;
    this.error = '';
    this.pagina = 0;

    this.busquedaService.buscar(this.filtros).subscribe({
      next: datos => {
        this.resultados = datos;
        this.cargando = false;
      },
      error: error => {
        console.error(error);
        this.resultados = [];
        this.cargando = false;
        this.error = 'No se pudo realizar la búsqueda.';
      }
    });
  }

  limpiarFiltros(): void {
    this.filtros = {
      titulo: '',
      autor: '',
      area: 0,
      editorial: 0,
      tipo: 0
    };

    this.buscar();
  }

  get totalPaginas(): number {
    return Math.ceil(
      this.resultados.length / this.tamanoPagina
    );
  }

  get paginasVisibles(): number[] {
    const cantidad = Math.min(5, this.totalPaginas);
    const inicio = Math.max(0, Math.min(this.pagina - 2, this.totalPaginas - cantidad));
    return Array.from({ length: cantidad }, (_, indice) => inicio + indice);
  }

  get resultadosPagina(): TextoDigital[] {
    const inicio = this.pagina * this.tamanoPagina;

    return this.resultados.slice(
      inicio,
      inicio + this.tamanoPagina
    );
  }

  cambiarPagina(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPaginas) {
      this.pagina = pagina;
    }
  }

  abrirDocumento(texto: TextoDigital): void {
    if (this.abriendo) {
      return;
    }

    this.error = '';
    this.abriendo = true;
    this.liberarPDF();

    this.busquedaService.obtenerPDF(texto.docum).subscribe({
      next: archivo => {
        this.pdfUrl = URL.createObjectURL(archivo);

        this.pdfSeguro =
          this.sanitizer.bypassSecurityTrustResourceUrl(
            this.pdfUrl
          );

        this.textoSeleccionado = texto;
        this.mostrarVisor = true;
        this.abriendo = false;
      },
      error: error => {
        console.error(error);
        this.abriendo = false;
        this.error = 'No se pudo abrir el documento PDF.';
      }
    });
  }

  cerrarVisor(): void {
    this.mostrarVisor = false;
    this.textoSeleccionado = null;
    this.liberarPDF();
  }

  liberarPDF(): void {
    this.pdfSeguro = null;

    if (this.pdfUrl) {
      URL.revokeObjectURL(this.pdfUrl);
      this.pdfUrl = '';
    }
  }
}
