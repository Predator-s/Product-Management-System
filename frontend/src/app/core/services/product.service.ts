import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Paginated, Product, ProductQuery } from '../models';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/products`;

  list(query: ProductQuery): Observable<Paginated<Product>> {
    let params = new HttpParams();
    if (query.page) params = params.set('page', query.page);
    if (query.pageSize) params = params.set('pageSize', query.pageSize);
    if (query.sort) params = params.set('sort', query.sort);
    if (query.search) params = params.set('search', query.search);
    if (query.category) params = params.set('category', query.category);
    return this.http.get<Paginated<Product>>(this.url, { params });
  }

  create(form: FormData): Observable<Product> {
    return this.http.post<Product>(this.url, form);
  }

  update(id: number, form: FormData): Observable<Product> {
    return this.http.put<Product>(`${this.url}/${id}`, form);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
