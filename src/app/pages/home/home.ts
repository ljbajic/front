import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../services/authService';

interface Recipe {
  id: number;
  name: string;
  imageUrl?: string | null;
  averageRating?: number | null;
}

@Component({
  imports: [RouterLink],
  selector: 'app-home',
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly username = this.auth.username;

  protected popularRecipes: Recipe[] = [];
  protected newestRecipes: Recipe[] = [];
  protected makeableRecipes: Recipe[] = [];
  protected loading = true;
  protected errorMessage = '';

  private readonly apiUrl = 'http://localhost:8080/api/recipes';

  private readonly testRecipes: Recipe[] = [
      { id: 1, name: 'Pasta sa paradajzom', averageRating: 4.8 },
      { id: 2, name: 'Povrtna čorba', averageRating: 4.5 },
  ] ;

  constructor() {
    /*
    if (!this.username()) {
      this.loading = false;
      void this.router.navigate(['/login']);
      return;
    }
    */

    this.popularRecipes = this.testRecipes;
    this.newestRecipes = this.testRecipes;
    this.makeableRecipes = this.testRecipes;
    this.loading = false;
    /*
    const token = this.auth.getToken();
    const headers = token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : undefined;
    
    forkJoin({
      popular: this.http.get<Recipe[]>(`${this.apiUrl}/popular`, { headers }),
      newest: this.http.get<Recipe[]>(`${this.apiUrl}/newest`, { headers }),
      makeable: this.http.get<Recipe[]>(`${this.apiUrl}/can-make`, { headers }),
    }).subscribe({
      next: ({ popular, newest, makeable }) => {
        this.popularRecipes = popular;
        this.newestRecipes = newest;
        this.makeableRecipes = makeable;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Recepti trenutno nisu dostupni.';
        this.loading = false;
      },
    
    });
    */
  }
}