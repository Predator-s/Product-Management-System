import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Category } from '../models';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/categories`;

  list(search?: string): Observable<Category[]> {
    let params = new HttpParams();
    if (search) params = params.set('search', search);
    return this.http.get<Category[]>(this.url, { params });
  }

  create(name: string): Observable<Category> {
    return this.http.post<Category>(this.url, { name });
  }

  update(id: number, name: string): Observable<Category> {
    return this.http.put<Category>(`${this.url}/${id}`, { name });
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
