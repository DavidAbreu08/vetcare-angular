import { Injectable } from '@angular/core';
import { CanActivate, CanActivateChild, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../../modules/auth/auth.service';
import { UserRole } from '../../features/users/models/user.model';
@Injectable({ providedIn: 'root' })
export class RoleClientGuard implements CanActivate, CanActivateChild {
  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}
  canActivate() {
    return this.auth.getProfile().pipe(
      map((user) =>
        user.role === UserRole.Client
          ? true
          : this.router.parseUrl(this.auth.landingPage(user.role)),
      ),
      catchError(() => of(this.router.parseUrl('/auth/login'))),
    );
  }
  canActivateChild() {
    return this.canActivate();
  }
}
