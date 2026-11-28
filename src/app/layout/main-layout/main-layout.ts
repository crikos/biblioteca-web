
import { Component, HostListener, OnInit } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';

import { Login } from '../../features/auth/login/login';
import { AuthService } from '../../core/services/auth.service';

interface ProcesoMenu {
  codp: number;
  nombre: string;
  enlace: string;
}

interface GrupoMenu {
  codm: number;
  nombre: string;
  procesos: ProcesoMenu[];
}

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, CommonModule, Login],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
})
export class MainLayout implements OnInit {

  usuario: string = '';
  fecha: string = '';
  lugar: string = sessionStorage.getItem('lugar') ?? '';
  rolSeleccionado: string = '';

  codperUsuario: number | null = null;

  fotoUsuario: string = '/usuario-default.svg';
  fotoPredeterminada: string = '/usuario-default.svg';

  archivoFoto: File | null = null;
  vistaPreviaFoto: string = '';

  guardandoFoto: boolean = false;
  mensajeFoto: string = '';

  roles: any[] = [];
  menus: GrupoMenu[] = [];
  procesos: ProcesoMenu[] = [];

  menuAbierto: boolean = true;
  giroMenu = 0;
  pantallaReducida: boolean = false;
  cargandoMenus: boolean = false;

  mostrarUsuario: boolean = false;
  mostrarFoto: boolean = false;
  mostrarLogin: boolean = false;

  menusDesplegados: number[] = [];

  private solicitudMenus: number = 0;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    this.usuario =
      sessionStorage.getItem('usuario') || 'Invitado';

    this.pantallaReducida = window.innerWidth <= 800;
  }

  ngOnInit(): void {
    this.cargarFecha();

    if (this.usuario !== 'Invitado') {
      this.cargarRoles();
      this.cargarFotoUsuario();
    }
  }

  
  
  

  cargarFecha(): void {
    this.authService.obtenerFecha().subscribe({
      next: (respuesta: any) => {
        this.fecha = respuesta.fecha;
      },
      error: (error: any) => {
        console.error(
          'Error al obtener la fecha del backend:',
          error
        );
      }
    });
  }

  
  
  

  cargarRoles(): void {
    const login = sessionStorage.getItem('login');

    if (!login) {
      this.roles = [];
      return;
    }

    this.authService.obtenerRoles(login).subscribe({
      next: (respuesta: any) => {
        this.roles = Array.isArray(respuesta)
          ? respuesta
          : [];
      },
      error: (error: any) => {
        console.error(
          'Error al obtener los roles:',
          error
        );
        this.roles = [];
      }
    });
  }

  
  
  
  

  private existeRutaAplicacion(enlace: string): boolean {

    if (
      typeof enlace !== 'string' ||
      !enlace.startsWith('/') ||
      enlace.includes('?') ||
      enlace.includes('#')
    ) {
      return false;
    }

    const ruta = enlace.slice(1).replace(/\/$/, '');

    if (!ruta) {
      return false;
    }

    return this.router.config.some(configuracion =>
      configuracion.path === '' &&
      configuracion.children?.some(hija =>
        hija.path === ruta &&
        Array.isArray(hija.canActivate) &&
        hija.canActivate.length > 0
      )
    );
  }

  
  
  
  

  cargarMenus(codr: number): void {
    const solicitudActual = ++this.solicitudMenus;

    this.menus = [];
    this.procesos = [];
    this.menusDesplegados = [];
    this.cargandoMenus = true;

    this.authService.obtenerMenus(codr).pipe(
      switchMap((respuesta: any) => {

        const menusRecibidos: any[] =
          Array.isArray(respuesta) ? respuesta : [];

        if (menusRecibidos.length === 0) {
          return of([] as GrupoMenu[]);
        }

        const consultas = menusRecibidos.map((menu: any) => {

          return this.authService
            .obtenerProcesos(menu.codm)
            .pipe(
              catchError((error: any) => {
                console.error(
                  'Error al cargar procesos del menú:',
                  menu.codm,
                  error
                );
                return of([]);
              }),

              switchMap((procesos: any) => {

                const grupo: GrupoMenu = {
                  codm: menu.codm,
                  nombre: menu.nombre,

                  procesos: Array.isArray(procesos)
                    ? procesos.filter(
                        (proceso: ProcesoMenu) =>
                          this.existeRutaAplicacion(
                            proceso.enlace
                          )
                      )
                    : []
                };

                return of(grupo);
              })
            );
        });

        return forkJoin(consultas);
      })
    ).subscribe({

      next: (grupos: GrupoMenu[]) => {

        if (solicitudActual !== this.solicitudMenus) {
          return;
        }

        this.menus = grupos;
        this.menusDesplegados = [];
        this.cargandoMenus = false;
      },

      error: (error: any) => {

        if (solicitudActual !== this.solicitudMenus) {
          return;
        }

        console.error(
          'Error al obtener los menús:',
          error
        );

        this.menus = [];
        this.menusDesplegados = [];
        this.cargandoMenus = false;
      }
    });
  }

  
  
  

  cargarProcesos(codm: number): void {
    const menu = this.menus.find(
      grupo => grupo.codm === codm
    );

    this.procesos = menu ? menu.procesos : [];
  }

  
  
  

  
cambiarRol(event: Event): void {
  const select = event.target as HTMLSelectElement;

  this.rolSeleccionado = select.value;
  this.solicitudMenus++;

  this.menus = [];
  this.procesos = [];
  this.menusDesplegados = [];
  this.cargandoMenus = false;

  // guardar el rol activo, se manda en las peticiones de la api
  if (this.rolSeleccionado) {
    sessionStorage.setItem(
      'rolActivo',
      this.rolSeleccionado
    );
  } else {
    sessionStorage.removeItem('rolActivo');
  }

  // volver al inicio antes de cargar el menu del otro rol
  
  void this.router.navigateByUrl('/');

  if (this.rolSeleccionado) {
    this.cargarMenus(
      Number(this.rolSeleccionado)
    );
  }
}


  
  
  

  seleccionarMenu(codm: number): void {
    this.cargarProcesos(codm);
  }

  alternarGrupo(menu: GrupoMenu): void {
    if (menu.procesos.length === 0) {
      return;
    }

    if (this.estaGrupoDesplegado(menu.codm)) {
      this.menusDesplegados = this.menusDesplegados.filter(
        codm => codm !== menu.codm
      );
    } else {
      this.menusDesplegados = [
        ...this.menusDesplegados,
        menu.codm
      ];
    }
  }

  estaGrupoDesplegado(codm: number): boolean {
    return this.menusDesplegados.includes(codm);
  }

  
  
  

  obtenerIconoMenu(nombre: string): string {
    const texto = (nombre || '').trim().toLowerCase();

    if (texto.includes('sistema')) {
      return '⚙';
    }

    if (texto.includes('personal')) {
      return '👤';
    }

    if (texto.includes('área') || texto.includes('area')) {
      return '▦';
    }

    if (texto.includes('editorial')) {
      return '📚';
    }

    if (texto.includes('tipo')) {
      return '▤';
    }

    if (texto.includes('autor')) {
      return '✒';
    }

    if (texto.includes('rol')) {
      return '🛡';
    }

    if (texto.includes('menú') || texto.includes('menu')) {
      return '☰';
    }

    return '▦';
  }

  
  
  

  esProcesoActual(enlace: string): boolean {
    return this.router.isActive(enlace, {
      paths: 'exact',
      queryParams: 'ignored',
      fragment: 'ignored',
      matrixParams: 'ignored'
    });
  }

  abrirProceso(enlace: string): void {
    if (enlace && this.existeRutaAplicacion(enlace)) {
      this.router.navigateByUrl(enlace);
    }
  }

  
  
  

  alternarMenu(): void {
    this.giroMenu += this.menuAbierto ? -360 : 360;
    this.menuAbierto = !this.menuAbierto;
  }

  @HostListener('window:resize')
  alCambiarTamanoVentana(): void {
    const pantallaReducidaAhora =
      window.innerWidth <= 800;

    if (
      !pantallaReducidaAhora &&
      this.pantallaReducida
    ) {
      this.menuAbierto = true;
    }

    this.pantallaReducida = pantallaReducidaAhora;
  }

  
  
  

  cargarFotoUsuario(): void {
    const login = sessionStorage.getItem('login');

    if (!login) {
      this.codperUsuario = null;
      this.fotoUsuario = this.fotoPredeterminada;
      return;
    }

    this.authService.buscarUsuario(login).subscribe({
      next: (respuesta: any) => {
        const codper = Number(respuesta?.codper);

        if (!Number.isSafeInteger(codper) || codper <= 0) {
          this.codperUsuario = null;
          this.fotoUsuario = this.fotoPredeterminada;
          return;
        }

        this.codperUsuario = codper;

        this.authService
          .buscarPersonaPorCodigo(codper)
          .subscribe({
            next: (persona: any) => {
              if (persona?.foto) {
                const url = this.authService.obtenerUrlFoto(
                  persona.foto
                );

                this.fotoUsuario =
                  url + '?v=' + Date.now();
              } else {
                this.fotoUsuario = this.fotoPredeterminada;
              }
            },

            error: (error: any) => {
              console.error(
                'Error al cargar fotografía:',
                error
              );
              this.fotoUsuario = this.fotoPredeterminada;
            }
          });
      },

      error: (error: any) => {
        console.error(
          'Error al buscar usuario:',
          error
        );

        this.codperUsuario = null;
        this.fotoUsuario = this.fotoPredeterminada;
      }
    });
  }

  
  
  

  abrirModificarFoto(): void {
    this.archivoFoto = null;
    this.vistaPreviaFoto = this.fotoUsuario;
    this.mensajeFoto = '';

    this.mostrarUsuario = false;
    this.mostrarFoto = true;
  }

  cerrarModificarFoto(): void {
    if (this.guardandoFoto) {
      return;
    }

    this.mostrarFoto = false;
    this.archivoFoto = null;
    this.vistaPreviaFoto = '';
    this.mensajeFoto = '';
  }

  seleccionarFoto(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];

    if (!archivo) {
      return;
    }

    const tiposPermitidos = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!tiposPermitidos.includes(archivo.type)) {
      this.archivoFoto = null;
      this.mensajeFoto =
        'Seleccione una fotografía JPG, PNG o WEBP.';
      input.value = '';
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      this.archivoFoto = null;
      this.mensajeFoto =
        'La fotografía no puede superar los 5 MB.';
      input.value = '';
      return;
    }

    this.archivoFoto = archivo;
    this.mensajeFoto = '';

    const lector = new FileReader();

    lector.onload = () => {
      this.vistaPreviaFoto = String(lector.result || '');
    };

    lector.readAsDataURL(archivo);
  }

  guardarFotoUsuario(): void {
    if (this.guardandoFoto) {
      return;
    }

    if (!this.archivoFoto) {
      this.mensajeFoto =
        'Debe seleccionar una fotografía.';
      return;
    }

    if (!this.codperUsuario) {
      this.mensajeFoto =
        'No se pudo identificar a la persona conectada.';
      return;
    }

    this.guardandoFoto = true;
    this.mensajeFoto = '';

    this.authService.cambiarFoto(
      this.codperUsuario,
      this.archivoFoto
    ).subscribe({

      next: () => {
        this.guardandoFoto = false;
        this.mostrarFoto = false;

        this.archivoFoto = null;
        this.vistaPreviaFoto = '';

        this.cargarFotoUsuario();

        window.dispatchEvent(
          new CustomEvent('foto-persona-actualizada', {
            detail: {
              codper: this.codperUsuario
            }
          })
        );
      },

      error: (error: any) => {
        console.error(
          'Error al modificar fotografía:',
          error
        );

        this.guardandoFoto = false;
        this.mensajeFoto =
          'No se pudo guardar la fotografía. Intente nuevamente.';
      }
    });
  }

  
  
  

  abrirUsuario(event: Event): void {
    event.stopPropagation();

    this.mostrarUsuario = !this.mostrarUsuario;

    if (
      this.mostrarUsuario &&
      this.usuario !== 'Invitado'
    ) {
      this.cargarFotoUsuario();
    }
  }

  @HostListener('document:click')
  cerrarUsuarioAlHacerClickFuera(): void {
    this.mostrarUsuario = false;
  }

  
  
  

  abrirLogin(): void {
    this.mostrarLogin = true;
    this.mostrarUsuario = false;
  }

  cerrarLogin(): void {
    this.mostrarLogin = false;
  }

  loginExitoso(nombreCompleto: string): void {
    sessionStorage.removeItem('rolActivo');
    this.usuario = nombreCompleto;
    this.lugar = sessionStorage.getItem('lugar') ?? '';
    this.mostrarLogin = false;

    this.rolSeleccionado = '';
    this.roles = [];
    this.menus = [];
    this.procesos = [];
    this.menusDesplegados = [];

    this.cargarFecha();
    this.cargarRoles();
    this.cargarFotoUsuario();
  }

  
  
  

  cerrandoSesion = false;
  errorSesion = '';

  desconectar(): void {
    if (this.cerrandoSesion) return;

    this.cerrandoSesion = true;
    this.errorSesion = '';

    this.authService.cerrarSesiones().subscribe({
      next: () => {
        this.cerrandoSesion = false;
        this.cerrarSesionLocal();
      },

      error: (error) => {
        this.cerrandoSesion = false;

        if (error.status === 401) {
          this.cerrarSesionLocal();
        } else {
          this.errorSesion =
            'No se pudo cerrar la sesión en el servidor. Intente nuevamente.';
        }
      }
    });
  }

  @HostListener('window:sesion-cerrada')
  cerrarSesionLocal(): void {
    this.solicitudMenus++;

    sessionStorage.removeItem('usuario');
    sessionStorage.removeItem('login');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('lugar');
    sessionStorage.removeItem('rolActivo');

    this.usuario = 'Invitado';
    this.lugar = '';

    this.codperUsuario = null;
    this.fotoUsuario = this.fotoPredeterminada;

    this.rolSeleccionado = '';

    this.roles = [];
    this.menus = [];
    this.procesos = [];
    this.menusDesplegados = [];

    this.cargandoMenus = false;

    this.mostrarUsuario = false;
    this.mostrarFoto = false;

    this.archivoFoto = null;
    this.vistaPreviaFoto = '';

    this.router.navigateByUrl('/');
  }
}
