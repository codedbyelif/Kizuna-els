// Gateway API base URL. In the browser we derive the host from the address bar
// (window.location.hostname) so the app works from BOTH http://localhost:8010
// and http://<lan-ip>:8010 without reconfiguration — the gateway is always on
// the same host that served the page. Falls back to NEXT_PUBLIC_HOST_IP /
// localhost during SSR where window is unavailable.
function resolveHost(): string {
  if (typeof window !== "undefined" && window.location?.hostname) {
    return window.location.hostname;
  }
  return process.env.NEXT_PUBLIC_HOST_IP || "localhost";
}

export const baseUrls = {
  get API() {
    return `http://${resolveHost()}:8001`;
  },
};
