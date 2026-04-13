'use strict';

// @ts-expect-error -- utils.js has not yet been migrated to TypeScript
import utilsImport from '../utils.js';

interface UtilsType {
  forEach(
    obj: unknown,
    fn: (value: unknown, key: string | number, obj: unknown) => void,
    options?: { allOwnKeys?: boolean }
  ): void;
}

const utils: UtilsType = utilsImport as UtilsType;

export interface InterceptorHandler<V = unknown> {
  fulfilled: ((value: V) => V | Promise<V>) | null;
  rejected: ((error: unknown) => unknown) | null;
  synchronous: boolean;
  runWhen: ((config: V) => boolean) | null;
}

interface InterceptorOptions<V = unknown> {
  synchronous?: boolean;
  runWhen?: ((config: V) => boolean) | null;
}

class InterceptorManager<V = unknown> {
  handlers: (InterceptorHandler<V> | null)[];

  constructor() {
    this.handlers = [];
  }

  /**
   * Add a new interceptor to the stack
   *
   * @param {Function} fulfilled The function to handle `then` for a `Promise`
   * @param {Function} rejected The function to handle `reject` for a `Promise`
   * @param {Object} options The options for the interceptor, synchronous and runWhen
   *
   * @return {Number} An ID used to remove interceptor later
   */
  use(
    fulfilled?: ((value: V) => V | Promise<V>) | null,
    rejected?: ((error: unknown) => unknown) | null,
    options?: InterceptorOptions<V>
  ): number {
    this.handlers.push({
      fulfilled: fulfilled || null,
      rejected: rejected || null,
      synchronous: options ? options.synchronous || false : false,
      runWhen: options ? options.runWhen || null : null,
    });
    return this.handlers.length - 1;
  }

  /**
   * Remove an interceptor from the stack
   *
   * @param {Number} id The ID that was returned by `use`
   *
   * @returns {void}
   */
  eject(id: number): void {
    if (this.handlers[id]) {
      this.handlers[id] = null;
    }
  }

  /**
   * Clear all interceptors from the stack
   *
   * @returns {void}
   */
  clear(): void {
    if (this.handlers) {
      this.handlers = [];
    }
  }

  /**
   * Iterate over all the registered interceptors
   *
   * This method is particularly useful for skipping over any
   * interceptors that may have become `null` calling `eject`.
   *
   * @param {Function} fn The function to call for each interceptor
   *
   * @returns {void}
   */
  forEach(fn: (handler: InterceptorHandler<V>) => void): void {
    utils.forEach(this.handlers, function forEachHandler(h: unknown) {
      if (h !== null) {
        fn(h as InterceptorHandler<V>);
      }
    });
  }
}

export default InterceptorManager;
