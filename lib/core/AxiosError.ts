'use strict';

// @ts-expect-error -- utils.js has not yet been migrated to TypeScript
import utilsImport from '../utils.js';

interface UtilsType {
  toJSONObject(obj: unknown): object;
}

const utils: UtilsType = utilsImport as UtilsType;

/**
 * Represents an Axios request configuration.
 */
export interface AxiosRequestConfig {
  url?: string;
  method?: string;
  baseURL?: string;
  headers?: Record<string, unknown>;
  params?: unknown;
  paramsSerializer?: unknown;
  data?: unknown;
  timeout?: number;
  withCredentials?: boolean;
  adapter?: unknown;
  responseType?: string;
  xsrfCookieName?: string;
  xsrfHeaderName?: string;
  onUploadProgress?: ((progressEvent: unknown) => void) | null;
  onDownloadProgress?: ((progressEvent: unknown) => void) | null;
  maxContentLength?: number;
  maxBodyLength?: number;
  validateStatus?: ((status: number) => boolean) | null;
  transitional?: unknown;
  signal?: AbortSignal;
  cancelToken?: { throwIfRequested(): void };
  transformRequest?: unknown;
  transformResponse?: unknown;
  allowAbsoluteUrls?: boolean;
  withXSRFToken?: unknown;
  timeoutMessage?: string;
  decompress?: boolean;
  beforeRedirect?: unknown;
  transport?: unknown;
  httpAgent?: unknown;
  httpsAgent?: unknown;
  socketPath?: string;
  responseEncoding?: string;
  [key: string]: unknown;
}

/**
 * Represents an Axios response.
 */
export interface AxiosResponse {
  data: unknown;
  status: number;
  statusText?: string;
  headers: Record<string, unknown>;
  config: AxiosRequestConfig;
  request?: unknown;
}

class AxiosError extends Error {
  isAxiosError: boolean;
  code?: string;
  config?: AxiosRequestConfig;
  request?: unknown;
  response?: AxiosResponse;
  status?: number;

  declare cause?: Error;

  // Non-standard Error properties (IE/Mozilla) used in toJSON()
  declare description?: string;
  declare number?: number;
  declare fileName?: string;
  declare lineNumber?: number;
  declare columnNumber?: number;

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

  static from(
    error: Error & { code?: string; status?: number },
    code?: string,
    config?: unknown,
    request?: unknown,
    response?: unknown,
    customProps?: Record<string, unknown>
  ): AxiosError {
    const axiosError = new AxiosError(error.message, code || error.code, config, request, response);
    axiosError.cause = error;
    axiosError.name = error.name;

    // Preserve status from the original error if not already set from response
    if (error.status != null && axiosError.status == null) {
      axiosError.status = error.status;
    }

    customProps && Object.assign(axiosError, customProps);
    return axiosError;
  }

    /**
     * Create an Error with the specified message, config, error code, request and response.
     *
     * @param {string} message The error message.
     * @param {string} [code] The error code (for example, 'ECONNABORTED').
     * @param {Object} [config] The config.
     * @param {Object} [request] The request.
     * @param {Object} [response] The response.
     *
     * @returns {Error} The created error.
     */
    constructor(message?: string, code?: string, config?: unknown, request?: unknown, response?: unknown) {
      super(message);
      
      // Make message enumerable to maintain backward compatibility
      // The native Error constructor sets message as non-enumerable,
      // but axios < v1.13.3 had it as enumerable
      Object.defineProperty(this, 'message', {
          value: message,
          enumerable: true,
          writable: true,
          configurable: true
      });
      
      this.name = 'AxiosError';
      this.isAxiosError = true;
      code && (this.code = code);
      config && (this.config = config as AxiosRequestConfig);
      request && (this.request = request);
      if (response) {
          this.response = response as AxiosResponse;
          this.status = (response as AxiosResponse).status;
      }
    }

  toJSON(): object {
    return {
      // Standard
      message: this.message,
      name: this.name,
      // Microsoft
      description: this.description,
      number: this.number,
      // Mozilla
      fileName: this.fileName,
      lineNumber: this.lineNumber,
      columnNumber: this.columnNumber,
      stack: this.stack,
      // Axios
      config: utils.toJSONObject(this.config),
      code: this.code,
      status: this.status,
    };
  }
}

// This can be changed to static properties as soon as the parser options in .eslint.cjs are updated.
AxiosError.ERR_BAD_OPTION_VALUE = 'ERR_BAD_OPTION_VALUE';
AxiosError.ERR_BAD_OPTION = 'ERR_BAD_OPTION';
AxiosError.ECONNABORTED = 'ECONNABORTED';
AxiosError.ETIMEDOUT = 'ETIMEDOUT';
AxiosError.ERR_NETWORK = 'ERR_NETWORK';
AxiosError.ERR_FR_TOO_MANY_REDIRECTS = 'ERR_FR_TOO_MANY_REDIRECTS';
AxiosError.ERR_DEPRECATED = 'ERR_DEPRECATED';
AxiosError.ERR_BAD_RESPONSE = 'ERR_BAD_RESPONSE';
AxiosError.ERR_BAD_REQUEST = 'ERR_BAD_REQUEST';
AxiosError.ERR_CANCELED = 'ERR_CANCELED';
AxiosError.ERR_NOT_SUPPORT = 'ERR_NOT_SUPPORT';
AxiosError.ERR_INVALID_URL = 'ERR_INVALID_URL';

export default AxiosError;
