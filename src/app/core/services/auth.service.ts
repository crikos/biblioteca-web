import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private url = `${environment.apiUrl}/api/auth/login`;
  private urlUsuarios = `${environment.apiUrl}/api/usuarios`;
  private urlSistema = `${environment.apiUrl}/api/sistema`;

  private urlRoles = `${environment.apiUrl}/api/roles`;
  private urlMenus = `${environment.apiUrl}/api/menus`;
  private urlProcesos = `${environment.apiUrl}/api/procesos`;

  private urlPersonas = `${environment.apiUrl}/api/personas`;

  constructor(private http: HttpClient) {
  }

  login(login: string, password: string): Observable<any> {

    const datos = {
      login: login,
      password: password
    };

    return this.http.post(this.url, datos);
  }

  cerrarSesiones(): Observable<void> {
    return this.http.post<void>(environment.apiUrl + '/api/auth/logout', {});
  }

  buscarUsuario(login: string): Observable<any> {
    return this.http.get(`${this.urlUsuarios}/${login}`);
  }

  obtenerFecha(): Observable<any> {
    return this.http.get(`${this.urlSistema}/fecha-hora`);
  }

  obtenerRoles(login: string): Observable<any> {
    return this.http.get(`${this.urlRoles}/usuario/${login}`);
  }

  obtenerMenus(codr: number): Observable<any> {
    return this.http.get(`${this.urlMenus}/rol/${codr}`);
  }

  obtenerProcesos(codm: number): Observable<any> {
    return this.http.get(`${this.urlProcesos}/menu/${codm}`);
  }

 
buscarPersonas(
  texto: string,
  tipoper: string,
  estado: string,
  pagina: number
): Observable<any> {

  const params: any = {
    pagina: pagina,
    tamano: 15
  };

  if (texto && texto.trim() !== '') {
    params.texto = texto.trim();
  }

  if (tipoper && tipoper !== '') {
    params.tipoper = tipoper;
  }

  if (estado !== '') {
    params.estado = estado;
  }

  return this.http.get(
    `${this.urlPersonas}/buscar`,
    { params: params }
  );
}


  buscarPersonaPorCodigo(codper: number): Observable<any> {
    return this.http.get(`${this.urlPersonas}/${codper}`);
  }

  listarPersonas(): Observable<any[]> {
    return this.http.get<any[]>(this.urlPersonas);
  }

  guardarPersona(datos: any): Observable<any> {
    return this.http.post(this.urlPersonas, datos);
  }

  modificarPersona(codper: number, datos: any): Observable<any> {

    return this.http.put(
      `${this.urlPersonas}/${codper}`,
      datos
    );
  }

  cambiarEstadoPersona(
    codper: number,
    estado: number
  ): Observable<any> {

    return this.http.put(
      `${this.urlPersonas}/${codper}/estado/${estado}`,
      {}
    );
  }

  cambiarFoto(
    codper: number,
    archivo: File
  ): Observable<any> {

    const formData = new FormData();

    formData.append('archivo', archivo);

    return this.http.post(
      `${this.urlPersonas}/${codper}/foto`,
      formData,
      {
        responseType: 'text'
      }
    );
  }

  buscarUsuarioPorPersona(codper: number): Observable<any> {

    return this.http.get(
      `${this.urlUsuarios}/persona/${codper}`
    );
  }

  asignarAcceso(
    codper: number,
    datos: any
  ): Observable<any> {

    return this.http.post(
      `${this.urlUsuarios}/${codper}/acceso`,
      datos,
      {
        responseType: 'text'
      }
    );
  }

  cambiarPassword(
    codper: number,
    datos: any
  ): Observable<any> {

    return this.http.put(
      `${this.urlUsuarios}/${codper}/password`,
      datos,
      {
        responseType: 'text'
      }
    );
  }

  obtenerUrlFoto(foto: string | null): string {

    if (foto == null || foto.trim() === '') {
      return '';
    }

    return `${environment.apiUrl}/fotos/${foto}`;
  }
}
