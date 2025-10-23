import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { FileItem, ItemsResponse, ErrorResponse } from '../models/file-item.model';

@Injectable({
  providedIn: 'root'
})
export class FileService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/items';

  getItems(parentId?: string | null): Observable<ItemsResponse> {
    let params = new HttpParams();
	params = params.set('parentId', parentId || 'null' );

    return this.http.get<ItemsResponse>(this.apiUrl, { params }).pipe(
      catchError(this.handleError)
    );
  }

  createFolder(name: string, parentId?: string | null): Observable<FileItem> {
    const body: any = { name, folder: true };
    if (parentId) {
      body.parentId = parentId;
    }
    return this.http.post<FileItem>(this.apiUrl, body).pipe(
      catchError(this.handleError)
    );
  }

  uploadFiles(files: FileList, parentId?: string | null): Observable<FileItem[]> {
    const formData = new FormData();

    Array.from(files).forEach(file => {
      formData.append('files', file);
    });

    if (parentId) {
      formData.append('parentId', parentId);
    }

    return this.http.post<FileItem[]>(this.apiUrl, formData).pipe(
      catchError(this.handleError)
    );
  }

  downloadFile(itemId: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${itemId}`, {
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  deleteItem(itemId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${itemId}`).pipe(
      catchError(this.handleError)
    );
  }

  updateItem(itemId: string, name?: string, parentId?: string): Observable<FileItem> {
    const body: any = {};
    if (name !== undefined) {
      body.name = name;
    }
    if (parentId !== undefined) {
      body.parentId = parentId;
    }
    return this.http.patch<FileItem>(`${this.apiUrl}/${itemId}`, body).pipe(
      catchError(this.handleError)
    );
  }

  getItemPath(itemId: string): Observable<ItemsResponse> {
    return this.http.get<ItemsResponse>(`${this.apiUrl}/${itemId}/path`).pipe(
      catchError(this.handleError)
    );
  }

  private handleError(error: any): Observable<never> {
    let errorMessage = 'An error occurred';

    if (error.error instanceof ErrorEvent) {
      errorMessage = `Error: ${error.error.message}`;
    } else if (error.error?.desc) {
      errorMessage = error.error.desc;
    } else {
      errorMessage = `Error Code: ${error.status}\nMessage: ${error.message}`;
    }

    console.error(errorMessage);
    return throwError(() => new Error(errorMessage));
  }
}
