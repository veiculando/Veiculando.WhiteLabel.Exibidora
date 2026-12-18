import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { FormatosComponent } from './formatos.component';

/** VEI-RD-35b: tela só leitura de tipos de suporte e formatos em uso. */
describe('FormatosComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withXhr()), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const tipos = [
    { id: 1, nome: 'Outdoor', codigo: 'OUT', icone: null, ordem: 1, pecas: 3, formatos: 2 },
    { id: 2, nome: 'Painel LED', codigo: 'LED', icone: null, ordem: 2, pecas: 1, formatos: 1 },
  ];
  const formatosOutdoor = [
    { id: 10, nome: '9 x 3 m', dimensao: '9 x 3 m', midiaTipo: 'Fisica', largura: 9, altura: 3, resolucao: '--', duracao: 0, extensoesAceitas: ['pdf', 'jpg'], pecas: 2 },
    { id: 11, nome: 'LED', dimensao: '4 x 3 m', midiaTipo: 'Digital', largura: 4, altura: 3, resolucao: '1920 x 1080', duracao: 10, extensoesAceitas: ['mp4'], pecas: 1 },
  ];

  function montar() {
    const fixture = TestBed.createComponent(FormatosComponent);
    fixture.detectChanges();
    http.expectOne(`${environment.bffUrl}/tipos-suporte`).flush(tipos);
    fixture.detectChanges();
    http.expectOne(`${environment.bffUrl}/formatos?tipoSuporteId=1`).flush(formatosOutdoor);
    fixture.detectChanges();
    return fixture;
  }

  it('lista os tipos e mostra os formatos do primeiro, sem controles de edição', () => {
    const el = montar().nativeElement as HTMLElement;
    expect(el.querySelectorAll('.formatos-tipo').length).toBe(2);
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.textContent).toContain('em uso pelas peças');
    expect(el.textContent).toContain('1920 x 1080');
    // Nada de criar, editar, inativar ou catálogo: os controles nem existem no DOM.
    const textoBotoes = Array.from(el.querySelectorAll('button')).map((b) => b.textContent ?? '').join(' ');
    expect(textoBotoes).not.toMatch(/adicionar|novo|editar|inativar|catálogo|excluir/i);
  });

  it('filtra por tipo de mídia e por busca', () => {
    const fixture = montar();
    const c = fixture.componentInstance;
    c.midia.set('Digital');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr').length).toBe(1);
    c.midia.set('todas');
    c.busca.set('9 x 3');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr').length).toBe(1);
  });

  it('troca de tipo busca os formatos daquele tipo', () => {
    const fixture = montar();
    (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.formatos-tipo')[1].click();
    http.expectOne(`${environment.bffUrl}/formatos?tipoSuporteId=2`).flush([]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="sem-formatos"]')).not.toBeNull();
  });

  it('mostra estado vazio quando a afiliada não tem peças', () => {
    const fixture = TestBed.createComponent(FormatosComponent);
    fixture.detectChanges();
    http.expectOne(`${environment.bffUrl}/tipos-suporte`).flush([]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="vazio"]')).not.toBeNull();
  });
});
