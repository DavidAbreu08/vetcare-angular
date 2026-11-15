import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import {
  Animal,
  CreateAnimalRequest,
  UpdateAnimalRequest,
} from '../models/animal.model';
@Injectable({ providedIn: 'root' })
export class AnimalsApiService {
  private readonly url = environment.api.url + '/animal';
  constructor(private readonly http: HttpClient) {}
  all() {
    return this.http.get<Animal[]>(this.url + '/all');
  }
  byOwner(id: string) {
    return this.http.get<Animal[]>(this.url + '/owner/' + id);
  }
  create(dto: CreateAnimalRequest) {
    return this.http.post<Animal>(this.url + '/create', dto);
  }
  update(id: string, dto: UpdateAnimalRequest) {
    return this.http.patch<Animal>(this.url + '/update/' + id, dto);
  }
}
