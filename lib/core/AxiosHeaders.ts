'use strict';

// @ts-expect-error -- utils.js has not yet been migrated to TypeScript
import utilsImport from '../utils.js';
// @ts-expect-error -- parseHeaders.js has not yet been migrated to TypeScript
import parseHeadersImport from '../helpers/parseHeaders.js';

interface UtilsType {
  isArray(val: unknown): val is unknown[];
  isPlainObject(val: unknown): boolean;
  isString(val: unknown): val is string;
  isObject(val: unknown): boolean;
  isFunction(val: unknown): val is (...args: unknown[]) => unknown;
  isRegExp(val: unknown): val is RegExp;
  isIterable(val: unknown): boolean;
  forEach(
    obj: unknown,
    fn: (value: unknown, key: string | number, obj: unknown) => void,
    options?: { allOwnKeys?: boolean }
  ): void;
  findKey(obj: unknown, key: string): string | undefined;
  toCamelCase(str: string): string;
  reduceDescriptors(
    obj: object,
    reducer: (descriptor: PropertyDescriptor, key: string) => PropertyDescriptor
  ): void;
  freezeMethods(obj: object): void;
}

const utils: UtilsType = utilsImport as UtilsType;
const parseHeaders = parseHeadersImport as (rawHeaders: string) => Record<string, string | string[]>;

const $internals = Symbol('internals');

const INVALID_HEADER_VALUE_CHARS_RE = /[^\x09\x20-\x7E\x80-\xFF]/g;

type HeaderStore = Record<string, unknown>;

function trimSPorHTAB(str: string): string {
  let start = 0;
  let end = str.length;

  while (start < end) {
    const code = str.charCodeAt(start);

    if (code !== 0x09 && code !== 0x20) {
      break;
    }

    start += 1;
  }

  while (end > start) {
    const code = str.charCodeAt(end - 1);

    if (code !== 0x09 && code !== 0x20) {
      break;
    }

    end -= 1;
  }

  return start === 0 && end === str.length ? str : str.slice(start, end);
}

function normalizeHeader(header: unknown): string | false | null | undefined {
  if (!header) return header as false | null | undefined;
  return String(header).trim().toLowerCase();
}

function sanitizeHeaderValue(str: string): string {
  return trimSPorHTAB(str.replace(INVALID_HEADER_VALUE_CHARS_RE, ''));
}

function normalizeValue(value: unknown): unknown {
  if (value === false || value == null) {
    return value;
  }

  return utils.isArray(value) ? (value as unknown[]).map(normalizeValue) : sanitizeHeaderValue(String(value));
}

function parseTokens(str: string): Record<string, string | undefined> {
  const tokens = Object.create(null) as Record<string, string | undefined>;
  const tokensRE = /([^\s,;=]+)\s*(?:=\s*([^,;]+))?/g;
  let match: RegExpExecArray | null;

  while ((match = tokensRE.exec(str))) {
    tokens[match[1]] = match[2];
  }

  return tokens;
}

const isValidHeaderName = (str: string): boolean => /^[-_a-zA-Z0-9^`|~,!#$%&'*+.]+$/.test(str.trim());

function matchHeaderValue(
  this: void,
  context: unknown,
  value: unknown,
  header: string,
  filter: unknown,
  isHeaderNameFilter?: boolean
): unknown {
  if (utils.isFunction(filter)) {
    return filter.call(this, value, header);
  }

  if (isHeaderNameFilter) {
    value = header;
  }

  if (!utils.isString(value)) return;

  if (utils.isString(filter)) {
    return value.indexOf(filter) !== -1;
  }

  if (utils.isRegExp(filter)) {
    return filter.test(value);
  }
}

function formatHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/([a-z\d])(\w*)/g, (_w: string, char: string, str: string) => {
      return char.toUpperCase() + str;
    });
}

function buildAccessors(obj: object, header: string): void {
  const accessorName = utils.toCamelCase(' ' + header);

  (['get', 'set', 'has'] as const).forEach((methodName) => {
    Object.defineProperty(obj, methodName + accessorName, {
      value: function (this: AxiosHeaders, arg1: unknown, arg2: unknown, arg3: unknown): unknown {
        return (this[methodName] as (...args: unknown[]) => unknown).call(this, header, arg1, arg2, arg3);
      },
      configurable: true,
    });
  });
}

class AxiosHeaders {
  [key: string]: unknown;

  constructor(headers?: unknown) {
    headers && this.set(headers);
  }

  set(header: unknown, valueOrRewrite?: unknown, rewrite?: boolean): this {
    const self = this as unknown as HeaderStore;

    function setHeader(_value: unknown, _header: unknown, _rewrite: unknown): void {
      const lHeader = normalizeHeader(_header);

      if (!lHeader) {
        throw new Error('header name must be a non-empty string');
      }

      const key = utils.findKey(self, lHeader);

      if (
        !key ||
        self[key] === undefined ||
        _rewrite === true ||
        (_rewrite === undefined && self[key] !== false)
      ) {
        self[key || (_header as string)] = normalizeValue(_value);
      }
    }

    const setHeaders = (headers: unknown, _rewrite: unknown): void =>
      utils.forEach(headers, (_value: unknown, _header: string | number) =>
        setHeader(_value, _header, _rewrite)
      );

    if (utils.isPlainObject(header) || header instanceof this.constructor) {
      setHeaders(header, valueOrRewrite);
    } else if (utils.isString(header) && (header = header.trim()) && !isValidHeaderName(header as string)) {
      setHeaders(parseHeaders(header as string), valueOrRewrite);
    } else if (utils.isObject(header) && utils.isIterable(header)) {
      let obj: HeaderStore = {},
        dest: unknown,
        key: string;
      for (const entry of header as Iterable<unknown[]>) {
        if (!utils.isArray(entry)) {
          throw TypeError('Object iterator must return a key-value pair');
        }

        obj[(key = entry[0] as string)] = (dest = obj[key])
          ? utils.isArray(dest)
            ? [...(dest as unknown[]), entry[1]]
            : [dest, entry[1]]
          : entry[1];
      }

      setHeaders(obj, valueOrRewrite);
    } else {
      header != null && setHeader(valueOrRewrite, header, rewrite);
    }

    return this;
  }

  get(header: unknown, parser?: unknown): unknown {
    header = normalizeHeader(header);

    if (header) {
      const self = this as unknown as HeaderStore;
      const key = utils.findKey(self, header as string);

      if (key) {
        const value = self[key];

        if (!parser) {
          return value;
        }

        if (parser === true) {
          return parseTokens(value as string);
        }

        if (utils.isFunction(parser)) {
          return parser.call(this, value, key);
        }

        if (utils.isRegExp(parser)) {
          return parser.exec(value as string);
        }

        throw new TypeError('parser must be boolean|regexp|function');
      }
    }
  }

  has(header: unknown, matcher?: unknown): boolean {
    header = normalizeHeader(header);

    if (header) {
      const self = this as unknown as HeaderStore;
      const key = utils.findKey(self, header as string);

      return !!(
        key &&
        self[key] !== undefined &&
        (!matcher || matchHeaderValue(self, self[key], key, matcher))
      );
    }

    return false;
  }

  delete(header: unknown, matcher?: unknown): boolean {
    const self = this as unknown as HeaderStore;
    let deleted = false;

    function deleteHeader(_header: unknown): void {
      _header = normalizeHeader(_header);

      if (_header) {
        const key = utils.findKey(self, _header as string);

        if (key && (!matcher || matchHeaderValue(self, self[key], key, matcher))) {
          delete self[key];

          deleted = true;
        }
      }
    }

    if (utils.isArray(header)) {
      header.forEach(deleteHeader);
    } else {
      deleteHeader(header);
    }

    return deleted;
  }

  clear(matcher?: unknown): boolean {
    const self = this as unknown as HeaderStore;
    const keys = Object.keys(this);
    let i = keys.length;
    let deleted = false;

    while (i--) {
      const key = keys[i];
      if (!matcher || matchHeaderValue(self, self[key], key, matcher, true)) {
        delete self[key];
        deleted = true;
      }
    }

    return deleted;
  }

  normalize(format?: boolean): this {
    const self = this as unknown as HeaderStore;
    const headers: Record<string, boolean> = {};

    utils.forEach(this, (value: unknown, header: string | number) => {
      const key = utils.findKey(headers, header as string);

      if (key) {
        self[key] = normalizeValue(value);
        delete self[header as string];
        return;
      }

      const normalized = format ? formatHeader(header as string) : String(header).trim();

      if (normalized !== header) {
        delete self[header as string];
      }

      self[normalized] = normalizeValue(value);

      headers[normalized] = true;
    });

    return this;
  }

  concat(...targets: unknown[]): AxiosHeaders {
    return (this.constructor as typeof AxiosHeaders).concat(this, ...targets);
  }

  toJSON(asStrings?: boolean): Record<string, unknown> {
    const obj = Object.create(null) as Record<string, unknown>;

    utils.forEach(this, (value: unknown, header: string | number) => {
      value != null &&
        value !== false &&
        (obj[header as string] = asStrings && utils.isArray(value) ? value.join(', ') : value);
    });

    return obj;
  }

  [Symbol.iterator](): IterableIterator<[string, unknown]> {
    return Object.entries(this.toJSON())[Symbol.iterator]();
  }

  toString(): string {
    return Object.entries(this.toJSON())
      .map(([header, value]) => header + ': ' + value)
      .join('\n');
  }

  getSetCookie(): unknown {
    return this.get('set-cookie') || [];
  }

  get [Symbol.toStringTag](): string {
    return 'AxiosHeaders';
  }

  static from(thing: unknown): AxiosHeaders {
    return thing instanceof this ? thing : new this(thing);
  }

  static concat(first: unknown, ...targets: unknown[]): AxiosHeaders {
    const computed = new this(first);

    targets.forEach((target) => computed.set(target));

    return computed;
  }

  static accessor(header: string | string[]): typeof AxiosHeaders {
    const self = this as unknown as Record<symbol, { accessors: Record<string, boolean> }>;
    const internals =
      (self[$internals] =
      self[$internals] =
        {
          accessors: {},
        });

    const accessors: Record<string, boolean> = internals.accessors;
    const prototype = this.prototype;

    function defineAccessor(_header: string): void {
      const lHeader = normalizeHeader(_header);

      if (!lHeader || accessors[lHeader]) {
        return;
      }

      buildAccessors(prototype, _header);
      accessors[lHeader] = true;
    }

    utils.isArray(header) ? header.forEach(defineAccessor) : defineAccessor(header);

    return this;
  }
}

AxiosHeaders.accessor([
  'Content-Type',
  'Content-Length',
  'Accept',
  'Accept-Encoding',
  'User-Agent',
  'Authorization',
]);

// reserved names hotfix
utils.reduceDescriptors(AxiosHeaders.prototype, ({ value }: PropertyDescriptor, key: string) => {
  let mapped = key[0].toUpperCase() + key.slice(1); // map `set` => `Set`
  return {
    get: () => value,
    set(this: HeaderStore, headerValue: unknown) {
      this[mapped] = headerValue;
    },
  };
});

utils.freezeMethods(AxiosHeaders);

export default AxiosHeaders;
