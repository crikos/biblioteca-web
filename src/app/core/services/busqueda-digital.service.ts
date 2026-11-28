
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';

export interface TextoDigital {
  codt: number;
  titulo: string;
  fechapub: string | null;
  docum: string;
  codtipo: number;
  area: string | null;
  editorial: string | null;
  tipo: string | null;
  autor: string | null;
}

export interface AreaDigital {
  coda: number;
  nombre: string;
}

export interface EditorialDigital {
  code: number;
  nombre: string;
}

export interface TipoDigital {
  codtipo: number;
  nombre: string;
}

export interface FiltrosDigitales {
  titulo: string;
  autor: string;
  area: number;
  editorial: number;
  tipo: number;
}

@Injectable({
  providedIn: 'root'
})
export class BusquedaDigitalService {

  private url = `${environment.apiUrl}/api/busqueda-digital`;
  private urlTextos = `${environment.apiUrl}/api/textos`;

  constructor(private http: HttpClient) {}

  buscar(filtros: FiltrosDigitales): Observable<TextoDigital[]> {
    let params = new HttpParams()
      .set('titulo', filtros.titulo)
      .set('autor', filtros.autor)
      .set('area', filtros.area)
      .set('editorial', filtros.editorial)
      .set('tipo', filtros.tipo);

    return this.http.get<TextoDigital[]>(
      this.url,
      { params }
    );
  }

  listarAreas(): Observable<AreaDigital[]> {
    return this.http.get<AreaDigital[]>(
      `${this.url}/areas`
    );
  }

  listarEditoriales(): Observable<EditorialDigital[]> {
    return this.http.get<EditorialDigital[]>(
      `${this.url}/editoriales`
    );
  }

  listarTipos(): Observable<TipoDigital[]> {
    return this.http.get<TipoDigital[]>(
      `${this.url}/tipos`
    );
  }

  obtenerPDF(nombre: string): Observable<Blob> {
    return this.http.get(
      `${this.urlTextos}/documento/${encodeURIComponent(nombre)}`,
      { responseType: 'blob' }
    );
  }
}
