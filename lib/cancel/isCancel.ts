'use strict';

export default function isCancel(value: unknown): value is { __CANCEL__: true } {
  return !!(value && (value as Record<string, unknown>).__CANCEL__);
}
