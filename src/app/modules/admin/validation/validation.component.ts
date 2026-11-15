import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AdminReservationsFacade } from '../application/admin-reservations.facade';
import { CommonModule } from '@angular/common';
import { Component, OnInit, DestroyRef, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ReservationInfoComponent } from './dialog/reservation-info/reservation-info.component';

@Component({
  selector: 'app-validation',
  providers: [AdminReservationsFacade],
  imports: [CommonModule, MatIconModule, MatButtonModule, MatDialogModule],
  templateUrl: './validation.component.html',
  styleUrl: './validation.component.scss',
  standalone: true,
})
export class ValidationComponent implements OnInit {
  public get reservationsPending() { return this.facade.pending; }
  public get reservationsRescheduled() { return this.facade.rescheduled; }
  public get reservationsCancelled() { return this.facade.cancelled; }
  public get countPending() { return this.reservationsPending.length; }
  public get countRescheduled() { return this.reservationsRescheduled.length; }
  public get countCancelled() { return this.reservationsCancelled.length; }

  constructor(
    private readonly dialog: MatDialog
  ) {}

  private readonly facade = inject(AdminReservationsFacade);
  private readonly destroyRef = inject(DestroyRef);
  public get isLoading() { return this.facade.loading(); }
  public get error() { return this.facade.error(); }
  ngOnInit(): void { this.load(); }
  public load(): void { this.facade.loadValidation(); }

  public openDialogInfo(reservation: any, index: number): void {
    const ref = this.dialog.open(ReservationInfoComponent, {
      data: {
        reservation,
        index,
      },
    });
    ref.afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(changed => { if (changed) this.load(); });
  }


  // TODO: Verify implementation on update reservation status == 'rescheduled'
  public openDialogUpdate(reservation: any, index: number): void {
    const ref = this.dialog.open(ReservationInfoComponent, {
      data: {
        reservation,
        index,
      },
    });
    ref.afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(changed => { if (changed) this.load(); });
  }
}
