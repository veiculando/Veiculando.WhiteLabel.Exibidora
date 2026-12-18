import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { mensagemDeErro } from '../../core/http/api-error';
import { AurumChipGroupComponent, AurumChipOpcao } from '../../shared/aurum/aurum-chip-group.component';
import { AurumPageHeaderComponent } from '../../shared/aurum/aurum-page-header.component';
import {
  AurumTableCellComponent,
  AurumTableComponent,
  AurumTableHeaderCellComponent,
  AurumTableRowComponent,
} from '../../shared/aurum/aurum-table.component';
import { AurumTextInputComponent } from '../../shared/aurum/aurum-text-input.component';
import { FormatoEmUso, FormatosService, TipoSuporteEmUso } from './formatos.service';

type FiltroMidia = 'todas' | 'Fisica' | 'Digital';

/**
 * Tipos de Suporte e Formatos (VEI-RD-35b, PRD §5.3). Só leitura: mostra os
 * formatos EM USO pelas peças da exibidora, derivados no BFF (VEI-RD-35a). Não há
 * criar, editar, inativar nem "adicionar do catálogo": o catálogo é do Core.
 */
@Component({
  selector: 'app-formatos',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AurumPageHeaderComponent,
    AurumTextInputComponent,
    AurumChipGroupComponent,
    AurumTableComponent,
    AurumTableRowComponent,
    AurumTableCellComponent,
    AurumTableHeaderCellComponent,
  ],
  template: `
    <aurum-page-header
      eyebrow="Inventário"
      titulo="Tipos de Suporte e Formatos"
      subtitulo="Formatos em uso pelas peças cadastradas da exibidora. Um formato só aparece aqui quando alguma peça o utiliza."
    />

    @if (erro()) {
      <p class="formatos-erro" role="alert">{{ erro() }}</p>
    } @else if (carregando()) {
      <p class="formatos-vazio">Carregando…</p>
    } @else if (tipos().length === 0) {
      <p class="formatos-vazio" data-testid="vazio">
        Nenhuma peça com tipo de suporte cadastrado ainda. Os formatos aparecem aqui conforme as peças forem cadastradas.
      </p>
    } @else {
      <div class="formatos-layout">
        <ul class="formatos-tipos" role="listbox" aria-label="Tipos de suporte">
          @for (tipo of tipos(); track tipo.id) {
            <li>
              <button
                type="button"
                role="option"
                class="formatos-tipo"
                [class.ativo]="tipo.id === selecionado()"
                [attr.aria-selected]="tipo.id === selecionado()"
                (click)="selecionar(tipo.id)"
              >
                <span class="formatos-tipo-nome">{{ tipo.nome }}</span>
                <span class="formatos-tipo-contagem">{{ tipo.formatos }} {{ tipo.formatos === 1 ? 'formato' : 'formatos' }} · {{ tipo.pecas }} {{ tipo.pecas === 1 ? 'peça' : 'peças' }}</span>
              </button>
            </li>
          }
        </ul>

        <section class="formatos-detalhe">
          <div class="formatos-filtros">
            <aurum-text-input placeholder="Buscar formato" rotulo="Buscar formato" [valor]="busca()" (valorChange)="busca.set($event)" />
            <aurum-chip-group rotulo="Mídia" [opcoes]="opcoesMidia" [valor]="midia()" (valorChange)="midia.set($event)" />
          </div>

          @if (carregandoFormatos()) {
            <p class="formatos-vazio">Carregando formatos…</p>
          } @else if (formatosFiltrados().length === 0) {
            <p class="formatos-vazio" data-testid="sem-formatos">Nenhum formato em uso para este filtro.</p>
          } @else {
            <table aurumTable>
              <thead>
                <tr>
                  <th aurumTableHeaderCell>Nome / Dimensão</th>
                  <th aurumTableHeaderCell>Tipo de mídia</th>
                  <th aurumTableHeaderCell>Largura</th>
                  <th aurumTableHeaderCell>Altura</th>
                  <th aurumTableHeaderCell>Resolução</th>
                  <th aurumTableHeaderCell>Duração</th>
                  <th aurumTableHeaderCell>Extensões</th>
                  <th aurumTableHeaderCell>Peças</th>
                </tr>
              </thead>
              <tbody>
                @for (f of formatosFiltrados(); track f.id) {
                  <tr aurumTableRow>
                    <td aurumTableCell>{{ f.dimensao || f.nome }}</td>
                    <td aurumTableCell>{{ f.midiaTipo === 'Digital' ? 'Digital' : 'Física' }}</td>
                    <td aurumTableCell>{{ f.largura }} m</td>
                    <td aurumTableCell>{{ f.altura }} m</td>
                    <td aurumTableCell>{{ f.resolucao }}</td>
                    <td aurumTableCell>{{ f.midiaTipo === 'Digital' && f.duracao ? f.duracao + ' s' : '--' }}</td>
                    <td aurumTableCell>{{ f.extensoesAceitas.join(', ') || '--' }}</td>
                    <td aurumTableCell>{{ f.pecas }}</td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </section>
      </div>
    }
  `,
  styles: [
    `
      .formatos-layout { display: grid; grid-template-columns: minmax(220px, 280px) 1fr; gap: 24px; margin-top: 24px; }
      .formatos-tipos { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
      .formatos-tipo {
        width: 100%; text-align: left; padding: 12px 16px; border: 1px solid var(--line-subtle);
        border-radius: var(--radius-card); background: var(--white); color: var(--on-surface); cursor: pointer;
        display: flex; flex-direction: column; gap: 4px;
      }
      .formatos-tipo:hover { background: var(--row-hover); }
      .formatos-tipo.ativo { border-color: var(--charcoal); box-shadow: var(--shadow-card); }
      .formatos-tipo-nome { font-weight: 600; }
      .formatos-tipo-contagem { font-size: 0.85em; opacity: 0.75; }
      .formatos-detalhe { min-width: 0; display: flex; flex-direction: column; gap: 16px; }
      .formatos-filtros { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; }
      .formatos-vazio, .formatos-erro { margin-top: 24px; color: var(--on-surface); }
      @media (max-width: 900px) { .formatos-layout { grid-template-columns: 1fr; } }
    `,
  ],
})
export class FormatosComponent implements OnInit {
  private readonly servico = inject(FormatosService);

  readonly tipos = signal<TipoSuporteEmUso[]>([]);
  readonly formatos = signal<FormatoEmUso[]>([]);
  readonly selecionado = signal<number | null>(null);
  readonly busca = signal('');
  readonly midia = signal<FiltroMidia>('todas');
  readonly carregando = signal(true);
  readonly carregandoFormatos = signal(false);
  readonly erro = signal('');

  readonly opcoesMidia: AurumChipOpcao<FiltroMidia>[] = [
    { valor: 'todas', rotulo: 'Todas' },
    { valor: 'Fisica', rotulo: 'Física' },
    { valor: 'Digital', rotulo: 'Digital' },
  ];

  readonly formatosFiltrados = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    const midia = this.midia();
    return this.formatos().filter(
      (f) =>
        (midia === 'todas' || f.midiaTipo === midia) &&
        (!termo || `${f.nome} ${f.dimensao} ${f.extensoesAceitas.join(' ')}`.toLowerCase().includes(termo)),
    );
  });

  ngOnInit(): void {
    this.servico.tiposSuporte().subscribe({
      next: (tipos) => {
        this.tipos.set(tipos);
        this.carregando.set(false);
        if (tipos.length > 0) this.selecionar(tipos[0].id);
      },
      error: (e) => {
        this.erro.set(mensagemDeErro(e, 'Não foi possível carregar os tipos de suporte.'));
        this.carregando.set(false);
      },
    });
  }

  selecionar(id: number): void {
    if (id === this.selecionado()) return;
    this.selecionado.set(id);
    this.carregandoFormatos.set(true);
    this.servico.formatos(id).subscribe({
      next: (formatos) => {
        if (this.selecionado() !== id) return;
        this.formatos.set(formatos);
        this.carregandoFormatos.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemDeErro(e, 'Não foi possível carregar os formatos.'));
        this.carregandoFormatos.set(false);
      },
    });
  }
}
