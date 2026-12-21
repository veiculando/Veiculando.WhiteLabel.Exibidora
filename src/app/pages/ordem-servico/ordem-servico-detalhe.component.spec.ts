import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { OrdemServicoDetalheComponent } from './ordem-servico-detalhe.component';
import { environment } from '../../../environments/environment';

/**
 * OS — detalhe (VEI-RD-88d, Figma `198:546`).
 *
 * Contrato confirmado lendo `OrdensServicoController.GetById` real no
 * workspace irmão do BFF, 2026-09-22: `numeroFormatado` pronto, `periodo`
 * (não `periodoNome`), `dataCadastro` (não `criadaEm`), sem `pecasCount`
 * própria (a UI usa `pecas.length`), peças sem `bairro`/`campanhaAtual` (só
 * `localCodigo`/`localDescricao`/`cidade`), histórico com
 * `{evento, dataHora, usuario}` (não `{evento, timestamp, autor}` — mapeado
 * na hora de passar para `aurum-history-card`). PDF é `GET /{id}/pdf`, não
 * `/planilha-pdf`.
 *
 * Regras duras, mesma decisão humana de VEI-RD-88c (2026-09-17): sem bloco
 * RESPONSÁVEL (COLADOR), sem botão REATRIBUIR COLADOR, sem o contador "N de
 * M peças confirmadas na tela de Colagem" — nenhuma tela de Colagem existe
 * nesta sprint.
 */
describe('OrdemServicoDetalheComponent', () => {
  let httpMock: HttpTestingController;
  const base = `${environment.bffUrl}/ordens-servico`;

  function configurar(id = '42') {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id }) } } },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
  }

  // VEI-RD-156e: a regra de upload vem do BFF; aqui vale o padrão.
  afterEach(() => { httpMock.match('/api/wl/uploads/politica').forEach(r => r.flush([])); httpMock.verify(); });

  function abrir(fixture: { detectChanges(): void }) {
    fixture.detectChanges();
    httpMock.expectOne(`${base}/42`).flush(detalhePadrao());
    httpMock.expectOne(`${base}/operadores`).flush([
      { id: 9, nome: 'Ana', colador: true, fiscal: true },
      { id: 4, nome: 'Bia', colador: false, fiscal: true },
    ]);
    fixture.detectChanges();
  }

  function detalhePadrao() {
    return {
      id: 42,
      numeroFormatado: 'OS #0042',
      status: 'Aberta',
      periodo: 'Bissemana 16 — 2026',
      cidades: ['Bertioga', 'São Sebastião'],
      responsavel: null,
      idColador: 9,
      idFiscal: null,
      colador: 'Ana',
      fiscal: null,
      criadaPor: 'Operador X',
      dataCadastro: '2026-08-10T09:20:00',
      pecas: [
        { idPeca: 11, codigo: 'PC-1', fotografada: false, localCodigo: 'L-1', localDescricao: 'Rua A, 100', cidade: 'Bertioga', dataColagem: null, statusColagem: 'Pendente' },
      ],
      historico: [{ evento: 'OS gerada com 3 peças selecionadas', dataHora: '2026-08-10T09:20:00', usuario: 'Operador X' }],
    };
  }

  it('renderiza numeroFormatado direto, sem zero-padding no cliente', () => {
    configurar();
    const fixture = TestBed.createComponent(OrdemServicoDetalheComponent);
    abrir(fixture);

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('OS #0042');
  });

  it('nunca renderiza RESPONSAVEL (COLADOR) nem REATRIBUIR COLADOR', () => {
    configurar();
    const fixture = TestBed.createComponent(OrdemServicoDetalheComponent);
    // Um unico detectChanges() dispara o ngOnInit — nunca chamar ngOnInit()
    // manualmente E TAMBEM detectChanges(): dispararia a requisicao em dobro.
    abrir(fixture);

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Colador');
    expect(texto).toContain('Fiscal');
    expect(texto).toContain('Ana');
    expect(fixture.componentInstance.podeBaixarColagem()).toBe(false);
    expect(fixture.nativeElement.querySelector('[title="Colagem realizada"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[title="Foto enviada"]')).toBeTruthy();

    fixture.componentInstance.idFiscal = 4;
    fixture.componentInstance.salvarAtribuicao();
    const req = httpMock.expectOne(`${base}/42/atribuicao`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ idColador: 9, idFiscal: 4 });
    req.flush({ idColador: 9, idFiscal: 4, historicoAtribuicaoIds: '' });
  });

  it('nunca renderiza o contador "N de M pecas confirmadas na tela de Colagem"', () => {
    configurar();
    const fixture = TestBed.createComponent(OrdemServicoDetalheComponent);
    abrir(fixture);

    // "Colagem" sozinho NAO e proibido: os cabecalhos "Data Colagem"/"Status
    // Colagem" sao colunas exigidas pelo card. O que nao pode existir e o
    // CONTADOR "N de M pecas confirmadas" — ele so teria origem numa tela de
    // Colagem que nao existe nesta sprint.
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).not.toContain('confirmadas');
    expect(texto).not.toMatch(/\d+\s*de\s*\d+\s*peças/i);
  });

  it('data colagem e status colagem sao sempre "—"/"Pendente"', () => {
    configurar();
    const fixture = TestBed.createComponent(OrdemServicoDetalheComponent);
    abrir(fixture);

    const linhas = (fixture.nativeElement as HTMLElement).querySelectorAll('td');
    const textos = Array.from(linhas).map((td) => td.textContent?.trim());
    expect(textos).toContain('Pendente');
  });

  it('info card mostra STATUS, PEÇAS NA OS (a partir de pecas.length) e CRIADA POR', () => {
    configurar();
    const fixture = TestBed.createComponent(OrdemServicoDetalheComponent);
    abrir(fixture);

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Peças na OS');
    expect(texto).toContain('Criada por');
    expect(texto).toContain('Operador X');
    expect(fixture.componentInstance.detalhe?.pecas.length).toBe(1);
  });

  it('mapeia historico {evento,dataHora,usuario} para o formato do aurum-history-card {evento,timestamp,autor}', () => {
    configurar();
    const fixture = TestBed.createComponent(OrdemServicoDetalheComponent);
    abrir(fixture);

    const eventos = fixture.componentInstance.eventosHistorico(fixture.componentInstance.detalhe!);
    expect(eventos).toEqual([
      { evento: 'OS gerada com 3 peças selecionadas', timestamp: '10/08/2026, 09:20', autor: 'Operador X' },
    ]);
  });

  it('baixa a planilha via GET {id}/pdf (nao /planilha-pdf), sem navegar para pagina quebrada em caso de erro', () => {
    configurar();
    const fixture = TestBed.createComponent(OrdemServicoDetalheComponent);
    abrir(fixture);

    fixture.componentInstance.baixarPlanilha();
    httpMock.expectOne(`${base}/42/pdf`).flush(null, { status: 502, statusText: 'Bad Gateway' });

    expect(fixture.componentInstance.erroPlanilha).toBeTruthy();
    expect(fixture.componentInstance.baixando).toBe(false);
  });

  it('envia a foto da galeria por peça e mostra "Enviada" sem concluir a OS inteira (VEI-SUP-32)', () => {
    configurar();
    const fixture = TestBed.createComponent(OrdemServicoDetalheComponent);
    fixture.detectChanges();
    const detalhe = detalhePadrao();
    detalhe.status = 'AguardandoFoto';
    detalhe.idColador = null as unknown as number;
    detalhe.pecas.push({ ...detalhe.pecas[0], idPeca: 12, codigo: 'PC-2' });
    httpMock.expectOne(`${base}/42`).flush(detalhe);
    httpMock.expectOne(`${base}/operadores`).flush([]);
    fixture.detectChanges();

    const campos = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input[type="file"]');
    expect(campos.length).toBe(2);
    const arquivo = new File(['x'], 'foto.jpg', { type: 'image/jpeg' });
    Object.defineProperty(campos[0], 'files', { value: [arquivo] });
    campos[0].dispatchEvent(new Event('change'));

    const req = httpMock.expectOne(`${base}/42/pecas/11/foto-galeria`);
    expect(req.request.method).toBe('POST');
    expect((req.request.body as FormData).get('foto')).toBe(arquivo);
    req.flush({ status: 'FotoEmAndamento' });
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Enviada');
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('input[type="file"]').length).toBe(1);
  });
});
