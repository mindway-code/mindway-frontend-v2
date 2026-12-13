import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map, timeout } from 'rxjs';
import { environment } from '../../environments/environment';
import type { PaginationMeta, SuccessResponse } from '../api/interfaces/api-response.interface';
import type {
  ChildActivityHistoryQuery,
  ChildActivityHistoryResponse,
} from '../api/interfaces/access-history.interface';

export interface ChildActivityHistoryPage extends ChildActivityHistoryResponse {
  pagination: PaginationMeta;
}

const EMPTY_PAGINATION: PaginationMeta = {
  page: 1,
  pageSize: 10,
  total: 0,
  totalPages: 1,
};

@Injectable({ providedIn: 'root' })
export class AccessHistoryService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private readonly http: HttpClient) {}

  loadChildActivity(
    childId: string,
    query: ChildActivityHistoryQuery = {},
  ): Observable<ChildActivityHistoryPage> {
    let params = new HttpParams();
    const entries: Array<[keyof ChildActivityHistoryQuery, string | number | undefined]> = [
      ['page', query.page],
      ['pageSize', query.pageSize],
      ['role', query.role],
      ['area', query.area],
      ['action', query.action],
      ['from', query.from],
      ['to', query.to],
      ['search', query.search?.trim() || undefined],
    ];

    for (const [key, value] of entries) {
      if (value !== undefined && value !== '') params = params.set(key, String(value));
    }

    return this.http
      .get<SuccessResponse<ChildActivityHistoryResponse>>(
        `${this.apiUrl}/children/${childId}/activity-history`,
        { params },
      )
      .pipe(
        timeout(12_000),
        map((response) => ({
          ...response.data,
          pagination: response.meta?.pagination ?? {
            ...EMPTY_PAGINATION,
            page: query.page ?? EMPTY_PAGINATION.page,
            pageSize: query.pageSize ?? EMPTY_PAGINATION.pageSize,
            total: response.data.items.length,
          },
        })),
      );
  }
}
