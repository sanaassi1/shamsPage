import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Logo } from './logo';

describe('Logo', () => {
  let component: Logo;
  let fixture: ComponentFixture<Logo>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Logo],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Logo);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the official logo image linking home, with the text wordmark as its accessible name', () => {
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a.logo');
    const img: HTMLImageElement | null = link.querySelector('img');

    expect(link.getAttribute('href')).toBe('/');
    expect(img?.getAttribute('src')).toBe('/branding/logo.png');
    // The visible wordmark names the link, so the image is decorative.
    expect(img?.getAttribute('alt')).toBe('');
    expect(link.textContent?.trim()).toBe('SHAMS Printing');
  });
});
