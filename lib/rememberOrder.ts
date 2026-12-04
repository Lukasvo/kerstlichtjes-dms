// The edit link is also kept in this browser, so a neighbour can reopen their order.
// Browser storage can be unavailable (private mode); the confirmation page shows the link anyway.
const PREFIX = 'kerstlichtjes-order:';

export function rememberOrder(houseId: string, token: string): void {
  try {
    window.localStorage.setItem(PREFIX + houseId, token);
  } catch {
    // ignore
  }
}

export function readRememberedOrder(houseId: string): string | null {
  try {
    return window.localStorage.getItem(PREFIX + houseId);
  } catch {
    return null;
  }
}

export function forgetOrder(houseId: string): void {
  try {
    window.localStorage.removeItem(PREFIX + houseId);
  } catch {
    // ignore
  }
}
