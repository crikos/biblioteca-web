import {
  Component,
  OnInit,
  HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
@Component({
  selector: 'app-personal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './personal.html',
  styleUrl: './personal.css'
})
export class Personal implements OnInit {
  
  personas: any[] = [];
  texto = '';
  tipoper = '';
  estado = '1';
  paginaActual = 0;
  totalPaginas = 0;
  totalRegistros = 0;
  cargando = false;
  
  mostrarNuevaPersona = false;
  guardandoPersona = false;
  nuevaPersona: any = this.personaVacia();
  archivoNuevaFoto: File | null = null;
  vistaPreviaNuevaFoto = '';
  
  mostrarModificarPersona = false;
  guardandoModificacion = false;
  personaModificar: any = this.personaVacia();
  
  mostrarCambiarFoto = false;
  guardandoFoto = false;
  personaFoto: any = null;
  archivoFoto: File | null = null;
  vistaPreviaFoto = '';
  versionesFoto: { [codper: number]: number } = {};
  
  mostrarAcceso = false;
  guardandoAcceso = false;
  cargandoAcceso = false;
  personaAcceso: any = null;
  modoAcceso = '';
  datosAcceso: any = {
    login: '',
    password: '',
    repetirPassword: ''
  };
  
  mostrarCarnet = false;
  personaCarnet: any = null;
  
  mostrarMensaje = false;
  tituloMensaje = '';
  textoMensaje = '';
  tipoMensaje:
    'exito' | 'error' | 'advertencia' | 'informacion' =
    'informacion';
  
  mostrarConfirmacion = false;
  tituloConfirmacion = '';
  textoConfirmacion = '';
  procesandoConfirmacion = false;
  private accionConfirmada: (() => void) | null = null;
  constructor(private authService: AuthService) {}
  ngOnInit(): void {
    this.cargarPersonas();
  }
  private personaVacia(): any {
    return {
      codper: null,
      ci: null,
      nombre: '',
      ap: '',
      am: '',
      genero: 'M',
      tipoper: 'P',
      telefonos: ['']
    };
  }
  
  @HostListener('window:foto-persona-actualizada', ['$event'])
  alActualizarFoto(evento: Event): void {
    const eventoFoto = evento as CustomEvent;
    const codper = Number(eventoFoto.detail?.codper);
    if (!Number.isSafeInteger(codper) || codper <= 0) {
      return;
    }
    this.versionesFoto[codper] = Date.now();
    this.cargarPersonas();
    if (this.personaCarnet?.codper === codper) {
      this.authService.buscarPersonaPorCodigo(codper).subscribe({
        next: (persona: any) => {
          this.personaCarnet = persona;
        },
        error: (error: any) => {
          console.error('Error al actualizar carnet:', error);
        }
      });
    }
    if (
      this.mostrarModificarPersona &&
      this.personaModificar?.codper === codper &&
      !this.archivoFoto
    ) {
      this.authService.buscarPersonaPorCodigo(codper).subscribe({
        next: (persona: any) => {
          this.personaModificar.foto = persona.foto;
          this.vistaPreviaFoto = this.obtenerFoto(persona);
        },
        error: (error: any) => {
          console.error('Error al actualizar vista previa:', error);
        }
      });
    }
  }
  private notificarFotoActualizada(codper: number): void {
    this.versionesFoto[codper] = Date.now();
    window.dispatchEvent(
      new CustomEvent('foto-persona-actualizada', {
        detail: { codper }
      })
    );
  }
  
  mostrarAviso(
    titulo: string,
    mensaje: string,
    tipo: 'exito' | 'error' | 'advertencia' | 'informacion' =
      'informacion'
  ): void {
    this.tituloMensaje = titulo;
    this.textoMensaje = mensaje;
    this.tipoMensaje = tipo;
    this.mostrarMensaje = true;
  }
  cerrarMensaje(): void {
    this.mostrarMensaje = false;
  }
  private pedirConfirmacion(
    titulo: string,
    mensaje: string,
    accion: () => void
  ): void {
    this.tituloConfirmacion = titulo;
    this.textoConfirmacion = mensaje;
    this.accionConfirmada = accion;
    this.mostrarConfirmacion = true;
  }
  aceptarConfirmacion(): void {
    if (this.procesandoConfirmacion) {
      return;
    }
    const accion = this.accionConfirmada;
    this.mostrarConfirmacion = false;
    this.accionConfirmada = null;
    if (accion) {
      accion();
    }
  }
  cancelarConfirmacion(): void {
    if (this.procesandoConfirmacion) {
      return;
    }
    this.mostrarConfirmacion = false;
    this.accionConfirmada = null;
  }
  private mensajeError(error: any, mensaje: string): void {
    if (error?.status === 409) {
      this.mostrarAviso(
        'Datos en conflicto',
        error.error?.mensaje || 'La cédula u otros datos ya existen. Revise el registro.',
        'advertencia'
      );
      return;
    }
    if (error?.status === 401 || error?.status === 403) {
      this.mostrarAviso(
        'Acceso no autorizado',
        'No tiene autorización para realizar esta operación.',
        'error'
      );
      return;
    }
    this.mostrarAviso('Error', error.error?.mensaje || mensaje, 'error');
  }
  
  cargarPersonas(): void {
    this.cargando = true;
    this.authService.buscarPersonas(
      this.texto,
      this.tipoper,
      this.estado,
      this.paginaActual
    ).subscribe({
      next: (respuesta: any) => {
        this.personas = respuesta.personas || [];
        this.paginaActual = respuesta.paginaActual ?? 0;
        this.totalPaginas = respuesta.totalPaginas ?? 0;
        this.totalRegistros = respuesta.totalRegistros ?? 0;
        this.cargando = false;
      },
      error: (error: any) => {
        console.error('Error al cargar personas', error);
        this.personas = [];
        this.cargando = false;
        this.mensajeError(
          error,
          'No se pudo cargar la lista de personas.'
        );
      }
    });
  }
  buscar(): void {
    this.paginaActual = 0;
    this.cargarPersonas();
  }
  limpiarFiltros(): void {
    this.texto = '';
    this.tipoper = '';
    this.estado = '1';
    this.paginaActual = 0;
    this.cargarPersonas();
  }
  cambiarTipo(): void {
    this.paginaActual = 0;
    this.cargarPersonas();
  }
  cambiarEstadoFiltro(): void {
    this.paginaActual = 0;
    this.cargarPersonas();
  }
  paginaAnterior(): void {
    if (this.paginaActual > 0) {
      this.paginaActual--;
      this.cargarPersonas();
    }
  }
  paginaSiguiente(): void {
    if (this.paginaActual + 1 < this.totalPaginas) {
      this.paginaActual++;
      this.cargarPersonas();
    }
  }
  irPagina(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPaginas) {
      this.paginaActual = pagina;
      this.cargarPersonas();
    }
  }
  obtenerPaginas(): number[] {
    const paginas: number[] = [];
    for (let i = 0; i < this.totalPaginas; i++) {
      paginas.push(i);
    }
    return paginas;
  }
  
  private validarPersona(persona: any): boolean {
    if (!persona.nombre || !persona.nombre.trim()) {
      this.mostrarAviso(
        'Campo obligatorio',
        'Debe ingresar el nombre.',
        'advertencia'
      );
      return false;
    }
    if (persona.nombre.trim().length > 60 || (persona.ap || '').trim().length > 40 || (persona.am || '').trim().length > 40) {
      this.mostrarAviso('Datos demasiado largos', 'Nombre: máximo 60 caracteres; apellidos: máximo 40.', 'advertencia');
      return false;
    }
    const telefonos = (persona.telefonos || []).map((numero: string) => String(numero || '').trim()).filter(Boolean);
    if (telefonos.some((numero: string) => numero.length > 20 || !/^[+0-9() .-]+$/.test(numero) || !/[0-9]/.test(numero))) {
      this.mostrarAviso('Teléfono incorrecto', 'Ingrese teléfonos válidos de hasta 20 caracteres.', 'advertencia');
      return false;
    }
    if (!['M', 'F'].includes(persona.genero)) {
      this.mostrarAviso(
        'Campo obligatorio',
        'Debe seleccionar el género.',
        'advertencia'
      );
      return false;
    }
    if (!['A', 'P'].includes(persona.tipoper)) {
      this.mostrarAviso(
        'Campo obligatorio',
        'Debe seleccionar el tipo de persona.',
        'advertencia'
      );
      return false;
    }
    if (
      persona.ci !== null &&
      persona.ci !== undefined &&
      persona.ci !== ''
    ) {
      const ci = Number(persona.ci);
      if (!Number.isSafeInteger(ci) || ci <= 0 || ci > 2147483647) {
        this.mostrarAviso(
          'CI incorrecto',
          'Ingrese una cédula válida o deje el campo vacío.',
          'advertencia'
        );
        return false;
      }
    }
    return true;
  }
  private prepararDatosPersona(persona: any): any {
    const telefonos = (persona.telefonos || [])
      .map((telefono: string) => String(telefono || '').trim())
      .filter((telefono: string) => telefono !== '');
    return {
      ci:
        persona.ci === null ||
        persona.ci === undefined ||
        persona.ci === ''
          ? null
          : Number(persona.ci),
      nombre: persona.nombre.trim(),
      ap: persona.ap ? persona.ap.trim() : '',
      am: persona.am ? persona.am.trim() : '',
      genero: persona.genero,
      tipoper: persona.tipoper,
      telefonos
    };
  }
  
  abrirNuevaPersona(): void {
    this.nuevaPersona = this.personaVacia();
    this.archivoNuevaFoto = null;
    this.vistaPreviaNuevaFoto = '';
    this.mostrarNuevaPersona = true;
  }
  cerrarNuevaPersona(): void {
    if (this.guardandoPersona) {
      return;
    }
    this.mostrarNuevaPersona = false;
    this.nuevaPersona = this.personaVacia();
    this.archivoNuevaFoto = null;
    this.vistaPreviaNuevaFoto = '';
  }
  agregarTelefono(): void {
    this.nuevaPersona.telefonos.push('');
  }
  quitarTelefono(indice: number): void {
    if (this.nuevaPersona.telefonos.length > 1) {
      this.nuevaPersona.telefonos.splice(indice, 1);
    } else {
      this.nuevaPersona.telefonos[0] = '';
    }
  }
  seleccionarNuevaFoto(evento: Event): void {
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
      this.mostrarAviso(
        'Formato no permitido',
        'Seleccione una fotografía JPG, PNG o WEBP.',
        'advertencia'
      );
      input.value = '';
      return;
    }
    if (archivo.size > 5 * 1024 * 1024) {
      this.mostrarAviso(
        'Archivo demasiado grande',
        'La fotografía no puede superar los 5 MB.',
        'advertencia'
      );
      input.value = '';
      return;
    }
    this.archivoNuevaFoto = archivo;
    const lector = new FileReader();
    lector.onload = () => {
      this.vistaPreviaNuevaFoto = String(lector.result || '');
    };
    lector.readAsDataURL(archivo);
  }
  guardarNuevaPersona(): void {
    if (this.guardandoPersona) return;
    if (!this.validarPersona(this.nuevaPersona)) return;
    this.pedirConfirmacion(
      'Confirmar registro',
      '¿Está seguro de registrar a ' + this.nombreCompleto(this.nuevaPersona) + '?',
      () => this.confirmarGuardarNuevaPersona()
    );
  }
  private confirmarGuardarNuevaPersona(): void {
    if (this.guardandoPersona) return;
    const datos = this.prepararDatosPersona(
      this.nuevaPersona
    );
    this.guardandoPersona = true;
    this.authService.listarPersonas().subscribe({
      next: (personas: any[]) => {
        const ciDuplicada =
          datos.ci !== null &&
          personas.some((persona: any) => Number(persona.ci) === datos.ci);

        if (ciDuplicada) {
          this.guardandoPersona = false;
          this.mostrarAviso(
            'Cédula duplicada',
            'La cédula ya existe. Ingrese otra cédula o deje el campo vacío.',
            'advertencia'
          );
          return;
        }

        this.registrarNuevaPersona(datos);
      },
      error: (error: any) => {
        console.error('Error al verificar la cédula', error);
        this.guardandoPersona = false;
        this.mensajeError(
          error,
          'No se pudo verificar si la cédula ya está registrada.'
        );
      }
    });
  }

  private registrarNuevaPersona(datos: any): void {
    this.authService.guardarPersona(datos).subscribe({
      next: (respuesta: any) => {
        const codper = Number(respuesta?.codper);
        if (!this.archivoNuevaFoto) {
          this.finalizarRegistro(
            'Persona registrada correctamente.'
          );
          return;
        }
        if (!Number.isSafeInteger(codper) || codper <= 0) {
          this.guardandoPersona = false;
          this.cargarPersonas();
          this.mostrarAviso(
            'Registro parcial',
            'La persona fue registrada, pero el servidor no devolvió un código válido para guardar su fotografía.',
            'advertencia'
          );
          return;
        }
        this.guardarFotoNuevaPersona(codper);
      },
      error: (error: any) => {
        console.error('Error al registrar persona', error);
        this.guardandoPersona = false;
        this.mensajeError(
          error,
          'No se pudo registrar la persona.'
        );
      }
    });
  }
  private guardarFotoNuevaPersona(codper: number): void {
    if (!this.archivoNuevaFoto) {
      this.finalizarRegistro(
        'Persona registrada correctamente.'
      );
      return;
    }
    const archivo = this.archivoNuevaFoto;
    this.authService.cambiarFoto(
      codper,
      archivo
    ).subscribe({
      next: () => {
        this.notificarFotoActualizada(codper);
        this.finalizarRegistro(
          'Persona y fotografía registradas correctamente.'
        );
      },
      error: (error: any) => {
        console.error(
          'Error al guardar fotografía de nueva persona',
          error
        );
        this.guardandoPersona = false;
        this.mostrarNuevaPersona = false;
        this.nuevaPersona = this.personaVacia();
        this.archivoNuevaFoto = null;
        this.vistaPreviaNuevaFoto = '';
        this.texto = '';
        this.tipoper = '';
        this.estado = '1';
        this.paginaActual = 0;
        this.cargarPersonas();
        this.mostrarAviso(
          'Registro parcial',
          'La persona fue registrada correctamente, pero no se pudo guardar su fotografía. Puede agregarla desde Modificar persona.',
          'advertencia'
        );
      }
    });
  }
  private finalizarRegistro(mensaje: string): void {
    this.guardandoPersona = false;
    this.mostrarNuevaPersona = false;
    this.nuevaPersona = this.personaVacia();
    this.archivoNuevaFoto = null;
    this.vistaPreviaNuevaFoto = '';
    this.texto = '';
    this.tipoper = '';
    this.estado = '1';
    this.paginaActual = 0;
    this.cargarPersonas();
    this.mostrarAviso(
      'Registro exitoso',
      mensaje,
      'exito'
    );
  }
  
  abrirModificarPersona(persona: any): void {
    this.archivoFoto = null;
    this.vistaPreviaFoto = '';
    this.authService
      .buscarPersonaPorCodigo(persona.codper)
      .subscribe({
        next: (respuesta: any) => {
          this.personaModificar = {
            codper: respuesta.codper,
            ci: respuesta.ci ?? null,
            nombre: respuesta.nombre || '',
            ap: respuesta.ap || '',
            am: respuesta.am || '',
            genero: respuesta.genero || 'M',
            tipoper: respuesta.tipoper || 'P',
            foto: respuesta.foto || null,
            telefonos:
              respuesta.telefonos &&
              respuesta.telefonos.length > 0
                ? [...respuesta.telefonos]
                : ['']
          };
          this.vistaPreviaFoto =
            this.obtenerFoto(this.personaModificar);
          this.mostrarModificarPersona = true;
        },
        error: (error: any) => {
          console.error('Error al cargar persona', error);
          this.mensajeError(
            error,
            'No se pudo cargar la persona.'
          );
        }
      });
  }
  cerrarModificarPersona(): void {
    if (
      this.guardandoModificacion ||
      this.guardandoFoto
    ) {
      return;
    }
    this.mostrarModificarPersona = false;
    this.personaModificar = this.personaVacia();
    this.archivoFoto = null;
    this.vistaPreviaFoto = '';
  }
  agregarTelefonoModificar(): void {
    this.personaModificar.telefonos.push('');
  }
  quitarTelefonoModificar(indice: number): void {
    if (this.personaModificar.telefonos.length > 1) {
      this.personaModificar.telefonos.splice(indice, 1);
    } else {
      this.personaModificar.telefonos[0] = '';
    }
  }
  guardarModificacion(): void {
    if (this.guardandoModificacion || this.guardandoFoto) return;
    if (!this.validarPersona(this.personaModificar)) return;
    this.pedirConfirmacion(
      'Confirmar modificación',
      '¿Está seguro de modificar los datos de ' + this.nombreCompleto(this.personaModificar) + '?',
      () => this.confirmarGuardarModificacion()
    );
  }
  private confirmarGuardarModificacion(): void {
    if (this.guardandoModificacion || this.guardandoFoto) return;
    const codper = this.personaModificar.codper;
    const datos = this.prepararDatosPersona(
      this.personaModificar
    );
    this.guardandoModificacion = true;
    if (datos.ci === null) {
      this.enviarModificacionPersona(codper, datos);
      return;
    }
    this.authService.listarPersonas().subscribe({
      next: (personas: any[]) => {
        const ciDuplicada = personas.some(
          (persona: any) =>
            Number(persona.ci) === datos.ci &&
            Number(persona.codper) !== Number(codper)
        );

        if (ciDuplicada) {
          this.guardandoModificacion = false;
          this.mostrarAviso(
            'Cédula duplicada',
            'La cédula ya está registrada en otra persona.',
            'advertencia'
          );
          return;
        }

        this.enviarModificacionPersona(codper, datos);
      },
      error: (error: any) => {
        console.error('Error al verificar la cédula', error);
        this.guardandoModificacion = false;
        this.mensajeError(
          error,
          'No se pudo verificar si la cédula ya está registrada.'
        );
      }
    });
  }

  private enviarModificacionPersona(codper: number, datos: any): void {
    this.authService.modificarPersona(
      codper,
      datos
    ).subscribe({
      next: () => {
        if (this.archivoFoto) {
          this.guardarFotoModificacion(codper);
        } else {
          this.finalizarModificacion(
            'Persona modificada correctamente.'
          );
        }
      },
      error: (error: any) => {
        console.error('Error al modificar persona', error);
        this.guardandoModificacion = false;
        this.mensajeError(
          error,
          'No se pudo modificar la persona.'
        );
      }
    });
  }
  private guardarFotoModificacion(codper: number): void {
    if (!this.archivoFoto) {
      this.finalizarModificacion(
        'Persona modificada correctamente.'
      );
      return;
    }
    this.guardandoFoto = true;
    this.authService.cambiarFoto(
      codper,
      this.archivoFoto
    ).subscribe({
      next: () => {
        this.notificarFotoActualizada(codper);
        this.guardandoFoto = false;
        this.finalizarModificacion(
          'Datos y fotografía actualizados correctamente.'
        );
      },
      error: (error: any) => {
        console.error('Error al guardar fotografía', error);
        this.guardandoFoto = false;
        this.guardandoModificacion = false;
        this.cargarPersonas();
        this.mostrarAviso(
          'Actualización parcial',
          'Los datos personales se guardaron, pero no se pudo actualizar la fotografía. Puede volver a intentarlo.',
          'advertencia'
        );
      }
    });
  }
  private finalizarModificacion(mensaje: string): void {
    this.guardandoModificacion = false;
    this.guardandoFoto = false;
    this.mostrarModificarPersona = false;
    this.personaModificar = this.personaVacia();
    this.archivoFoto = null;
    this.vistaPreviaFoto = '';
    this.cargarPersonas();
    this.mostrarAviso(
      'Actualización exitosa',
      mensaje,
      'exito'
    );
  }
  
  darDeBaja(persona: any): void {
    this.pedirConfirmacion(
      'Dar de baja',
      '¿Está seguro de dar de baja a ' +
        this.nombreCompleto(persona) + '?',
      () => {
        this.authService
          .cambiarEstadoPersona(persona.codper, 0)
          .subscribe({
            next: () => {
              this.cargarPersonas();
              this.mostrarAviso(
                'Operación exitosa',
                'Persona dada de baja correctamente.',
                'exito'
              );
            },
            error: (error: any) => {
              console.error('Error al dar de baja', error);
              this.mensajeError(
                error,
                'No se pudo dar de baja la persona.'
              );
            }
          });
      }
    );
  }
  habilitarPersona(persona: any): void {
    this.pedirConfirmacion(
      'Habilitar persona',
      '¿Está seguro de habilitar a ' +
        this.nombreCompleto(persona) + '?',
      () => {
        this.authService
          .cambiarEstadoPersona(persona.codper, 1)
          .subscribe({
            next: () => {
              this.cargarPersonas();
              this.mostrarAviso(
                'Operación exitosa',
                'Persona habilitada correctamente.',
                'exito'
              );
            },
            error: (error: any) => {
              console.error('Error al habilitar', error);
              this.mensajeError(
                error,
                'No se pudo habilitar la persona.'
              );
            }
          });
      }
    );
  }
  
  abrirCambiarFoto(persona: any): void {
    this.abrirModificarPersona(persona);
  }
  cerrarCambiarFoto(): void {
    if (this.guardandoFoto) {
      return;
    }
    this.mostrarCambiarFoto = false;
    this.personaFoto = null;
    this.archivoFoto = null;
    this.vistaPreviaFoto = '';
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
      this.mostrarAviso(
        'Formato no permitido',
        'Seleccione una fotografía JPG, PNG o WEBP.',
        'advertencia'
      );
      input.value = '';
      return;
    }
    if (archivo.size > 5 * 1024 * 1024) {
      this.mostrarAviso(
        'Archivo demasiado grande',
        'La fotografía no puede superar los 5 MB.',
        'advertencia'
      );
      input.value = '';
      return;
    }
    this.archivoFoto = archivo;
    const lector = new FileReader();
    lector.onload = () => {
      this.vistaPreviaFoto = String(lector.result || '');
    };
    lector.readAsDataURL(archivo);
  }
  guardarFoto(): void {
    if (this.mostrarModificarPersona) {
      this.guardarModificacion();
      return;
    }
    this.mostrarAviso(
      'Modificar persona',
      'Para cambiar la fotografía, abra Modificar persona.',
      'informacion'
    );
  }
  obtenerFoto(persona: any): string {
    if (!persona || !persona.foto) {
      return '';
    }
    const url = this.authService.obtenerUrlFoto(
      persona.foto
    );
    const version = this.versionesFoto[persona.codper];
    if (version) {
      return url +
        (url.includes('?') ? '&' : '?') +
        'v=' + version;
    }
    return url;
  }
  
  abrirAcceso(persona: any): void {
    this.personaAcceso = persona;
    this.datosAcceso = {
      login: '',
      password: '',
      repetirPassword: ''
    };
    if (!persona.tieneUsuario) {
      this.modoAcceso = 'asignar';
      this.mostrarAcceso = true;
      return;
    }
    this.cargandoAcceso = true;
    this.authService
      .buscarUsuarioPorPersona(persona.codper)
      .subscribe({
        next: (usuario: any) => {
          this.datosAcceso = {
            login: usuario.login || '',
            password: '',
            repetirPassword: ''
          };
          this.modoAcceso = 'password';
          this.cargandoAcceso = false;
          this.mostrarAcceso = true;
        },
        error: (error: any) => {
          console.error('Error al cargar acceso', error);
          this.cargandoAcceso = false;
          this.personaAcceso = null;
          this.mensajeError(
            error,
            'No se pudo cargar el acceso de la persona.'
          );
        }
      });
  }
  cerrarAcceso(): void {
    if (
      this.guardandoAcceso ||
      this.cargandoAcceso
    ) {
      return;
    }
    this.limpiarAcceso();
  }
  private limpiarAcceso(): void {
    this.mostrarAcceso = false;
    this.personaAcceso = null;
    this.modoAcceso = '';
    this.datosAcceso = {
      login: '',
      password: '',
      repetirPassword: ''
    };
  }
  guardarAcceso(): void {
    if (
      !this.personaAcceso ||
      this.guardandoAcceso
    ) {
      return;
    }
    if (
      this.modoAcceso === 'asignar' &&
      !this.datosAcceso.login?.trim()
    ) {
      this.mostrarAviso(
        'Campo obligatorio',
        'Debe ingresar un login.',
        'advertencia'
      );
      return;
    }
    if (!this.datosAcceso.password) {
      this.mostrarAviso(
        'Campo obligatorio',
        'Debe ingresar una contraseña.',
        'advertencia'
      );
      return;
    }
    if (!this.datosAcceso.repetirPassword) {
      this.mostrarAviso(
        'Campo obligatorio',
        'Debe repetir la contraseña.',
        'advertencia'
      );
      return;
    }
    if (
      this.datosAcceso.password !==
      this.datosAcceso.repetirPassword
    ) {
      this.mostrarAviso(
        'Contraseñas diferentes',
        'Las contraseñas no coinciden.',
        'advertencia'
      );
      return;
    }
    if ((this.datosAcceso.login || '').trim().length > 15 || new TextEncoder().encode(this.datosAcceso.password).length > 72) {
      this.mostrarAviso('Datos demasiado largos', 'El login admite hasta 15 caracteres y la contraseña hasta 72 bytes.', 'advertencia');
      return;
    }
    const datos = {
      login: this.datosAcceso.login?.trim() || '',
      password: this.datosAcceso.password,
      repetirPassword: this.datosAcceso.repetirPassword
    };
    const codper = this.personaAcceso.codper;
    const esAsignacion = this.modoAcceso === 'asignar';
    const titulo = esAsignacion
      ? 'Confirmar asignación de acceso'
      : 'Confirmar cambio de contraseña';
    const mensaje = esAsignacion
      ? '¿Está seguro de asignar acceso a ' +
        this.nombreCompleto(this.personaAcceso) + '?'
      : '¿Está seguro de modificar la contraseña de ' +
        this.nombreCompleto(this.personaAcceso) + '?';
    this.pedirConfirmacion(
      titulo,
      mensaje,
      () => this.confirmarGuardarAcceso(codper, datos)
    );
    return;
  }
  private confirmarGuardarAcceso(
    codper: number,
    datos: any
  ): void {
    if (this.guardandoAcceso) {
      return;
    }
    this.guardandoAcceso = true;
    if (this.modoAcceso === 'asignar') {
      this.authService
        .asignarAcceso(codper, datos)
        .subscribe({
          next: (mensaje: string) => {
            this.guardandoAcceso = false;
            if (mensaje === 'Acceso asignado correctamente') {
              this.limpiarAcceso();
              this.cargarPersonas();
              this.mostrarAviso(
                'Acceso asignado',
                mensaje,
                'exito'
              );
            } else {
              this.mostrarAviso(
                'Resultado',
                mensaje,
                'advertencia'
              );
            }
          },
          error: (error: any) => {
            console.error('Error al asignar acceso', error);
            this.guardandoAcceso = false;
            this.mensajeError(
              error,
              'No se pudo asignar el acceso.'
            );
          }
        });
      return;
    }
    if (this.modoAcceso === 'password') {
      this.authService
        .cambiarPassword(codper, datos)
        .subscribe({
          next: (mensaje: string) => {
            this.guardandoAcceso = false;
            if (
              mensaje ===
              'Contraseña modificada correctamente'
            ) {
              this.limpiarAcceso();
              this.mostrarAviso(
                'Contraseña actualizada',
                mensaje,
                'exito'
              );
            } else {
              this.mostrarAviso(
                'Resultado',
                mensaje,
                'advertencia'
              );
            }
          },
          error: (error: any) => {
            console.error(
              'Error al modificar contraseña',
              error
            );
            this.guardandoAcceso = false;
            this.mensajeError(
              error,
              'No se pudo modificar la contraseña.'
            );
          }
        });
    }
  }
  
  abrirCarnet(persona: any): void {
    this.authService
      .buscarPersonaPorCodigo(persona.codper)
      .subscribe({
        next: (respuesta: any) => {
          this.personaCarnet = respuesta;
          this.mostrarCarnet = true;
        },
        error: (error: any) => {
          console.error('Error al cargar carnet', error);
          this.mensajeError(
            error,
            'No se pudo cargar el carnet.'
          );
        }
      });
  }
  cerrarCarnet(): void {
    this.mostrarCarnet = false;
    this.personaCarnet = null;
  }
  private escaparHtml(valor: any): string {
    return String(valor ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  imprimirCarnet(): void {
    if (!this.personaCarnet) {
      return;
    }
    const persona = this.personaCarnet;
    const nombre = this.escaparHtml(
      this.nombreCompleto(persona)
    );
    const ci = this.escaparHtml(persona.ci ?? '');
    const genero = this.escaparHtml(
      this.nombreGenero(persona.genero)
    );
    const tipo = this.escaparHtml(
      this.nombreTipo(persona.tipoper)
    );
    const codigo = this.escaparHtml(persona.codper);
    const foto = this.obtenerFoto(persona);
    const fotoHtml = foto
      ? `<img src="${this.escaparHtml(foto)}" alt="Fotografía">`
      : `<div class="sin-foto">👤</div>`;
    const ventana = window.open(
      '',
      '_blank',
      'width=600,height=700'
    );
    if (!ventana) {
      this.mostrarAviso(
        'Impresión bloqueada',
        'El navegador bloqueó la ventana de impresión.',
        'advertencia'
      );
      return;
    }
    ventana.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <title>Carnet - ${nombre}</title>
        <style>
          * {
            box-sizing: border-box;
          }
          body {
            margin: 0;
            padding: 30px;
            font-family: Arial, sans-serif;
            background: white;
            color: #111;
          }
          .carnet {
            width: 86mm;
            min-height: 54mm;
            border: 1px solid #222;
            border-radius: 4mm;
            padding: 5mm;
            margin: 0 auto;
            background: white;
          }
          .titulo {
            text-align: center;
            font-size: 14px;
            font-weight: bold;
            margin-bottom: 4mm;
          }
          .contenido {
            display: flex;
            gap: 5mm;
            align-items: center;
          }
          .foto {
            width: 25mm;
            height: 32mm;
            border: 1px solid #999;
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .foto img {
            width: 100%;
            height: 100%;
            object-fit: cover;
          }
          .sin-foto {
            font-size: 34px;
          }
          .datos {
            flex: 1;
            font-size: 10px;
            line-height: 1.5;
          }
          .nombre {
            font-size: 12px;
            font-weight: bold;
            margin-bottom: 2mm;
          }
          .dato {
            margin-bottom: 1mm;
          }
          @page {
            size: auto;
            margin: 10mm;
          }
          @media print {
            body {
              padding: 0;
            }
            .carnet {
              margin: 0;
            }
          }
        </style>
      </head>
      <body>
        <div class="carnet">
          <div class="titulo">
            SISTEMA BIBLIOTECARIO
          </div>
          <div class="contenido">
            <div class="foto">
              ${fotoHtml}
            </div>
            <div class="datos">
              <div class="nombre">
                ${nombre}
              </div>
              <div class="dato">
                <strong>Código:</strong> ${codigo}
              </div>
              <div class="dato">
                <strong>CI:</strong> ${ci}
              </div>
              <div class="dato">
                <strong>Género:</strong> ${genero}
              </div>
              <div class="dato">
                <strong>Tipo:</strong> ${tipo}
              </div>
            </div>
          </div>
        </div>
        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);
    ventana.document.close();
  }
  
  nombreCompleto(persona: any): string {
    if (!persona) {
      return '';
    }
    let nombre = persona.nombre || '';
    if (persona.ap) {
      nombre += ' ' + persona.ap;
    }
    if (persona.am) {
      nombre += ' ' + persona.am;
    }
    return nombre.trim();
  }
  nombreTipo(tipoper: string): string {
    if (tipoper === 'A') {
      return 'Administrativo';
    }
    if (tipoper === 'P') {
      return 'Público';
    }
    return tipoper || '';
  }
  nombreGenero(genero: string): string {
    if (genero === 'M') {
      return 'Masculino';
    }
    if (genero === 'F') {
      return 'Femenino';
    }
    return genero || '';
  }
  trackByIndice(indice: number): number {
    return indice;
  }
}
