
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';

export interface UsuarioAsignacion {
  login: string;
  estado: number;
  nombre: string;
  ap: string;
  am: string;
}

@Injectable({
  providedIn: 'root'
})
export class AsignacionRolService {

  private url = `${environment.apiUrl}/api/asignacion-roles`;

  constructor(private http: HttpClient) {}

  listarUsuarios(): Observable<UsuarioAsignacion[]> {
    return this.http.get<UsuarioAsignacion[]>(
      `${this.url}/usuarios`
    );
  }

  listarAsignados(login: string): Observable<number[]> {
    return this.http.get<number[]>(
      `${this.url}/asignados/${encodeURIComponent(login)}`
    );
  }

  asignar(login: string, codr: number): Observable<boolean> {
    return this.http.post<boolean>(
      `${this.url}/asignar/${encodeURIComponent(login)}/${codr}`,
      {}
    );
  }

  quitar(login: string, codr: number): Observable<boolean> {
    return this.http.delete<boolean>(
      `${this.url}/asignar/${encodeURIComponent(login)}/${codr}`
    );
  }
}
