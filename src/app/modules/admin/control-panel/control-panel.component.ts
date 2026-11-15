import { AdminReservationsFacade } from '../application/admin-reservations.facade';
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { EventListComponent } from '../schedules/dialog/event-list/event-list.component';

@Component({
  selector: 'app-control-panel',
  providers: [AdminReservationsFacade],
  imports: [CommonModule, TranslateModule, MatIconModule],
  templateUrl: './control-panel.component.html',
  styleUrl: './control-panel.component.scss',
})
export class ControlPanelComponent implements OnInit {
  public get userInfo() { return this.facade.user(); }
  public get totalClients() { return this.facade.totalClients(); }
  public get totalEmployees() { return this.facade.totalEmployees(); }
  public get totalAnimals() { return this.facade.totalAnimals(); }
  public get recentPendingReservations() { return this.facade.recentPending; }
  public get todaysReservations() { return this.facade.today; }

  constructor(
    private dialog: MatDialog
  ) {}

  private readonly facade = inject(AdminReservationsFacade);
  public get isLoading() { return this.facade.loading(); }
  public get error() { return this.facade.error(); }
  ngOnInit(): void { this.load(); }
  public load(): void { this.facade.loadDashboard(); }

  public openDetailsReserva(reserva: any) {
    this.dialog.open(EventListComponent, {
      data: { reserva }, 
      width: '600px'
    });
  }

  toggleCalendar() {
    console.log('calendar');
  }
}
