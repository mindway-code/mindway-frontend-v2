import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AccessHistoryService } from './access-history.service';

describe('AccessHistoryService', () => {
  let service: AccessHistoryService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(AccessHistoryService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends the agreed filters and maps pagination from the API contract', () => {
    let result: any;
    service
      .loadChildActivity('child-1', {
        page: 2,
        pageSize: 10,
        role: 'therapist',
        area: 'ANAMNESIS',
        action: 'UPDATED',
        from: '2026-11-01T00:00:00.000Z',
        to: '2026-12-01T00:00:00.000Z',
        search: ' Maria ',
      })
      .subscribe((value) => (result = value));

    const request = http.expectOne(
      (candidate) => candidate.url === '/api/children/child-1/activity-history',
    );
    expect(request.request.params.get('role')).toBe('therapist');
    expect(request.request.params.get('area')).toBe('ANAMNESIS');
    expect(request.request.params.get('action')).toBe('UPDATED');
    expect(request.request.params.get('from')).toBe('2026-11-01T00:00:00.000Z');
    expect(request.request.params.get('to')).toBe('2026-12-01T00:00:00.000Z');
    expect(request.request.params.get('search')).toBe('Maria');

    request.flush({
      success: true,
      data: {
        items: [],
        summary: { totalAccesses: 2, totalChanges: 4, distinctUsers: 1, lastAccess: null },
      },
      meta: { pagination: { page: 2, pageSize: 10, total: 12, totalPages: 2 } },
    });

    expect(result.pagination).toEqual({ page: 2, pageSize: 10, total: 12, totalPages: 2 });
    expect(result.summary.totalChanges).toBe(4);
  });
});
