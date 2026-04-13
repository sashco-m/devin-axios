'use strict';

import AxiosError from '../core/AxiosError.js';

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
