
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';

export interface Menu {
  codm: number;
  nombre: string;
  estado: number;
}

@Injectable({
  providedIn: 'root'
})
export class MenuGestionService {

  private url = `${environment.apiUrl}/api/menus`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Menu[]> {
    return this.http.get<Menu[]>(this.url);
  }

  guardar(nombre: string): Observable<Menu> {
    return this.http.post<Menu>(this.url, { nombre });
  }

  modificar(codm: number, nombre: string): Observable<Menu> {
    return this.http.put<Menu>(
      `${this.url}/${codm}`,
      { nombre }
    );
  }

  darBaja(codm: number): Observable<boolean> {
    return this.http.put<boolean>(
      `${this.url}/${codm}/baja`,
      {}
    );
  }

  habilitar(codm: number): Observable<boolean> {
    return this.http.put<boolean>(
      `${this.url}/${codm}/habilitar`,
      {}
    );
  }
}
