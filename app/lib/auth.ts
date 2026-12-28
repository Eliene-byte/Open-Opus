export type Account =
  | { kind: 'discord'; id: string; name: string; avatar: string }
  | { kind: 'guest' };

export const ACCOUNT_KEY = 'op.account';

export function readAccount(): Account | null {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Account;
    if (parsed && (parsed.kind === 'discord' || parsed.kind === 'guest')) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function saveAccount(account: Account) {
  try {
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
  } catch {
    /* armazenamento indisponível */
  }
}

export function clearAccount() {
  try {
    localStorage.removeItem(ACCOUNT_KEY);
  } catch {
    /* armazenamento indisponível */
  }
}

export function b64urlDecode(value: string): string {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
