/**
 * Frontend environment configuration.
 *
 * The Angular dev-server proxy (proxy.conf.js) already forwards all
 * /api/v1/* requests to the NestJS backend using the PORT / BACKEND_HOST
 * values from the root .env file — so no absolute URL is needed in dev.
 *
 * For production builds, set apiBase to the full API origin, e.g.:
 *   apiBase: 'https://api.healcoin.pt'
 */
export const environment = {
  production: false,

  apiUrl: 'http://localhost:3000',
  /** Base path for all REST API calls. In dev, the proxy handles forwarding. */
  apiBase: '/api/v1',
  polygonScannerUrl: 'https://amoy.polygonscan.com/tx',
};
