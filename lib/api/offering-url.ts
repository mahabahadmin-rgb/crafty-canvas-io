export function isOfferingUrl(value: string) {
  if (!/^https:\/\/[^\s\\]+$/i.test(value) || value.length > 500) return false;
  try {
    const parsed = new URL(value);
    return Boolean(parsed.hostname) && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}
