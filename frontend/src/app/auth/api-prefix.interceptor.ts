import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../environments/environment';

/**
 * Prepends the environment API URL to all requests starting with `/api`.
 * This allows services to use relative paths while supporting multiple hosts
 * (dev, staging, production) via environment configuration.
 *
 * Runs before authInterceptor so that Authorization header is still applied.
 */
export const apiPrefixInterceptor: HttpInterceptorFn = (req, next) => {
  // Only modify requests that start with the configured API base.
  if (req.url.startsWith(environment.apiBase)) {
    const prefixedUrl = `${environment.apiUrl}${req.url}`;
    const cloned = req.clone({
      url: prefixedUrl
    });
    return next(cloned);
  }

  return next(req);
};
