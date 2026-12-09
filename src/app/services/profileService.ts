import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { API_URL } from './api';
import { Observable, tap } from 'rxjs';
import { Recipe } from '../shared/recipe-card/recipe-card';

export interface ProfileData {
	id: number;
	username: string;
	image: string | null;
	region: string;
	biography: string;
	recipeCount: Number;
	popular: Recipe[];
	recent: Recipe[];
	favorite: Recipe[] | null;
}

@Service()
export class ProfileService {
  private http: HttpClient = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/users`;

	public getProfile(username: string): Observable<ProfileData> {
		return this.http
			.get<ProfileData>(`${this.apiUrl}/${username}`, {});
	}

	public uploadProfilePicture(username: string, file: File): Observable<void> {
		const formData = new FormData();
		formData.append('file', file);

		return this.http.post<void>(
			`${this.apiUrl}/${encodeURIComponent(username)}/profilePicture`,
			formData,
		);
	}

	public deleteProfilePicture(username: string): Observable<void> {
		return this.http.delete<void>(
			`${this.apiUrl}/${encodeURIComponent(username)}/profilePicture`,
		);
	}

  public save(): void {
    this.http
      .post(`${this.apiUrl}/ljbajic`, {})
      .pipe(tap(response => console.log(response)))
      .subscribe();
  }
}