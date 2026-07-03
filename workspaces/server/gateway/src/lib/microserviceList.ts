// Ensure .env is loaded before reading HOST_IP — this module is imported
// before app.ts calls dotenv.config(), so load it here too (idempotent).
require("dotenv").config();

// Host advertised to the client as the address to reach the gateway. Set
// HOST_IP=192.168.1.43 (etc.) for LAN access; defaults to localhost otherwise.
// NOTE: this is only what the client connects to — the gateway's internal
// proxy to each microservice still uses localhost (same machine).
const DOMAIN = process.env.HOST_IP || "localhost";

export const services = [
  //{
  //  name: "template",
  //  port: 3002,
  //  isTokenRequired: false,
  //},
  {
    domain: DOMAIN,
    name: "user-management",
    port: 8102,
    isTokenRequired: false,
  },
  {
    domain: DOMAIN,
    name: "server-management",
    port: 8103,
    isTokenRequired: false,
  },
  {
    domain: DOMAIN,
    name: "channel-management",
    port: 8104,
    isTokenRequired: false,
  },
  {
    domain: DOMAIN,
    name: "role-management",
    port: 8105,
    isTokenRequired: false,
  },
  {
    domain: DOMAIN,
    name: "log-management",
    port: 8106,
    isTokenRequired: false,
  },
  {
    domain: DOMAIN,
    name: "project-management",
    port: 8107,
    isTokenRequired: false,
  },
];
