import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Icon } from './icon';

describe('Icon', () => {
  let fixture: ComponentFixture<Icon>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Icon] }).compileComponents();
    fixture = TestBed.createComponent(Icon);
  });

  it('renders an svg for every supported icon name', async () => {
    const names = [
      'quality',
      'variety',
      'detail',
      'speed',
      'phone',
      'whatsapp',
      'instagram',
      'facebook',
      'location',
    ] as const;

    for (const name of names) {
      fixture.componentRef.setInput('name', name);
      await fixture.whenStable();
      expect((fixture.nativeElement as HTMLElement).querySelector('svg')).toBeTruthy();
    }
  });
});
