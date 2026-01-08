export function setToken(token: string) {
  localStorage.setItem("token", token);
}
export function getToken() {
  return localStorage.getItem("token");
}
export function clearToken() {
  localStorage.removeItem("token");
}

function padBase64(input: string) {
  const pad = input.length % 4;
  if (!pad) return input;
  return input + "=".repeat(4 - pad);
}

export function decodeToken(token: string): Record<string, any> | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const normalized = padBase64(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(atob(normalized));
  } catch {
    return null;
  }
}
