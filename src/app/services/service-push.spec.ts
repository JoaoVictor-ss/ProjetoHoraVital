import { TestBed } from '@angular/core/testing';

import { ServicePush } from './service-push';

describe('ServicePush', () => {
  let service: ServicePush;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ServicePush);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
