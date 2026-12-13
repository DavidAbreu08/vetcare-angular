export const environment = {
  production: false,
  appName: 'VetCare',
  /**
   * Base path of the VetCare API. Relative on purpose: in development the Angular dev server proxies
   * /api to the backend (proxy.conf.json), and in production a reverse proxy serves both on one origin.
   * Same origin keeps the refresh cookie (SameSite=Strict, Path=/api/vetcare/auth) working without CORS.
   */
  apiBaseUrl: '/api/vetcare',
};
