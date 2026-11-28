
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  Menu,
  MenuGestionService
} from '../../core/services/menu-gestion.service';

@Component({
  selector: 'app-menus',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './menus.html',
  styleUrls: [
    '../prestamos/prestamos.css',
    './menus.css'
  ]
})
export class Menus implements OnInit {

  menus: Menu[] = [];

  busqueda = '';
  filtroNombre = '';
  filtroEstado: number | null = 1;

  pagina = 0;
  tamanoPagina = 10;

  cargando = false;
  guardando = false;

  error = '';
  mensaje = '';

  mostrarFormulario = false;
  mostrarConfirmacion = false;

  accion: 'guardar' | 'modificar' | 'baja' | 'habilitar' =
    'guardar';

  menuSeleccionado: Menu | null = null;
  nombre = '';

  constructor(
    private menuService: MenuGestionService
  ) {}

  ngOnInit(): void {
    this.cargarMenus();
  }

  cargarMenus(): void {
    this.cargando = true;

    this.menuService.listar().subscribe({
      next: datos => {
        this.menus = datos;
        this.cargando = false;
      },
      error: error => {
        console.error(error);
        this.cargando = false;
        this.error = 'No se pudieron cargar los menús.';
      }
    });
  }

  get menusFiltrados(): Menu[] {
    return this.menus.filter(menu => {
      const coincideNombre =
        menu.nombre.toLowerCase().includes(
          this.filtroNombre.toLowerCase()
        );

      const coincideEstado =
        this.filtroEstado === null ||
        menu.estado === this.filtroEstado;

      return coincideNombre && coincideEstado;
    });
  }

  get totalPaginas(): number {
    return Math.ceil(
      this.menusFiltrados.length / this.tamanoPagina
    );
  }

  get menusPagina(): Menu[] {
    const inicio = this.pagina * this.tamanoPagina;

    return this.menusFiltrados.slice(
      inicio,
      inicio + this.tamanoPagina
    );
  }

  buscar(): void {
    this.filtroNombre = this.busqueda.trim();
    this.pagina = 0;
  }

  aplicarFiltros(): void {
    this.pagina = 0;
  }

  cambiarPagina(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPaginas) {
      this.pagina = pagina;
    }
  }

  nuevoMenu(): void {
    this.accion = 'guardar';
    this.menuSeleccionado = null;
    this.nombre = '';
    this.error = '';
    this.mensaje = '';
    this.mostrarFormulario = true;
  }

  modificarMenu(menu: Menu): void {
    this.accion = 'modificar';
    this.menuSeleccionado = menu;
    this.nombre = menu.nombre;
    this.error = '';
    this.mensaje = '';
    this.mostrarFormulario = true;
  }

  prepararGuardado(): void {
    this.error = '';
    this.nombre = this.nombre.trim();

    if (!this.nombre) {
      this.error = 'Debe ingresar el nombre del menú.';
      return;
    }

    if (this.nombre.length > 40) {
      this.error = 'El nombre no puede superar 40 caracteres.';
      return;
    }

    const repetido = this.menus.some(menu =>
      menu.nombre.toLowerCase() === this.nombre.toLowerCase()
      && menu.codm !== this.menuSeleccionado?.codm
    );

    if (repetido) {
      this.error = 'Ya existe un menú con ese nombre.';
      return;
    }

    this.mostrarConfirmacion = true;
  }

  prepararBaja(menu: Menu): void {
    this.accion = 'baja';
    this.menuSeleccionado = menu;
    this.error = '';
    this.mensaje = '';
    this.mostrarConfirmacion = true;
  }

  prepararHabilitar(menu: Menu): void {
    this.accion = 'habilitar';
    this.menuSeleccionado = menu;
    this.error = '';
    this.mensaje = '';
    this.mostrarConfirmacion = true;
  }

  confirmarAccion(): void {
    if (this.guardando) {
      return;
    }

    this.guardando = true;

    if (this.accion === 'guardar') {
      this.menuService.guardar(this.nombre).subscribe({
        next: () => this.finalizar('Menú registrado correctamente.'),
        error: error => this.mostrarError(error)
      });
      return;
    }

    if (!this.menuSeleccionado) {
      this.guardando = false;
      return;
    }

    const codm = this.menuSeleccionado.codm;

    if (this.accion === 'modificar') {
      this.menuService.modificar(codm, this.nombre).subscribe({
        next: () => this.finalizar('Menú modificado correctamente.'),
        error: error => this.mostrarError(error)
      });
      return;
    }

    if (this.accion === 'baja') {
      this.menuService.darBaja(codm).subscribe({
        next: () => this.finalizar('Menú dado de baja correctamente.'),
        error: error => this.mostrarError(error)
      });
      return;
    }

    if (this.accion === 'habilitar') {
      this.menuService.habilitar(codm).subscribe({
        next: () => this.finalizar('Menú habilitado correctamente.'),
        error: error => this.mostrarError(error)
      });
    }
  }

  finalizar(mensaje: string): void {
    this.guardando = false;
    this.mostrarFormulario = false;
    this.mostrarConfirmacion = false;

    this.error = '';
    this.mensaje = mensaje;

    this.cargarMenus();
  }

  mostrarError(error: any): void {
    console.error(error);

    this.guardando = false;
    this.mostrarConfirmacion = false;

    if (error.status === 403) {
      this.error = 'No tiene permiso para realizar esta operación.';
    } else if (error.status === 409) {
      this.error = 'El nombre está repetido o el menú tiene asignaciones.';
    } else {
      this.error =
        error.error?.message ||
        'No se pudo completar la operación.';
    }
  }

  cancelarFormulario(): void {
    if (!this.guardando) {
      this.mostrarFormulario = false;
      this.error = '';
    }
  }

  cancelarConfirmacion(): void {
    if (!this.guardando) {
      this.mostrarConfirmacion = false;
      this.error = '';
    }
  }
}
