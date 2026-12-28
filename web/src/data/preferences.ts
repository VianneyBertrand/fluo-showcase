// What this device remembers. The names are those of the first Fluo, so the choices made there are kept. Storage refused by the browser only brings back the defaults.
export function remember(key: string, value: string) {
  try {
    localStorage.setItem(`vocab-${key}`, value);
  } catch {
    // nothing to do: the default comes back
  }
}

export function remembered<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const value = localStorage.getItem(`vocab-${key}`);
    return allowed.find((choice) => choice === value) ?? fallback;
  } catch {
    return fallback;
  }
}
