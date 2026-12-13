import type { UserRole } from './user.interface';

/** Frontend-first contract for GET /children/:childId/activity-history. */
export type ChildActivityArea = 'CHILD_PROFILE' | 'ANAMNESIS' | 'REPORT';

export type ChildActivityAction =
  'ACCESSED' | 'CREATED' | 'UPDATED' | 'DELETED' | 'SUBMITTED' | 'VALIDATED' | 'REJECTED';

export interface ChildActivityActor {
  userId: string | null;
  name: string;
  role: UserRole;
}

export interface ChildActivityRecord {
  id: string;
  childId: string;
  actor: ChildActivityActor;
  area: ChildActivityArea;
  action: ChildActivityAction;
  section: string | null;
  occurredAt: string;
}

export interface ChildActivityLastAccess {
  actor: ChildActivityActor;
  occurredAt: string;
}

export interface ChildActivitySummary {
  totalAccesses: number;
  totalChanges: number;
  distinctUsers: number;
  lastAccess: ChildActivityLastAccess | null;
}

export interface ChildActivityHistoryResponse {
  items: ChildActivityRecord[];
  summary: ChildActivitySummary;
}

export interface ChildActivityHistoryQuery {
  page?: number;
  pageSize?: number;
  role?: UserRole;
  area?: ChildActivityArea;
  action?: ChildActivityAction;
  from?: string;
  to?: string;
  search?: string;
}
