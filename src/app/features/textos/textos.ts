
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of, switchMap } from 'rxjs';

import {
  Texto, RegistroTexto, TextoService
} from '../../core/services/texto.service';

import { Area, AreaService } from '../../core/services/area.service';
import { Editorial, EditorialService } from '../../core/services/editorial.service';
import { Tipo, TipoService } from '../../core/services/tipo.service';
import { Autor, AutorService } from '../../core/services/autor.service';

@Component({
  selector: 'app-textos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './textos.html',
  styleUrl: './textos.css'
})
export class Textos implements OnInit {

  textos: Texto[] = [];
  textosFiltrados: Texto[] = [];
  areas: Area[] = [];
  editoriales: Editorial[] = [];
  tipos: Tipo[] = [];
  autores: Autor[] = [];

  relacionesAutores: Record<number, number[]> = {};
  relacionesTipos: Record<number, number[]> = {};
  relacionesDocumentos: Record<number, Record<number, string>> = {};

  busqueda = '';
  filtroArea = 0;
  filtroEditorial = 0;
  filtroTipo = 0;
  filtroEstado: number | null = 1;

  pagina = 0;
  tamanoPagina = 15;

  cargando = false;
  guardando = false;
  mensaje = '';
  error = '';

  mostrarFormulario = false;
  mostrarConfirmacion = false;
  mostrarDetalle = false;

  editando = false;
  accion = '';
  textoSeleccionado: Texto | null = null;

  formulario = {
    titulo: '',
    resumen: '',
    isbn: '',
    edicion: null as number | null,
    fechapub: '',
    coda: 0,
    code: 0
  };

  autoresSeleccionados: number[] = [];
  tiposSeleccionados: number[] = [];
  formatoTexto: 0 | 1 | null = null;

  archivosDigitales: Record<number, File> = {};
  documentosDigitales: Record<number, string> = {};

  constructor(
    private textoService: TextoService,
    private areaService: AreaService,
    private editorialService: EditorialService,
    private tipoService: TipoService,
    private autorService: AutorService
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando = true;
    this.error = '';

    forkJoin({
      textos: this.textoService.listar(),
      areas: this.areaService.listar(),
      editoriales: this.editorialService.listar(),
      tipos: this.tipoService.listar(),
      autores: this.autorService.listar()
    }).subscribe({
      next: datos => {
        this.textos = datos.textos;
        this.areas = datos.areas;
        this.editoriales = datos.editoriales;
        this.tipos = datos.tipos;
        this.autores = datos.autores;

        this.relacionesAutores = {};
        this.relacionesTipos = {};
        this.relacionesDocumentos = {};

        if (this.textos.length === 0) {
          this.cargando = false;
          this.filtrar();
          return;
        }

        const consultas = this.textos.map(texto =>
          forkJoin({
            autores: this.textoService.obtenerAutores(texto.codt),
            tipos: this.textoService.obtenerTipos(texto.codt)
          })
        );

        forkJoin(consultas).subscribe({
          next: relaciones => {

            relaciones.forEach((relacion, i) => {
              const codt = this.textos[i].codt;

              this.relacionesAutores[codt] =
                relacion.autores.map(a => a.coda);

              this.relacionesTipos[codt] =
                relacion.tipos.map(t => t.codtipo);

              this.relacionesDocumentos[codt] = {};

              relacion.tipos.forEach(tipo => {
                if (tipo.docum) {
                  this.relacionesDocumentos[codt][tipo.codtipo] =
                    tipo.docum;
                }
              });
            });

            this.cargando = false;
            this.filtrar();
          },

          error: () => {
            this.cargando = false;
            this.error =
              'No se pudieron consultar las relaciones de los textos.';
          }
        });
      },

      error: () => {
        this.cargando = false;
        this.error = 'No se pudieron cargar los datos.';
      }
    });
  }

  filtrar(): void {
    const palabra = this.busqueda.trim().toLowerCase();

    this.textosFiltrados = this.textos.filter(texto => {

      const autoresTexto =
        (this.relacionesAutores[texto.codt] || [])
          .map(coda => this.autores.find(a => a.coda === coda))
          .filter(a => a !== undefined)
          .map(a =>
            `${a?.nombre} ${a?.ap || ''} ${a?.am || ''}`
          )
          .join(' ')
          .toLowerCase();

      const cumpleBusqueda =
        texto.titulo.toLowerCase().includes(palabra) ||
        autoresTexto.includes(palabra);

      const cumpleArea =
        this.filtroArea === 0 ||
        texto.coda === this.filtroArea;

      const cumpleEditorial =
        this.filtroEditorial === 0 ||
        texto.code === this.filtroEditorial;

      const cumpleTipo =
        this.filtroTipo === 0 ||
        (this.relacionesTipos[texto.codt] || [])
          .includes(this.filtroTipo);

      const cumpleEstado =
        this.filtroEstado === null ||
        texto.estado === this.filtroEstado;

      return cumpleBusqueda &&
        cumpleArea &&
        cumpleEditorial &&
        cumpleTipo &&
        cumpleEstado;
    });

    this.pagina = 0;
  }

  get totalPaginas(): number {
    return Math.ceil(
      this.textosFiltrados.length / this.tamanoPagina
    );
  }

  get textosPagina(): Texto[] {
    const inicio = this.pagina * this.tamanoPagina;

    return this.textosFiltrados.slice(
      inicio,
      inicio + this.tamanoPagina
    );
  }

  get paginasVisibles(): number[] {
    const cantidad = Math.min(5, this.totalPaginas);
    const inicio = Math.max(0, Math.min(this.pagina - 2, this.totalPaginas - cantidad));
    return Array.from({ length: cantidad }, (_, indice) => inicio + indice);
  }

  cambiarPagina(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPaginas) {
      this.pagina = pagina;
    }
  }

  nombreArea(coda: number): string {
    return this.areas.find(
      a => a.coda === coda
    )?.nombre || '';
  }

  nombreEditorial(code: number): string {
    return this.editoriales.find(
      e => e.code === code
    )?.nombre || '';
  }

  nombresTipos(codt: number): string {
    return (this.relacionesTipos[codt] || [])
      .map(c =>
        this.tipos.find(t => t.codtipo === c)?.nombre || ''
      )
      .filter(n => n !== '')
      .join(', ');
  }

  nombresAutores(codt: number): string {
    return (this.relacionesAutores[codt] || [])
      .map(c =>
        this.autores.find(a => a.coda === c)
      )
      .filter(a => a !== undefined)
      .map(a =>
        `${a?.nombre} ${a?.ap || ''} ${a?.am || ''}`
      )
      .join(', ');
  }

  nuevoTexto(): void {
    this.editando = false;
    this.textoSeleccionado = null;

    this.formulario = {
      titulo: '',
      resumen: '',
      isbn: '',
      edicion: null,
      fechapub: '',
      coda: 0,
      code: 0
    };

    this.autoresSeleccionados = [];
    this.tiposSeleccionados = [];
    this.formatoTexto = null;

    this.archivosDigitales = {};
    this.documentosDigitales = {};

    this.error = '';
    this.mensaje = '';
    this.mostrarFormulario = true;
  }

  modificarTexto(texto: Texto): void {
    this.editando = true;
    this.textoSeleccionado = texto;

    this.formulario = {
      titulo: texto.titulo,
      resumen: texto.resumen || '',
      isbn: texto.isbn || '',
      edicion: texto.edicion,
      fechapub: texto.fechapub || '',
      coda: texto.coda,
      code: texto.code
    };

    this.autoresSeleccionados = [
      ...(this.relacionesAutores[texto.codt] || [])
    ];

    this.tiposSeleccionados = [
      ...(this.relacionesTipos[texto.codt] || [])
    ];
    const formatos = new Set(
      this.tipos
        .filter(tipo => this.tiposSeleccionados.includes(tipo.codtipo))
        .map(tipo => this.tipoDigital(tipo) ? 1 : 0)
    );
    this.formatoTexto = formatos.size === 1 ? [...formatos][0] : null;

    this.archivosDigitales = {};

    this.documentosDigitales = {
      ...(this.relacionesDocumentos[texto.codt] || {})
    };

    this.error = '';
    this.mensaje = '';
    this.mostrarFormulario = true;
  }

  seleccionarAutor(coda: number, marcado: boolean): void {
    if (marcado) {
      if (!this.autoresSeleccionados.includes(coda)) {
        this.autoresSeleccionados.push(coda);
      }
    } else {
      this.autoresSeleccionados =
        this.autoresSeleccionados.filter(c => c !== coda);
    }
  }

  get tiposCompatibles(): Tipo[] {
    return this.tipos.filter(tipo =>
      this.formatoTexto !== null &&
      Number(tipo.sw) === this.formatoTexto &&
      (tipo.estado === 1 || this.tiposSeleccionados.includes(tipo.codtipo))
    );
  }

  get tiposDigitalesSeleccionados(): number[] {
    return this.tipos
      .filter(tipo => this.tipoDigital(tipo) && this.tiposSeleccionados.includes(tipo.codtipo))
      .map(tipo => tipo.codtipo);
  }

  get tipoSeleccionado(): number | null {
    return this.tiposSeleccionados.length === 1 ? this.tiposSeleccionados[0] : null;
  }

  cambiarFormato(formato: 0 | 1): void {
    if (this.formatoTexto === formato) {
      return;
    }

    this.formatoTexto = formato;
    this.tiposSeleccionados = [];
    const tipos = this.tiposCompatibles;

    if (tipos.length === 1) {
      this.tiposSeleccionados = [tipos[0].codtipo];
    }

    this.error = '';
  }

  cambiarTipoTexto(codtipo: number | null): void {
    this.tiposSeleccionados = codtipo === null ? [] : [codtipo];
    this.error = '';
  }

  tipoDigital(tipo: Tipo): boolean {
    return Number(tipo.sw) === 1;
  }

  seleccionarArchivo(
    codtipo: number,
    evento: Event
  ): void {

    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];

    if (!archivo) {
      return;
    }

    const extension = archivo.name.toLowerCase();

    if (!extension.endsWith('.pdf')) {
      this.error = 'Seleccione un documento PDF.';

      input.value = '';
      delete this.archivosDigitales[codtipo];
      return;
    }

    if (archivo.size > 10 * 1024 * 1024) {
      this.error =
        'El documento no puede superar los 10 MB.';

      input.value = '';
      delete this.archivosDigitales[codtipo];
      return;
    }

    this.archivosDigitales[codtipo] = archivo;
    this.error = '';
  }

  prepararGuardado(): void {
    this.error = '';

    if (
      !this.formulario.titulo.trim() ||
      !this.formulario.coda ||
      !this.formulario.code
    ) {
      this.error =
        'Complete título, área y editorial.';
      return;
    }

    if (!this.autoresSeleccionados.length) {
      this.error = 'Seleccione al menos un autor.';
      return;
    }

    if (!this.tiposSeleccionados.length) {
      this.error = this.formatoTexto === null
        ? 'Seleccione Impreso o Digital.'
        : 'Seleccione un tipo del formato elegido.';
      return;
    }

    for (const codtipo of this.tiposSeleccionados) {

      const tipo = this.tipos.find(
        t => t.codtipo === codtipo
      );

      if (
        tipo &&
        this.tipoDigital(tipo) &&
        !this.archivosDigitales[codtipo] &&
        !this.documentosDigitales[codtipo]
      ) {
        this.error =
          'Debe seleccionar el documento digital.';
        return;
      }
    }

    this.accion = 'guardar';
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

    if (!this.textoSeleccionado) {
      return;
    }

    const peticion = this.accion === 'baja'
      ? this.textoService.darBaja(
          this.textoSeleccionado.codt
        )
      : this.textoService.habilitar(
          this.textoSeleccionado.codt
        );

    this.guardando = true;

    peticion.subscribe({
      next: () =>
        this.finalizar(
          'Estado actualizado correctamente.'
        ),

      error: () =>
        this.fallo(
          'No se pudo cambiar el estado.'
        )
    });
  }

  guardar(): void {
    if (this.guardando) {
      return;
    }

    this.guardando = true;
    this.error = '';

    const archivos = this.tiposSeleccionados
      .filter(codtipo =>
        !!this.archivosDigitales[codtipo]
      );

    const subidas = archivos.map(codtipo =>
      this.textoService.subirDocumento(
        this.archivosDigitales[codtipo]
      )
    );

    const peticionArchivos = subidas.length > 0
      ? forkJoin(subidas)
      : of([] as { nombre: string }[]);

    peticionArchivos.pipe(
      switchMap(respuestas => {

        archivos.forEach((codtipo, i) => {
          this.documentosDigitales[codtipo] =
            respuestas[i].nombre;
        });

        const datos: RegistroTexto = {
          texto: {
            titulo: this.formulario.titulo.trim(),
            resumen: this.formulario.resumen || null,
            isbn: this.formulario.isbn || null,
            edicion: this.formulario.edicion,
            fechapub: this.formulario.fechapub || null,
            coda: Number(this.formulario.coda),
            code: Number(this.formulario.code)
          },

          autores: [
            ...this.autoresSeleccionados
          ],

          tipos: this.tiposSeleccionados.map(
            codtipo => ({
              codtipo,
              docum:
                this.documentosDigitales[codtipo] || null
            })
          )
        };

        if (this.editando && this.textoSeleccionado) {
          return this.textoService.modificar(
            this.textoSeleccionado.codt,
            datos
          );
        }

        return this.textoService.registrar(datos);
      })
    ).subscribe({

      next: () => {
        this.finalizar(
          'Texto guardado correctamente.'
        );
      },

      error: error => {
        console.error(error);

        this.fallo(
          'No se pudo guardar el texto o documento.'
        );
      }
    });
  }

  prepararEstado(
    texto: Texto,
    accion: 'baja' | 'habilitar'
  ): void {

    this.textoSeleccionado = texto;
    this.accion = accion;
    this.mostrarConfirmacion = true;
  }

  verDetalle(texto: Texto): void {
    this.textoSeleccionado = texto;
    this.mostrarDetalle = true;
  }

  finalizar(mensaje: string): void {
    this.guardando = false;
    this.mostrarConfirmacion = false;
    this.mostrarFormulario = false;

    this.archivosDigitales = {};
    this.documentosDigitales = {};

    this.mensaje = mensaje;
    this.error = '';

    this.cargarDatos();
  }

  fallo(mensaje: string): void {
    this.guardando = false;
    this.mostrarConfirmacion = false;
    this.error = mensaje;
  }

  cerrarFormulario(): void {
    if (!this.guardando) {
      this.mostrarFormulario = false;
      this.archivosDigitales = {};
      this.documentosDigitales = {};
    }
  }
}
