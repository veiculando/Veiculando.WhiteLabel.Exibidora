import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LocalDadosStepComponent } from './local-dados-step.component';
import { of, throwError } from 'rxjs';
import { LookupsService } from '../../../core/services/lookups.service';
import { CepService } from './cep.service';
import { LocalDadosPayload } from '../models/local.model';

describe('LocalDadosStepComponent', () => {
  let fixture: ComponentFixture<LocalDadosStepComponent>;
  const cidades = [
    { id: 3, nome: 'Campinas', sigla: 'SP' },
    { id: 5, nome: 'Niterói', sigla: 'RJ' },
    { id: 8, nome: 'Santos', sigla: 'SP' },
  ];
  const lookups = { cidadesCadastro: vi.fn() };
  const cep = { consultar: vi.fn() };
  const opcoesCidade = () =>
    Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('select[formControlName="idCidade"] option'),
      (o) => o.textContent?.trim(),
    );

  beforeEach(async () => {
    lookups.cidadesCadastro.mockReset().mockReturnValue(of(cidades));
    await TestBed.configureTestingModule({
      imports: [LocalDadosStepComponent],
      providers: [
        { provide: LookupsService, useValue: lookups },
        { provide: CepService, useValue: cep },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(LocalDadosStepComponent);
    fixture.detectChanges();
  });

  it('ao salvar, emite somente campos de "Dados do Local" — nunca campos de demografia', () => {
    let emitido: LocalDadosPayload | undefined;
    fixture.componentInstance.salvar.subscribe((p: LocalDadosPayload) => (emitido = p));

    fixture.componentInstance.form.patchValue({
      idCidade: 3,
      logradouro: 'Rua das Flores',
      latitude: -23.5,
      longitude: -46.6,
    });
    fixture.componentInstance.onSubmit();

    expect(emitido).toBeTruthy();
    expect(emitido!.idCidade).toBe(3);
    expect(emitido!.logradouro).toBe('Rua das Flores');
    expect(Object.keys(emitido as object)).not.toContain('genero');
    expect(Object.keys(emitido as object)).not.toContain('audienciaDia');
  });

  it('não emite quando cidade, logradouro, latitude ou longitude estão ausentes (obrigatórios)', () => {
    let chamado = false;
    fixture.componentInstance.salvar.subscribe(() => (chamado = true));

    fixture.componentInstance.onSubmit();
    fixture.detectChanges();

    expect(chamado).toBe(false);
    const erros = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('[role="alert"]'),
      (elemento) => elemento.textContent?.trim(),
    );
    expect(erros).toEqual([
      'Informe a cidade.',
      'Informe o logradouro.',
      'Informe a latitude.',
      'Informe a longitude.',
    ]);
  });

  it('pré-carrega valores existentes via @Input valorInicial', () => {
    fixture.componentInstance.valorInicial = {
      idCidade: 5,
      codigoInterno: 'INT-9',
      descricao: null,
      cep: null,
      logradouro: 'Av. Central',
      numero: null,
      bairro: null,
      complemento: null,
      referencia: null,
      latitude: -22,
      longitude: -47,
      palavrasChave: null,
    };
    fixture.componentInstance.ngOnChanges();

    expect(fixture.componentInstance.form.value.logradouro).toBe('Av. Central');
    expect(fixture.componentInstance.uf()).toBe('RJ');
  });

  it('lista as cidades da UF escolhida e limpa a cidade ao trocar de UF (VEI-SUP-66)', () => {
    const comp = fixture.componentInstance;
    const uf = (fixture.nativeElement as HTMLElement).querySelector('select')!;
    expect(opcoesCidade()).toEqual(['Selecione a UF primeiro']);

    uf.value = 'SP';
    uf.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(opcoesCidade()).toEqual(['Selecione', 'Campinas', 'Santos']);

    comp.form.controls.idCidade.setValue(8);
    uf.value = 'RJ';
    uf.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(comp.form.value.idCidade).toBeNull();
    expect(Object.keys(comp.form.getRawValue())).not.toContain('uf');
  });

  it('o CEP seleciona UF e cidade; cidade desconhecida avisa (VEI-SUP-66)', async () => {
    const comp = fixture.componentInstance;
    comp.form.patchValue({ cep: '24000-000' });
    cep.consultar.mockReturnValue(of({ logradouro: 'Rua A', bairro: 'Centro', localidade: 'Niteroi', uf: 'RJ' }));
    await comp.aoSairDoCep();
    expect(comp.form.value.idCidade).toBe(5);
    expect(comp.uf()).toBe('RJ');

    cep.consultar.mockReturnValue(of({ logradouro: 'Rua B', bairro: 'Centro', localidade: 'Outra', uf: 'MG' }));
    await comp.aoSairDoCep();
    expect(comp.avisoCep()).toContain('Selecione a cidade');
    expect(comp.form.value.idCidade).toBeNull();
    expect(comp.uf()).toBe('');
  });

  it('falha ao carregar cidades mostra erro e permite tentar de novo (VEI-SUP-66)', () => {
    const comp = fixture.componentInstance;
    lookups.cidadesCadastro.mockReturnValue(throwError(() => new Error('rede')));
    comp.carregarCidades();
    expect(comp.erroCidades()).toBe(true);
    lookups.cidadesCadastro.mockReturnValue(of(cidades));
    comp.carregarCidades();
    expect(comp.erroCidades()).toBe(false);
  });
});
