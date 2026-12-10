import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import {
  OriginCountryGroup,
  RecipeOriginApi,
} from '../../services/recipe-origin.api';
import { Explore } from './explore';

describe('Explore', () => {
  let fixture: ComponentFixture<Explore>;

  const groups: OriginCountryGroup[] = [
    {
      country: 'Italy',
      regions: [
        {
          region: 'Tuscany',
          recipes: [
            {
              id: 1,
              name: 'Ribollita',
              imageUrl: null,
              averageRating: 4.5,
            },
          ],
        },
        {
          region: 'Sicily',
          recipes: [
            {
              id: 2,
              name: 'Caponata',
              imageUrl: null,
              averageRating: 4,
            },
          ],
        },
      ],
    },
    {
      country: 'Japan',
      regions: [
        {
          region: 'Kansai',
          recipes: [
            {
              id: 3,
              name: 'Okonomiyaki',
              imageUrl: null,
              averageRating: 5,
            },
          ],
        },
      ],
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Explore],
      providers: [
        provideRouter([]),
        {
          provide: RecipeOriginApi,
          useValue: { getGrouped: () => of(groups) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Explore);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('renders countries, regions and their recipes', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Italy');
    expect(text).toContain('Tuscany');
    expect(text).toContain('Ribollita');
    expect(text).toContain('Japan');
    expect(text).toContain('Kansai');
  });

  it('filters the hierarchy by country', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const country = compiled.querySelector<HTMLSelectElement>('#country-filter')!;

    country.value = 'Japan';
    country.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const text = compiled.textContent ?? '';
    expect(text).toContain('Japan');
    expect(text).toContain('Kansai');
    expect(text).not.toContain('Tuscany');
    expect(text).not.toContain('Ribollita');
  });
});
