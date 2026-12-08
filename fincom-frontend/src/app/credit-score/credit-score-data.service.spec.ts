import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { CreditScoreDataService } from './credit-score-data.service';

describe('CreditScoreDataService', () => {
  let service: CreditScoreDataService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CreditScoreDataService);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns a fallback credit score profile when the server is unreachable', async () => {
    // Simulate the backend being down instead of calling the real server.
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

    const profile = await service.loadProfile();

    expect(profile.score).toBe(712);
    expect(profile.summary.label).toBe('Good');
    expect(profile.eligible[0].name).toBe('Personal Loan');
    expect(service.error()).toBeTruthy();
  });
});