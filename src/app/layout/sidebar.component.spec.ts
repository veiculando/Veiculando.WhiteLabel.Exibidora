import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, Routes, provideRouter } from '@angular/router';
import { PermissionService } from '../core/auth/permission.service';
import { BrandingService } from '../core/branding/branding.service';
import { SidebarComponent } from './sidebar.component';

/**
 * VEI-RD-76, passo 6: reorganização do menu conforme PRD §4 (Shell.tsx:16-54).
 * A sprint 10 entrega rotas para Locais, Valores de Peças, Programação,
 * Checking, Check out, Ordem de Serviço, Pedidos de Reserva, Pedidos de
 * Inserção, Relatórios e Usuários, mais Agências, Análise KYC, Campanhas,
 * Prospecção e Cadastro e acesso. O que ainda não tem rota — Anunciantes e
 * Tipos de Suporte — continua proibido de aparecer, nem como link morto.
 */
describe('SidebarComponent', () => {
  let fixture: ComponentFixture<SidebarComponent>;

  beforeEach(() => {
    try {
      localStorage.removeItem('wl-sidebar-colapsado');
    } catch {
      // sem storage no ambiente de teste
    }
  });

  function configurar(
    permissoes: string[],
    branding: Record<string, unknown> = { nomeExibicao: 'Outdoor Premium' },
    rotas: Routes = []
  ): void {
    TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [
        provideRouter(rotas),
        {
          provide: PermissionService,
          useValue: { has: (perm: string) => permissoes.includes(perm), getAfiliadaId: () => '4821' },
        },
        { provide: BrandingService, useValue: { branding: signal(branding) } },
      ],
    });
    fixture = TestBed.createComponent(SidebarComponent);
  }

  function textoGrupos(): string[] {
    return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.section-title')).map(
      (el) => el.textContent?.trim() ?? ''
    );
  }

  it('com todas as permissoes, segue a ordem de grupos do PRD secao 4, sem "Geral"', () => {
    configurar(['PecaGerenciar', 'CheckingGerenciar', 'ProgramacaoVisualizar', 'PedidoReservaGerenciar', 'PedidoInsercaoGerenciar', 'UsuarioAfiliadaGerenciar']);
    fixture.detectChanges();

    expect(textoGrupos()).toEqual(['Inventário', 'Comercial', 'Operacional', 'Configurações']);
  });

  it('Check out e Ordem de Servico aparecem no grupo Operacional, cada um com sua permissao', () => {
    configurar(['CheckingGerenciar', 'PecaGerenciar']);
    fixture.detectChanges();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Check out');
    expect(texto).toContain('Ordem de serviço');
  });

  it('Ordem de Servico exige PecaGerenciar (mesma policy do OrdensServicoController real) e some sem ela', () => {
    configurar(['CheckingGerenciar']);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Ordem de serviço');
  });

  it('Check out some sem a permissao CheckingGerenciar', () => {
    configurar([]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Check out');
  });

  it.each([true, false])('Suporte acompanha SuporteGerenciar (%s)', async (permitido) => {
    configurar(permitido ? ['SuporteGerenciar'] : []);
    fixture.detectChanges();
    await fixture.whenStable();
    const suporte = (fixture.nativeElement as HTMLElement).querySelector('a[href="/suporte"]');
    expect(suporte?.textContent?.trim() ?? null).toBe(permitido ? 'Suporte' : null);
  });

  it('Dashboard aparece fora de qualquer grupo, sempre visivel', () => {
    configurar([]);
    fixture.detectChanges();
    const dashboard = (fixture.nativeElement as HTMLElement).querySelector('a[href="/dashboard"]');
    expect(dashboard?.textContent?.trim()).toBe('Dashboard');
    expect(dashboard?.closest('.nav-section')).toBeNull();
  });

  // Tipos de Suporte ganhou rota em VEI-RD-35b (/formatos).
  it('item sem rota nunca aparece (Anunciantes)', () => {
    configurar(['PecaGerenciar', 'CheckingGerenciar', 'ProgramacaoVisualizar', 'PedidoReservaGerenciar', 'PedidoInsercaoGerenciar', 'UsuarioAfiliadaGerenciar']);
    fixture.detectChanges();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    for (const rotuloSemRota of [
      'Anunciantes',
    ]) {
      expect(texto).not.toContain(rotuloSemRota);
    }
  });

  it('Valores de peças aparece em Inventário quando PecaGerenciar é concedida (VEI-RD-54)', () => {
    configurar(['PecaGerenciar']);
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('a[href="/pecas/valores"]');
    expect(link?.textContent?.trim()).toBe('Valores de peças');
  });

  // Os dois lados, em testes separados: acender o item com a permissao certa E
  // apaga-lo sem ela. So o lado "some" passaria com o item nunca renderizando.
  // Separados porque configurar() reconfigura o TestBed, o que nao pode acontecer
  // depois de um fixture ja criado no mesmo teste.
  const ITENS_DO_PLANO_3 = ['Agências', 'Cadastros do App', 'Campanhas', 'Prospecção'];

  it('os itens do plano 3 aparecem quando a permissao existe', () => {
    configurar(['ClienteGerenciar', 'PedidoCriar']);
    fixture.detectChanges();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    for (const rotulo of ITENS_DO_PLANO_3) {
      expect(texto).toContain(rotulo);
    }
  });

  it('os itens do plano 3 somem quando a permissao falta', () => {
    configurar([]);
    fixture.detectChanges();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    for (const rotulo of ITENS_DO_PLANO_3) {
      expect(texto).not.toContain(rotulo);
    }
  });

  it('grupo sem nenhum item habilitado (Financeiro) nao renderiza nem o titulo', () => {
    configurar(['PecaGerenciar', 'CheckingGerenciar', 'ProgramacaoVisualizar', 'PedidoReservaGerenciar', 'PedidoInsercaoGerenciar', 'UsuarioAfiliadaGerenciar']);
    fixture.detectChanges();
    expect(textoGrupos()).not.toContain('Financeiro');
  });

  it('Relatórios aparece em Financeiro quando FinanceiroVisualizar é concedida (VEI-RD-92)', () => {
    configurar(['FinanceiroVisualizar']);
    fixture.detectChanges();
    expect(textoGrupos()).toContain('Financeiro');
    const link = (fixture.nativeElement as HTMLElement).querySelector('a[href="/relatorios"]');
    expect(link?.textContent?.trim()).toBe('Relatórios');
  });

  it('item que depende de permissao some quando ela falta, e o grupo some se ficar vazio', () => {
    configurar([]);
    fixture.detectChanges();
    // Sem nenhuma permissao, Inventario (so tem Locais, que exige PecaGerenciar) some inteiro.
    expect(textoGrupos()).not.toContain('Inventário');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Locais');
  });

  // VEI-RD-93: os dois itens abaixo guardam permissao, e cada guarda e exercitada
  // dos DOIS lados, em testes separados. O helper `configurar` chama
  // TestBed.configureTestingModule, que nao pode rodar duas vezes no mesmo `it`
  // depois de o componente existir — um estado por teste, um detectChanges por teste.
  it('Programação aparece com ProgramacaoVisualizar concedida', () => {
    configurar(['ProgramacaoVisualizar']);
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('a[href="/programacao"]');
    expect(link?.textContent?.trim()).toBe('Programação');
  });

  it('Programação some sem ProgramacaoVisualizar', () => {
    // O teste anterior afirmava o contrario — que Programação nao exigia
    // permissao nenhuma. Era a regressao escrita como contrato.
    configurar([]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('a[href="/programacao"]')).toBeNull();
  });

  it('Checking saiu do menu (Figma Aurum), mesmo com CheckingGerenciar; a rota continua no app', () => {
    configurar(['CheckingGerenciar']);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('a[href="/checking"]')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelector('a[href="/checkout"]')).not.toBeNull();
  });

  it('nenhum item renderizado aponta para uma rota que nao existe no app', () => {
    configurar(['PecaGerenciar', 'CheckingGerenciar', 'ProgramacaoVisualizar', 'PedidoReservaGerenciar', 'PedidoInsercaoGerenciar', 'UsuarioAfiliadaGerenciar']);
    fixture.detectChanges();
    const rotasConhecidas = [
      '/dashboard', '/locais', '/programacao', '/checking', '/pedidos-reserva',
      '/pedidos-insercao', '/usuarios', '/usuarios-operadores',
      // Entregues pelo plano 3.
      '/agencias', '/kyc/app', '/prospeccao', '/campanhas', '/configuracoes/cadastro-acesso',
      // Entregues pelo plano 5.
      '/pecas/valores', '/formatos', '/relatorios',
      // Entregues pelo plano 4.
      '/checkout', '/ordens-servico',
    ];
    const links = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a[href]'));
    for (const link of links) {
      expect(rotasConhecidas).toContain(link.getAttribute('href'));
    }
  });

  it('VEI-SUP-30: Análises KYC (tela antiga) não aparece no menu', () => {
    configurar(['ClienteGerenciar']);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).not.toContain('Análises KYC');
    expect(el.querySelector('a[href="/kyc"]')).toBeNull();
  });

  it('Agências e Cadastros do App ficam no grupo Cadastros (Figma 421:28546)', () => {
    configurar(['ClienteGerenciar']);
    fixture.detectChanges();
    expect(textoGrupos()).toEqual(['Cadastros', 'Comercial']);
    const secao = (fixture.nativeElement as HTMLElement).querySelector('a[href="/kyc/app"]')?.closest('.nav-section');
    expect(secao?.querySelector('.section-title')?.textContent?.trim()).toBe('Cadastros');
  });

  // TP-4 (VEI-RD-14): o grupo Marketing exige as DUAS condições — a permissão
  // ConteudoGerenciar e o módulo CMS ligado no branding. Cada lado em teste próprio.
  const TODAS_ATUAIS = ['PecaGerenciar', 'ClienteGerenciar', 'PedidoCriar', 'PedidoReservaGerenciar', 'PedidoInsercaoGerenciar', 'ProgramacaoVisualizar', 'CheckingGerenciar', 'FinanceiroVisualizar', 'UsuarioAfiliadaGerenciar'];

  it('Marketing aparece entre Comercial e Operacional com ConteudoGerenciar e cmsHabilitado true', () => {
    configurar([...TODAS_ATUAIS, 'ConteudoGerenciar'], { nomeExibicao: 'Outdoor Premium', cmsHabilitado: true });
    fixture.detectChanges();

    expect(textoGrupos()).toEqual(['Inventário', 'Cadastros', 'Comercial', 'Marketing', 'Operacional', 'Financeiro', 'Configurações']);
    const secao = (fixture.nativeElement as HTMLElement).querySelector('a[href="/marketing/banners"]')?.closest('.nav-section');
    const itens = Array.from(secao?.querySelectorAll('a.nav-item') ?? []).map((a) => [a.textContent?.trim(), a.getAttribute('href')]);
    expect(itens).toEqual([
      ['Banners', '/marketing/banners'],
      ['Marcas Parceiras', '/marketing/marcas'],
      ['Depoimentos', '/marketing/depoimentos'],
    ]);
  });

  it('os itens dos demais grupos nao mudam quando Marketing acende', () => {
    configurar([...TODAS_ATUAIS, 'ConteudoGerenciar'], { nomeExibicao: 'Outdoor Premium', cmsHabilitado: true });
    fixture.detectChanges();
    const hrefs = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a[href]'))
      .map((a) => a.getAttribute('href'))
      .filter((h) => !h?.startsWith('/marketing'));
    expect(hrefs).toEqual([
      '/dashboard', '/locais', '/pecas/valores', '/formatos', '/agencias', '/kyc/app', '/prospeccao', '/campanhas',
      '/pedidos-reserva', '/pedidos-insercao', '/programacao', '/checkout', '/ordens-servico', '/relatorios',
      '/configuracoes/cadastro-acesso', '/usuarios', '/usuarios-operadores',
    ]);
  });

  it.each([
    ['cmsHabilitado false', { nomeExibicao: 'Outdoor Premium', cmsHabilitado: false }],
    ['cmsHabilitado ausente', { nomeExibicao: 'Outdoor Premium' }],
  ])('Marketing some com ConteudoGerenciar mas %s', (_, branding) => {
    configurar(['ConteudoGerenciar'], branding);
    fixture.detectChanges();
    expect(textoGrupos()).not.toContain('Marketing');
    expect((fixture.nativeElement as HTMLElement).querySelector('a[href^="/marketing"]')).toBeNull();
  });

  it('Marketing some sem ConteudoGerenciar, mesmo com o CMS ligado', () => {
    configurar(TODAS_ATUAIS, { nomeExibicao: 'Outdoor Premium', cmsHabilitado: true });
    fixture.detectChanges();
    expect(textoGrupos()).not.toContain('Marketing');
  });

  it('mostra nome da exibidora e afiliada no topo', () => {
    configurar([]);
    fixture.detectChanges();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Outdoor Premium');
    expect(texto).toContain('Afiliada #4821');
  });

  it('clicar no grupo recolhe os itens (acordeao) sem tira-los do DOM', () => {
    configurar(['PecaGerenciar']);
    fixture.detectChanges();
    const titulo = (fixture.nativeElement as HTMLElement).querySelector('.section-title') as HTMLButtonElement;
    titulo.click();
    fixture.detectChanges();
    const itens = (fixture.nativeElement as HTMLElement).querySelector('.nav-section__itens') as HTMLElement;
    expect(itens.hidden).toBe(true);
    expect(titulo.getAttribute('aria-expanded')).toBe('false');
    expect((fixture.nativeElement as HTMLElement).querySelector('a[href="/locais"]')).not.toBeNull();
  });

  it('colapsado mostra so icones e abre o grupo em flyout ao clicar', () => {
    configurar(['UsuarioAfiliadaGerenciar']);
    fixture.componentInstance.colapsado.set(true);
    fixture.componentInstance.alternarGrupo('Configurações');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.sb')?.classList.contains('sb--colapsado')).toBe(true);
    expect(root.textContent).not.toContain('Afiliada #4821');
    const itens = root.querySelector('.nav-section__itens') as HTMLElement;
    expect(itens.hidden).toBe(false);
    expect(itens.textContent).toContain('Usuários Exibidora');
    expect(itens.textContent).toContain('Usuários Operadores');
  });

  // Destaque: o item ativo é o de rota mais longa que casa com a URL.
  describe('item ativo', () => {
    const PERMISSOES = ['ClienteGerenciar', 'PecaGerenciar'];

    async function abrir(url: string): Promise<string[]> {
      configurar(PERMISSOES, undefined, [{ path: '**', children: [] }]);
      await TestBed.inject(Router).navigateByUrl(url);
      await fixture.whenStable();
      fixture.detectChanges();
      return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a.active')).map(
        (el) => el.textContent?.trim() ?? ''
      );
    }

    it('/kyc/app acende só Cadastros do App', async () => {
      expect(await abrir('/kyc/app')).toEqual(['Cadastros do App']);
    });

    // VEI-SUP-30: /kyc (onboarding antigo) saiu do menu; a rota segue acessível
    // pela URL, mas nenhum item acende (nem o Cadastros do App).
    it('/kyc não acende nenhum item', async () => {
      expect(await abrir('/kyc')).toEqual([]);
    });

    it('/kyc/123 (detalhe) não acende nenhum item', async () => {
      expect(await abrir('/kyc/123')).toEqual([]);
    });

    it('query string não atrapalha: /kyc/app?pagina=2 acende só Cadastros do App', async () => {
      expect(await abrir('/kyc/app?pagina=2')).toEqual(['Cadastros do App']);
    });

    it('/dashboard acende só Dashboard', async () => {
      expect(await abrir('/dashboard')).toEqual(['Dashboard']);
    });

    it('aria-current marca o mesmo item que a classe active', async () => {
      await abrir('/kyc/app');
      const atual = (fixture.nativeElement as HTMLElement).querySelectorAll('a[aria-current="page"]');
      expect(Array.from(atual).map((el) => el.textContent?.trim())).toEqual(['Cadastros do App']);
    });
  });

  describe('subitens', () => {
    it('não têm ícone, só o cabeçalho do grupo e o ícone externo de Prospecção', () => {
      configurar(['ClienteGerenciar', 'PedidoCriar']);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const filhos = Array.from(root.querySelectorAll('.nav-item--filho'));
      expect(filhos.length).toBeGreaterThan(0);
      for (const filho of filhos) {
        const icones = Array.from(filho.querySelectorAll('.sb-ico'));
        expect(icones.every((el) => el.classList.contains('sb-ico--externo'))).toBe(true);
      }
      expect(root.querySelector('a[href="/prospeccao"] .sb-ico--externo')).not.toBeNull();
      expect(root.querySelector('.section-title .sb-ico--chevron')).not.toBeNull();
    });
  });
});
