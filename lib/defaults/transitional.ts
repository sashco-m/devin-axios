'use strict';

export interface TransitionalOptions {
  silentJSONParsing: boolean;
  forcedJSONParsing: boolean;
  clarifyTimeoutError: boolean;
  legacyInterceptorReqResOrdering: boolean;
}

const transitionalDefaults: TransitionalOptions = {
  silentJSONParsing: true,
  forcedJSONParsing: true,
  clarifyTimeoutError: false,
  legacyInterceptorReqResOrdering: true,
};

export default transitionalDefaults;
