const base = (import.meta.env?.VITE_API_URL || "http://127.0.0.1:8000").replace(
  /\/$/,
  "",
);
export async function request(path: string, options: RequestInit = {}) {
  const response = await fetch(base + path, options);
  if (!response.ok) throw Error("FAVS API " + response.status);
  return response;
}
