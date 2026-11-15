import { ClinicHours } from '../../../features/reservations/models/reservation.model';
import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, of, catchError, switchMap, tap, finalize } from 'rxjs';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { UserService } from '../../../core/services/user.service';
import { ReservationService } from '../../../core/services/reservation.service';

@Component({
  selector: 'app-agenda',
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './agenda.component.html',
  styleUrl: './agenda.component.scss'
})
export class AgendaComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly selection$ = new Subject<string>();
  public error: string | null = null;
  public reservationsLoading = false;
  public isLoading = true;
  public clinicHours: ClinicHours | null = null;
  public employees: any[] = [];
  public filteredEmployees: any[] = [];
  public showEmployeeList = false;
  public selectedEmployee: any = null;
  public selectedEmployeeReservations: any[] = [];

  constructor(
    private readonly userService: UserService,
    private readonly reservationService: ReservationService
  ) {}

  ngOnInit(): void {
    this.reservationService.getClinicHours().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({next: hours => this.clinicHours = hours, error: () => this.error = 'Não foi possível carregar o horário da clínica.'});
    this.selection$.pipe(
      switchMap(id => {
        this.reservationsLoading = true;
        this.error = null;
        this.selectedEmployeeReservations = [];
        const today = new Date();
        const date = [today.getFullYear(), String(today.getMonth()+1).padStart(2,'0'), String(today.getDate()).padStart(2,'0')].join('-');
        return this.reservationService.getReservations(id, date).pipe(
          catchError(() => { this.error = 'Não foi possível carregar a agenda.'; return of([]); }),
          finalize(() => this.reservationsLoading = false)
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(reservations => this.selectedEmployeeReservations = reservations);
    this.userService.getAllEmployees().pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.isLoading = false)).subscribe({ next: (employees) => {
      this.employees = employees;
      this.filteredEmployees = employees;
    }, error: () => this.error = "Não foi possível carregar a equipa." });
  }

  public searchEmployeeByName(name: string): void {
    const filterValue = name.trim().toLowerCase();
    this.filteredEmployees = this.employees.filter(emp =>
      (emp.name ?? '').toLowerCase().includes(filterValue)
    );
  }

  public onEmployeeSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchEmployeeByName(value);
  }

  public onEmployeeFocus() {
    this.showEmployeeList = true;
  }

  public onEmployeeBlur() {
    // Pequeno delay para permitir clique na lista antes de esconder
    setTimeout(() => this.showEmployeeList = false, 150);
  }

  public selectEmployee(emp: any) {
    this.selectedEmployee = emp;
    this.showEmployeeList = false;
    this.fetchEmployeeReservationsForToday(emp);
  }

  private fetchEmployeeReservationsForToday(emp: {id: string}) {
    this.selection$.next(emp.id);
  }
}
