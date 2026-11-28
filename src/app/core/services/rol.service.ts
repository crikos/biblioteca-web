
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';

export interface Rol {
  codr: number;
  nombre: string;
  estado: number;
}

@Injectable({
  providedIn: 'root'
})
export class RolService {

  private url = `${environment.apiUrl}/api/roles`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Rol[]> {
    return this.http.get<Rol[]>(this.url);
  }

  obtener(codr: number): Observable<Rol> {
    return this.http.get<Rol>(`${this.url}/${codr}`);
  }

  guardar(nombre: string): Observable<Rol> {
    return this.http.post<Rol>(this.url, { nombre });
  }

  modificar(codr: number, nombre: string): Observable<Rol> {
    return this.http.put<Rol>(
      `${this.url}/${codr}`,
      { nombre }
    );
  }

  darBaja(codr: number): Observable<boolean> {
    return this.http.put<boolean>(
      `${this.url}/${codr}/baja`,
      {}
    );
  }

  habilitar(codr: number): Observable<boolean> {
    return this.http.put<boolean>(
      `${this.url}/${codr}/habilitar`,
      {}
    );
  }
}
