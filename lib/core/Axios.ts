'use strict';

// @ts-expect-error -- utils.js has not yet been migrated to TypeScript
import utilsImport from '../utils.js';
// @ts-expect-error -- buildURL.js has not yet been migrated to TypeScript
import buildURLImport from '../helpers/buildURL.js';
import InterceptorManager from './InterceptorManager.js';
import type { InterceptorHandler } from './InterceptorManager.js';
import dispatchRequest from './dispatchRequest.js';
import mergeConfig from './mergeConfig.js';
import buildFullPath from './buildFullPath.js';
// @ts-expect-error -- validator.js has not yet been migrated to TypeScript
import validatorImport from '../helpers/validator.js';
import AxiosHeaders from './AxiosHeaders.js';
import transitionalDefaults from '../defaults/transitional.js';
import type { AxiosRequestConfig } from './AxiosError.js';

interface UtilsType {
  isFunction(val: unknown): val is (...args: unknown[]) => unknown;
  forEach(
    obj: unknown,
    fn: (value: unknown, key: string | number, obj: unknown) => void,
    options?: { allOwnKeys?: boolean }
  ): void;
  merge(...args: unknown[]): Record<string, unknown>;
}

interface ValidatorType {
  assertOptions(
    options: unknown,
    schema: Record<string, unknown>,
    allowUnknown?: boolean
  ): void;
  validators: {
    transitional(validator: unknown): (value: unknown, opt: string, opts: unknown) => boolean | string;
    boolean: (thing: unknown) => boolean | string;
    function: (thing: unknown) => boolean | string;
    spelling(correctSpelling: string): (value: unknown, opt: string) => boolean;
    [key: string]: unknown;
  };
}

const utils: UtilsType = utilsImport as UtilsType;
const buildURL = buildURLImport as (url: string, params?: unknown, paramsSerializer?: unknown) => string;
const validator: ValidatorType = validatorImport as ValidatorType;

const validators = validator.validators;

/**
 * Create a new instance of Axios
 *
 * @param {Object} instanceConfig The default config for the instance
 *
 * @return {Axios} A new instance of Axios
 */
class Axios {
  defaults: AxiosRequestConfig;
  interceptors: {
    request: InterceptorManager;
    response: InterceptorManager;
  };

  constructor(instanceConfig?: AxiosRequestConfig) {
    this.defaults = instanceConfig || {};
    this.interceptors = {
      request: new InterceptorManager(),
      response: new InterceptorManager(),
    };
  }

  /**
   * Dispatch a request
   *
   * @param {String|Object} configOrUrl The config specific for this request (merged with this.defaults)
   * @param {?Object} config
   *
   * @returns {Promise} The Promise to be fulfilled
   */
  async request(configOrUrl: string | AxiosRequestConfig, config?: AxiosRequestConfig): Promise<unknown> {
    try {
      return await this._request(configOrUrl, config);
    } catch (err) {
      if (err instanceof Error) {
        let dummy: { stack?: string } = {};

        Error.captureStackTrace ? Error.captureStackTrace(dummy) : (dummy = new Error());

        // slice off the Error: ... line
        const stack = (() => {
          if (!dummy.stack) {
            return '';
          }

          const firstNewlineIndex = dummy.stack.indexOf('\n');

          return firstNewlineIndex === -1 ? '' : dummy.stack.slice(firstNewlineIndex + 1);
        })();
        try {
          if (!err.stack) {
            err.stack = stack;
            // match without the 2 top stack lines
          } else if (stack) {
            const firstNewlineIndex = stack.indexOf('\n');
            const secondNewlineIndex =
              firstNewlineIndex === -1 ? -1 : stack.indexOf('\n', firstNewlineIndex + 1);
            const stackWithoutTwoTopLines =
              secondNewlineIndex === -1 ? '' : stack.slice(secondNewlineIndex + 1);

            if (!String(err.stack).endsWith(stackWithoutTwoTopLines)) {
              err.stack += '\n' + stack;
            }
          }
        } catch (e) {
          // ignore the case where "stack" is an un-writable property
        }
      }

      throw err;
    }
  }

  _request(configOrUrl: string | AxiosRequestConfig, config?: AxiosRequestConfig): Promise<unknown> {
    /*eslint no-param-reassign:0*/
    // Allow for axios('example/url'[, config]) a la fetch API
    if (typeof configOrUrl === 'string') {
      config = config || {};
      config.url = configOrUrl;
    } else {
      config = configOrUrl || {};
    }

    config = mergeConfig(this.defaults, config);

    const { transitional, paramsSerializer, headers } = config;

    if (transitional !== undefined) {
      validator.assertOptions(
        transitional,
        {
          silentJSONParsing: validators.transitional(validators.boolean),
          forcedJSONParsing: validators.transitional(validators.boolean),
          clarifyTimeoutError: validators.transitional(validators.boolean),
          legacyInterceptorReqResOrdering: validators.transitional(validators.boolean),
        },
        false
      );
    }

    if (paramsSerializer != null) {
      if (utils.isFunction(paramsSerializer)) {
        config.paramsSerializer = {
          serialize: paramsSerializer,
        };
      } else {
        validator.assertOptions(
          paramsSerializer,
          {
            encode: validators.function,
            serialize: validators.function,
          },
          true
        );
      }
    }

    // Set config.allowAbsoluteUrls
    if (config.allowAbsoluteUrls !== undefined) {
      // do nothing
    } else if (this.defaults.allowAbsoluteUrls !== undefined) {
      config.allowAbsoluteUrls = this.defaults.allowAbsoluteUrls;
    } else {
      config.allowAbsoluteUrls = true;
    }

    validator.assertOptions(
      config,
      {
        baseUrl: validators.spelling('baseURL'),
        withXsrfToken: validators.spelling('withXSRFToken'),
      },
      true
    );

    // Set config.method
    config.method = (config.method || this.defaults.method || 'get').toLowerCase();

    // Flatten headers
    let contextHeaders = headers && utils.merge(
      (headers as Record<string, unknown>).common as Record<string, unknown> | undefined,
      (headers as Record<string, unknown>)[config.method!] as Record<string, unknown> | undefined
    );

    headers &&
      utils.forEach(['delete', 'get', 'head', 'post', 'put', 'patch', 'common'], (method: unknown) => {
        delete (headers as Record<string, unknown>)[method as string];
      });

    config.headers = AxiosHeaders.concat(contextHeaders, headers) as unknown as Record<string, unknown>;

    // filter out skipped interceptors
    const requestInterceptorChain: unknown[] = [];
    let synchronousRequestInterceptors = true;
    this.interceptors.request.forEach(function unshiftRequestInterceptors(interceptor: InterceptorHandler) {
      if (typeof interceptor.runWhen === 'function' && interceptor.runWhen(config) === false) {
        return;
      }

      synchronousRequestInterceptors = synchronousRequestInterceptors && interceptor.synchronous;

      const transitional = config!.transitional || transitionalDefaults;
      const legacyInterceptorReqResOrdering =
        transitional && (transitional as Record<string, unknown>).legacyInterceptorReqResOrdering;

      if (legacyInterceptorReqResOrdering) {
        requestInterceptorChain.unshift(interceptor.fulfilled, interceptor.rejected);
      } else {
        requestInterceptorChain.push(interceptor.fulfilled, interceptor.rejected);
      }
    });

    const responseInterceptorChain: unknown[] = [];
    this.interceptors.response.forEach(function pushResponseInterceptors(interceptor: InterceptorHandler) {
      responseInterceptorChain.push(interceptor.fulfilled, interceptor.rejected);
    });

    let promise: Promise<unknown>;
    let i = 0;
    let len: number;

    if (!synchronousRequestInterceptors) {
      const chain: unknown[] = [dispatchRequest.bind(this), undefined];
      chain.unshift(...requestInterceptorChain);
      chain.push(...responseInterceptorChain);
      len = chain.length;

      promise = Promise.resolve(config);

      while (i < len) {
        promise = promise.then(
          chain[i++] as ((value: unknown) => unknown) | undefined,
          chain[i++] as ((reason: unknown) => unknown) | undefined
        );
      }

      return promise;
    }

    len = requestInterceptorChain.length;

    let newConfig: unknown = config;

    while (i < len) {
      const onFulfilled = requestInterceptorChain[i++] as ((value: unknown) => unknown) | null;
      const onRejected = requestInterceptorChain[i++] as ((error: unknown) => void) | null;
      try {
        newConfig = onFulfilled!(newConfig);
      } catch (error) {
        onRejected!.call(this, error);
        break;
      }
    }

    try {
      promise = dispatchRequest.call(this, newConfig as AxiosRequestConfig);
    } catch (error) {
      return Promise.reject(error);
    }

    i = 0;
    len = responseInterceptorChain.length;

    while (i < len) {
      promise = promise.then(
        responseInterceptorChain[i++] as ((value: unknown) => unknown) | undefined,
        responseInterceptorChain[i++] as ((reason: unknown) => unknown) | undefined
      );
    }

    return promise;
  }

  getUri(config?: AxiosRequestConfig): string {
    config = mergeConfig(this.defaults, config);
    const fullPath = buildFullPath(config.baseURL, config.url!, config.allowAbsoluteUrls);
    return buildURL(fullPath, config.params, config.paramsSerializer);
  }
}

// Provide aliases for supported request methods
utils.forEach(['delete', 'get', 'head', 'options'], function forEachMethodNoData(method: unknown) {
  /*eslint func-names:0*/
  (Axios.prototype as unknown as Record<string, unknown>)[method as string] = function (this: Axios, url: string, config?: AxiosRequestConfig) {
    return this.request(
      mergeConfig(config || {}, {
        method: method as string,
        url,
        data: (config || {} as AxiosRequestConfig).data,
      })
    );
  };
});

utils.forEach(['post', 'put', 'patch'], function forEachMethodWithData(method: unknown) {
  function generateHTTPMethod(isForm?: boolean) {
    return function httpMethod(this: Axios, url: string, data?: unknown, config?: AxiosRequestConfig) {
      return this.request(
        mergeConfig(config || {}, {
          method: method as string,
          headers: isForm
            ? {
                'Content-Type': 'multipart/form-data',
              }
            : {},
          url,
          data,
        })
      );
    };
  }

  (Axios.prototype as unknown as Record<string, unknown>)[method as string] = generateHTTPMethod();

  (Axios.prototype as unknown as Record<string, unknown>)[(method as string) + 'Form'] = generateHTTPMethod(true);
});

export default Axios;
