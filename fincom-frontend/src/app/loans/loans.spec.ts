import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { Loans } from './loans';

describe('Loans', () => {
  let component: Loans;
  let fixture: ComponentFixture<Loans>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Loans],
      // Fake HTTP so the test never calls the real server (that made it slow and flaky).
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Loans);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});