import { ClientAppointmentsFacade } from '../application/client-appointments.facade';
import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { 
  addMonths, subMonths, addWeeks, subWeeks, addDays, subDays,
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval,
  format,
  getDay
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { MatDialog } from '@angular/material/dialog';
import { ScheduleEventComponent } from './dialog/schedule-event/schedule-event.component';


type ViewMode = 'month' | 'week' | 'day';

@Component({
  selector: 'app-appointments',
  providers: [ClientAppointmentsFacade],
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './appointments.component.html',
  styleUrl: './appointments.component.scss',
  standalone: true,
})
export class AppointmentsComponent implements OnInit{
  public currentDate: Date = new Date();
  public days: Date[] = [];
  public weekDays: string[] = [];
  public viewMode: ViewMode = 'month';

  public get userInfo() { return this.facade.user(); }
  public readonly dialog = inject(MatDialog);

  constructor(
  ) {
    this.updateCalendar();
  }

  private readonly facade = inject(ClientAppointmentsFacade);
  private readonly destroyRef = inject(DestroyRef);
  public get isLoading() { return this.facade.loading(); }
  public get error() { return this.facade.error(); }
  public get futureAppointments() { return this.facade.history.active; }
  ngOnInit(): void { this.load(); }
  public load(): void { this.facade.loadCalendar(); }

  public changeCalendarType(type: ViewMode): void {
    this.viewMode = type;
    this.updateCalendar();
  }

  public  updateCalendar() {
    const weekStart = startOfWeek(new Date());
    this.weekDays = Array.from({ length: 7 }, (_, i) => 
      format(addDays(weekStart, i), 'EEE', { locale: ptBR }) 
    );

    if (this.viewMode === 'month') {
      this.generateMonthView();
    } else if (this.viewMode === 'week') {
      const start = startOfWeek(this.currentDate);
      const end = endOfWeek(this.currentDate);
      this.days = eachDayOfInterval({ start, end });
    } else {
      this.days = [this.currentDate];
    }
  }

  public generateMonthView() {
    const start = startOfMonth(this.currentDate);
    const end = endOfMonth(this.currentDate);
    const firstDayOfMonthIndex = getDay(start); 
    const startOfWeekDate = subDays(start, firstDayOfMonthIndex);
    const endOfWeekDate = endOfWeek(end);

    this.days = eachDayOfInterval({ start: startOfWeekDate, end: endOfWeekDate });
  }

  public previous() {
    if (this.viewMode === 'month') {
      this.currentDate = subMonths(this.currentDate, 1);
    } else if (this.viewMode === 'week') {
      this.currentDate = subWeeks(this.currentDate, 1);
    } else {
      this.currentDate = subDays(this.currentDate, 1);
    }
    this.updateCalendar();
  }

  public next() {
    if (this.viewMode === 'month') {
      this.currentDate = addMonths(this.currentDate, 1);
    } else if (this.viewMode === 'week') {
      this.currentDate = addWeeks(this.currentDate, 1);
    } else {
      this.currentDate = addDays(this.currentDate, 1);
    }
    this.updateCalendar();
  }

  public getTitle(): string {
    if (this.viewMode === 'month') {
      return format(this.currentDate, 'MMMM yyyy', { locale: ptBR }); 
    } else if (this.viewMode === 'week') {
      return `Semana de ${format(this.currentDate, 'd MMM yyyy', { locale: ptBR })}`;
    } else {
      return format(this.currentDate, 'EEEE, d MMMM yyyy', { locale: ptBR });
    }
  }

  public formatDate(date: Date): string {
    return format(date, 'd');
  }

  public formatDateNormal(date: Date): string {
    return format(date, 'yyyy-MM-dd');
  }

  public isCurrentMonth(date: Date): boolean {
    return format(date, 'MM-yyyy') === format(this.currentDate, 'MM-yyyy');
  }

  public isToday(date: Date): boolean {
    return format(date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
  }

  public isPastDay(day: Date): boolean {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const compareDay = new Date(day);
    compareDay.setHours(0, 0, 0, 0);
    return compareDay < today;
  }

  public isSelected(date: string): void {
    if (!this.userInfo || this.isLoading) return;
    const hours = this.facade.hours();
    if (!hours || !(hours.days ?? [1,2,3,4,5]).includes(new Date(date+'T12:00:00').getDay())) return;
    const ref = this.dialog.open(ScheduleEventComponent, {
      width: '800px',
      data: {
        date: date,
        id: this.userInfo.id,
        hours: this.facade.hours()
      }
    });
    ref.afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(changed => { if (changed) this.load(); });
  }

  public hasAppointment(day: Date): boolean {
    const dayStr = this.formatDateNormal(day);
    return this.futureAppointments.some(a => a.date.slice(0,10) === dayStr);
  }
}
