'use strict';

// @ts-expect-error -- utils.js has not yet been migrated to TypeScript
import utilsImport from '../utils.js';
// @ts-expect-error -- AxiosError.js has not yet been migrated to TypeScript
import AxiosErrorImport from '../core/AxiosError.js';
import transitionalDefaults, { TransitionalOptions } from './transitional.js';
// @ts-expect-error -- toFormData.js has not yet been migrated to TypeScript
import toFormDataImport from '../helpers/toFormData.js';
// @ts-expect-error -- toURLEncodedForm.js has not yet been migrated to TypeScript
import toURLEncodedFormImport from '../helpers/toURLEncodedForm.js';
// @ts-expect-error -- platform/index.js has not yet been migrated to TypeScript
import platformImport from '../platform/index.js';
// @ts-expect-error -- formDataToJSON.js has not yet been migrated to TypeScript
import formDataToJSONImport from '../helpers/formDataToJSON.js';

/**
 * Type declarations for un-migrated modules.
 * These will be removed once the corresponding modules are migrated to TypeScript.
 */

interface UtilsType {
  isString(val: unknown): val is string;
  trim(str: string): string;
  isObject(thing: unknown): boolean;
  isHTMLForm(thing: unknown): thing is HTMLFormElement;
  isFormData(thing: unknown): boolean;
  isArrayBuffer(thing: unknown): thing is ArrayBuffer;
  isBuffer(thing: unknown): boolean;
  isStream(thing: unknown): boolean;
  isFile(thing: unknown): boolean;
  isBlob(thing: unknown): boolean;
  isReadableStream(thing: unknown): boolean;
  isArrayBufferView(thing: unknown): thing is ArrayBufferView;
  isURLSearchParams(thing: unknown): thing is URLSearchParams;
  isFileList(thing: unknown): boolean;
  isResponse(thing: unknown): boolean;
  forEach(
    obj: unknown,
    fn: (value: unknown, key: string | number, obj: unknown) => void,
    options?: { allOwnKeys?: boolean }
  ): void;
}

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

interface AxiosHeadersInstance {
  getContentType(): string | undefined;
  setContentType(value: string, rewrite?: boolean): void;
}

interface PlatformType {
  isNode: boolean;
  classes: {
    FormData: (new (...args: unknown[]) => FormData) | null;
    Blob: (new (...args: unknown[]) => Blob) | null;
  };
}

interface DefaultHeaders {
  common: {
    Accept: string;
    'Content-Type': undefined;
  };
  [method: string]: Record<string, string | undefined>;
}

const utils: UtilsType = utilsImport as UtilsType;
const AxiosError: typeof AxiosErrorType = AxiosErrorImport as typeof AxiosErrorType;
const toFormData = toFormDataImport as (data: unknown, formData?: unknown, options?: unknown) => unknown;
const toURLEncodedForm = toURLEncodedFormImport as (data: unknown, options?: unknown) => { toString(): string };
const platform: PlatformType = platformImport as PlatformType;
const formDataToJSON = formDataToJSONImport as (formData: unknown) => Record<string, unknown>;

/**
 * Context type for the `this` binding in transformRequest functions.
 */
interface TransformRequestContext {
  formSerializer?: unknown;
  env?: {
    FormData?: (new (...args: unknown[]) => FormData) | null;
  };
}

/**
 * Context type for the `this` binding in transformResponse functions.
 */
interface TransformResponseContext {
  transitional?: TransitionalOptions;
  responseType?: string;
  parseReviver?: (key: string, value: unknown) => unknown;
  response?: unknown;
}

/**
 * It takes a string, tries to parse it, and if it fails, it returns the stringified version
 * of the input
 *
 * @param rawValue - The value to be stringified.
 * @param parser - A function that parses a string into a JavaScript object.
 * @param encoder - A function that takes a value and returns a string.
 *
 * @returns A stringified version of the rawValue.
 */
function stringifySafely(
  rawValue: unknown,
  parser?: (value: string) => unknown,
  encoder?: (value: unknown) => string
): string {
  if (utils.isString(rawValue)) {
    try {
      (parser || JSON.parse)(rawValue);
      return utils.trim(rawValue);
    } catch (e: unknown) {
      if ((e as Error).name !== 'SyntaxError') {
        throw e;
      }
    }
  }

  return (encoder || JSON.stringify)(rawValue);
}

/**
 * Default configuration object for axios requests.
 * Properties here serve as fallbacks when no per-request overrides are supplied.
 */
const defaults = {
  transitional: transitionalDefaults,

  /** Preferred adapter order — axios tries each in sequence until one works. */
  adapter: ['xhr', 'http', 'fetch'] as string[],

  transformRequest: [
    /**
     * Default request transformer.
     * Serialises the request body based on its type and the Content-Type header,
     * handling JSON, FormData, URL-encoded forms, binary types, and streams.
     */
    function transformRequest(this: TransformRequestContext, data: unknown, headers: AxiosHeadersInstance): unknown {
      const contentType = headers.getContentType() || '';
      const hasJSONContentType = contentType.indexOf('application/json') > -1;
      const isObjectPayload = utils.isObject(data);

      if (isObjectPayload && utils.isHTMLForm(data)) {
        data = new FormData(data);
      }

      const isFormData = utils.isFormData(data);

      // If data is already FormData, convert to JSON string when JSON content type is set
      if (isFormData) {
        return hasJSONContentType ? JSON.stringify(formDataToJSON(data)) : data;
      }

      // Binary and stream types are passed through without transformation
      if (
        utils.isArrayBuffer(data) ||
        utils.isBuffer(data) ||
        utils.isStream(data) ||
        utils.isFile(data) ||
        utils.isBlob(data) ||
        utils.isReadableStream(data)
      ) {
        return data;
      }
      if (utils.isArrayBufferView(data)) {
        return data.buffer;
      }
      if (utils.isURLSearchParams(data)) {
        headers.setContentType('application/x-www-form-urlencoded;charset=utf-8', false);
        return data.toString();
      }

      let isFileList: boolean;

      if (isObjectPayload) {
        if (contentType.indexOf('application/x-www-form-urlencoded') > -1) {
          return toURLEncodedForm(data, this.formSerializer).toString();
        }

        if (
          (isFileList = utils.isFileList(data)) ||
          contentType.indexOf('multipart/form-data') > -1
        ) {
          const _FormData = this.env && this.env.FormData;

          return toFormData(
            isFileList ? { 'files[]': data } : data,
            _FormData && new _FormData(),
            this.formSerializer
          );
        }
      }

      // Default: serialise plain objects and JSON-content-typed payloads as JSON
      if (isObjectPayload || hasJSONContentType) {
        headers.setContentType('application/json', false);
        return stringifySafely(data);
      }

      return data;
    },
  ],

  transformResponse: [
    /**
     * Default response transformer.
     * Attempts to parse the response body as JSON when appropriate,
     * honouring transitional flags for silent/forced parsing behaviour.
     */
    function transformResponse(this: TransformResponseContext, data: unknown): unknown {
      const transitional = this.transitional || defaults.transitional;
      const forcedJSONParsing = transitional && transitional.forcedJSONParsing;
      const JSONRequested = this.responseType === 'json';

      // Response and ReadableStream objects are passed through untouched
      if (utils.isResponse(data) || utils.isReadableStream(data)) {
        return data;
      }

      if (
        data &&
        utils.isString(data) &&
        ((forcedJSONParsing && !this.responseType) || JSONRequested)
      ) {
        const silentJSONParsing = transitional && transitional.silentJSONParsing;
        const strictJSONParsing = !silentJSONParsing && JSONRequested;

        try {
          return JSON.parse(data, this.parseReviver);
        } catch (e: unknown) {
          if (strictJSONParsing) {
            if ((e as Error).name === 'SyntaxError') {
              throw AxiosError.from(e as Error, AxiosError.ERR_BAD_RESPONSE, this, null, this.response);
            }
            throw e;
          }
        }
      }

      return data;
    },
  ],

  /**
   * A timeout in milliseconds to abort a request. If set to 0 (default) a
   * timeout is not created.
   */
  timeout: 0,

  /** Name of the cookie to read the XSRF token from. */
  xsrfCookieName: 'XSRF-TOKEN',
  /** Name of the HTTP header to send the XSRF token in. */
  xsrfHeaderName: 'X-XSRF-TOKEN',

  /** Maximum allowed response content length in bytes (-1 = unlimited). */
  maxContentLength: -1,
  /** Maximum allowed request body length in bytes (-1 = unlimited). */
  maxBodyLength: -1,

  /** Platform-specific constructors provided by the current runtime (Node / browser). */
  env: {
    FormData: platform.classes.FormData,
    Blob: platform.classes.Blob,
  },

  /** Determines whether a given HTTP status code should resolve or reject the promise. */
  validateStatus: function validateStatus(status: number): boolean {
    return status >= 200 && status < 300;
  },

  /** Default headers sent with every request, keyed by HTTP method. */
  headers: {
    common: {
      Accept: 'application/json, text/plain, */*',
      'Content-Type': undefined,
    },
  } as DefaultHeaders,
};

// Initialise empty header objects for each standard HTTP method
utils.forEach(['delete', 'get', 'head', 'post', 'put', 'patch'], (method: unknown) => {
  defaults.headers[method as string] = {};
});

export default defaults;
