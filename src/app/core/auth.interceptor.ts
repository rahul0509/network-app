import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const attachAccessToken = (request: HttpRequest<unknown>, accessToken: string | null) =>
  accessToken
    ? request.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } })
    : request;

export const authInterceptor: HttpInterceptorFn = (outgoingRequest, handleNext) => {
  const authService = inject(AuthService);

  // Never attach a token or try refreshing for the auth endpoints themselves
  if (outgoingRequest.url.includes('/auth/')) {
    return handleNext(outgoingRequest);
  }

  const requestWithToken = attachAccessToken(outgoingRequest, authService.getAccessToken());

  return handleNext(requestWithToken).pipe(
    catchError((httpError: HttpErrorResponse) => {
      if (httpError.status !== 401) {
        return throwError(() => httpError);
      }

      return authService.refreshAccessToken().pipe(
        switchMap((newAccessToken) =>
          handleNext(attachAccessToken(outgoingRequest, newAccessToken)),
        ),
        catchError((refreshFailure) => {
          authService.logout();
          return throwError(() => refreshFailure);
        }),
      );
    }),
  );
};