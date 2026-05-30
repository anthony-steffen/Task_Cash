import { requireExplicitConfirmation } from '../src/common/utils/policy';

describe('business policies', () => {
  it('requires explicit confirmation for statement reopen', () => {
    expect(() => requireExplicitConfirmation(false)).toThrow('EXPLICIT_CONFIRMATION_REQUIRED');
    expect(() => requireExplicitConfirmation(true)).not.toThrow();
  });
});
