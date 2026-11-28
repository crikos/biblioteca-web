
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  Rol,
  RolService
} from '../../core/services/rol.service';

@Component({
  selector: 'app-roles',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './roles.html',
  styleUrls: [
    '../prestamos/prestamos.css',
    './roles.css'
  ]
})
export class Roles implements OnInit {

  roles: Rol[] = [];

  filtroNombre = '';
  filtroEstado: number | null = 1;

  pagina = 0;
  tamanoPagina = 15;

  cargando = false;
  guardando = false;

  error = '';
  mensaje = '';

  mostrarFormulario = false;
  mostrarConfirmacion = false;

  accion: 'guardar' | 'modificar' | 'baja' | 'habilitar' = 'guardar';

  rolSeleccionado: Rol | null = null;
  nombre = '';

  constructor(private rolService: RolService) {}

  ngOnInit(): void {
    this.cargarRoles();
  }

  cargarRoles(): void {
    this.cargando = true;

    this.rolService.listar().subscribe({
      next: datos => {
        this.roles = datos;
        this.cargando = false;
      },
      error: error => {
        console.error(error);
        this.cargando = false;
        this.error = 'No se pudieron cargar los roles.';
      }
    });
  }

  get rolesFiltrados(): Rol[] {
    const nombre = this.filtroNombre.trim().toLowerCase();

    return this.roles.filter(rol => {
      const coincideNombre =
        rol.nombre.toLowerCase().includes(nombre);

      const coincideEstado =
        this.filtroEstado === null ||
        rol.estado === this.filtroEstado;

      return coincideNombre && coincideEstado;
    });
  }

  get totalPaginas(): number {
    return Math.ceil(
      this.rolesFiltrados.length / this.tamanoPagina
    );
  }

  get paginasVisibles(): number[] {
    const total = this.totalPaginas;
    const cantidad = Math.min(5, total);
    const inicio = Math.max(0, Math.min(this.pagina - 2, total - cantidad));
    return Array.from({ length: cantidad }, (_, indice) => inicio + indice);
  }

  get rolesPagina(): Rol[] {
    const inicio = this.pagina * this.tamanoPagina;

    return this.rolesFiltrados.slice(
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

  nuevoRol(): void {
    this.accion = 'guardar';
    this.rolSeleccionado = null;
    this.nombre = '';
    this.error = '';
    this.mensaje = '';
    this.mostrarFormulario = true;
  }

  modificarRol(rol: Rol): void {
    this.accion = 'modificar';
    this.rolSeleccionado = rol;
    this.nombre = rol.nombre;
    this.error = '';
    this.mensaje = '';
    this.mostrarFormulario = true;
  }

  prepararGuardado(): void {
    this.error = '';

    this.nombre = this.nombre.trim();

    if (!this.nombre) {
      this.error = 'Debe ingresar el nombre del rol.';
      return;
    }

    if (this.nombre.length > 40) {
      this.error = 'El nombre no puede superar 40 caracteres.';
      return;
    }

    const repetido = this.roles.some(rol =>
      rol.nombre.toLowerCase() === this.nombre.toLowerCase() &&
      rol.codr !== this.rolSeleccionado?.codr
    );

    if (repetido) {
      this.error = 'Ya existe un rol con ese nombre.';
      return;
    }

    this.mostrarConfirmacion = true;
  }

  prepararBaja(rol: Rol): void {
    this.rolSeleccionado = rol;
    this.accion = 'baja';
    this.error = '';
    this.mensaje = '';
    this.mostrarConfirmacion = true;
  }

  prepararHabilitar(rol: Rol): void {
    this.rolSeleccionado = rol;
    this.accion = 'habilitar';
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
      this.rolService.guardar(this.nombre).subscribe({
        next: () => this.finalizar('Rol registrado correctamente.'),
        error: error => this.mostrarError(error)
      });
      return;
    }

    if (!this.rolSeleccionado) {
      this.guardando = false;
      return;
    }

    const codr = this.rolSeleccionado.codr;

    if (this.accion === 'modificar') {
      this.rolService.modificar(codr, this.nombre).subscribe({
        next: () => this.finalizar('Rol modificado correctamente.'),
        error: error => this.mostrarError(error)
      });
      return;
    }

    if (this.accion === 'baja') {
      this.rolService.darBaja(codr).subscribe({
        next: () => this.finalizar('Rol dado de baja correctamente.'),
        error: error => this.mostrarError(error)
      });
      return;
    }

    if (this.accion === 'habilitar') {
      this.rolService.habilitar(codr).subscribe({
        next: () => this.finalizar('Rol habilitado correctamente.'),
        error: error => this.mostrarError(error)
      });
    }
  }

  finalizar(mensaje: string): void {
    this.guardando = false;
    this.mostrarFormulario = false;
    this.mostrarConfirmacion = false;

    this.mensaje = mensaje;
    this.error = '';

    this.cargarRoles();
  }

  mostrarError(error: any): void {
    console.error(error);

    this.guardando = false;
    this.mostrarConfirmacion = false;

    this.error =
      error.error?.mensaje ||
      error.error?.message ||
      (error.status === 403
        ? 'No tiene permiso para realizar esta operación.'
        : error.status === 409
        ? 'El rol está repetido o asignado a usuarios.'
        : 'No se pudo completar la operación.');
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
