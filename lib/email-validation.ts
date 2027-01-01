export function isValidEmailAddress(value: string): boolean {
  const email = value.trim().toLowerCase();
  if (!email || email.length > 254) return false;

  if (email.includes("..") || email.startsWith(".") || email.includes(".@")) {
    return false;
  }

  const parts = email.split("@");
  if (parts.length !== 2) return false;

  const [localPart, domain] = parts;
  if (!localPart || localPart.length > 64 || domain.length > 253) {
    return false;
  }

  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(localPart)) {
    return false;
  }

  const labels = domain.split(".");
  if (labels.length < 2) return false;

  if (labels.some((label) =>
    !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label)
  )) {
    return false;
  }

  const tld = labels[labels.length - 1];
  return /^[a-z]{2,63}$/i.test(tld);
}

