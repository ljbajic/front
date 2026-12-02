import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthStorage } from './auth-storage';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(AuthStorage).token;

  if (!token) {
    return next(request);
  }

  return next(
    request.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    }),
  );
};
