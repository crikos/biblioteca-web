
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import {
  Rol,
  RolService
} from '../../core/services/rol.service';

import {
  AsignacionRolService,
  UsuarioAsignacion
} from '../../core/services/asignacion-rol.service';

@Component({
  selector: 'app-asignar-roles',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asignar-roles.html',
  styleUrls: [
    '../prestamos/prestamos.css',
    '../asignar-procesos/asignar-procesos.css',
    './asignar-roles.css'
  ]
})
export class AsignarRoles implements OnInit {

  usuarios: UsuarioAsignacion[] = [];
  roles: Rol[] = [];
  asignados: number[] = [];

  usuarioSeleccionado: UsuarioAsignacion | null = null;

  busquedaUsuario = '';
  filtroUsuario = '';

  busquedaRol = '';
  filtroRol = '';

  filtroAsignacion = 'todos';

  paginaUsuarios = 0;
  paginaRoles = 0;
  tamanoPagina = 10;

  cargando = false;
  guardando = false;

  error = '';
  mensaje = '';

  constructor(
    private rolService: RolService,
    private asignacionService: AsignacionRolService
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando = true;
    this.error = '';

    forkJoin({
      usuarios: this.asignacionService.listarUsuarios(),
      roles: this.rolService.listar()
    }).subscribe({
      next: datos => {
        this.usuarios = datos.usuarios;
        this.roles = datos.roles;
        this.cargando = false;
      },
      error: error => {
        console.error(error);
        this.cargando = false;
        this.error = 'No se pudieron cargar los datos.';
      }
    });
  }

  nombreUsuario(usuario: UsuarioAsignacion): string {
    return [
      usuario.nombre,
      usuario.ap,
      usuario.am
    ].filter(Boolean).join(' ');
  }

  get usuariosFiltrados(): UsuarioAsignacion[] {
    return this.usuarios.filter(usuario =>
      usuario.estado === 1 &&
      this.nombreUsuario(usuario)
        .toLowerCase()
        .includes(this.filtroUsuario.toLowerCase())
    );
  }

  get totalPaginasUsuarios(): number {
    return Math.ceil(
      this.usuariosFiltrados.length / this.tamanoPagina
    );
  }

  get usuariosPagina(): UsuarioAsignacion[] {
    const inicio = this.paginaUsuarios * this.tamanoPagina;

    return this.usuariosFiltrados.slice(
      inicio,
      inicio + this.tamanoPagina
    );
  }

  get rolesFiltrados(): Rol[] {
    return this.roles.filter(rol => {

      const nombre = rol.nombre.toLowerCase()
        .includes(this.filtroRol.toLowerCase());

      const asignado = this.asignados.includes(rol.codr);

      if (this.filtroAsignacion === 'si' && !asignado) {
        return false;
      }

      if (this.filtroAsignacion === 'no' && asignado) {
        return false;
      }

      return nombre;
    });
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

  buscarUsuarios(): void {
    this.filtroUsuario = this.busquedaUsuario.trim();
    this.paginaUsuarios = 0;
  }

  buscarRoles(): void {
    this.filtroRol = this.busquedaRol.trim();
    this.paginaRoles = 0;
  }

  cambiarFiltro(valor: string): void {
    this.filtroAsignacion = valor;
    this.paginaRoles = 0;
  }

  cambiarPaginaUsuarios(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPaginasUsuarios) {
      this.paginaUsuarios = pagina;
    }
  }

  cambiarPaginaRoles(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPaginasRoles) {
      this.paginaRoles = pagina;
    }
  }

  seleccionarUsuario(usuario: UsuarioAsignacion): void {
    if (this.cargando || this.guardando) {
      return;
    }

    this.usuarioSeleccionado = usuario;
    this.asignados = [];
    this.paginaRoles = 0;
    this.error = '';
    this.mensaje = '';
    this.cargando = true;

    this.asignacionService.listarAsignados(usuario.login)
      .subscribe({
        next: datos => {
          this.asignados = datos;
          this.cargando = false;
        },
        error: error => {
          console.error(error);
          this.cargando = false;
          this.error = 'No se cargaron los roles del usuario.';
        }
      });
  }

  estaAsignado(codr: number): boolean {
    return this.asignados.includes(codr);
  }

  cambiarAsignacion(rol: Rol, marcado: boolean): void {

    if (!this.usuarioSeleccionado || this.guardando) {
      return;
    }

    const login = this.usuarioSeleccionado.login;

    this.guardando = true;
    this.error = '';
    this.mensaje = '';

    const operacion = marcado
      ? this.asignacionService.asignar(login, rol.codr)
      : this.asignacionService.quitar(login, rol.codr);

    operacion.subscribe({
      next: () => {
        if (marcado) {
          if (!this.asignados.includes(rol.codr)) {
            this.asignados.push(rol.codr);
          }
        } else {
          this.asignados = this.asignados.filter(
            codigo => codigo !== rol.codr
          );
        }

        this.guardando = false;

        this.mensaje = marcado
          ? 'Rol asignado correctamente.'
          : 'Asignación quitada correctamente.';

        const mensajeActual = this.mensaje;

        setTimeout(() => {
          if (this.mensaje === mensajeActual) {
            this.mensaje = '';
          }
        }, 3000);

        if (this.paginaRoles >= this.totalPaginasRoles) {
          this.paginaRoles = Math.max(
            0,
            this.totalPaginasRoles - 1
          );
        }
      },
      error: error => {
        console.error(error);
        this.guardando = false;

        this.error = error.status === 403
          ? 'No tiene permiso para modificar roles.'
          : error.status === 409
          ? 'No se puede quitar ese rol. Revise la sesión o las asignaciones.'
          : 'No se pudo guardar la asignación.';
      }
    });
  }

  esMiUsuario(login: string): boolean {
    return login === (sessionStorage.getItem('login') || '');
  }
}
