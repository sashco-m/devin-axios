'use strict';

/**
 * Determines whether the given value is a cancellation object (i.e. thrown by a {@link CanceledError}).
 *
 * A value is considered a cancellation if it is truthy and carries the internal `__CANCEL__` flag.
 * This is used throughout axios to distinguish user-initiated cancellations from other errors.
 *
 * @param value - The value to test.
 * @returns A type-guard that narrows `value` to an object with `__CANCEL__: true`.
 */
export default function isCancel(value: unknown): value is { __CANCEL__: true } {
  return !!(value && (value as Record<string, unknown>).__CANCEL__);
}
