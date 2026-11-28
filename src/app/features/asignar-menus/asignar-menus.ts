
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import {
  Rol,
  RolService
} from '../../core/services/rol.service';

import {
  Menu,
  MenuGestionService
} from '../../core/services/menu-gestion.service';

import { RolMeService } from '../../core/services/rolme.service';

@Component({
  selector: 'app-asignar-menus',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asignar-menus.html',
  styleUrls: [
    '../prestamos/prestamos.css',
    '../asignar-procesos/asignar-procesos.css',
    './asignar-menus.css'
  ]
})
export class AsignarMenus implements OnInit {

  roles: Rol[] = [];
  menus: Menu[] = [];
  asignados: number[] = [];

  rolSeleccionado: Rol | null = null;

  busquedaRol = '';
  filtroRol = '';

  busquedaMenu = '';
  filtroMenu = '';

  filtroAsignacion = 'todos';

  paginaRoles = 0;
  paginaMenus = 0;
  tamanoPagina = 10;

  cargando = false;
  guardando = false;

  error = '';
  mensaje = '';

  constructor(
    private rolService: RolService,
    private menuService: MenuGestionService,
    private rolMeService: RolMeService
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando = true;
    this.error = '';

    forkJoin({
      roles: this.rolService.listar(),
      menus: this.menuService.listar()
    }).subscribe({
      next: datos => {
        this.roles = datos.roles;
        this.menus = datos.menus;
        this.cargando = false;
      },
      error: error => {
        console.error(error);
        this.error = 'No se pudieron cargar los datos.';
        this.cargando = false;
      }
    });
  }

  get rolesFiltrados(): Rol[] {
    return this.roles.filter(rol =>
      rol.estado === 1 &&
      rol.nombre.toLowerCase().includes(
        this.filtroRol.toLowerCase()
      )
    );
  }

  get totalPaginasRoles(): number {
    return Math.ceil(
      this.rolesFiltrados.length / this.tamanoPagina
    );
  }

  get rolesPagina(): Rol[] {
    const inicio = this.paginaRoles * this.tamanoPagina;

    return this.rolesFiltrados.slice(
      inicio,
      inicio + this.tamanoPagina
    );
  }

  get menusFiltrados(): Menu[] {
    return this.menus.filter(menu => {

      const coincideNombre = menu.nombre
        .toLowerCase()
        .includes(this.filtroMenu.toLowerCase());

      const asignado = this.asignados.includes(menu.codm);

      if (this.filtroAsignacion === 'si' && !asignado) {
        return false;
      }

      if (this.filtroAsignacion === 'no' && asignado) {
        return false;
      }

      return coincideNombre;
    });
  }

  get totalPaginasMenus(): number {
    return Math.ceil(
      this.menusFiltrados.length / this.tamanoPagina
    );
  }

  get menusPagina(): Menu[] {
    const inicio = this.paginaMenus * this.tamanoPagina;

    return this.menusFiltrados.slice(
      inicio,
      inicio + this.tamanoPagina
    );
  }

  buscarRoles(): void {
    this.filtroRol = this.busquedaRol.trim();
    this.paginaRoles = 0;
  }

  buscarMenus(): void {
    this.filtroMenu = this.busquedaMenu.trim();
    this.paginaMenus = 0;
  }

  cambiarFiltroAsignacion(valor: string): void {
    this.filtroAsignacion = valor;
    this.paginaMenus = 0;
  }

  cambiarPaginaRoles(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPaginasRoles) {
      this.paginaRoles = pagina;
    }
  }

  cambiarPaginaMenus(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPaginasMenus) {
      this.paginaMenus = pagina;
    }
  }

  seleccionarRol(rol: Rol): void {
    if (this.cargando || this.guardando) {
      return;
    }

    this.rolSeleccionado = rol;
    this.asignados = [];
    this.paginaMenus = 0;
    this.error = '';
    this.mensaje = '';
    this.cargando = true;

    this.rolMeService.listarAsignados(rol.codr).subscribe({
      next: datos => {
        this.asignados = datos;
        this.cargando = false;
      },
      error: error => {
        console.error(error);
        this.cargando = false;
        this.error = 'No se pudieron cargar las asignaciones.';
      }
    });
  }

  estaAsignado(codm: number): boolean {
    return this.asignados.includes(codm);
  }

  cambiarAsignacion(menu: Menu, marcado: boolean): void {

    if (!this.rolSeleccionado || this.guardando) {
      return;
    }

    const codr = this.rolSeleccionado.codr;

    this.guardando = true;
    this.error = '';
    this.mensaje = '';

    const operacion = marcado
      ? this.rolMeService.asignar(codr, menu.codm)
      : this.rolMeService.quitar(codr, menu.codm);

    operacion.subscribe({
      next: () => {

        if (marcado) {
          if (!this.asignados.includes(menu.codm)) {
            this.asignados.push(menu.codm);
          }
        } else {
          this.asignados = this.asignados.filter(
            codigo => codigo !== menu.codm
          );
        }

        this.guardando = false;

        this.mensaje = marcado
          ? 'Menú asignado correctamente.'
          : 'Asignación quitada correctamente.';
          setTimeout(() => {
            this.mensaje = '';
            }, 3000);

        if (this.paginaMenus >= this.totalPaginasMenus) {
          this.paginaMenus = Math.max(
            0,
            this.totalPaginasMenus - 1
          );
        }
      },
      error: error => {
        console.error(error);
        this.guardando = false;

        this.error = error.status === 403
          ? 'No tiene permiso para modificar asignaciones.'
          : 'No se pudo guardar la asignación.';
      }
    });
  }
}
