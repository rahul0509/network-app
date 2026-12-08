import { HttpHandlerFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { Injector, runInInjectionContext } from '@angular/core';
import { of } from 'rxjs';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';

class MockAuthService {
  getAccessTokenCalls = 0;

  getAccessToken(): string {
    this.getAccessTokenCalls++;
    return 'test-access-token';
  }

  refreshAccessToken() {
    return of('new-access-token');
  }

  logout(): void {}
}

describe('AuthInterceptor', () => {
  let authService: MockAuthService;
  let injector: Injector;

  beforeEach(() => {
    authService = new MockAuthService();
    injector = Injector.create({
      providers: [{ provide: AuthService, useValue: authService }],
    });
  });

  it('adds the access token to non-auth requests', () => {
    let interceptedRequest: HttpRequest<unknown> | undefined;
    const next: HttpHandlerFn = (request) => {
      interceptedRequest = request;
      return of(new HttpResponse());
    };

    runInInjectionContext(injector, () =>
      authInterceptor(new HttpRequest('GET', '/api/data'), next).subscribe(),
    );

    expect(interceptedRequest?.headers.get('Authorization')).toBe('Bearer test-access-token');
  });

  it('does not add the access token to auth requests', () => {
    let interceptedRequest: HttpRequest<unknown> | undefined;
    const next: HttpHandlerFn = (request) => {
      interceptedRequest = request;
      return of(new HttpResponse());
    };

    runInInjectionContext(injector, () =>
      authInterceptor(new HttpRequest('POST', '/api/auth/login', {}), next).subscribe(),
    );

    expect(interceptedRequest?.headers.has('Authorization')).toBeFalse();
    expect(authService.getAccessTokenCalls).toBe(0);
  });
});
