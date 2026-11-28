
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import {
  Menu,
  MenuGestionService
} from '../../core/services/menu-gestion.service';

import {
  Proceso,
  ProcesoAsignacionService
} from '../../core/services/proceso-asignacion.service';

@Component({
  selector: 'app-asignar-procesos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asignar-procesos.html',
  styleUrls: [
    '../prestamos/prestamos.css',
    './asignar-procesos.css'
  ]
})
export class AsignarProcesos implements OnInit {

  menus: Menu[] = [];
  procesos: Proceso[] = [];
  asignados: number[] = [];

  menuSeleccionado: Menu | null = null;

  busquedaMenu = '';
  filtroMenu = '';

  busquedaProceso = '';
  filtroProceso = '';

  filtroAsignacion = 'todos';

  paginaMenus = 0;
  paginaProcesos = 0;
  tamanoPagina = 10;

  cargando = false;
  guardando = false;

  error = '';
  mensaje = '';

  constructor(
    private menuService: MenuGestionService,
    private procesoService: ProcesoAsignacionService
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando = true;
    this.error = '';

    forkJoin({
      menus: this.menuService.listar(),
      procesos: this.procesoService.listar()
    }).subscribe({
      next: datos => {
        this.menus = datos.menus;
        this.procesos = datos.procesos;
        this.cargando = false;
      },
      error: error => {
        console.error(error);
        this.error = 'No se pudieron cargar los datos.';
        this.cargando = false;
      }
    });
  }

  get menusFiltrados(): Menu[] {
    return this.menus.filter(menu =>
      menu.estado === 1 &&
      menu.nombre.toLowerCase().includes(
        this.filtroMenu.toLowerCase()
      )
    );
  }

  paginasVisibles(pagina: number, total: number): number[] {
    const cantidad = Math.min(5, total);
    const inicio = Math.max(0, Math.min(pagina - 2, total - cantidad));
    return Array.from({ length: cantidad }, (_, indice) => inicio + indice);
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

  get procesosFiltrados(): Proceso[] {
    return this.procesos.filter(proceso => {

      const nombre = proceso.nombre
        .toLowerCase()
        .includes(this.filtroProceso.toLowerCase());

      const asignado = this.asignados.includes(proceso.codp);

      if (this.filtroAsignacion === 'si' && !asignado) {
        return false;
      }

      if (this.filtroAsignacion === 'no' && asignado) {
        return false;
      }

      return nombre;
    });
  }

  get totalPaginasProcesos(): number {
    return Math.ceil(
      this.procesosFiltrados.length / this.tamanoPagina
    );
  }

  get procesosPagina(): Proceso[] {
    const inicio = this.paginaProcesos * this.tamanoPagina;

    return this.procesosFiltrados.slice(
      inicio,
      inicio + this.tamanoPagina
    );
  }

  buscarMenus(): void {
    this.filtroMenu = this.busquedaMenu.trim();
    this.paginaMenus = 0;
  }

  buscarProcesos(): void {
    this.filtroProceso = this.busquedaProceso.trim();
    this.paginaProcesos = 0;
  }

  cambiarFiltroAsignacion(valor: string): void {
    this.filtroAsignacion = valor;
    this.paginaProcesos = 0;
  }

  cambiarPaginaMenus(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPaginasMenus) {
      this.paginaMenus = pagina;
    }
  }

  cambiarPaginaProcesos(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPaginasProcesos) {
      this.paginaProcesos = pagina;
    }
  }

  seleccionarMenu(menu: Menu): void {
    if (this.guardando) {
      return;
    }

    this.menuSeleccionado = menu;
    this.asignados = [];
    this.paginaProcesos = 0;
    this.error = '';
    this.mensaje = '';
    this.cargando = true;

    this.procesoService.listarAsignados(menu.codm).subscribe({
      next: datos => {
        this.asignados = datos;
        this.cargando = false;
      },
      error: error => {
        console.error(error);
        this.error = 'No se pudieron cargar las asignaciones.';
        this.cargando = false;
      }
    });
  }

  estaAsignado(codp: number): boolean {
    return this.asignados.includes(codp);
  }

  cambiarAsignacion(
    proceso: Proceso,
    marcado: boolean
  ): void {

    if (!this.menuSeleccionado || this.guardando) {
      return;
    }

    const codm = this.menuSeleccionado.codm;
    this.guardando = true;
    this.error = '';
    this.mensaje = '';

    const operacion = marcado
      ? this.procesoService.asignar(codm, proceso.codp)
      : this.procesoService.quitar(codm, proceso.codp);

    operacion.subscribe({
      next: () => {
        if (marcado) {
          if (!this.asignados.includes(proceso.codp)) {
            this.asignados.push(proceso.codp);
          }
        } else {
          this.asignados = this.asignados.filter(
            codigo => codigo !== proceso.codp
          );
        }

        this.guardando = false;
        this.mensaje = marcado
          ? 'Proceso asignado correctamente.'
          : 'Asignación quitada correctamente.';

          setTimeout(() => {
            this.mensaje = '';
            }, 3000);

        if (this.paginaProcesos >= this.totalPaginasProcesos) {
          this.paginaProcesos = Math.max(
            0,
            this.totalPaginasProcesos - 1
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
