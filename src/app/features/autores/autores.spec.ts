import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';

import { Autor, AutorService, PaginaAutores } from '../../core/services/autor.service';
import { Autores } from './autores';

describe('Autores: campos obligatorios', () => {
  let component: Autores;
  let fixture: ComponentFixture<Autores>;
  let autorService: jasmine.SpyObj<AutorService>;

  const paginaVacia: PaginaAutores = {
    content: [],
    totalElements: 0,
    totalPages: 0,
    number: 0,
    size: 10,
    first: true,
    last: true,
    empty: true
  };

  const autor: Autor = {
    coda: 1,
    nombre: 'Luciana',
    ap: 'Paz',
    am: null,
    genero: 'F',
    estado: 1
  };

  beforeEach(async () => {
    autorService = jasmine.createSpyObj<AutorService>(
      'AutorService', ['buscar', 'buscarCoincidencias', 'registrar', 'modificar', 'habilitar']
    );
    autorService.buscar.and.returnValue(of(paginaVacia));
    autorService.buscarCoincidencias.and.returnValue(of([]));
    autorService.registrar.and.returnValue(of(autor));
    autorService.modificar.and.returnValue(of(autor));

    await TestBed.configureTestingModule({
      imports: [Autores],
      providers: [{ provide: AutorService, useValue: autorService }]
    }).compileComponents();

    fixture = TestBed.createComponent(Autores);
    component = fixture.componentInstance;
    fixture.detectChanges();
    component.nuevoAutor();
    fixture.detectChanges();
    await fixture.whenStable();
  });

  function comprobarQueNoSeGuardo(): void {
    expect(autorService.registrar).not.toHaveBeenCalled();
    expect(autorService.modificar).not.toHaveBeenCalled();
    expect(component.mostrarConfirmacionGuardado).toBeFalse();
  }

  async function enviarFormulario(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    const formulario: HTMLFormElement = fixture.nativeElement.querySelector('form');
    formulario.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('muestra los avisos de apellido y género al enviar solo el nombre Luciana', async () => {
    const nombre: HTMLInputElement = fixture.nativeElement.querySelector('#nombreAutor');
    nombre.value = 'Luciana';
    nombre.dispatchEvent(new Event('input', { bubbles: true }));

    await enviarFormulario();

    const aviso: HTMLElement = fixture.nativeElement.querySelector('form [role="alert"]');
    expect(component.formulario.nombre).toBe('Luciana');
    expect(aviso).not.toBeNull();
    expect(aviso.textContent).toContain('Ingrese al menos un apellido del autor.');
    expect(aviso.textContent).toContain('Seleccione el género del autor.');
    comprobarQueNoSeGuardo();
  });

  it('requiere seleccionar género aunque se haya ingresado un apellido', async () => {
    component.formulario = { nombre: 'Luciana', ap: 'Paz', am: '', genero: '' };

    await enviarFormulario();

    expect(component.error).toBe('Seleccione el género del autor.');
    comprobarQueNoSeGuardo();
  });

  it('requiere un apellido aunque se haya seleccionado género', async () => {
    component.formulario = { nombre: 'Luciana', ap: '', am: '', genero: 'F' };

    await enviarFormulario();

    expect(component.error).toBe('Ingrese al menos un apellido del autor.');
    comprobarQueNoSeGuardo();
  });

  it('rechaza apellidos y género que contienen solo espacios', async () => {
    component.formulario = { nombre: 'Luciana', ap: '   ', am: '\t ', genero: ' ' };

    await enviarFormulario();

    expect(component.error).toContain('Ingrese al menos un apellido del autor.');
    expect(component.error).toContain('Seleccione el género del autor.');
    comprobarQueNoSeGuardo();
  });

  for (const caso of [
    { apellido: 'paterno', ap: ' Paz ', am: '', genero: 'F' },
    { apellido: 'materno', ap: '', am: ' Rojas ', genero: 'M' }
  ]) {
    it(`permite el apellido ${caso.apellido} y envía los datos solo al aceptar`, async () => {
      component.formulario = {
        nombre: ' Luciana ', ap: caso.ap, am: caso.am, genero: caso.genero
      };

      await enviarFormulario();

      expect(component.error).toBe('');
      expect(component.mostrarConfirmacionGuardado).toBeTrue();
      expect(autorService.registrar).not.toHaveBeenCalled();
      expect(autorService.modificar).not.toHaveBeenCalled();

      const aceptar: HTMLButtonElement = fixture.nativeElement.querySelector(
        '.modal-confirmacion .btn-confirmar'
      );
      aceptar.click();
      fixture.detectChanges();

      expect(autorService.registrar).toHaveBeenCalledOnceWith({
        nombre: 'Luciana',
        ap: caso.ap.trim() || null,
        am: caso.am.trim() || null,
        genero: caso.genero
      }, false);
      expect(autorService.modificar).not.toHaveBeenCalled();
    });
  }

  it('impide modificar un autor existente que no tiene apellido ni género', async () => {
    component.editarAutor({ ...autor, ap: null, am: null, genero: null });

    await enviarFormulario();

    expect(component.editando).toBeTrue();
    expect(component.error).toContain('Ingrese al menos un apellido del autor.');
    expect(component.error).toContain('Seleccione el género del autor.');
    comprobarQueNoSeGuardo();
  });

  it('vuelve a validar antes de enviar si los datos cambian durante la confirmación', async () => {
    component.formulario = { nombre: 'Luciana', ap: 'Paz', am: '', genero: 'F' };
    await enviarFormulario();
    expect(component.mostrarConfirmacionGuardado).toBeTrue();

    component.formulario.ap = ' ';
    component.formulario.genero = '';
    const aceptar: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.modal-confirmacion .btn-confirmar'
    );
    aceptar.click();
    fixture.detectChanges();

    expect(component.error).toContain('Ingrese al menos un apellido del autor.');
    expect(component.error).toContain('Seleccione el género del autor.');
    expect(component.guardando).toBeFalse();
    comprobarQueNoSeGuardo();
  });

  it('muestra las coincidencias del servidor y exige confirmar que es otra persona', async () => {
    autorService.buscarCoincidencias.and.returnValue(of([autor]));
    component.formulario = { nombre: 'Luciana', ap: '', am: 'Paz', genero: 'F' };

    await enviarFormulario();

    const aviso: HTMLElement = fixture.nativeElement.querySelector('.aviso-coincidencias');
    const aceptar: HTMLButtonElement = fixture.nativeElement.querySelector('.modal-confirmacion .btn-confirmar');
    expect(aviso.textContent).toContain('Posible autor duplicado');
    expect(aviso.textContent).toContain('Paterno: Paz');
    expect(aviso.textContent).toContain('Materno: Sin registrar');
    expect(aceptar.disabled).toBeTrue();

    component.confirmarGuardado();
    expect(autorService.registrar).not.toHaveBeenCalled();

    const confirmar: HTMLInputElement = aviso.querySelector('input[type="checkbox"]')!;
    confirmar.click();
    fixture.detectChanges();
    expect(aceptar.disabled).toBeFalse();
    aceptar.click();

    expect(autorService.registrar).toHaveBeenCalledOnceWith({
      nombre: 'Luciana', ap: null, am: 'Paz', genero: 'F'
    }, true);
  });

  it('excluye el código del propio autor al modificar y conserva la confirmación normal', async () => {
    component.editarAutor(autor);
    await enviarFormulario();

    expect(autorService.buscarCoincidencias).toHaveBeenCalledOnceWith({
      nombre: 'Luciana', ap: 'Paz', am: null, genero: 'F'
    }, autor.coda);
    component.confirmarGuardado();
    expect(autorService.modificar).toHaveBeenCalledOnceWith(autor.coda, {
      nombre: 'Luciana', ap: 'Paz', am: null, genero: 'F'
    }, false);
  });

  it('ofrece habilitar un autor dado de baja mediante la confirmación existente', async () => {
    const dadoDeBaja: Autor = { ...autor, estado: 0 };
    autorService.buscarCoincidencias.and.returnValue(of([dadoDeBaja]));
    component.formulario = { nombre: 'Luciana', ap: 'Paz', am: '', genero: 'F' };
    await enviarFormulario();

    const botones: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('.acciones-coincidencia button')
    );
    expect(fixture.nativeElement.querySelector('.lista-coincidencias').textContent).toContain('Dado de baja');
    botones.find(boton => boton.textContent?.includes('Habilitar existente'))!.click();

    expect(component.mostrarFormulario).toBeFalse();
    expect(component.mostrarConfirmacionGuardado).toBeFalse();
    expect(component.mostrarConfirmacion).toBeTrue();
    expect(component.accionPendiente).toBe('habilitar');
    expect(component.autorSeleccionado).toEqual(dadoDeBaja);
    expect(autorService.habilitar).not.toHaveBeenCalled();
    expect(autorService.registrar).not.toHaveBeenCalled();
  });

  it('permite revisar el detalle sin registrar ni perder los datos ingresados', async () => {
    autorService.buscarCoincidencias.and.returnValue(of([autor]));
    component.formulario = { nombre: 'Luciana', ap: '', am: 'Paz', genero: 'F' };
    await enviarFormulario();
    const ver: HTMLButtonElement = fixture.nativeElement.querySelector('.acciones-coincidencia button');
    ver.click();

    expect(component.mostrarDetalle).toBeTrue();
    expect(component.autorDetalle).toEqual(autor);
    expect(component.mostrarFormulario).toBeTrue();
    expect(component.formulario.am).toBe('Paz');
    comprobarQueNoSeGuardo();
  });

  it('impide guardar si falla la consulta de coincidencias', async () => {
    autorService.buscarCoincidencias.and.returnValue(throwError(() => ({ status: 500 })));
    component.formulario = { nombre: 'Luciana', ap: 'Paz', am: '', genero: 'F' };
    await enviarFormulario();

    expect(component.error).toContain('No se pudieron comprobar los posibles duplicados');
    expect(component.verificandoCoincidencias).toBeFalse();
    comprobarQueNoSeGuardo();
  });

  it('cancela la consulta al cerrar el formulario y descarta las respuestas tardías', () => {
    const respuesta = new Subject<Autor[]>();
    autorService.buscarCoincidencias.and.returnValue(respuesta);
    component.formulario = { nombre: 'Luciana', ap: 'Paz', am: '', genero: 'F' };
    component.guardarAutor();
    component.guardarAutor();
    expect(autorService.buscarCoincidencias).toHaveBeenCalledTimes(1);
    expect(component.verificandoCoincidencias).toBeTrue();

    component.cerrarFormulario();
    respuesta.next([autor]);
    expect(component.mostrarFormulario).toBeFalse();
    expect(component.coincidencias).toEqual([]);
    comprobarQueNoSeGuardo();
  });

  it('vuelve a pedir revisión si el servidor detecta un duplicado aparecido al guardar', async () => {
    autorService.buscarCoincidencias.and.returnValues(of([]), of([autor]));
    autorService.registrar.and.returnValue(throwError(() => ({ status: 409 })));
    component.formulario = { nombre: 'Luciana', ap: 'Paz', am: '', genero: 'F' };
    await enviarFormulario();
    component.confirmarGuardado();

    expect(autorService.buscarCoincidencias).toHaveBeenCalledTimes(2);
    expect(autorService.registrar).toHaveBeenCalledTimes(1);
    expect(component.mostrarConfirmacionGuardado).toBeTrue();
    expect(component.coincidencias).toEqual([autor]);
    expect(component.confirmarHomonimo).toBeFalse();
    expect(component.guardando).toBeFalse();
  });

  it('descarta la confirmación anterior si se cambian datos válidos', async () => {
    component.formulario = { nombre: 'Luciana', ap: 'Paz', am: '', genero: 'F' };
    await enviarFormulario();
    component.formulario.ap = 'Torrez';
    component.confirmarGuardado();

    expect(component.error).toContain('Los datos cambiaron');
    comprobarQueNoSeGuardo();
  });
});
