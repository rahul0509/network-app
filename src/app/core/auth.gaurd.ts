import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, CanMatchFn, Route, Router, RouterStateSnapshot } from '@angular/router';
import { AuthService, UserRole } from './auth.service';

export const authGuard: CanActivateFn = (
  routeSnapshot: ActivatedRouteSnapshot,
  routerState: RouterStateSnapshot,
) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.isLoggedIn()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: routerState.url } });
};

// Stops logged-in users from seeing the login page again
export const guestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.isLoggedIn() ? router.createUrlTree(['/dashboard']) : true;
};

// Reads allowed roles from route.data.allowedRoles; an empty list means any logged-in user
export const roleMatchGuard: CanMatchFn = (route: Route) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const allowedRoles = (route.data?.['allowedRoles'] ?? []) as UserRole[];

  if (!authService.isLoggedIn()) {
    return router.createUrlTree(['/login']);
  }

  const hasAccess = allowedRoles.length === 0 || authService.hasRole(...allowedRoles);
  return hasAccess ? true : router.createUrlTree(['/forbidden']);
};
export class AuthGaurd {}
