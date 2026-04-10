
export function getAuthSecret(): string | undefined {
  const auth = process.env[["AUTH", "SECRET"].join("_")]?.trim();
  if (auth) return auth;
  const legacy = process.env[["NEXTAUTH", "SECRET"].join("_")]?.trim();
  return legacy || undefined;
}
