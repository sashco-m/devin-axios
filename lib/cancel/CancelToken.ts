'use strict';

import CanceledError from './CanceledError.js';

type CancelListener = (reason: CanceledError) => void;

type Canceler = (message?: string, config?: unknown, request?: unknown) => void;

interface CancelablePromise<T> extends Promise<T> {
  cancel?: () => void;
}

/**
 * A `CancelToken` is an object that can be used to request cancellation of an operation.
 *
 * @param executor The executor function.
 *
 * @returns CancelToken
 */
class CancelToken {
  promise: Promise<CanceledError> & { then: <TResult1 = CanceledError>(onfulfilled?: ((value: CanceledError) => TResult1 | PromiseLike<TResult1>) | null) => CancelablePromise<TResult1> };
  reason?: CanceledError;
  _listeners: CancelListener[] | null;

  constructor(executor: (cancel: Canceler) => void) {
    if (typeof executor !== 'function') {
      throw new TypeError('executor must be a function.');
    }

    let resolvePromise!: (value: CanceledError) => void;

    this.promise = new Promise<CanceledError>(function promiseExecutor(resolve) {
      resolvePromise = resolve;
    }) as CancelToken['promise'];

    const token = this;

    this._listeners = null;

    // eslint-disable-next-line func-names
    this.promise.then((cancel: CanceledError) => {
      if (!token._listeners) return;

      let i = token._listeners.length;

      while (i-- > 0) {
        token._listeners[i](cancel);
      }
      token._listeners = null;
    });

    // eslint-disable-next-line func-names
    this.promise.then = <TResult1 = CanceledError>(onfulfilled?: ((value: CanceledError) => TResult1 | PromiseLike<TResult1>) | null): CancelablePromise<TResult1> => {
      let _resolve: CancelListener;
      // eslint-disable-next-line func-names
      const promise: CancelablePromise<TResult1> = new Promise<CanceledError>((resolve) => {
        token.subscribe(resolve);
        _resolve = resolve;
      }).then(onfulfilled) as CancelablePromise<TResult1>;

      promise.cancel = function reject() {
        token.unsubscribe(_resolve);
      };

      return promise;
    };

    executor(function cancel(message?: string, config?: unknown, request?: unknown) {
      if (token.reason) {
        // Cancellation has already been requested
        return;
      }

      token.reason = new CanceledError(message, config, request);
      resolvePromise(token.reason);
    });
  }

  /**
   * Throws a `CanceledError` if cancellation has been requested.
   */
  throwIfRequested(): void {
    if (this.reason) {
      throw this.reason;
    }
  }

  /**
   * Subscribe to the cancel signal
   */
  subscribe(listener: CancelListener): void {
    if (this.reason) {
      listener(this.reason);
      return;
    }

    if (this._listeners) {
      this._listeners.push(listener);
    } else {
      this._listeners = [listener];
    }
  }

  /**
   * Unsubscribe from the cancel signal
   */
  unsubscribe(listener: CancelListener): void {
    if (!this._listeners) {
      return;
    }
    const index = this._listeners.indexOf(listener);
    if (index !== -1) {
      this._listeners.splice(index, 1);
    }
  }

  toAbortSignal(): AbortSignal & { unsubscribe: () => void } {
    const controller = new AbortController();

    const abort = (err: CanceledError): void => {
      controller.abort(err);
    };

    this.subscribe(abort);

    const signal = controller.signal as AbortSignal & { unsubscribe: () => void };
    signal.unsubscribe = () => this.unsubscribe(abort);

    return signal;
  }

  /**
   * Returns an object that contains a new `CancelToken` and a function that, when called,
   * cancels the `CancelToken`.
   */
  static source(): { token: CancelToken; cancel: Canceler } {
    let cancel!: Canceler;
    const token = new CancelToken(function executor(c: Canceler) {
      cancel = c;
    });
    return {
      token,
      cancel,
    };
  }
}

export default CancelToken;
