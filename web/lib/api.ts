// Small helpers for calling the backend services from the browser.

export type Role = "admin" | "editor";

export function getToken(): string | null {
  return localStorage.getItem("token");
}

export function saveToken(token: string) {
  localStorage.setItem("token", token);
}

export function logout() {
  localStorage.removeItem("token");
  window.location.href = "/login";
}

// Read the role from the JWT payload (the middle part, base64url-encoded).
// This only decides what the page shows; the backend still checks the token itself.
export function getRole(): Role | null {
  const token = getToken();
  if (!token) return null;
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).role ?? null;
  } catch {
    return null;
  }
}

// fetch() wrapper: adds the "/api" prefix, the JSON header and the Bearer token.
// If the token is missing or expired (401), send the user back to the login page.
export async function api(path: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers);
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body) headers.set("Content-Type", "application/json");

  const res = await fetch(`/api${path}`, { ...options, headers });
  if (res.status === 401 && token) logout();
  return res;
}
