
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environment/environment';

export interface Editorial {
  code: number;
  nombre: string;
  estado: number;
}

export interface PaginaEditoriales {
  content: Editorial[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

@Injectable({
  providedIn: 'root'
})
export class EditorialService {

  private url = `${environment.apiUrl}/api/editoriales`;

  constructor(private http: HttpClient) {}

  
  listar(): Observable<Editorial[]> {
    return this.http.get<Editorial[]>(this.url);
  }

  
  buscar(
    nombre: string = '',
    estado: number | null = null,
    pagina: number = 0
  ): Observable<PaginaEditoriales> {

    let params = new HttpParams()
      .set('nombre', nombre)
      .set('pagina', pagina.toString());

    if (estado !== null) {
      params = params.set('estado', estado.toString());
    }

    return this.http.get<PaginaEditoriales>(
      `${this.url}/buscar`,
      { params }
    );
  }

  
  obtener(code: number): Observable<Editorial> {
    return this.http.get<Editorial>(
      `${this.url}/${code}`
    );
  }

  
  registrar(editorial: Pick<Editorial, 'nombre'>): Observable<Editorial> {
    return this.http.post<Editorial>(
      this.url,
      editorial
    );
  }

  
  modificar(
    code: number,
    editorial: Editorial
  ): Observable<Editorial> {

    return this.http.put<Editorial>(
      `${this.url}/${code}`,
      editorial
    );
  }

  
  darDeBaja(code: number): Observable<void> {
    return this.http.put<void>(
      `${this.url}/${code}/baja`,
      {}
    );
  }

  
  habilitar(code: number): Observable<void> {
    return this.http.put<void>(
      `${this.url}/${code}/habilitar`,
      {}
    );
  }
}
