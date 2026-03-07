/**
 * Angular Dev Server Proxy Configuration
 *
 * Reads the backend port from the project's root .env file so we don't
 * hardcode the target URL here.
 *
 * Usage: referenced via "proxyConfig": "proxy.conf.js" in angular.json
 */
const path = require('path');

// Load .env from the monorepo root (one level above the /frontend folder)
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const BACKEND_PORT = process.env.PORT || 3000;
const BACKEND_HOST = process.env.BACKEND_HOST || 'localhost';
const target = `http://${BACKEND_HOST}:${BACKEND_PORT}`;

console.log(`[proxy] Forwarding /api/v1/* → ${target}`);

const API_PATHS = [
  '/api/v1/auth',
  '/api/v1/campaigns',
  '/api/v1/donors',
  '/api/v1/donations',
  '/api/v1/institutions',
  '/api/v1/deposits',
  '/api/v1/fiscal',
];

module.exports = API_PATHS.reduce((config, apiPath) => {
  config[apiPath] = {
    target,
    secure: false,
    changeOrigin: true,
  };
  return config;
}, {});
