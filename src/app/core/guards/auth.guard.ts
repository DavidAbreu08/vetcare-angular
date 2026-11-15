import { Injectable } from '@angular/core';
import {
  CanActivate,
  CanActivateChild,
  Router,
  RouterStateSnapshot,
  ActivatedRouteSnapshot,
} from '@angular/router';
import { AuthService } from '../../modules/auth/auth.service';
@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate, CanActivateChild {
  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}
  canActivate(_route: ActivatedRouteSnapshot, state: RouterStateSnapshot) {
    return (
      this.auth.isLoggedIn() ||
      this.router.createUrlTree(['/auth/login'], {
        queryParams: { returnUrl: state.url },
      })
    );
  }
  canActivateChild(route: ActivatedRouteSnapshot, state: RouterStateSnapshot) {
    return this.canActivate(route, state);
  }
}
