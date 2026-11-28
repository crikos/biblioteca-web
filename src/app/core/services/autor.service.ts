
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environment/environment';


export interface Autor {
  coda: number;
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string | null;
  estado: number;
}


export interface DatosAutor {
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string | null;
}


export interface PaginaAutores {
  content: Autor[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AutorService {

  private url = `${environment.apiUrl}/api/autores`;

  constructor(
    private http: HttpClient
  ) {}

  
  listar(): Observable<Autor[]> {

    return this.http.get<Autor[]>(
      this.url
    );
  }

  
  buscar(
    texto: string,
    estado: number | null,
    pagina: number
  ): Observable<PaginaAutores> {

    let params = new HttpParams()
      .set('texto', texto)
      .set('pagina', pagina.toString());

    if (estado !== null) {
      params = params.set(
        'estado',
        estado.toString()
      );
    }

    return this.http.get<PaginaAutores>(
      `${this.url}/buscar`,
      { params }
    );
  }

  
  obtener(coda: number): Observable<Autor> {

    return this.http.get<Autor>(
      `${this.url}/${coda}`
    );
  }

  // ojo, la busqueda de duplicados incluye los autores dados de baja
  buscarCoincidencias(datos: DatosAutor, excluirCoda: number | null = null): Observable<Autor[]> {

    let params = new HttpParams()
      .set('nombre', datos.nombre)
      .set('ap', datos.ap ?? '')
      .set('am', datos.am ?? '');

    if (excluirCoda !== null) {
      params = params.set('excluirCoda', excluirCoda);
    }

    return this.http.get<Autor[]>(`${this.url}/coincidencias`, { params });
  }

  
  registrar(datos: DatosAutor, confirmarHomonimo = false): Observable<Autor> {

    return this.http.post<Autor>(
      this.url,
      datos,
      { params: new HttpParams().set('confirmarHomonimo', confirmarHomonimo) }
    );
  }

  
  modificar(
    coda: number,
    datos: DatosAutor,
    confirmarHomonimo = false
  ): Observable<Autor> {

    return this.http.put<Autor>(
      `${this.url}/${coda}`,
      datos,
      { params: new HttpParams().set('confirmarHomonimo', confirmarHomonimo) }
    );
  }

  
  darDeBaja(
    coda: number
  ): Observable<{ mensaje: string }> {

    return this.http.put<{ mensaje: string }>(
      `${this.url}/${coda}/baja`,
      {}
    );
  }

  
  habilitar(
    coda: number
  ): Observable<{ mensaje: string }> {

    return this.http.put<{ mensaje: string }>(
      `${this.url}/${coda}/habilitar`,
      {}
    );
  }
}
