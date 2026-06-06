import { TestBed } from '@angular/core/testing';
import { AdminUsersService } from './admin-users.service';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';

describe('AdminUsersService', () => {
  let service: AdminUsersService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [AdminUsersService]
    });

    service = TestBed.inject(AdminUsersService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('getDonors calls /admins/donors', () => {
    service.getDonors().subscribe();
    const req = httpMock.expectOne(environment.apiBase + '/admins/donors');
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('getInstitutions calls /admins/institutions', () => {
    service.getInstitutions().subscribe();
    const req = httpMock.expectOne(environment.apiBase + '/admins/institutions');
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('createInstitution posts to /institutions', () => {
    const payload = { name: 'X' } as any;
    service.createInstitution(payload).subscribe();
    const req = httpMock.expectOne(environment.apiBase + '/institutions');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush({});
  });
});
