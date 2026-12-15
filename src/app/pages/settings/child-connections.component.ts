import { Component, OnInit, DestroyRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AssociationChildService, ChildConnection } from '../../services/association-child.service';
import { ChildService } from '../../services/child.service';
import { getChildProfilePhoto } from '../../shared/profile-photos';

@Component({
  selector: 'app-child-connections',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="links-panel" aria-labelledby="connect-title">
      <header>
        <span class="links-icon"><i class="bi bi-link-45deg" aria-hidden="true"></i></span>
        <div>
          <h2 id="connect-title">Conectar uma criança</h2>
          <p>Peça o código de acesso ao responsável pela criança.</p>
        </div>
      </header>
      <form (ngSubmit)="connect()">
        <label for="child-access-code">Código de acesso</label>
        <div class="links-entry">
          <input
            id="child-access-code"
            name="accessCode"
            [(ngModel)]="code"
            minlength="6"
            maxlength="10"
            required
            autocomplete="off"
            autocapitalize="characters"
            [disabled]="busy"
            placeholder="Ex.: AB12CD34"
          />
          <button
            class="links-primary"
            type="submit"
            [disabled]="busy || loading || loadFailed || code.trim().length < 6"
          >
            <i class="bi bi-plus-lg" aria-hidden="true"></i> Conectar criança
          </button>
        </div>
      </form>
      <p class="links-feedback" role="status" *ngIf="message">{{ message }}</p>
      <p class="links-error" role="alert" *ngIf="error">{{ error }}</p>
    </section>
    <section class="links-panel" aria-labelledby="connected-title">
      <h2 id="connected-title">Minhas conexões</h2>
      <p>
        As crianças conectadas ficam disponíveis no perfil, na anamnese, nos relatórios e no
        histórico.
      </p>
      <p *ngIf="loading" role="status">Carregando conexões…</p>
      <button *ngIf="loadFailed" type="button" (click)="load()">Tentar carregar novamente</button>
      <p *ngIf="!loading && !loadFailed && !connections.length">
        Você ainda não conectou nenhuma criança por código.
      </p>
      <article class="links-child" *ngFor="let link of connections">
        <div class="links-name">
          <span class="links-avatar" aria-hidden="true"
            ><img
              *ngIf="getPhoto(link.child) as photo; else initial"
              [src]="photo"
              alt=""
            /><ng-template #initial>{{ link.child.name.charAt(0) }}</ng-template></span
          ><strong>{{ link.child.name }}</strong>
        </div>
        <button
          class="links-disconnect"
          type="button"
          [disabled]="busy"
          (click)="pending = link"
          [attr.aria-label]="'Desconectar ' + link.child.name"
        >
          <i class="bi bi-link-45deg" aria-hidden="true"></i> Desconectar
        </button>
        <div
          class="links-confirm"
          *ngIf="pending?.childId === link.childId"
          role="group"
          [attr.aria-label]="'Confirmar desconexão de ' + link.child.name"
        >
          <p>
            Desconectar {{ link.child.name }}? Você perderá o acesso aos dados dessa criança. Os
            registros e os acessos das outras pessoas serão preservados.
          </p>
          <div class="links-confirm-actions">
            <button type="button" [disabled]="busy" (click)="pending = null">Cancelar</button
            ><button
              class="links-danger"
              type="button"
              [disabled]="busy"
              (click)="disconnect(link)"
            >
              Confirmar desconexão
            </button>
          </div>
        </div>
      </article>
    </section>
    <aside class="links-tips">
      <h2><i class="bi bi-lightbulb" aria-hidden="true"></i> Como funciona</h2>
      <ul>
        <li>Confira com o responsável se o código pertence à criança que você acompanha.</li>
        <li>Conectar novamente a mesma criança não cria vínculos duplicados.</li>
        <li>
          Para retomar o acompanhamento após desconectar, use o código fornecido pelo responsável.
        </li>
        <li>
          O vínculo de responsável não pode ser removido nesta tela. Esta lista mostra somente
          conexões feitas por código.
        </li>
      </ul>
    </aside>
  `,
  styles: [
    `
      :host :is(h2, p, label, input, button, strong, li) {
        font-family:
          'Nunito',
          system-ui,
          -apple-system,
          'Segoe UI',
          sans-serif !important;
      }
      :host {
        display: block;
        color: #173250;
      }
      h2 {
        font-size: 1.15rem;
        margin: 0 0 8px;
      }
      p {
        line-height: 1.55;
        margin: 0 0 16px;
        color: #526278;
      }
      .links-panel {
        padding: 24px;
        background: white;
        border: 1px solid #dce7eb;
        border-radius: 14px;
        margin-bottom: 16px;
      }
      header {
        display: flex;
        gap: 14px;
        align-items: flex-start;
      }
      .links-icon,
      .links-avatar {
        display: grid;
        place-items: center;
        border-radius: 50%;
        background: #e3f6f4;
        color: #087b81;
        flex: 0 0 44px;
        width: 44px;
        height: 44px;
        font-size: 1.3rem;
      }
      label {
        display: block;
        font-weight: 600;
        margin-bottom: 8px;
      }
      .links-entry {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
      }
      input {
        min-width: 0;
        flex: 1 1 180px;
        min-height: 46px;
        padding: 10px 12px;
        border: 1px solid #a6bdc9;
        border-radius: 8px;
        font: inherit;
        text-transform: uppercase;
      }
      button {
        min-height: 44px;
        padding: 10px 14px;
        border: 1px solid #c9dce3;
        border-radius: 8px;
        background: white;
        color: #18495d;
        font: inherit;
        cursor: pointer;
      }
      button:disabled {
        opacity: 0.55;
        cursor: default;
      }
      button:focus-visible,
      input:focus-visible {
        outline: 3px solid #078b92;
        outline-offset: 3px;
      }
      .links-primary {
        background: #087f85;
        color: white;
        border-color: #087f85;
      }
      .links-feedback {
        margin: 16px 0 0;
        color: #146c52;
      }
      .links-error {
        margin: 16px 0 0;
        color: #ae2635;
      }
      .links-child {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 16px 0;
        border-top: 1px solid #e3ecef;
      }
      .links-name {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
        flex: 1;
      }
      .links-name strong {
        overflow-wrap: anywhere;
      }
      .links-avatar {
        font-size: 1rem;
        overflow: hidden;
      }
      .links-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .links-disconnect {
        color: #ae2635;
        border: 0;
      }
      .links-confirm {
        flex-basis: 100%;
        border-left: 3px solid #b02a37;
        padding: 12px 16px;
        background: #fff8f7;
      }
      .links-confirm-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        justify-content: flex-end;
      }
      .links-danger {
        background: #ad2836;
        border-color: #ad2836;
        color: white;
      }
      .links-tips {
        padding: 20px;
        border-radius: 12px;
        background: #effafa;
        border: 1px solid #d1eae8;
      }
      .links-tips h2 {
        font-size: 1rem;
      }
      .links-tips ul {
        padding-left: 20px;
        margin: 12px 0 0;
      }
      .links-tips li {
        line-height: 1.55;
        margin: 8px 0;
        color: #416071;
      }
      @media (max-width: 500px) {
        .links-panel {
          padding: 18px;
        }
        .links-entry {
          flex-direction: column;
        }
        input {
          flex: auto;
          width: 100%;
          box-sizing: border-box;
        }
        .links-confirm-actions button {
          width: 100%;
        }
      }
    `,
  ],
})
export class ChildConnectionsComponent implements OnInit {
  readonly getPhoto = getChildProfilePhoto;
  private readonly destroyRef = inject(DestroyRef);
  code = '';
  connections: ChildConnection[] = [];
  pending: ChildConnection | null = null;
  busy = false;
  loading = false;
  loadFailed = false;
  message = '';
  error = '';
  constructor(
    private readonly service: AssociationChildService,
    private readonly children: ChildService,
  ) {}
  ngOnInit(): void {
    this.load();
  }
  load(): void {
    this.loading = true;
    this.error = '';
    this.loadFailed = false;
    this.service
      .listConnections()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.loading = false)),
      )
      .subscribe({
        next: (links) => (this.connections = links),
        error: () => {
          this.loadFailed = true;
          this.error = 'Não foi possível carregar suas conexões.';
        },
      });
  }
  connect(): void {
    if (this.busy || this.loading || this.loadFailed || this.code.trim().length < 6) return;
    this.busy = true;
    this.error = '';
    this.message = '';
    this.service
      .associateByAccessCode({ accessCode: this.code.trim().toUpperCase() })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.busy = false)),
      )
      .subscribe({
        next: (result) => {
          this.message = result.alreadyHadAccess
            ? 'Você já tem acesso a essa criança.'
            : 'Criança conectada com sucesso.';
          this.code = '';
          this.load();
          this.refreshChildren();
        },
        error: (err) =>
          (this.error =
            err instanceof HttpErrorResponse && err.status === 404
              ? 'Código não encontrado. Confira o código com o responsável.'
              : 'Não foi possível conectar a criança. Tente novamente.'),
      });
  }
  disconnect(link: ChildConnection): void {
    if (this.busy) return;
    this.busy = true;
    this.error = '';
    this.message = '';
    this.service
      .disconnect(link.childId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.busy = false)),
      )
      .subscribe({
        next: () => {
          this.connections = this.connections.filter((item) => item.childId !== link.childId);
          this.pending = null;
          if (this.children.getSelectedChildSnapshot()?.id === link.childId)
            this.children.selectChild(null);
          this.message = 'Conexão removida. Os registros da criança foram preservados.';
          this.refreshChildren();
        },
        error: () => (this.error = 'Não foi possível desconectar. Sua conexão foi mantida.'),
      });
  }
  private refreshChildren(): void {
    this.children
      .loadAccessibleChildren({ page: 1, pageSize: 50 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: () => (this.error = 'Atualize a página para recarregar a lista de crianças.'),
      });
  }
}
