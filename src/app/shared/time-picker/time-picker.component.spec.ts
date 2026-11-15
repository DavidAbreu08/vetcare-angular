import { TestBed } from '@angular/core/testing';
import { SimpleChange } from '@angular/core';
import { Subject, of } from 'rxjs';
import { TimePickerComponent } from './time-picker.component';
import { ReservationService } from '../../core/services/reservation.service';
import { Reservation } from '../../features/reservations/models/reservation.model';

describe('time picker request coordination', () => {
  it('cancels the prior employee request and computes strings instead of treating entities as slots', () => {
    const previous = new Subject<Reservation[]>();
    const current = new Subject<Reservation[]>();
    const service = { getReservations: jasmine.createSpy().and.returnValues(previous,current), getClinicHours: () => of({start:'09:00',end:'10:30',slotDurationMinutes:30,bufferMinutes:0}) };
    const picker = TestBed.runInInjectionContext(() => new TimePickerComponent(service as unknown as ReservationService));
    picker.selectedDate = '2030-01-07'; picker.selectedEmployee = 'first';
    picker.ngOnChanges({selectedEmployee: new SimpleChange(null,'first',true)});
    expect(previous.observed).toBeTrue();
    picker.selectedEmployee = 'second'; picker.ngOnChanges({selectedEmployee: new SimpleChange('first','second',false)});
    expect(previous.observed).toBeFalse();
    current.next([{ timeStart:'09:30',timeEnd:'10:00' } as Reservation]); current.complete();
    expect(picker.availableSlots).toEqual(['09:00','10:00']);
    expect(picker.loading).toBeFalse();
  });
});
