import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import type {
  ChildActivityAction,
  ChildActivityArea,
  ChildActivityHistoryQuery,
  ChildActivityRecord,
  ChildActivitySummary,
} from '../../api/interfaces/access-history.interface';
import type { ChildRecord } from '../../api/interfaces/child.interface';
import type { UserRole } from '../../api/interfaces/user.interface';
import { AccessHistoryService } from '../../services/access-history.service';
import { ChildService } from '../../services/child.service';

type FilterValue<T extends string> = 'all' | T;

const EMPTY_SUMMARY: ChildActivitySummary = {
  totalAccesses: 0,
  totalChanges: 0,
  distinctUsers: 0,
  lastAccess: null,
};

@Component({
  selector: 'app-access-history',
  standalone: false,
  templateUrl: './access-history.component.html',
  styleUrls: ['./access-history.component.scss'],
})
export class AccessHistoryComponent implements OnInit, OnDestroy {
  children: ChildRecord[] = [];
  selectedChildId = '';
  searchTerm = '';
  roleFilter: FilterValue<UserRole> = 'all';
  areaFilter: FilterValue<ChildActivityArea> = 'all';
  actionFilter: FilterValue<ChildActivityAction> = 'all';
  periodFilter = '';
  records: ChildActivityRecord[] = [];
  summary: ChildActivitySummary = { ...EMPTY_SUMMARY };
  page = 1;
  pageSize = 10;
  total = 0;
  totalPages = 1;
  loadingChildren = true;
  loadingHistory = false;
  errorMessage = '';

  readonly roles: Array<{ value: UserRole; label: string }> = [
    { value: 'common', label: 'Responsável' },
    { value: 'therapist', label: 'Terapeuta' },
    { value: 'professional', label: 'Profissional' },
    { value: 'enterprise', label: 'Conta empresarial' },
    { value: 'admin', label: 'Administrador' },
  ];
  readonly areas: Array<{ value: ChildActivityArea; label: string }> = [
    { value: 'CHILD_PROFILE', label: 'Perfil da criança' },
    { value: 'ANAMNESIS', label: 'Anamnese' },
    { value: 'REPORT', label: 'Relatórios' },
  ];
  readonly actions: Array<{ value: ChildActivityAction; label: string }> = [
    { value: 'ACCESSED', label: 'Acesso' },
    { value: 'CREATED', label: 'Criação' },
    { value: 'UPDATED', label: 'Alteração' },
    { value: 'DELETED', label: 'Exclusão' },
    { value: 'SUBMITTED', label: 'Envio para validação' },
    { value: 'VALIDATED', label: 'Validação' },
    { value: 'REJECTED', label: 'Rejeição' },
  ];

  private readonly destroy$ = new Subject<void>();
  private readonly searchChanges$ = new Subject<string>();
  private historyRequestId = 0;

  constructor(
    private readonly childService: ChildService,
    private readonly accessHistoryService: AccessHistoryService,
  ) {}

  ngOnInit(): void {
    this.searchChanges$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(() => this.loadHistory(1));

    this.childService
      .loadAccessibleChildren({ page: 1, pageSize: 50 })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (children) => {
          this.children = children;
          this.selectedChildId = children[0]?.id ?? '';
          this.loadingChildren = false;
          if (this.selectedChildId) this.loadHistory(1);
        },
        error: () => {
          this.errorMessage = 'Não foi possível carregar as crianças agora.';
          this.loadingChildren = false;
        },
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get selectedChild(): ChildRecord | null {
    return this.children.find((child) => child.id === this.selectedChildId) ?? null;
  }

  getChildInitial(child: ChildRecord): string {
    return child.name?.trim().charAt(0).toUpperCase() || 'C';
  }

  getChildPhoto(child: ChildRecord): string | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      const saved = localStorage.getItem(`mindway-child-profile-${child.id}`);
      const profile = saved ? JSON.parse(saved) : null;
      return typeof profile?.photo === 'string' ? profile.photo : null;
    } catch {
      return null;
    }
  }

  formatBirthDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? 'Nascimento não informado'
      : new Intl.DateTimeFormat('pt-BR').format(date);
  }

  selectChild(childId: string): void {
    this.selectedChildId = childId;
    this.clearFilters(false);
    this.loadHistory(1);
  }

  onFilterChange(): void {
    this.loadHistory(1);
  }

  onSearchChange(value: string): void {
    this.searchTerm = value;
    this.searchChanges$.next(value.trim());
  }

  clearFilters(reload = true): void {
    this.searchTerm = '';
    this.roleFilter = 'all';
    this.areaFilter = 'all';
    this.actionFilter = 'all';
    this.periodFilter = '';
    if (reload) this.loadHistory(1);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages || page === this.page) return;
    this.loadHistory(page);
  }

  formatDateTime(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Data não informada';
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(date);
  }

  getRoleLabel(role: UserRole): string {
    return this.roles.find((option) => option.value === role)?.label ?? role;
  }

  getAreaLabel(area: ChildActivityArea): string {
    return this.areas.find((option) => option.value === area)?.label ?? area;
  }

  getActionLabel(action: ChildActivityAction): string {
    return this.actions.find((option) => option.value === action)?.label ?? action;
  }

  getSectionLabel(section: string | null): string {
    if (!section) return 'Visão geral';
    const labels: Record<string, string> = {
      PROFILE: 'Dados do perfil',
      BIRTH: 'Nascimento',
      MOTOR_DEVELOPMENT: 'Desenvolvimento motor',
      LANGUAGE_COMMUNICATION: 'Linguagem e comunicação',
      HEALTH: 'Saúde',
      BEHAVIOR: 'Comportamento',
      ROUTINE: 'Rotina',
      GENERAL_NOTES: 'Observações gerais',
      REVISION: 'Revisão do relatório',
    };
    return labels[section] ?? section.replaceAll('_', ' ').toLocaleLowerCase('pt-BR');
  }

  getActorInitial(record: ChildActivityRecord): string {
    return record.actor.name.trim().charAt(0).toUpperCase() || 'U';
  }

  getActionClass(action: ChildActivityAction): string {
    return `activity-badge--${action.toLocaleLowerCase('en-US')}`;
  }

  get visiblePageNumbers(): number[] {
    const start = Math.max(1, Math.min(this.page - 1, this.totalPages - 2));
    const end = Math.min(this.totalPages, start + 2);
    return Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);
  }

  private loadHistory(page: number): void {
    if (!this.selectedChildId) return;

    const requestId = ++this.historyRequestId;
    this.page = page;
    this.loadingHistory = true;
    this.errorMessage = '';

    this.accessHistoryService
      .loadChildActivity(this.selectedChildId, this.buildQuery(page))
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (result) => {
          if (requestId !== this.historyRequestId) return;
          this.records = result.items;
          this.summary = result.summary;
          this.page = result.pagination.page;
          this.pageSize = result.pagination.pageSize;
          this.total = result.pagination.total;
          this.totalPages = Math.max(1, result.pagination.totalPages);
          this.loadingHistory = false;
        },
        error: () => {
          if (requestId !== this.historyRequestId) return;
          this.records = [];
          this.summary = { ...EMPTY_SUMMARY };
          this.total = 0;
          this.totalPages = 1;
          this.loadingHistory = false;
          this.errorMessage = 'Não foi possível carregar o histórico de atividades agora.';
        },
      });
  }

  private buildQuery(page: number): ChildActivityHistoryQuery {
    const period = this.getPeriodRange(this.periodFilter);
    return {
      page,
      pageSize: this.pageSize,
      ...(this.roleFilter !== 'all' ? { role: this.roleFilter } : {}),
      ...(this.areaFilter !== 'all' ? { area: this.areaFilter } : {}),
      ...(this.actionFilter !== 'all' ? { action: this.actionFilter } : {}),
      ...(period ?? {}),
      ...(this.searchTerm.trim() ? { search: this.searchTerm.trim() } : {}),
    };
  }

  private getPeriodRange(value: string): { from: string; to: string } | null {
    const match = /^(\d{4})-(\d{2})$/.exec(value);
    if (!match) return null;
    const year = Number(match[1]);
    const monthIndex = Number(match[2]) - 1;
    return {
      from: new Date(Date.UTC(year, monthIndex, 1)).toISOString(),
      to: new Date(Date.UTC(year, monthIndex + 1, 1)).toISOString(),
    };
  }
}
