'use strict';

// @ts-expect-error -- AxiosError.js has not yet been migrated to TypeScript
import AxiosErrorImport from '../core/AxiosError.js';

/**
 * Type declaration for the un-migrated AxiosError class.
 * This will be removed once lib/core/AxiosError.js is migrated to TypeScript.
 */
declare class AxiosErrorType extends Error {
  constructor(
    message?: string,
    code?: string,
    config?: unknown,
    request?: unknown,
    response?: unknown
  );
  name: string;
  isAxiosError: boolean;
  code?: string;
  config?: unknown;
  request?: unknown;
  response?: unknown;
  status?: number;
  toJSON(): object;
  static from(
    error: Error,
    code?: string,
    config?: unknown,
    request?: unknown,
    response?: unknown,
    customProps?: object
  ): AxiosErrorType;
  static ERR_BAD_OPTION_VALUE: string;
  static ERR_BAD_OPTION: string;
  static ECONNABORTED: string;
  static ETIMEDOUT: string;
  static ERR_NETWORK: string;
  static ERR_FR_TOO_MANY_REDIRECTS: string;
  static ERR_DEPRECATED: string;
  static ERR_BAD_RESPONSE: string;
  static ERR_BAD_REQUEST: string;
  static ERR_CANCELED: string;
  static ERR_NOT_SUPPORT: string;
  static ERR_INVALID_URL: string;
}

const AxiosError: typeof AxiosErrorType = AxiosErrorImport as typeof AxiosErrorType;

class CanceledError extends AxiosError {
  declare name: 'CanceledError';
  __CANCEL__: boolean;

  /**
   * A `CanceledError` is an object that is thrown when an operation is canceled.
   *
   * @param message The message.
   * @param config The config.
   * @param request The request.
   *
   * @returns The created error.
   */
  constructor(message?: string | null, config?: unknown, request?: unknown) {
    super(message == null ? 'canceled' : message, AxiosError.ERR_CANCELED, config, request);
    this.name = 'CanceledError';
    this.__CANCEL__ = true;
  }
}

export default CanceledError;
