import { inject, effect, untracked } from '@angular/core';
import { AdminReservationsFacade } from '../application/admin-reservations.facade';
import { reservationToEvent } from '../application/calendar-presenter';
import { withinClinicHours } from '../../../features/reservations/application/clinic-time';
import { Component, signal, ChangeDetectorRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CalendarOptions, DateSelectArg, EventClickArg, EventApi, DateSpanApi } from '@fullcalendar/core';
import interactionPlugin from '@fullcalendar/interaction';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import { FullCalendarModule } from '@fullcalendar/angular';
import { MatDialog } from '@angular/material/dialog';
import { EventListComponent } from './dialog/event-list/event-list.component';
import { EventCreateByHoursComponent } from './dialog/event-create-by-hours/event-create-by-hours.component';


@Component({
  selector: 'app-schedules',
  providers: [AdminReservationsFacade],
  imports: [
    CommonModule,
    FullCalendarModule,
  ],
  templateUrl: './schedules.component.html',
  styleUrl: './schedules.component.scss',
  standalone: true,
})
export class SchedulesComponent implements OnInit {
  private readonly facade = inject(AdminReservationsFacade);
  calendarVisible = signal(true);
  readonly isLoading = this.facade.loading;
  readonly error = this.facade.error;

  calendarOptions = signal<CalendarOptions>({
    plugins: [
      interactionPlugin,
      dayGridPlugin,
      timeGridPlugin,
      listPlugin,
    ],
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek'
    },
    initialView: 'timeGridWeek',
    events: [],
    weekends: true,
    editable: false,
    selectable: true,
    selectMirror: true,
    dayMaxEvents: true,
    height: 'auto',
    aspectRatio: 1.8,
    timeZone: 'local',
    businessHours: {
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: '07:00',
      endTime: '20:00',
    },
    slotMinTime: '06:00',
    slotMaxTime: '21:00',
    slotDuration: '00:30:00',
    allDaySlot: false,
    eventTimeFormat: {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    },
    eventDisplay: 'block',
    eventContent: this.customEventContent.bind(this),
    selectAllow: this.validateSelection.bind(this),
    eventAllow: this.validateEvent.bind(this),
    select: this.handleDateSelect.bind(this),
    eventClick: this.handleEventClick.bind(this),
    eventsSet: this.handleEvents.bind(this),
    datesSet: this.handleDateRangeChange.bind(this)
  });
  currentEvents = signal<EventApi[]>([]);

  constructor(
    private readonly changeDetector: ChangeDetectorRef,
    private readonly dialog: MatDialog,
  ) {
    effect(() => {
      const hours = this.facade.hours();
      const events = this.facade.data().map(reservationToEvent).filter(event => event !== null);
      untracked(() => this.calendarOptions.update(options => ({...options, events, ...(hours ? {businessHours: {daysOfWeek: hours.days ?? [1,2,3,4,5], startTime: hours.start, endTime: hours.end}, slotDuration: {minutes: hours.slotDurationMinutes ?? 30}} : {})})));
    });
  }

  ngOnInit(): void {
    this.loadReservations();
  }

  private loadReservations(): void { this.facade.loadCalendar(); }

  private customEventContent(arg: any): string {
    return [arg.timeText, arg.event.extendedProps.client, arg.event.extendedProps.animal].filter(Boolean).join(' - ');
  }

  private validateSelection(span: DateSpanApi): boolean {
    return withinClinicHours(span.start, span.end, this.facade.hours());
  }

  private validateEvent(event: any): boolean {
    return withinClinicHours(event.start, event.end, this.facade.hours());
  }

  public handleDateSelect(selectInfo: DateSelectArg) {
    const dialogRef = this.dialog.open(EventCreateByHoursComponent, {
      data: {
        start: selectInfo.startStr,
        end: selectInfo.endStr,
        allDay: selectInfo.allDay,
      },
      width: '400px',
    });
  
    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        const calendarApi = selectInfo.view.calendar;
        calendarApi.unselect();
        
        // Refresh events after creation
        this.loadReservations();
      }
    });
  }

  private handleEventClick(clickInfo: EventClickArg): void {
    const dialogRef = this.dialog.open(EventListComponent, {
      data: {
        event: clickInfo.event.toPlainObject()
      },
      width: '600px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result === 'refresh') {
        this.loadReservations();
      }
    });
  }

  private handleEvents(events: EventApi[]): void {
    this.currentEvents.set(events);
    this.changeDetector.detectChanges();
  }

  private handleDateRangeChange(info: any): void {
    // Optional: Load events for visible range
    //console.log('Date range changed', info.start, info.end);
  }

}
