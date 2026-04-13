'use strict';

// @ts-expect-error -- isAbsoluteURL.js has not yet been migrated to TypeScript
import isAbsoluteURLImport from '../helpers/isAbsoluteURL.js';
// @ts-expect-error -- combineURLs.js has not yet been migrated to TypeScript
import combineURLsImport from '../helpers/combineURLs.js';

const isAbsoluteURL = isAbsoluteURLImport as (url: string) => boolean;
const combineURLs = combineURLsImport as (baseURL: string, relativeURL: string) => string;

/**
 * Creates a new URL by combining the baseURL with the requestedURL,
 * only when the requestedURL is not already an absolute URL.
 * If the requestURL is absolute, this function returns the requestedURL untouched.
 *
 * @param {string} baseURL The base URL
 * @param {string} requestedURL Absolute or relative URL to combine
 * @param {boolean} allowAbsoluteUrls Whether to allow absolute URLs
 *
 * @returns {string} The combined full path
 */
export default function buildFullPath(
  baseURL: string | undefined,
  requestedURL: string,
  allowAbsoluteUrls?: boolean
): string {
  let isRelativeUrl = !isAbsoluteURL(requestedURL);
  if (baseURL && (isRelativeUrl || allowAbsoluteUrls === false)) {
    return combineURLs(baseURL, requestedURL);
  }
  return requestedURL;
}
