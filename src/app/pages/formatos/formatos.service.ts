import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface TipoSuporteEmUso {
  id: number;
  nome: string;
  codigo: string | null;
  icone: string | null;
  ordem: number;
  pecas: number;
  formatos: number;
}

export interface FormatoEmUso {
  id: number;
  nome: string;
  dimensao: string;
  midiaTipo: 'Fisica' | 'Digital' | string;
  largura: number;
  altura: number;
  resolucao: string;
  duracao: number;
  extensoesAceitas: string[];
  pecas: number;
}

/** VEI-RD-35b: leitura dos tipos de suporte e formatos em uso (BFF, VEI-RD-35a). */
@Injectable({ providedIn: 'root' })
export class FormatosService {
  private readonly http = inject(HttpClient);

  tiposSuporte(): Observable<TipoSuporteEmUso[]> {
    return this.http.get<TipoSuporteEmUso[]>(`${environment.bffUrl}/tipos-suporte`);
  }

  formatos(tipoSuporteId: number): Observable<FormatoEmUso[]> {
    const params = new HttpParams().set('tipoSuporteId', tipoSuporteId);
    return this.http.get<FormatoEmUso[]>(`${environment.bffUrl}/formatos`, { params });
  }
}
