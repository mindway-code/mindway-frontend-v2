import { fakeAsync, tick } from '@angular/core/testing';
import { of } from 'rxjs';
import { AccessHistoryComponent } from './access-history.component';

describe('AccessHistoryComponent', () => {
  const children = [
    { id: 'child-1', name: 'Ana', age: 8, birthDate: '2018-01-01T00:00:00.000Z' },
    { id: 'child-2', name: 'Bia', age: 6, birthDate: '2020-01-01T00:00:00.000Z' },
  ] as any;
  const result = {
    items: [],
    summary: { totalAccesses: 3, totalChanges: 2, distinctUsers: 2, lastAccess: null },
    pagination: { page: 1, pageSize: 10, total: 0, totalPages: 1 },
  };

  let childService: any;
  let historyService: any;
  let component: AccessHistoryComponent;

  beforeEach(() => {
    childService = {
      loadAccessibleChildren: jasmine.createSpy('loadAccessibleChildren').and.returnValue(of(children)),
    };
    historyService = {
      loadChildActivity: jasmine.createSpy('loadChildActivity').and.returnValue(of(result)),
    };
    component = new AccessHistoryComponent(childService, historyService);
  });

  afterEach(() => component.ngOnDestroy());

  it('loads the first child and its real activity summary', () => {
    component.ngOnInit();

    expect(component.selectedChildId).toBe('child-1');
    expect(historyService.loadChildActivity).toHaveBeenCalledWith(
      'child-1',
      jasmine.objectContaining({ page: 1, pageSize: 10 }),
    );
    expect(component.summary.totalAccesses).toBe(3);
  });

  it('selecting a child requests history only and resets stale filters', () => {
    component.ngOnInit();
    component.roleFilter = 'therapist';
    component.areaFilter = 'REPORT';

    component.selectChild('child-2');

    expect(component.roleFilter).toBe('all');
    expect(component.areaFilter).toBe('all');
    expect(historyService.loadChildActivity).toHaveBeenCalledWith(
      'child-2',
      jasmine.objectContaining({ page: 1 }),
    );
  });

  it('debounces name search and sends the role, area and action contract', fakeAsync(() => {
    component.ngOnInit();
    component.roleFilter = 'professional';
    component.areaFilter = 'ANAMNESIS';
    component.actionFilter = 'UPDATED';
    component.onSearchChange('Marina');

    tick(349);
    expect(historyService.loadChildActivity).toHaveBeenCalledTimes(1);
    tick(1);

    expect(historyService.loadChildActivity).toHaveBeenCalledWith(
      'child-1',
      jasmine.objectContaining({
        role: 'professional',
        area: 'ANAMNESIS',
        action: 'UPDATED',
        search: 'Marina',
      }),
    );
  }));
});

