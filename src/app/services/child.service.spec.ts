import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ChildService } from './child.service';

describe('ChildService profile-access contract', () => {
  let service: ChildService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(ChildService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('uses the individual child endpoint for one intentional profile access', () => {
    let opened: any;
    service.openChildProfile('child-1').subscribe((child) => (opened = child));

    const request = http.expectOne('/api/children/child-1');
    expect(request.request.method).toBe('GET');
    request.flush({
      success: true,
      data: {
        id: 'child-1',
        name: 'Lia',
        age: 8,
        birthDate: '2018-04-12T00:00:00.000Z',
      },
    });

    expect(opened.id).toBe('child-1');
  });
});
