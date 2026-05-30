export function requireExplicitConfirmation(confirmed: boolean): void {
  if (!confirmed) {
    throw new Error('EXPLICIT_CONFIRMATION_REQUIRED');
  }
}
