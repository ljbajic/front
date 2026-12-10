import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  OriginCountryGroup,
  RecipeOriginApi,
} from '../../services/recipe-origin.api';
import { RecipeCard } from '../../shared/recipe-card/recipe-card';

@Component({
  imports: [FormsModule, RecipeCard],
  selector: 'app-explore',
  templateUrl: './explore.html',
  styleUrl: './explore.scss',
})
export class Explore implements OnInit {
  private readonly api = inject(RecipeOriginApi);

  protected readonly groups = signal<OriginCountryGroup[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly selectedCountry = signal('');
  protected readonly selectedRegion = signal('');

  protected readonly countries = computed(() =>
    this.groups().map(group => group.country),
  );

  protected readonly regions = computed(() => {
    const country = this.selectedCountry();
    const groups = country
      ? this.groups().filter(group => this.same(group.country, country))
      : this.groups();

    return [...new Set(
      groups.flatMap(group => group.regions.map(region => region.region)),
    )].sort((left, right) => left.localeCompare(right));
  });

  protected readonly visibleGroups = computed(() => {
    const country = this.selectedCountry();
    const region = this.selectedRegion();

    return this.groups()
      .filter(group => !country || this.same(group.country, country))
      .map(group => ({
        ...group,
        regions: group.regions.filter(
          current => !region || this.same(current.region, region),
        ),
      }))
      .filter(group => group.regions.length > 0);
  });

  ngOnInit(): void {
    this.api.getGrouped().subscribe({
      next: groups => {
        this.groups.set(groups);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load recipes by country and region.');
        this.loading.set(false);
      },
    });
  }

  protected onCountryChange(country: string): void {
    this.selectedCountry.set(country);
    this.selectedRegion.set('');
  }

  protected onRegionChange(region: string): void {
    this.selectedRegion.set(region);
  }

  private same(left: string, right: string): boolean {
    return left.toLowerCase() === right.toLowerCase();
  }
}
