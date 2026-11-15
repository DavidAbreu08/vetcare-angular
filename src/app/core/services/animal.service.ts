import { Injectable } from '@angular/core';
import { Subject, tap } from 'rxjs';
import { AnimalsApiService } from '../../features/animals/data-access/animals-api.service';
import {
  CreateAnimalRequest,
  UpdateAnimalRequest,
} from '../../features/animals/models/animal.model';
@Injectable({ providedIn: 'root' })
export class AnimalService {
  private readonly changes = new Subject<void>();
  readonly changes$ = this.changes.asObservable();
  constructor(private readonly api: AnimalsApiService) {}
  getAllAnimals() {
    return this.api.all();
  }
  getAnimalsByClient(id: string) {
    return this.api.byOwner(id);
  }
  addAnimal(dto: CreateAnimalRequest) {
    return this.api.create(dto).pipe(tap(() => this.changes.next()));
  }
  update(id: string, dto: UpdateAnimalRequest) {
    return this.api.update(id, dto).pipe(tap(() => this.changes.next()));
  }
}
