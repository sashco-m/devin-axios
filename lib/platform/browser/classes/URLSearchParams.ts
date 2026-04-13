'use strict';

// @ts-expect-error -- AxiosURLSearchParams.js has not yet been migrated to TypeScript
import AxiosURLSearchParams from '../../../helpers/AxiosURLSearchParams.js';

const _URLSearchParams: typeof URLSearchParams | typeof AxiosURLSearchParams =
  typeof URLSearchParams !== 'undefined' ? URLSearchParams : AxiosURLSearchParams;

export default _URLSearchParams;
