'use strict';

/**
 * Options that control transitional (backward-compatible) behaviour.
 * These flags let callers opt in/out of breaking changes gradually.
 */
export interface TransitionalOptions {
  /** When true, silently ignore JSON parsing errors instead of throwing. */
  silentJSONParsing: boolean;
  /** When true, attempt to parse response as JSON even if Content-Type is not JSON. */
  forcedJSONParsing: boolean;
  /** When true, reclassify timeout errors with a more specific error code. */
  clarifyTimeoutError: boolean;
  /** When true, preserve legacy ordering of interceptor request/response execution. */
  legacyInterceptorReqResOrdering: boolean;
}

/** Default transitional options used by axios when no overrides are provided. */
const transitionalDefaults: TransitionalOptions = {
  silentJSONParsing: true,
  forcedJSONParsing: true,
  clarifyTimeoutError: false,
  legacyInterceptorReqResOrdering: true,
};

export default transitionalDefaults;
