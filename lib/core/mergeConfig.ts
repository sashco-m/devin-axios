'use strict';

// @ts-expect-error -- utils.js has not yet been migrated to TypeScript
import utilsImport from '../utils.js';
import AxiosHeaders from './AxiosHeaders.js';
import type { AxiosRequestConfig } from './AxiosError.js';

interface UtilsType {
  isPlainObject(val: unknown): boolean;
  isArray(val: unknown): val is unknown[];
  isUndefined(val: unknown): val is undefined;
  merge: {
    (this: { caseless?: boolean }, ...args: unknown[]): unknown;
    (...args: unknown[]): unknown;
  };
  forEach(
    obj: unknown,
    fn: (value: unknown, key: string | number, obj: unknown) => void,
    options?: { allOwnKeys?: boolean }
  ): void;
  hasOwnProp(obj: unknown, prop: string): boolean;
}

const utils: UtilsType = utilsImport as UtilsType;

const headersToObject = (thing: unknown): unknown =>
  thing instanceof AxiosHeaders ? { ...thing } : thing;

/**
 * Config-specific merge-function which creates a new config-object
 * by merging two configuration objects together.
 *
 * @param {Object} config1
 * @param {Object} config2
 *
 * @returns {Object} New object resulting from merging config2 to config1
 */
export default function mergeConfig(
  config1: AxiosRequestConfig,
  config2?: AxiosRequestConfig
): AxiosRequestConfig {
  // eslint-disable-next-line no-param-reassign
  config2 = config2 || {};
  const config: Record<string, unknown> = {};

  function getMergedValue(target: unknown, source: unknown, prop?: string, caseless?: boolean): unknown {
    if (utils.isPlainObject(target) && utils.isPlainObject(source)) {
      return utils.merge.call({ caseless }, target, source);
    } else if (utils.isPlainObject(source)) {
      return utils.merge({}, source);
    } else if (utils.isArray(source)) {
      return source.slice();
    }
    return source;
  }

  function mergeDeepProperties(a: unknown, b: unknown, prop?: string, caseless?: boolean): unknown {
    if (!utils.isUndefined(b)) {
      return getMergedValue(a, b, prop, caseless);
    } else if (!utils.isUndefined(a)) {
      return getMergedValue(undefined, a, prop, caseless);
    }
  }

  // eslint-disable-next-line consistent-return
  function valueFromConfig2(a: unknown, b: unknown): unknown {
    if (!utils.isUndefined(b)) {
      return getMergedValue(undefined, b);
    }
  }

  // eslint-disable-next-line consistent-return
  function defaultToConfig2(a: unknown, b: unknown): unknown {
    if (!utils.isUndefined(b)) {
      return getMergedValue(undefined, b);
    } else if (!utils.isUndefined(a)) {
      return getMergedValue(undefined, a);
    }
  }

  // eslint-disable-next-line consistent-return
  function mergeDirectKeys(a: unknown, b: unknown, prop: string): unknown {
    if (prop in config2!) {
      return getMergedValue(a, b);
    } else if (prop in config1) {
      return getMergedValue(undefined, a);
    }
  }

  type MergeFn = (a: unknown, b: unknown, prop: string, caseless?: boolean) => unknown;

  const mergeMap: Record<string, MergeFn> = {
    url: valueFromConfig2,
    method: valueFromConfig2,
    data: valueFromConfig2,
    baseURL: defaultToConfig2,
    transformRequest: defaultToConfig2,
    transformResponse: defaultToConfig2,
    paramsSerializer: defaultToConfig2,
    timeout: defaultToConfig2,
    timeoutMessage: defaultToConfig2,
    withCredentials: defaultToConfig2,
    withXSRFToken: defaultToConfig2,
    adapter: defaultToConfig2,
    responseType: defaultToConfig2,
    xsrfCookieName: defaultToConfig2,
    xsrfHeaderName: defaultToConfig2,
    onUploadProgress: defaultToConfig2,
    onDownloadProgress: defaultToConfig2,
    decompress: defaultToConfig2,
    maxContentLength: defaultToConfig2,
    maxBodyLength: defaultToConfig2,
    beforeRedirect: defaultToConfig2,
    transport: defaultToConfig2,
    httpAgent: defaultToConfig2,
    httpsAgent: defaultToConfig2,
    cancelToken: defaultToConfig2,
    socketPath: defaultToConfig2,
    responseEncoding: defaultToConfig2,
    validateStatus: mergeDirectKeys,
    headers: (a: unknown, b: unknown, prop: string) =>
      mergeDeepProperties(headersToObject(a), headersToObject(b), prop, true),
  };

  utils.forEach(Object.keys({ ...config1, ...config2 }), function computeConfigValue(prop: unknown) {
    if (prop === '__proto__' || prop === 'constructor' || prop === 'prototype') return;
    const propStr = prop as string;
    const merge: MergeFn = utils.hasOwnProp(mergeMap, propStr) ? mergeMap[propStr] : mergeDeepProperties;
    const configValue = merge(config1[propStr], config2![propStr], propStr);
    (utils.isUndefined(configValue) && merge !== mergeDirectKeys) || (config[propStr] = configValue);
  });

  return config as AxiosRequestConfig;
}
