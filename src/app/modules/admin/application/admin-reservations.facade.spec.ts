import { TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { AdminReservationsFacade } from './admin-reservations.facade';
import { ReservationService } from '../../../core/services/reservation.service';
import { UserService } from '../../../core/services/user.service';
import { AnimalService } from '../../../core/services/animal.service';
import { Reservation } from '../../../features/reservations/models/reservation.model';

describe('administrative view coordination', () => {
  let pending: Subject<Reservation[]>;
  let reservations: { getAllReservations: jasmine.Spy };
  let facade: AdminReservationsFacade;
  beforeEach(() => {
    pending = new Subject<Reservation[]>();
    reservations = { getAllReservations: jasmine.createSpy().and.returnValue(pending) };
    TestBed.configureTestingModule({ providers: [AdminReservationsFacade,
      { provide: ReservationService, useValue: reservations },
      { provide: UserService, useValue: { getUserProfile: () => of({id:'u'}), getAllClients: () => of([{}]), getAllEmployees: () => of([{},{}]) } },
      { provide: AnimalService, useValue: { getAllAnimals: () => of([]) } }
    ] });
    facade = TestBed.inject(AdminReservationsFacade);
  });
  it('loads one reservation dataset for both dashboard lists and ignores overlapping refresh', () => {
    facade.loadDashboard(); facade.loadDashboard();
    expect(reservations.getAllReservations).toHaveBeenCalledTimes(1);
    expect(facade.loading()).toBeTrue();
    pending.next([{ id:'p', date:'2030-01-01', timeStart:'10:00', status:'pending' } as Reservation]); pending.complete();
    expect(facade.loading()).toBeFalse();
    expect(facade.totalClients()).toBe(1);
    expect(facade.totalEmployees()).toBe(2);
    expect(facade.recentPending.map(r => r.id)).toEqual(['p']);
  });
  it('ends loading on failure and permits a retry', () => {
    facade.loadValidation(); pending.error(new Error('offline'));
    expect(facade.loading()).toBeFalse(); expect(facade.error()).toBeTruthy();
    reservations.getAllReservations.and.returnValue(of([]));
    facade.loadValidation();
    expect(facade.error()).toBeNull(); expect(facade.loading()).toBeFalse();
  });
});
