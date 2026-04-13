'use strict';

// @ts-expect-error -- utils.js has not yet been migrated to TypeScript
import utilsImport from '../utils.js';
import defaults from '../defaults/index.js';
import AxiosHeaders from '../core/AxiosHeaders.js';

interface UtilsType {
  forEach(
    obj: unknown,
    fn: (value: unknown, key: string | number, obj: unknown) => void,
    options?: { allOwnKeys?: boolean }
  ): void;
}

const utils: UtilsType = utilsImport as UtilsType;

/**
 * Transform the data for a request or a response
 *
 * @param {Array|Function} fns A single function or Array of functions
 * @param {?Object} response The response object
 *
 * @returns {*} The resulting transformed data
 */
export default function transformData(
  this: unknown,
  fns: unknown,
  response?: { headers?: unknown; data?: unknown; status?: number }
): unknown {
  const config = this || defaults;
  const context = response || (config as { headers?: unknown; data?: unknown });
  const headers = AxiosHeaders.from(context.headers);
  let data = context.data;

  utils.forEach(fns, function transform(fn: unknown) {
    data = (fn as (this: unknown, data: unknown, headers: AxiosHeaders, status?: number) => unknown).call(
      config,
      data,
      headers.normalize(),
      response ? response.status : undefined
    );
  });

  headers.normalize();

  return data;
}
