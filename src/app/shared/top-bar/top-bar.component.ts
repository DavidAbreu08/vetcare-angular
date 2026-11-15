import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  Inject,
  OnInit,
  PLATFORM_ID,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { catchError, distinctUntilChanged, merge, of, switchMap } from 'rxjs';
import { AuthService } from '../../modules/auth/auth.service';
import { ReservationService } from '../../core/services/reservation.service';
import { UserRole } from '../../features/users/models/user.model';
interface Notification {
  key: string;
  message: string;
  link: string;
  type: 'confirmed' | 'rescheduled';
}
@Component({
  selector: 'app-top-bar',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule],
  templateUrl: './top-bar.component.html',
  styleUrl: './top-bar.component.scss',
})
export class TopBarComponent implements OnInit {
  showNotifications = false;
  showProfileDropdown = false;
  notifications: Notification[] = [];
  private readonly destroyRef = inject(DestroyRef);
  constructor(
    private readonly elementRef: ElementRef,
    @Inject(PLATFORM_ID) private readonly platformId: object,
    private readonly auth: AuthService,
    private readonly reservations: ReservationService,
    private readonly router: Router,
  ) {}
  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.auth.profile$
      .pipe(
        distinctUntilChanged((a, b) => a?.id === b?.id && a?.role === b?.role),
        switchMap((user) =>
          user?.role === UserRole.Client
            ? merge(of(undefined), this.reservations.changes$).pipe(
                switchMap(() =>
                  this.reservations
                    .getReservationsByClient()
                    .pipe(catchError(() => of([]))),
                ),
              )
            : of([]),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((reservations) => {
        const cleared = this.cleared();
        this.notifications = reservations
          .filter(
            (r) =>
              new Date(r.end).getTime() >= Date.now() &&
              (r.status === 'confirmed' || r.status === 'rescheduled'),
          )
          .map((r) => ({
            key: r.id + ':' + r.status + ':' + r.start,
            message:
              'A sua consulta para o dia ' +
              r.date.slice(0, 10).split('-').reverse().join('/') +
              (r.status === 'confirmed'
                ? ' foi confirmada.'
                : ' foi reagendada.'),
            link: '/client/history',
            type: r.status as 'confirmed' | 'rescheduled',
          }))
          .filter((n) => !cleared.includes(n.key));
      });
  }
  private storageKey(): string {
    return 'clearedNotifications:' + this.auth.currentUser?.id;
  }
  private cleared(): string[] {
    try {
      const value: unknown = JSON.parse(
        localStorage.getItem(this.storageKey()) ?? '[]',
      );
      return Array.isArray(value)
        ? value.filter((x): x is string => typeof x === 'string')
        : [];
    } catch {
      return [];
    }
  }
  toggleNotifications(): void {
    this.showNotifications = !this.showNotifications;
    this.showProfileDropdown = false;
  }
  toggleProfileDropdown(): void {
    this.showProfileDropdown = !this.showProfileDropdown;
    this.showNotifications = false;
  }
  clearNotifications(): void {
    if (isPlatformBrowser(this.platformId))
      localStorage.setItem(
        this.storageKey(),
        JSON.stringify([
          ...new Set([
            ...this.cleared(),
            ...this.notifications.map((n) => n.key),
          ]),
        ]),
      );
    this.notifications = [];
  }
  logout(): void {
    this.auth.logout();
    this.router.navigate(['/auth/login']);
  }
  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.showNotifications = false;
      this.showProfileDropdown = false;
    }
  }
}
