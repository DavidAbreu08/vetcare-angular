import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter, SimpleChanges, OnChanges, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReservationService } from '../../core/services/reservation.service';
import { Subject, catchError, finalize, forkJoin, of, switchMap } from 'rxjs';
import { FormsModule } from '@angular/forms';
@Component({ selector: 'app-time-picker', standalone: true, imports: [CommonModule, FormsModule], templateUrl: './time-picker.component.html', styleUrl: './time-picker.component.scss' })
export class TimePickerComponent implements OnChanges {
  @Input() selectedDate!: string | Date;
  @Input() selectedEmployee!: string;
  @Output() timeSelected = new EventEmitter<string>();
  availableSlots: string[] = [];
  error: string | null = null;
  loading = false;
  private readonly destroyRef = inject(DestroyRef);
  private readonly selection$ = new Subject<{employee: string; date: string}>();
  constructor(private readonly reservationService: ReservationService) {
    this.selection$.pipe(switchMap(({employee, date}) => {
      this.availableSlots = [];
      this.error = null;
      if (!employee || !date) return of(null);
      this.loading = true;
      return forkJoin({ reservations: this.reservationService.getReservations(employee, date), hours: this.reservationService.getClinicHours() })
        .pipe(catchError(() => { this.error = 'Erro ao carregar horários.'; return of(null); }), finalize(() => this.loading = false));
    }), takeUntilDestroyed(this.destroyRef)).subscribe(result => {
      if (!result) return;
      const minutes = (value: string) => Number(value.slice(0,2))*60+Number(value.slice(3,5));
      const duration = result.hours.slotDurationMinutes ?? 30;
      if (duration <= 0 || !Number.isFinite(duration)) return;
      const buffer = result.hours.bufferMinutes ?? 15;
      const slots: string[] = [];
      for (let start = minutes(result.hours.start); start+duration <= minutes(result.hours.end); start += duration) {
        const occupied = result.reservations.some(r => start < minutes(r.timeEnd)+buffer && start+duration > minutes(r.timeStart)-buffer);
        if (!occupied) slots.push(String(Math.floor(start/60)).padStart(2,'0')+':'+String(start%60).padStart(2,'0'));
      }
      this.availableSlots = slots;
    });
  }
  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['selectedEmployee'] && !changes['selectedDate']) return;
    this.timeSelected.emit('');
    const value = this.selectedDate;
    const date = value instanceof Date
      ? [value.getFullYear(), String(value.getMonth()+1).padStart(2,'0'), String(value.getDate()).padStart(2,'0')].join('-')
      : value?.slice(0,10);
    if (date && !Number.isNaN(Date.parse(date)) && [0,6].includes(new Date(date+'T12:00:00').getDay())) {
      this.selection$.next({employee: '', date: ''});
      return;
    }
    this.selection$.next({employee: this.selectedEmployee, date: date || ''});
  }
  fetchAvailableSlots(): void { this.ngOnChanges({ selectedEmployee: {} as any }); }
  onSelect(time: string): void { this.timeSelected.emit(time); }
  handleSelect(event: Event): void { this.onSelect((event.target as HTMLSelectElement).value); }
}
