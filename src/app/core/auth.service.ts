import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, shareReplay, tap } from 'rxjs';

export type UserRole = 'admin' | 'user';

export interface AuthenticatedUser {
  readonly id: string;
  readonly email: string;
  readonly role: UserRole;
}

interface LoginResponse {
  readonly token: string;
  user: AuthenticatedUser;
}

const authApiUrl = 'http://localhost:3000/api/auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly httpClient = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly accessTokenState = signal<string | null>(null);
  private readonly userState = signal<AuthenticatedUser | null>(null);

  readonly currentUser = this.userState.asReadonly();
  readonly isLoggedIn = computed(() => !!this.accessTokenState());
  readonly currentRole = computed(() => this.userState()?.role ?? null);

  // Shared in-flight request so parallel 401 responses trigger only one refresh call
  private ongoingRefreshRequest$: Observable<string> | null = null;

  getAccessToken(): string | null {
    return this.accessTokenState();
  }

  login(email: string, password: string, keepLoggedIn: boolean): Observable<LoginResponse> {
    return this.httpClient
      .post<LoginResponse>(
        `${authApiUrl}/login`,
        { email, password, keepLoggedIn },
        { withCredentials: true },
      )
      .pipe(tap((loginResponse) => this.startSession(loginResponse.token)));
  }
  refreshAccessToken(): Observable<string> {
    if (!this.ongoingRefreshRequest$) {
      this.ongoingRefreshRequest$ = this.httpClient
        .post<{ token: string }>(`${authApiUrl}/refresh`, {}, { withCredentials: true })
        .pipe(
          map((refreshResponse) => refreshResponse.token),
          tap((newAccessToken) => this.startSession(newAccessToken)),
          finalize(() => (this.ongoingRefreshRequest$ = null)),
          shareReplay(1),
        );
    }
    return this.ongoingRefreshRequest$;
  }

  // Runs once on app start so a page reload keeps the user logged in
  restoreSession(): Observable<boolean> {
    return this.refreshAccessToken().pipe(
      map(() => true),
      catchError(() => of(false)),
    );
  }

  logout(shouldRedirectToLogin = true): void {
    this.httpClient
      .post(`${authApiUrl}/logout`, {}, { withCredentials: true })
      .subscribe({ error: () => undefined });

    this.accessTokenState.set(null);
    this.userState.set(null);

    if (shouldRedirectToLogin) {
      this.router.navigate(['/login']);
    }
  }

  hasRole(...allowedRoles: UserRole[]): boolean {
    const role = this.currentRole();
    return !!role && allowedRoles.includes(role);
  }

  private startSession(accessToken: string): void {
    this.accessTokenState.set(accessToken);
    const tokenPayload = JSON.parse(atob(accessToken.split('.')[1]));
    this.userState.set({
      id: tokenPayload.userId,
      email: tokenPayload.email,
      role: tokenPayload.role,
    });
  }
}
