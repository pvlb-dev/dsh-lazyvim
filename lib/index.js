var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to2, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to2, key) && key !== except)
        __defProp(to2, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to2;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/@msgpack/msgpack/dist.cjs/utils/utf8.cjs
var require_utf8 = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/utils/utf8.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.utf8Count = utf8Count;
    exports.utf8EncodeJs = utf8EncodeJs;
    exports.utf8EncodeTE = utf8EncodeTE;
    exports.utf8Encode = utf8Encode;
    exports.utf8DecodeJs = utf8DecodeJs;
    exports.utf8DecodeTD = utf8DecodeTD;
    exports.utf8Decode = utf8Decode;
    function utf8Count(str) {
      const strLength = str.length;
      let byteLength = 0;
      let pos = 0;
      while (pos < strLength) {
        let value = str.charCodeAt(pos++);
        if ((value & 4294967168) === 0) {
          byteLength++;
          continue;
        } else if ((value & 4294965248) === 0) {
          byteLength += 2;
        } else {
          if (value >= 55296 && value <= 56319) {
            if (pos < strLength) {
              const extra = str.charCodeAt(pos);
              if ((extra & 64512) === 56320) {
                ++pos;
                value = ((value & 1023) << 10) + (extra & 1023) + 65536;
              }
            }
          }
          if ((value & 4294901760) === 0) {
            byteLength += 3;
          } else {
            byteLength += 4;
          }
        }
      }
      return byteLength;
    }
    function utf8EncodeJs(str, output, outputOffset) {
      const strLength = str.length;
      let offset = outputOffset;
      let pos = 0;
      while (pos < strLength) {
        let value = str.charCodeAt(pos++);
        if ((value & 4294967168) === 0) {
          output[offset++] = value;
          continue;
        } else if ((value & 4294965248) === 0) {
          output[offset++] = value >> 6 & 31 | 192;
        } else {
          if (value >= 55296 && value <= 56319) {
            if (pos < strLength) {
              const extra = str.charCodeAt(pos);
              if ((extra & 64512) === 56320) {
                ++pos;
                value = ((value & 1023) << 10) + (extra & 1023) + 65536;
              }
            }
          }
          if ((value & 4294901760) === 0) {
            output[offset++] = value >> 12 & 15 | 224;
            output[offset++] = value >> 6 & 63 | 128;
          } else {
            output[offset++] = value >> 18 & 7 | 240;
            output[offset++] = value >> 12 & 63 | 128;
            output[offset++] = value >> 6 & 63 | 128;
          }
        }
        output[offset++] = value & 63 | 128;
      }
    }
    var sharedTextEncoder = new TextEncoder();
    var TEXT_ENCODER_THRESHOLD = 50;
    function utf8EncodeTE(str, output, outputOffset) {
      sharedTextEncoder.encodeInto(str, output.subarray(outputOffset));
    }
    function utf8Encode(str, output, outputOffset) {
      if (str.length > TEXT_ENCODER_THRESHOLD) {
        utf8EncodeTE(str, output, outputOffset);
      } else {
        utf8EncodeJs(str, output, outputOffset);
      }
    }
    var CHUNK_SIZE = 4096;
    function utf8DecodeJs(bytes, inputOffset, byteLength) {
      let offset = inputOffset;
      const end = offset + byteLength;
      const units = [];
      let result = "";
      while (offset < end) {
        const byte1 = bytes[offset++];
        if ((byte1 & 128) === 0) {
          units.push(byte1);
        } else if ((byte1 & 224) === 192) {
          const byte2 = bytes[offset++] & 63;
          units.push((byte1 & 31) << 6 | byte2);
        } else if ((byte1 & 240) === 224) {
          const byte2 = bytes[offset++] & 63;
          const byte3 = bytes[offset++] & 63;
          units.push((byte1 & 31) << 12 | byte2 << 6 | byte3);
        } else if ((byte1 & 248) === 240) {
          const byte2 = bytes[offset++] & 63;
          const byte3 = bytes[offset++] & 63;
          const byte4 = bytes[offset++] & 63;
          let unit = (byte1 & 7) << 18 | byte2 << 12 | byte3 << 6 | byte4;
          if (unit > 65535) {
            unit -= 65536;
            units.push(unit >>> 10 & 1023 | 55296);
            unit = 56320 | unit & 1023;
          }
          units.push(unit);
        } else {
          units.push(byte1);
        }
        if (units.length >= CHUNK_SIZE) {
          result += String.fromCharCode(...units);
          units.length = 0;
        }
      }
      if (units.length > 0) {
        result += String.fromCharCode(...units);
      }
      return result;
    }
    var sharedTextDecoder = new TextDecoder();
    var TEXT_DECODER_THRESHOLD = 200;
    function utf8DecodeTD(bytes, inputOffset, byteLength) {
      const stringBytes = bytes.subarray(inputOffset, inputOffset + byteLength);
      return sharedTextDecoder.decode(stringBytes);
    }
    function utf8Decode(bytes, inputOffset, byteLength) {
      if (byteLength > TEXT_DECODER_THRESHOLD) {
        return utf8DecodeTD(bytes, inputOffset, byteLength);
      } else {
        return utf8DecodeJs(bytes, inputOffset, byteLength);
      }
    }
  }
});

// node_modules/@msgpack/msgpack/dist.cjs/ExtData.cjs
var require_ExtData = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/ExtData.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ExtData = void 0;
    var ExtData = class {
      type;
      data;
      constructor(type, data) {
        this.type = type;
        this.data = data;
      }
    };
    exports.ExtData = ExtData;
  }
});

// node_modules/@msgpack/msgpack/dist.cjs/DecodeError.cjs
var require_DecodeError = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/DecodeError.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DecodeError = void 0;
    var DecodeError = class _DecodeError extends Error {
      constructor(message) {
        super(message);
        const proto = Object.create(_DecodeError.prototype);
        Object.setPrototypeOf(this, proto);
        Object.defineProperty(this, "name", {
          configurable: true,
          enumerable: false,
          value: _DecodeError.name
        });
      }
    };
    exports.DecodeError = DecodeError;
  }
});

// node_modules/@msgpack/msgpack/dist.cjs/utils/int.cjs
var require_int = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/utils/int.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.UINT32_MAX = void 0;
    exports.setUint64 = setUint64;
    exports.setInt64 = setInt64;
    exports.getInt64 = getInt64;
    exports.getUint64 = getUint64;
    exports.UINT32_MAX = 4294967295;
    function setUint64(view, offset, value) {
      const high = value / 4294967296;
      const low = value;
      view.setUint32(offset, high);
      view.setUint32(offset + 4, low);
    }
    function setInt64(view, offset, value) {
      const high = Math.floor(value / 4294967296);
      const low = value;
      view.setUint32(offset, high);
      view.setUint32(offset + 4, low);
    }
    function getInt64(view, offset) {
      const high = view.getInt32(offset);
      const low = view.getUint32(offset + 4);
      return high * 4294967296 + low;
    }
    function getUint64(view, offset) {
      const high = view.getUint32(offset);
      const low = view.getUint32(offset + 4);
      return high * 4294967296 + low;
    }
  }
});

// node_modules/@msgpack/msgpack/dist.cjs/timestamp.cjs
var require_timestamp = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/timestamp.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.timestampExtension = exports.EXT_TIMESTAMP = void 0;
    exports.encodeTimeSpecToTimestamp = encodeTimeSpecToTimestamp;
    exports.encodeDateToTimeSpec = encodeDateToTimeSpec;
    exports.encodeTimestampExtension = encodeTimestampExtension;
    exports.decodeTimestampToTimeSpec = decodeTimestampToTimeSpec;
    exports.decodeTimestampExtension = decodeTimestampExtension;
    var DecodeError_ts_1 = require_DecodeError();
    var int_ts_1 = require_int();
    exports.EXT_TIMESTAMP = -1;
    var TIMESTAMP32_MAX_SEC = 4294967296 - 1;
    var TIMESTAMP64_MAX_SEC = 17179869184 - 1;
    function encodeTimeSpecToTimestamp({ sec, nsec }) {
      if (sec >= 0 && nsec >= 0 && sec <= TIMESTAMP64_MAX_SEC) {
        if (nsec === 0 && sec <= TIMESTAMP32_MAX_SEC) {
          const rv = new Uint8Array(4);
          const view = new DataView(rv.buffer);
          view.setUint32(0, sec);
          return rv;
        } else {
          const secHigh = sec / 4294967296;
          const secLow = sec & 4294967295;
          const rv = new Uint8Array(8);
          const view = new DataView(rv.buffer);
          view.setUint32(0, nsec << 2 | secHigh & 3);
          view.setUint32(4, secLow);
          return rv;
        }
      } else {
        const rv = new Uint8Array(12);
        const view = new DataView(rv.buffer);
        view.setUint32(0, nsec);
        (0, int_ts_1.setInt64)(view, 4, sec);
        return rv;
      }
    }
    function encodeDateToTimeSpec(date) {
      const msec = date.getTime();
      const sec = Math.floor(msec / 1e3);
      const nsec = (msec - sec * 1e3) * 1e6;
      const nsecInSec = Math.floor(nsec / 1e9);
      return {
        sec: sec + nsecInSec,
        nsec: nsec - nsecInSec * 1e9
      };
    }
    function encodeTimestampExtension(object) {
      if (object instanceof Date) {
        const timeSpec = encodeDateToTimeSpec(object);
        return encodeTimeSpecToTimestamp(timeSpec);
      } else {
        return null;
      }
    }
    function decodeTimestampToTimeSpec(data) {
      const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
      switch (data.byteLength) {
        case 4: {
          const sec = view.getUint32(0);
          const nsec = 0;
          return { sec, nsec };
        }
        case 8: {
          const nsec30AndSecHigh2 = view.getUint32(0);
          const secLow32 = view.getUint32(4);
          const sec = (nsec30AndSecHigh2 & 3) * 4294967296 + secLow32;
          const nsec = nsec30AndSecHigh2 >>> 2;
          return { sec, nsec };
        }
        case 12: {
          const sec = (0, int_ts_1.getInt64)(view, 4);
          const nsec = view.getUint32(0);
          return { sec, nsec };
        }
        default:
          throw new DecodeError_ts_1.DecodeError(`Unrecognized data size for timestamp (expected 4, 8, or 12): ${data.length}`);
      }
    }
    function decodeTimestampExtension(data) {
      const timeSpec = decodeTimestampToTimeSpec(data);
      return new Date(timeSpec.sec * 1e3 + timeSpec.nsec / 1e6);
    }
    exports.timestampExtension = {
      type: exports.EXT_TIMESTAMP,
      encode: encodeTimestampExtension,
      decode: decodeTimestampExtension
    };
  }
});

// node_modules/@msgpack/msgpack/dist.cjs/ExtensionCodec.cjs
var require_ExtensionCodec = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/ExtensionCodec.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ExtensionCodec = void 0;
    var ExtData_ts_1 = require_ExtData();
    var timestamp_ts_1 = require_timestamp();
    var ExtensionCodec = class _ExtensionCodec {
      static defaultCodec = new _ExtensionCodec();
      // ensures ExtensionCodecType<X> matches ExtensionCodec<X>
      // this will make type errors a lot more clear
      // eslint-disable-next-line @typescript-eslint/naming-convention
      __brand;
      // built-in extensions
      builtInEncoders = [];
      builtInDecoders = [];
      // custom extensions
      encoders = [];
      decoders = [];
      constructor() {
        this.register(timestamp_ts_1.timestampExtension);
      }
      register({ type, encode: encode2, decode }) {
        if (type >= 0) {
          this.encoders[type] = encode2;
          this.decoders[type] = decode;
        } else {
          const index = -1 - type;
          this.builtInEncoders[index] = encode2;
          this.builtInDecoders[index] = decode;
        }
      }
      tryToEncode(object, context) {
        for (let i = 0; i < this.builtInEncoders.length; i++) {
          const encodeExt = this.builtInEncoders[i];
          if (encodeExt != null) {
            const data = encodeExt(object, context);
            if (data != null) {
              const type = -1 - i;
              return new ExtData_ts_1.ExtData(type, data);
            }
          }
        }
        for (let i = 0; i < this.encoders.length; i++) {
          const encodeExt = this.encoders[i];
          if (encodeExt != null) {
            const data = encodeExt(object, context);
            if (data != null) {
              const type = i;
              return new ExtData_ts_1.ExtData(type, data);
            }
          }
        }
        if (object instanceof ExtData_ts_1.ExtData) {
          return object;
        }
        return null;
      }
      decode(data, type, context) {
        const decodeExt = type < 0 ? this.builtInDecoders[-1 - type] : this.decoders[type];
        if (decodeExt) {
          return decodeExt(data, type, context);
        } else {
          return new ExtData_ts_1.ExtData(type, data);
        }
      }
    };
    exports.ExtensionCodec = ExtensionCodec;
  }
});

// node_modules/@msgpack/msgpack/dist.cjs/utils/typedArrays.cjs
var require_typedArrays = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/utils/typedArrays.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ensureUint8Array = ensureUint8Array;
    function isArrayBufferLike(buffer) {
      return buffer instanceof ArrayBuffer || typeof SharedArrayBuffer !== "undefined" && buffer instanceof SharedArrayBuffer;
    }
    function ensureUint8Array(buffer) {
      if (buffer instanceof Uint8Array) {
        return buffer;
      } else if (ArrayBuffer.isView(buffer)) {
        return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
      } else if (isArrayBufferLike(buffer)) {
        return new Uint8Array(buffer);
      } else {
        return Uint8Array.from(buffer);
      }
    }
  }
});

// node_modules/@msgpack/msgpack/dist.cjs/Encoder.cjs
var require_Encoder = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/Encoder.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Encoder = exports.DEFAULT_INITIAL_BUFFER_SIZE = exports.DEFAULT_MAX_DEPTH = void 0;
    var utf8_ts_1 = require_utf8();
    var ExtensionCodec_ts_1 = require_ExtensionCodec();
    var int_ts_1 = require_int();
    var typedArrays_ts_1 = require_typedArrays();
    exports.DEFAULT_MAX_DEPTH = 100;
    exports.DEFAULT_INITIAL_BUFFER_SIZE = 2048;
    var Encoder = class _Encoder {
      extensionCodec;
      context;
      useBigInt64;
      maxDepth;
      initialBufferSize;
      sortKeys;
      forceFloat32;
      ignoreUndefined;
      forceIntegerToFloat;
      pos;
      view;
      bytes;
      entered = false;
      constructor(options) {
        this.extensionCodec = options?.extensionCodec ?? ExtensionCodec_ts_1.ExtensionCodec.defaultCodec;
        this.context = options?.context;
        this.useBigInt64 = options?.useBigInt64 ?? false;
        this.maxDepth = options?.maxDepth ?? exports.DEFAULT_MAX_DEPTH;
        this.initialBufferSize = options?.initialBufferSize ?? exports.DEFAULT_INITIAL_BUFFER_SIZE;
        this.sortKeys = options?.sortKeys ?? false;
        this.forceFloat32 = options?.forceFloat32 ?? false;
        this.ignoreUndefined = options?.ignoreUndefined ?? false;
        this.forceIntegerToFloat = options?.forceIntegerToFloat ?? false;
        this.pos = 0;
        this.view = new DataView(new ArrayBuffer(this.initialBufferSize));
        this.bytes = new Uint8Array(this.view.buffer);
      }
      clone() {
        return new _Encoder({
          extensionCodec: this.extensionCodec,
          context: this.context,
          useBigInt64: this.useBigInt64,
          maxDepth: this.maxDepth,
          initialBufferSize: this.initialBufferSize,
          sortKeys: this.sortKeys,
          forceFloat32: this.forceFloat32,
          ignoreUndefined: this.ignoreUndefined,
          forceIntegerToFloat: this.forceIntegerToFloat
        });
      }
      reinitializeState() {
        this.pos = 0;
      }
      /**
       * This is almost equivalent to {@link Encoder#encode}, but it returns an reference of the encoder's internal buffer and thus much faster than {@link Encoder#encode}.
       *
       * @returns Encodes the object and returns a shared reference the encoder's internal buffer.
       */
      encodeSharedRef(object) {
        if (this.entered) {
          const instance = this.clone();
          return instance.encodeSharedRef(object);
        }
        try {
          this.entered = true;
          this.reinitializeState();
          this.doEncode(object, 1);
          return this.bytes.subarray(0, this.pos);
        } finally {
          this.entered = false;
        }
      }
      /**
       * @returns Encodes the object and returns a copy of the encoder's internal buffer.
       */
      encode(object) {
        if (this.entered) {
          const instance = this.clone();
          return instance.encode(object);
        }
        try {
          this.entered = true;
          this.reinitializeState();
          this.doEncode(object, 1);
          return this.bytes.slice(0, this.pos);
        } finally {
          this.entered = false;
        }
      }
      doEncode(object, depth) {
        if (depth > this.maxDepth) {
          throw new Error(`Too deep objects in depth ${depth}`);
        }
        if (object == null) {
          this.encodeNil();
        } else if (typeof object === "boolean") {
          this.encodeBoolean(object);
        } else if (typeof object === "number") {
          if (!this.forceIntegerToFloat) {
            this.encodeNumber(object);
          } else {
            this.encodeNumberAsFloat(object);
          }
        } else if (typeof object === "string") {
          this.encodeString(object);
        } else if (this.useBigInt64 && typeof object === "bigint") {
          this.encodeBigInt64(object);
        } else {
          this.encodeObject(object, depth);
        }
      }
      ensureBufferSizeToWrite(sizeToWrite) {
        const requiredSize = this.pos + sizeToWrite;
        if (this.view.byteLength < requiredSize) {
          this.resizeBuffer(requiredSize * 2);
        }
      }
      resizeBuffer(newSize) {
        const newBuffer = new ArrayBuffer(newSize);
        const newBytes = new Uint8Array(newBuffer);
        const newView = new DataView(newBuffer);
        newBytes.set(this.bytes);
        this.view = newView;
        this.bytes = newBytes;
      }
      encodeNil() {
        this.writeU8(192);
      }
      encodeBoolean(object) {
        if (object === false) {
          this.writeU8(194);
        } else {
          this.writeU8(195);
        }
      }
      encodeNumber(object) {
        if (!this.forceIntegerToFloat && Number.isSafeInteger(object)) {
          if (object >= 0) {
            if (object < 128) {
              this.writeU8(object);
            } else if (object < 256) {
              this.writeU8(204);
              this.writeU8(object);
            } else if (object < 65536) {
              this.writeU8(205);
              this.writeU16(object);
            } else if (object < 4294967296) {
              this.writeU8(206);
              this.writeU32(object);
            } else if (!this.useBigInt64) {
              this.writeU8(207);
              this.writeU64(object);
            } else {
              this.encodeNumberAsFloat(object);
            }
          } else {
            if (object >= -32) {
              this.writeU8(224 | object + 32);
            } else if (object >= -128) {
              this.writeU8(208);
              this.writeI8(object);
            } else if (object >= -32768) {
              this.writeU8(209);
              this.writeI16(object);
            } else if (object >= -2147483648) {
              this.writeU8(210);
              this.writeI32(object);
            } else if (!this.useBigInt64) {
              this.writeU8(211);
              this.writeI64(object);
            } else {
              this.encodeNumberAsFloat(object);
            }
          }
        } else {
          this.encodeNumberAsFloat(object);
        }
      }
      encodeNumberAsFloat(object) {
        if (this.forceFloat32) {
          this.writeU8(202);
          this.writeF32(object);
        } else {
          this.writeU8(203);
          this.writeF64(object);
        }
      }
      encodeBigInt64(object) {
        if (object >= BigInt(0)) {
          this.writeU8(207);
          this.writeBigUint64(object);
        } else {
          this.writeU8(211);
          this.writeBigInt64(object);
        }
      }
      writeStringHeader(byteLength) {
        if (byteLength < 32) {
          this.writeU8(160 + byteLength);
        } else if (byteLength < 256) {
          this.writeU8(217);
          this.writeU8(byteLength);
        } else if (byteLength < 65536) {
          this.writeU8(218);
          this.writeU16(byteLength);
        } else if (byteLength < 4294967296) {
          this.writeU8(219);
          this.writeU32(byteLength);
        } else {
          throw new Error(`Too long string: ${byteLength} bytes in UTF-8`);
        }
      }
      encodeString(object) {
        const maxHeaderSize = 1 + 4;
        const byteLength = (0, utf8_ts_1.utf8Count)(object);
        this.ensureBufferSizeToWrite(maxHeaderSize + byteLength);
        this.writeStringHeader(byteLength);
        (0, utf8_ts_1.utf8Encode)(object, this.bytes, this.pos);
        this.pos += byteLength;
      }
      encodeObject(object, depth) {
        const ext = this.extensionCodec.tryToEncode(object, this.context);
        if (ext != null) {
          this.encodeExtension(ext);
        } else if (Array.isArray(object)) {
          this.encodeArray(object, depth);
        } else if (ArrayBuffer.isView(object)) {
          this.encodeBinary(object);
        } else if (typeof object === "object") {
          this.encodeMap(object, depth);
        } else {
          throw new Error(`Unrecognized object: ${Object.prototype.toString.apply(object)}`);
        }
      }
      encodeBinary(object) {
        const size = object.byteLength;
        if (size < 256) {
          this.writeU8(196);
          this.writeU8(size);
        } else if (size < 65536) {
          this.writeU8(197);
          this.writeU16(size);
        } else if (size < 4294967296) {
          this.writeU8(198);
          this.writeU32(size);
        } else {
          throw new Error(`Too large binary: ${size}`);
        }
        const bytes = (0, typedArrays_ts_1.ensureUint8Array)(object);
        this.writeU8a(bytes);
      }
      encodeArray(object, depth) {
        const size = object.length;
        if (size < 16) {
          this.writeU8(144 + size);
        } else if (size < 65536) {
          this.writeU8(220);
          this.writeU16(size);
        } else if (size < 4294967296) {
          this.writeU8(221);
          this.writeU32(size);
        } else {
          throw new Error(`Too large array: ${size}`);
        }
        for (const item of object) {
          this.doEncode(item, depth + 1);
        }
      }
      countWithoutUndefined(object, keys) {
        let count = 0;
        for (const key of keys) {
          if (object[key] !== void 0) {
            count++;
          }
        }
        return count;
      }
      encodeMap(object, depth) {
        const keys = Object.keys(object);
        if (this.sortKeys) {
          keys.sort();
        }
        const size = this.ignoreUndefined ? this.countWithoutUndefined(object, keys) : keys.length;
        if (size < 16) {
          this.writeU8(128 + size);
        } else if (size < 65536) {
          this.writeU8(222);
          this.writeU16(size);
        } else if (size < 4294967296) {
          this.writeU8(223);
          this.writeU32(size);
        } else {
          throw new Error(`Too large map object: ${size}`);
        }
        for (const key of keys) {
          const value = object[key];
          if (!(this.ignoreUndefined && value === void 0)) {
            this.encodeString(key);
            this.doEncode(value, depth + 1);
          }
        }
      }
      encodeExtension(ext) {
        if (typeof ext.data === "function") {
          const data = ext.data(this.pos + 6);
          const size2 = data.length;
          if (size2 >= 4294967296) {
            throw new Error(`Too large extension object: ${size2}`);
          }
          this.writeU8(201);
          this.writeU32(size2);
          this.writeI8(ext.type);
          this.writeU8a(data);
          return;
        }
        const size = ext.data.length;
        if (size === 1) {
          this.writeU8(212);
        } else if (size === 2) {
          this.writeU8(213);
        } else if (size === 4) {
          this.writeU8(214);
        } else if (size === 8) {
          this.writeU8(215);
        } else if (size === 16) {
          this.writeU8(216);
        } else if (size < 256) {
          this.writeU8(199);
          this.writeU8(size);
        } else if (size < 65536) {
          this.writeU8(200);
          this.writeU16(size);
        } else if (size < 4294967296) {
          this.writeU8(201);
          this.writeU32(size);
        } else {
          throw new Error(`Too large extension object: ${size}`);
        }
        this.writeI8(ext.type);
        this.writeU8a(ext.data);
      }
      writeU8(value) {
        this.ensureBufferSizeToWrite(1);
        this.view.setUint8(this.pos, value);
        this.pos++;
      }
      writeU8a(values) {
        const size = values.length;
        this.ensureBufferSizeToWrite(size);
        this.bytes.set(values, this.pos);
        this.pos += size;
      }
      writeI8(value) {
        this.ensureBufferSizeToWrite(1);
        this.view.setInt8(this.pos, value);
        this.pos++;
      }
      writeU16(value) {
        this.ensureBufferSizeToWrite(2);
        this.view.setUint16(this.pos, value);
        this.pos += 2;
      }
      writeI16(value) {
        this.ensureBufferSizeToWrite(2);
        this.view.setInt16(this.pos, value);
        this.pos += 2;
      }
      writeU32(value) {
        this.ensureBufferSizeToWrite(4);
        this.view.setUint32(this.pos, value);
        this.pos += 4;
      }
      writeI32(value) {
        this.ensureBufferSizeToWrite(4);
        this.view.setInt32(this.pos, value);
        this.pos += 4;
      }
      writeF32(value) {
        this.ensureBufferSizeToWrite(4);
        this.view.setFloat32(this.pos, value);
        this.pos += 4;
      }
      writeF64(value) {
        this.ensureBufferSizeToWrite(8);
        this.view.setFloat64(this.pos, value);
        this.pos += 8;
      }
      writeU64(value) {
        this.ensureBufferSizeToWrite(8);
        (0, int_ts_1.setUint64)(this.view, this.pos, value);
        this.pos += 8;
      }
      writeI64(value) {
        this.ensureBufferSizeToWrite(8);
        (0, int_ts_1.setInt64)(this.view, this.pos, value);
        this.pos += 8;
      }
      writeBigUint64(value) {
        this.ensureBufferSizeToWrite(8);
        this.view.setBigUint64(this.pos, value);
        this.pos += 8;
      }
      writeBigInt64(value) {
        this.ensureBufferSizeToWrite(8);
        this.view.setBigInt64(this.pos, value);
        this.pos += 8;
      }
    };
    exports.Encoder = Encoder;
  }
});

// node_modules/@msgpack/msgpack/dist.cjs/encode.cjs
var require_encode = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/encode.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.encode = encode2;
    var Encoder_ts_1 = require_Encoder();
    function encode2(value, options) {
      const encoder = new Encoder_ts_1.Encoder(options);
      return encoder.encodeSharedRef(value);
    }
  }
});

// node_modules/@msgpack/msgpack/dist.cjs/utils/prettyByte.cjs
var require_prettyByte = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/utils/prettyByte.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.prettyByte = prettyByte;
    function prettyByte(byte) {
      return `${byte < 0 ? "-" : ""}0x${Math.abs(byte).toString(16).padStart(2, "0")}`;
    }
  }
});

// node_modules/@msgpack/msgpack/dist.cjs/CachedKeyDecoder.cjs
var require_CachedKeyDecoder = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/CachedKeyDecoder.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CachedKeyDecoder = void 0;
    var utf8_ts_1 = require_utf8();
    var DEFAULT_MAX_KEY_LENGTH = 16;
    var DEFAULT_MAX_LENGTH_PER_KEY = 16;
    var CachedKeyDecoder = class {
      hit = 0;
      miss = 0;
      caches;
      maxKeyLength;
      maxLengthPerKey;
      constructor(maxKeyLength = DEFAULT_MAX_KEY_LENGTH, maxLengthPerKey = DEFAULT_MAX_LENGTH_PER_KEY) {
        this.maxKeyLength = maxKeyLength;
        this.maxLengthPerKey = maxLengthPerKey;
        this.caches = [];
        for (let i = 0; i < this.maxKeyLength; i++) {
          this.caches.push([]);
        }
      }
      canBeCached(byteLength) {
        return byteLength > 0 && byteLength <= this.maxKeyLength;
      }
      find(bytes, inputOffset, byteLength) {
        const records = this.caches[byteLength - 1];
        FIND_CHUNK: for (const record of records) {
          const recordBytes = record.bytes;
          for (let j2 = 0; j2 < byteLength; j2++) {
            if (recordBytes[j2] !== bytes[inputOffset + j2]) {
              continue FIND_CHUNK;
            }
          }
          return record.str;
        }
        return null;
      }
      store(bytes, value) {
        const records = this.caches[bytes.length - 1];
        const record = { bytes, str: value };
        if (records.length >= this.maxLengthPerKey) {
          records[Math.random() * records.length | 0] = record;
        } else {
          records.push(record);
        }
      }
      decode(bytes, inputOffset, byteLength) {
        const cachedValue = this.find(bytes, inputOffset, byteLength);
        if (cachedValue != null) {
          this.hit++;
          return cachedValue;
        }
        this.miss++;
        const str = (0, utf8_ts_1.utf8DecodeJs)(bytes, inputOffset, byteLength);
        const slicedCopyOfBytes = Uint8Array.prototype.slice.call(bytes, inputOffset, inputOffset + byteLength);
        this.store(slicedCopyOfBytes, str);
        return str;
      }
    };
    exports.CachedKeyDecoder = CachedKeyDecoder;
  }
});

// node_modules/@msgpack/msgpack/dist.cjs/Decoder.cjs
var require_Decoder = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/Decoder.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Decoder = void 0;
    var prettyByte_ts_1 = require_prettyByte();
    var ExtensionCodec_ts_1 = require_ExtensionCodec();
    var int_ts_1 = require_int();
    var utf8_ts_1 = require_utf8();
    var typedArrays_ts_1 = require_typedArrays();
    var CachedKeyDecoder_ts_1 = require_CachedKeyDecoder();
    var DecodeError_ts_1 = require_DecodeError();
    var STATE_ARRAY = "array";
    var STATE_MAP_KEY = "map_key";
    var STATE_MAP_VALUE = "map_value";
    var mapKeyConverter = (key) => {
      if (typeof key === "string" || typeof key === "number") {
        return key;
      }
      throw new DecodeError_ts_1.DecodeError("The type of key must be string or number but " + typeof key);
    };
    var StackPool = class {
      stack = [];
      stackHeadPosition = -1;
      get length() {
        return this.stackHeadPosition + 1;
      }
      top() {
        return this.stack[this.stackHeadPosition];
      }
      pushArrayState(size) {
        const state = this.getUninitializedStateFromPool();
        state.type = STATE_ARRAY;
        state.position = 0;
        state.size = size;
        state.array = new Array(size);
      }
      pushMapState(size) {
        const state = this.getUninitializedStateFromPool();
        state.type = STATE_MAP_KEY;
        state.readCount = 0;
        state.size = size;
        state.map = {};
      }
      getUninitializedStateFromPool() {
        this.stackHeadPosition++;
        if (this.stackHeadPosition === this.stack.length) {
          const partialState = {
            type: void 0,
            size: 0,
            array: void 0,
            position: 0,
            readCount: 0,
            map: void 0,
            key: null
          };
          this.stack.push(partialState);
        }
        return this.stack[this.stackHeadPosition];
      }
      release(state) {
        const topStackState = this.stack[this.stackHeadPosition];
        if (topStackState !== state) {
          throw new Error("Invalid stack state. Released state is not on top of the stack.");
        }
        if (state.type === STATE_ARRAY) {
          const partialState = state;
          partialState.size = 0;
          partialState.array = void 0;
          partialState.position = 0;
          partialState.type = void 0;
        }
        if (state.type === STATE_MAP_KEY || state.type === STATE_MAP_VALUE) {
          const partialState = state;
          partialState.size = 0;
          partialState.map = void 0;
          partialState.readCount = 0;
          partialState.type = void 0;
        }
        this.stackHeadPosition--;
      }
      reset() {
        this.stack.length = 0;
        this.stackHeadPosition = -1;
      }
    };
    var HEAD_BYTE_REQUIRED = -1;
    var EMPTY_VIEW = new DataView(new ArrayBuffer(0));
    var EMPTY_BYTES = new Uint8Array(EMPTY_VIEW.buffer);
    try {
      EMPTY_VIEW.getInt8(0);
    } catch (e) {
      if (!(e instanceof RangeError)) {
        throw new Error("This module is not supported in the current JavaScript engine because DataView does not throw RangeError on out-of-bounds access");
      }
    }
    var MORE_DATA = new RangeError("Insufficient data");
    var sharedCachedKeyDecoder = new CachedKeyDecoder_ts_1.CachedKeyDecoder();
    var Decoder = class _Decoder {
      extensionCodec;
      context;
      useBigInt64;
      rawStrings;
      maxStrLength;
      maxBinLength;
      maxArrayLength;
      maxMapLength;
      maxExtLength;
      keyDecoder;
      mapKeyConverter;
      totalPos = 0;
      pos = 0;
      view = EMPTY_VIEW;
      bytes = EMPTY_BYTES;
      headByte = HEAD_BYTE_REQUIRED;
      stack = new StackPool();
      entered = false;
      constructor(options) {
        this.extensionCodec = options?.extensionCodec ?? ExtensionCodec_ts_1.ExtensionCodec.defaultCodec;
        this.context = options?.context;
        this.useBigInt64 = options?.useBigInt64 ?? false;
        this.rawStrings = options?.rawStrings ?? false;
        this.maxStrLength = options?.maxStrLength ?? int_ts_1.UINT32_MAX;
        this.maxBinLength = options?.maxBinLength ?? int_ts_1.UINT32_MAX;
        this.maxArrayLength = options?.maxArrayLength ?? int_ts_1.UINT32_MAX;
        this.maxMapLength = options?.maxMapLength ?? int_ts_1.UINT32_MAX;
        this.maxExtLength = options?.maxExtLength ?? int_ts_1.UINT32_MAX;
        this.keyDecoder = options?.keyDecoder !== void 0 ? options.keyDecoder : sharedCachedKeyDecoder;
        this.mapKeyConverter = options?.mapKeyConverter ?? mapKeyConverter;
      }
      clone() {
        return new _Decoder({
          extensionCodec: this.extensionCodec,
          context: this.context,
          useBigInt64: this.useBigInt64,
          rawStrings: this.rawStrings,
          maxStrLength: this.maxStrLength,
          maxBinLength: this.maxBinLength,
          maxArrayLength: this.maxArrayLength,
          maxMapLength: this.maxMapLength,
          maxExtLength: this.maxExtLength,
          keyDecoder: this.keyDecoder
        });
      }
      reinitializeState() {
        this.totalPos = 0;
        this.headByte = HEAD_BYTE_REQUIRED;
        this.stack.reset();
      }
      setBuffer(buffer) {
        const bytes = (0, typedArrays_ts_1.ensureUint8Array)(buffer);
        this.bytes = bytes;
        this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        this.pos = 0;
      }
      appendBuffer(buffer) {
        if (this.headByte === HEAD_BYTE_REQUIRED && !this.hasRemaining(1)) {
          this.setBuffer(buffer);
        } else {
          const remainingData = this.bytes.subarray(this.pos);
          const newData = (0, typedArrays_ts_1.ensureUint8Array)(buffer);
          const newBuffer = new Uint8Array(remainingData.length + newData.length);
          newBuffer.set(remainingData);
          newBuffer.set(newData, remainingData.length);
          this.setBuffer(newBuffer);
        }
      }
      hasRemaining(size) {
        return this.view.byteLength - this.pos >= size;
      }
      createExtraByteError(posToShow) {
        const { view, pos } = this;
        return new RangeError(`Extra ${view.byteLength - pos} of ${view.byteLength} byte(s) found at buffer[${posToShow}]`);
      }
      /**
       * @throws {@link DecodeError}
       * @throws {@link RangeError}
       */
      decode(buffer) {
        if (this.entered) {
          const instance = this.clone();
          return instance.decode(buffer);
        }
        try {
          this.entered = true;
          this.reinitializeState();
          this.setBuffer(buffer);
          const object = this.doDecodeSync();
          if (this.hasRemaining(1)) {
            throw this.createExtraByteError(this.pos);
          }
          return object;
        } finally {
          this.entered = false;
        }
      }
      *decodeMulti(buffer) {
        if (this.entered) {
          const instance = this.clone();
          yield* instance.decodeMulti(buffer);
          return;
        }
        try {
          this.entered = true;
          this.reinitializeState();
          this.setBuffer(buffer);
          while (this.hasRemaining(1)) {
            yield this.doDecodeSync();
          }
        } finally {
          this.entered = false;
        }
      }
      async decodeAsync(stream) {
        if (this.entered) {
          const instance = this.clone();
          return instance.decodeAsync(stream);
        }
        try {
          this.entered = true;
          let decoded = false;
          let object;
          for await (const buffer of stream) {
            if (decoded) {
              this.entered = false;
              throw this.createExtraByteError(this.totalPos);
            }
            this.appendBuffer(buffer);
            try {
              object = this.doDecodeSync();
              decoded = true;
            } catch (e) {
              if (!(e instanceof RangeError)) {
                throw e;
              }
            }
            this.totalPos += this.pos;
          }
          if (decoded) {
            if (this.hasRemaining(1)) {
              throw this.createExtraByteError(this.totalPos);
            }
            return object;
          }
          const { headByte, pos, totalPos } = this;
          throw new RangeError(`Insufficient data in parsing ${(0, prettyByte_ts_1.prettyByte)(headByte)} at ${totalPos} (${pos} in the current buffer)`);
        } finally {
          this.entered = false;
        }
      }
      decodeArrayStream(stream) {
        return this.decodeMultiAsync(stream, true);
      }
      decodeStream(stream) {
        return this.decodeMultiAsync(stream, false);
      }
      async *decodeMultiAsync(stream, isArray) {
        if (this.entered) {
          const instance = this.clone();
          yield* instance.decodeMultiAsync(stream, isArray);
          return;
        }
        try {
          this.entered = true;
          let isArrayHeaderRequired = isArray;
          let arrayItemsLeft = -1;
          for await (const buffer of stream) {
            if (isArray && arrayItemsLeft === 0) {
              throw this.createExtraByteError(this.totalPos);
            }
            this.appendBuffer(buffer);
            if (isArrayHeaderRequired) {
              arrayItemsLeft = this.readArraySize();
              isArrayHeaderRequired = false;
              this.complete();
            }
            try {
              while (true) {
                yield this.doDecodeSync();
                if (--arrayItemsLeft === 0) {
                  break;
                }
              }
            } catch (e) {
              if (!(e instanceof RangeError)) {
                throw e;
              }
            }
            this.totalPos += this.pos;
          }
        } finally {
          this.entered = false;
        }
      }
      doDecodeSync() {
        DECODE: while (true) {
          const headByte = this.readHeadByte();
          let object;
          if (headByte >= 224) {
            object = headByte - 256;
          } else if (headByte < 192) {
            if (headByte < 128) {
              object = headByte;
            } else if (headByte < 144) {
              const size = headByte - 128;
              if (size !== 0) {
                this.pushMapState(size);
                this.complete();
                continue DECODE;
              } else {
                object = {};
              }
            } else if (headByte < 160) {
              const size = headByte - 144;
              if (size !== 0) {
                this.pushArrayState(size);
                this.complete();
                continue DECODE;
              } else {
                object = [];
              }
            } else {
              const byteLength = headByte - 160;
              object = this.decodeString(byteLength, 0);
            }
          } else if (headByte === 192) {
            object = null;
          } else if (headByte === 194) {
            object = false;
          } else if (headByte === 195) {
            object = true;
          } else if (headByte === 202) {
            object = this.readF32();
          } else if (headByte === 203) {
            object = this.readF64();
          } else if (headByte === 204) {
            object = this.readU8();
          } else if (headByte === 205) {
            object = this.readU16();
          } else if (headByte === 206) {
            object = this.readU32();
          } else if (headByte === 207) {
            if (this.useBigInt64) {
              object = this.readU64AsBigInt();
            } else {
              object = this.readU64();
            }
          } else if (headByte === 208) {
            object = this.readI8();
          } else if (headByte === 209) {
            object = this.readI16();
          } else if (headByte === 210) {
            object = this.readI32();
          } else if (headByte === 211) {
            if (this.useBigInt64) {
              object = this.readI64AsBigInt();
            } else {
              object = this.readI64();
            }
          } else if (headByte === 217) {
            const byteLength = this.lookU8();
            object = this.decodeString(byteLength, 1);
          } else if (headByte === 218) {
            const byteLength = this.lookU16();
            object = this.decodeString(byteLength, 2);
          } else if (headByte === 219) {
            const byteLength = this.lookU32();
            object = this.decodeString(byteLength, 4);
          } else if (headByte === 220) {
            const size = this.readU16();
            if (size !== 0) {
              this.pushArrayState(size);
              this.complete();
              continue DECODE;
            } else {
              object = [];
            }
          } else if (headByte === 221) {
            const size = this.readU32();
            if (size !== 0) {
              this.pushArrayState(size);
              this.complete();
              continue DECODE;
            } else {
              object = [];
            }
          } else if (headByte === 222) {
            const size = this.readU16();
            if (size !== 0) {
              this.pushMapState(size);
              this.complete();
              continue DECODE;
            } else {
              object = {};
            }
          } else if (headByte === 223) {
            const size = this.readU32();
            if (size !== 0) {
              this.pushMapState(size);
              this.complete();
              continue DECODE;
            } else {
              object = {};
            }
          } else if (headByte === 196) {
            const size = this.lookU8();
            object = this.decodeBinary(size, 1);
          } else if (headByte === 197) {
            const size = this.lookU16();
            object = this.decodeBinary(size, 2);
          } else if (headByte === 198) {
            const size = this.lookU32();
            object = this.decodeBinary(size, 4);
          } else if (headByte === 212) {
            object = this.decodeExtension(1, 0);
          } else if (headByte === 213) {
            object = this.decodeExtension(2, 0);
          } else if (headByte === 214) {
            object = this.decodeExtension(4, 0);
          } else if (headByte === 215) {
            object = this.decodeExtension(8, 0);
          } else if (headByte === 216) {
            object = this.decodeExtension(16, 0);
          } else if (headByte === 199) {
            const size = this.lookU8();
            object = this.decodeExtension(size, 1);
          } else if (headByte === 200) {
            const size = this.lookU16();
            object = this.decodeExtension(size, 2);
          } else if (headByte === 201) {
            const size = this.lookU32();
            object = this.decodeExtension(size, 4);
          } else {
            throw new DecodeError_ts_1.DecodeError(`Unrecognized type byte: ${(0, prettyByte_ts_1.prettyByte)(headByte)}`);
          }
          this.complete();
          const stack = this.stack;
          while (stack.length > 0) {
            const state = stack.top();
            if (state.type === STATE_ARRAY) {
              state.array[state.position] = object;
              state.position++;
              if (state.position === state.size) {
                object = state.array;
                stack.release(state);
              } else {
                continue DECODE;
              }
            } else if (state.type === STATE_MAP_KEY) {
              if (object === "__proto__") {
                throw new DecodeError_ts_1.DecodeError("The key __proto__ is not allowed");
              }
              state.key = this.mapKeyConverter(object);
              state.type = STATE_MAP_VALUE;
              continue DECODE;
            } else {
              state.map[state.key] = object;
              state.readCount++;
              if (state.readCount === state.size) {
                object = state.map;
                stack.release(state);
              } else {
                state.key = null;
                state.type = STATE_MAP_KEY;
                continue DECODE;
              }
            }
          }
          return object;
        }
      }
      readHeadByte() {
        if (this.headByte === HEAD_BYTE_REQUIRED) {
          this.headByte = this.readU8();
        }
        return this.headByte;
      }
      complete() {
        this.headByte = HEAD_BYTE_REQUIRED;
      }
      readArraySize() {
        const headByte = this.readHeadByte();
        switch (headByte) {
          case 220:
            return this.readU16();
          case 221:
            return this.readU32();
          default: {
            if (headByte < 160) {
              return headByte - 144;
            } else {
              throw new DecodeError_ts_1.DecodeError(`Unrecognized array type byte: ${(0, prettyByte_ts_1.prettyByte)(headByte)}`);
            }
          }
        }
      }
      pushMapState(size) {
        if (size > this.maxMapLength) {
          throw new DecodeError_ts_1.DecodeError(`Max length exceeded: map length (${size}) > maxMapLengthLength (${this.maxMapLength})`);
        }
        this.stack.pushMapState(size);
      }
      pushArrayState(size) {
        if (size > this.maxArrayLength) {
          throw new DecodeError_ts_1.DecodeError(`Max length exceeded: array length (${size}) > maxArrayLength (${this.maxArrayLength})`);
        }
        this.stack.pushArrayState(size);
      }
      decodeString(byteLength, headerOffset) {
        if (!this.rawStrings || this.stateIsMapKey()) {
          return this.decodeUtf8String(byteLength, headerOffset);
        }
        return this.decodeBinary(byteLength, headerOffset);
      }
      /**
       * @throws {@link RangeError}
       */
      decodeUtf8String(byteLength, headerOffset) {
        if (byteLength > this.maxStrLength) {
          throw new DecodeError_ts_1.DecodeError(`Max length exceeded: UTF-8 byte length (${byteLength}) > maxStrLength (${this.maxStrLength})`);
        }
        if (this.bytes.byteLength < this.pos + headerOffset + byteLength) {
          throw MORE_DATA;
        }
        const offset = this.pos + headerOffset;
        let object;
        if (this.stateIsMapKey() && this.keyDecoder?.canBeCached(byteLength)) {
          object = this.keyDecoder.decode(this.bytes, offset, byteLength);
        } else {
          object = (0, utf8_ts_1.utf8Decode)(this.bytes, offset, byteLength);
        }
        this.pos += headerOffset + byteLength;
        return object;
      }
      stateIsMapKey() {
        if (this.stack.length > 0) {
          const state = this.stack.top();
          return state.type === STATE_MAP_KEY;
        }
        return false;
      }
      /**
       * @throws {@link RangeError}
       */
      decodeBinary(byteLength, headOffset) {
        if (byteLength > this.maxBinLength) {
          throw new DecodeError_ts_1.DecodeError(`Max length exceeded: bin length (${byteLength}) > maxBinLength (${this.maxBinLength})`);
        }
        if (!this.hasRemaining(byteLength + headOffset)) {
          throw MORE_DATA;
        }
        const offset = this.pos + headOffset;
        const object = this.bytes.subarray(offset, offset + byteLength);
        this.pos += headOffset + byteLength;
        return object;
      }
      decodeExtension(size, headOffset) {
        if (size > this.maxExtLength) {
          throw new DecodeError_ts_1.DecodeError(`Max length exceeded: ext length (${size}) > maxExtLength (${this.maxExtLength})`);
        }
        const extType = this.view.getInt8(this.pos + headOffset);
        const data = this.decodeBinary(
          size,
          headOffset + 1
          /* extType */
        );
        return this.extensionCodec.decode(data, extType, this.context);
      }
      lookU8() {
        return this.view.getUint8(this.pos);
      }
      lookU16() {
        return this.view.getUint16(this.pos);
      }
      lookU32() {
        return this.view.getUint32(this.pos);
      }
      readU8() {
        const value = this.view.getUint8(this.pos);
        this.pos++;
        return value;
      }
      readI8() {
        const value = this.view.getInt8(this.pos);
        this.pos++;
        return value;
      }
      readU16() {
        const value = this.view.getUint16(this.pos);
        this.pos += 2;
        return value;
      }
      readI16() {
        const value = this.view.getInt16(this.pos);
        this.pos += 2;
        return value;
      }
      readU32() {
        const value = this.view.getUint32(this.pos);
        this.pos += 4;
        return value;
      }
      readI32() {
        const value = this.view.getInt32(this.pos);
        this.pos += 4;
        return value;
      }
      readU64() {
        const value = (0, int_ts_1.getUint64)(this.view, this.pos);
        this.pos += 8;
        return value;
      }
      readI64() {
        const value = (0, int_ts_1.getInt64)(this.view, this.pos);
        this.pos += 8;
        return value;
      }
      readU64AsBigInt() {
        const value = this.view.getBigUint64(this.pos);
        this.pos += 8;
        return value;
      }
      readI64AsBigInt() {
        const value = this.view.getBigInt64(this.pos);
        this.pos += 8;
        return value;
      }
      readF32() {
        const value = this.view.getFloat32(this.pos);
        this.pos += 4;
        return value;
      }
      readF64() {
        const value = this.view.getFloat64(this.pos);
        this.pos += 8;
        return value;
      }
    };
    exports.Decoder = Decoder;
  }
});

// node_modules/@msgpack/msgpack/dist.cjs/decode.cjs
var require_decode = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/decode.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.decode = decode;
    exports.decodeMulti = decodeMulti;
    var Decoder_ts_1 = require_Decoder();
    function decode(buffer, options) {
      const decoder = new Decoder_ts_1.Decoder(options);
      return decoder.decode(buffer);
    }
    function decodeMulti(buffer, options) {
      const decoder = new Decoder_ts_1.Decoder(options);
      return decoder.decodeMulti(buffer);
    }
  }
});

// node_modules/@msgpack/msgpack/dist.cjs/utils/stream.cjs
var require_stream = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/utils/stream.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.isAsyncIterable = isAsyncIterable;
    exports.asyncIterableFromStream = asyncIterableFromStream;
    exports.ensureAsyncIterable = ensureAsyncIterable;
    function isAsyncIterable(object) {
      return object[Symbol.asyncIterator] != null;
    }
    async function* asyncIterableFromStream(stream) {
      const reader = stream.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            return;
          }
          yield value;
        }
      } finally {
        reader.releaseLock();
      }
    }
    function ensureAsyncIterable(streamLike) {
      if (isAsyncIterable(streamLike)) {
        return streamLike;
      } else {
        return asyncIterableFromStream(streamLike);
      }
    }
  }
});

// node_modules/@msgpack/msgpack/dist.cjs/decodeAsync.cjs
var require_decodeAsync = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/decodeAsync.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.decodeAsync = decodeAsync;
    exports.decodeArrayStream = decodeArrayStream;
    exports.decodeMultiStream = decodeMultiStream2;
    var Decoder_ts_1 = require_Decoder();
    var stream_ts_1 = require_stream();
    async function decodeAsync(streamLike, options) {
      const stream = (0, stream_ts_1.ensureAsyncIterable)(streamLike);
      const decoder = new Decoder_ts_1.Decoder(options);
      return decoder.decodeAsync(stream);
    }
    function decodeArrayStream(streamLike, options) {
      const stream = (0, stream_ts_1.ensureAsyncIterable)(streamLike);
      const decoder = new Decoder_ts_1.Decoder(options);
      return decoder.decodeArrayStream(stream);
    }
    function decodeMultiStream2(streamLike, options) {
      const stream = (0, stream_ts_1.ensureAsyncIterable)(streamLike);
      const decoder = new Decoder_ts_1.Decoder(options);
      return decoder.decodeStream(stream);
    }
  }
});

// node_modules/@msgpack/msgpack/dist.cjs/index.cjs
var require_dist = __commonJS({
  "node_modules/@msgpack/msgpack/dist.cjs/index.cjs"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.decodeTimestampExtension = exports.encodeTimestampExtension = exports.decodeTimestampToTimeSpec = exports.encodeTimeSpecToTimestamp = exports.encodeDateToTimeSpec = exports.EXT_TIMESTAMP = exports.ExtData = exports.ExtensionCodec = exports.Encoder = exports.DecodeError = exports.Decoder = exports.decodeMultiStream = exports.decodeArrayStream = exports.decodeAsync = exports.decodeMulti = exports.decode = exports.encode = void 0;
    var encode_ts_1 = require_encode();
    Object.defineProperty(exports, "encode", { enumerable: true, get: function() {
      return encode_ts_1.encode;
    } });
    var decode_ts_1 = require_decode();
    Object.defineProperty(exports, "decode", { enumerable: true, get: function() {
      return decode_ts_1.decode;
    } });
    Object.defineProperty(exports, "decodeMulti", { enumerable: true, get: function() {
      return decode_ts_1.decodeMulti;
    } });
    var decodeAsync_ts_1 = require_decodeAsync();
    Object.defineProperty(exports, "decodeAsync", { enumerable: true, get: function() {
      return decodeAsync_ts_1.decodeAsync;
    } });
    Object.defineProperty(exports, "decodeArrayStream", { enumerable: true, get: function() {
      return decodeAsync_ts_1.decodeArrayStream;
    } });
    Object.defineProperty(exports, "decodeMultiStream", { enumerable: true, get: function() {
      return decodeAsync_ts_1.decodeMultiStream;
    } });
    var Decoder_ts_1 = require_Decoder();
    Object.defineProperty(exports, "Decoder", { enumerable: true, get: function() {
      return Decoder_ts_1.Decoder;
    } });
    var DecodeError_ts_1 = require_DecodeError();
    Object.defineProperty(exports, "DecodeError", { enumerable: true, get: function() {
      return DecodeError_ts_1.DecodeError;
    } });
    var Encoder_ts_1 = require_Encoder();
    Object.defineProperty(exports, "Encoder", { enumerable: true, get: function() {
      return Encoder_ts_1.Encoder;
    } });
    var ExtensionCodec_ts_1 = require_ExtensionCodec();
    Object.defineProperty(exports, "ExtensionCodec", { enumerable: true, get: function() {
      return ExtensionCodec_ts_1.ExtensionCodec;
    } });
    var ExtData_ts_1 = require_ExtData();
    Object.defineProperty(exports, "ExtData", { enumerable: true, get: function() {
      return ExtData_ts_1.ExtData;
    } });
    var timestamp_ts_1 = require_timestamp();
    Object.defineProperty(exports, "EXT_TIMESTAMP", { enumerable: true, get: function() {
      return timestamp_ts_1.EXT_TIMESTAMP;
    } });
    Object.defineProperty(exports, "encodeDateToTimeSpec", { enumerable: true, get: function() {
      return timestamp_ts_1.encodeDateToTimeSpec;
    } });
    Object.defineProperty(exports, "encodeTimeSpecToTimestamp", { enumerable: true, get: function() {
      return timestamp_ts_1.encodeTimeSpecToTimestamp;
    } });
    Object.defineProperty(exports, "decodeTimestampToTimeSpec", { enumerable: true, get: function() {
      return timestamp_ts_1.decodeTimestampToTimeSpec;
    } });
    Object.defineProperty(exports, "encodeTimestampExtension", { enumerable: true, get: function() {
      return timestamp_ts_1.encodeTimestampExtension;
    } });
    Object.defineProperty(exports, "decodeTimestampExtension", { enumerable: true, get: function() {
      return timestamp_ts_1.decodeTimestampExtension;
    } });
  }
});

// src/host/index.js
import { fileURLToPath as fileURLToPath2 } from "node:url";

// src/host/paths.js
import { createHash } from "node:crypto";
import { chmodSync, mkdirSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { isAbsolute, join, resolve, sep } from "node:path";
var APP_NAME = "dsh-lazyvim";
function resolveXdg(env = process.env, home = homedir()) {
  const pick = (name, fallback) => {
    const value = env[name];
    return typeof value === "string" && isAbsolute(value) ? value : fallback;
  };
  const runtime = env.XDG_RUNTIME_DIR;
  return {
    configHome: pick("XDG_CONFIG_HOME", join(home, ".config")),
    dataHome: pick("XDG_DATA_HOME", join(home, ".local", "share")),
    stateHome: pick("XDG_STATE_HOME", join(home, ".local", "state")),
    cacheHome: pick("XDG_CACHE_HOME", join(home, ".cache")),
    runtimeBase: typeof runtime === "string" && isAbsolute(runtime) ? runtime : tmpdir()
  };
}
function editorPaths(env = process.env, home = homedir()) {
  const xdg = resolveXdg(env, home);
  return {
    ...xdg,
    appName: APP_NAME,
    configDir: join(xdg.configHome, APP_NAME),
    dataDir: join(xdg.dataHome, APP_NAME),
    stateDir: join(xdg.stateHome, APP_NAME),
    cacheDir: join(xdg.cacheHome, APP_NAME),
    lazyDir: join(xdg.dataHome, APP_NAME, "lazy"),
    runtimeDir: join(xdg.runtimeBase, APP_NAME)
  };
}
function sessionSocketPath(sessionId, paths) {
  const digest = createHash("sha256").update(sessionId).digest("hex").slice(0, 16);
  return join(paths.runtimeDir, `${digest}.sock`);
}
function ensurePrivateDir(dir) {
  mkdirSync(dir, { recursive: true, mode: 448 });
  chmodSync(dir, 448);
}
function isInside(root, target) {
  const relative2 = resolve(target).slice(resolve(root).length);
  return relative2 === "" || relative2.startsWith(sep);
}

// src/host/lazygit/index.js
import { fileURLToPath } from "node:url";

// src/host/lazygit/bundle.js
import { createHash as createHash2 } from "node:crypto";
import { accessSync, constants, lstatSync, readFileSync } from "node:fs";
import { join as join2 } from "node:path";
var PINNED_VERSION = "0.69.0";
function platformKey(platform, arch) {
  if (platform === "linux" && arch === "x64") return "linux-x64";
  if (platform === "linux" && arch === "arm64") return "linux-arm64";
  return void 0;
}
function readManifest(packageRoot) {
  const path = join2(packageRoot, "bin", "lazygit", "manifest.json");
  const manifest = JSON.parse(readFileSync(path, "utf8"));
  if (manifest?.schemaVersion !== 1 || manifest.name !== "lazygit") {
    throw new Error("unexpected lazygit manifest");
  }
  if (typeof manifest.version !== "string" || manifest.version !== PINNED_VERSION) {
    throw new Error("unexpected lazygit manifest version");
  }
  if (manifest.assets === null || typeof manifest.assets !== "object") {
    throw new Error("lazygit manifest has no assets");
  }
  return manifest;
}
function resolveBundledBinary({
  packageRoot,
  platform = process.platform,
  arch = process.arch
}) {
  let manifest;
  try {
    manifest = readManifest(packageRoot);
  } catch (error) {
    return {
      available: false,
      platform,
      arch,
      version: null,
      reason: error?.code === "ENOENT" ? "manifest-missing" : "manifest-invalid"
    };
  }
  const version = manifest.version;
  const key = platformKey(platform, arch);
  if (key === void 0) {
    return { available: false, platform, arch, version, reason: "unsupported-platform" };
  }
  const asset = manifest.assets[key];
  if (asset === void 0 || typeof asset.sha256 !== "string" || !/^[0-9a-f]{64}$/iu.test(asset.sha256)) {
    return { available: false, platform, arch, version, reason: "not-bundled" };
  }
  const path = join2(packageRoot, "bin", "lazygit", version, key, "lazygit");
  try {
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      return { available: false, platform, arch, version, reason: "not-a-file" };
    }
    accessSync(path, constants.X_OK);
  } catch {
    return { available: false, platform, arch, version, reason: "not-executable" };
  }
  let actual;
  try {
    actual = createHash2("sha256").update(readFileSync(path)).digest("hex");
  } catch {
    return { available: false, platform, arch, version, reason: "unreadable" };
  }
  if (actual.toLowerCase() !== asset.sha256.toLowerCase()) {
    return { available: false, platform, arch, version, reason: "checksum-mismatch" };
  }
  return { available: true, platform, arch, version, path };
}

// src/host/lazygit/fence.js
function isLoopbackHostname(value) {
  if (value === void 0) return false;
  let hostname = value.trim().toLowerCase();
  if (hostname.startsWith("[")) {
    const end = hostname.indexOf("]");
    if (end < 0) return false;
    hostname = hostname.slice(1, end);
  } else {
    hostname = hostname.split(":")[0];
  }
  return hostname === "localhost" || hostname === "::1" || hostname === "0:0:0:0:0:0:0:1" || hostname.startsWith("127.");
}
function isLoopbackAddress(value) {
  if (value === void 0) return false;
  const clean = value.replace(/^::ffff:/u, "").toLowerCase();
  return clean === "::1" || clean === "0:0:0:0:0:0:0:1" || clean.startsWith("127.");
}
function rejectionStatus(rejection) {
  if (rejection === void 0) return void 0;
  return rejection === 401 ? 401 : 403;
}
function getRequestRejection(req, { peer, connection } = {}) {
  if (peer !== void 0) return void 0;
  if (connection !== void 0 && typeof connection.requestRejection === "function") {
    try {
      return rejectionStatus(connection.requestRejection(req));
    } catch {
      return 403;
    }
  }
  if (connection !== void 0 && typeof connection.admit === "function") {
    try {
      const admission = connection.admit(req);
      if (admission !== null && typeof admission === "object" && "peer" in admission) return void 0;
      return rejectionStatus(admission?.rejection) ?? 403;
    } catch {
      return 403;
    }
  }
  const headers = req?.headers ?? {};
  if (headers["sec-fetch-site"] === "cross-site") return 403;
  if (!isLoopbackHostname(headers.host)) return 403;
  for (const value of [headers.origin, headers.referer]) {
    if (value === void 0) continue;
    try {
      if (!isLoopbackHostname(new URL(value).hostname)) return 403;
    } catch {
      return 403;
    }
  }
  if (req?.socket !== void 0 && !isLoopbackAddress(req.socket.remoteAddress)) return 403;
  return void 0;
}

// src/host/lazygit/install-hint.js
import { readFileSync as readFileSync2 } from "node:fs";
function parseOsRelease(text) {
  const values = /* @__PURE__ */ new Map();
  for (const line of text.split(/\r?\n/u)) {
    const match = /^([A-Z_]+)=(.*)$/u.exec(line);
    if (match === null) continue;
    values.set(match[1], match[2].replace(/^"|"$/gu, ""));
  }
  return {
    id: (values.get("ID") ?? "").toLowerCase(),
    idLike: (values.get("ID_LIKE") ?? "").toLowerCase()
  };
}
function installHint({ platform = process.platform, osRelease } = {}) {
  if (platform !== "linux") return null;
  let release = osRelease;
  if (release === void 0) {
    try {
      release = readFileSync2("/etc/os-release", "utf8");
    } catch {
      release = null;
    }
  }
  const { id, idLike } = release === null ? { id: "", idLike: "" } : parseOsRelease(release);
  const ids = new Set([id, ...idLike.split(/\s+/u)].filter(Boolean));
  if (ids.has("arch") || ids.has("manjaro")) return "sudo pacman -S lazygit";
  if (ids.has("debian") || ids.has("ubuntu")) return "sudo apt-get install lazygit";
  if (ids.has("fedora") || ids.has("rhel") || ids.has("centos")) return "sudo dnf install lazygit";
  if (ids.has("opensuse") || ids.has("suse")) return "sudo zypper install lazygit";
  if (ids.has("alpine")) return "sudo apk add lazygit";
  return null;
}

// src/host/lazygit/index.js
var INFO_PATH = "/dsh-lazygit/info";
var PACKAGE_ROOT = fileURLToPath(new URL("../", import.meta.url));
function createStatusResolver({
  packageRoot = PACKAGE_ROOT,
  platform = process.platform,
  arch = process.arch,
  hint,
  resolve: resolve3 = resolveBundledBinary
} = {}) {
  let cached;
  return () => {
    if (cached !== void 0) return cached;
    let binary;
    try {
      binary = resolve3({ packageRoot, platform, arch });
    } catch {
      binary = { available: false, platform, arch, version: null, reason: "resolution-failed" };
    }
    cached = {
      v: 1,
      plugin: "dsh-lazygit",
      platform: binary.platform,
      arch: binary.arch,
      version: binary.version,
      bundled: binary.available,
      ...binary.available ? { path: binary.path } : {},
      ...binary.reason === void 0 ? {} : { reason: binary.reason },
      installHint: hint ?? installHint({ platform })
    };
    return cached;
  };
}
function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(JSON.stringify(body));
}
function apply(ctx, options = {}) {
  const status = options.status ?? createStatusResolver({ packageRoot: options.packageRoot });
  const register = (scope) => {
    const connection = () => {
      try {
        return typeof scope.get === "function" ? scope.get("connection") : void 0;
      } catch {
        return void 0;
      }
    };
    scope.effect(() => scope.webServer.register({
      kind: "exact",
      path: INFO_PATH,
      auth: "required",
      handler: (req, res, peer) => {
        const rejection = getRequestRejection(req, { peer, connection: connection() });
        if (rejection !== void 0) {
          sendJson(res, rejection, { error: "unauthorized" });
          return;
        }
        if (req.method !== "GET") {
          res.setHeader("allow", "GET");
          sendJson(res, 405, { error: "method-not-allowed" });
          return;
        }
        let body;
        try {
          body = status();
        } catch {
          sendJson(res, 500, { error: "status-unavailable" });
          return;
        }
        sendJson(res, 200, body);
      }
    }), "dsh-lazygit: info route");
  };
  if (typeof ctx.inject === "function") {
    ctx.inject(["webServer"], register);
  } else if (ctx.webServer !== void 0) {
    register(ctx);
  }
}

// src/host/routes.js
import { createReadStream, existsSync as existsSync5, statSync as statSync2 } from "node:fs";
import { rm as rm2 } from "node:fs/promises";
import { join as join7 } from "node:path";

// src/host/bundle.js
import { spawnSync } from "node:child_process";
import { createHash as createHash3 } from "node:crypto";
import { accessSync as accessSync2, constants as constants2, lstatSync as lstatSync2, readFileSync as readFileSync3 } from "node:fs";
import { join as join3 } from "node:path";

// src/host/launch.js
var MISSING_NVIM_EXIT = 125;
var MIN_NVIM_VERSION = "0.11.2";
function shQuote(value) {
  return `'${String(value).replaceAll("'", "'\\''")}'`;
}
function buildLaunchCommand({ nvimPath, socketPath, env, installHint: installHint3, toolsPath }) {
  const nvim = typeof nvimPath === "string" ? nvimPath : "";
  const hint = typeof installHint3 === "string" && installHint3.length > 0 ? installHint3 : "Neovim 0.11.2 or newer was not found; the bundled Linux build is unavailable for this platform.";
  const script = [
    "umask 077",
    "NVIM=$1",
    "SOCKET=$2",
    "HINT=$3",
    'if [ -z "$NVIM" ] || [ ! -x "$NVIM" ]; then',
    '  if command -v nvim >/dev/null 2>&1; then NVIM=$(command -v nvim); else printf "%s\\n" "$HINT" >&2; exit ' + MISSING_NVIM_EXIT + "; fi",
    "fi",
    'rm -f -- "$SOCKET"',
    "export XDG_CONFIG_HOME=$4",
    "export XDG_DATA_HOME=$5",
    "export XDG_STATE_HOME=$6",
    "export XDG_CACHE_HOME=$7",
    'if [ -n "$8" ]; then export PATH="$8:$PATH"; fi',
    "export NVIM_APPNAME=dsh-lazyvim",
    // The core terminal starts in the Session workspace. Passing `.` opens
    // that directory, so LazyVim's file explorer is visible from the start.
    'exec "$NVIM" --listen "$SOCKET" .'
  ].join("\n");
  const args = [
    nvim,
    socketPath,
    hint,
    env.configHome,
    env.dataHome,
    env.stateHome,
    env.cacheHome,
    toolsPath ?? ""
  ].map(shQuote).join(" ");
  return `exec sh -c ${shQuote(script)} dsh-lazyvim ${args}`;
}
function parseNvimVersion(text) {
  const match = /NVIM\s+v?(\d+)\.(\d+)\.(\d+)/u.exec(String(text));
  if (match === null) return null;
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]), text: `${match[1]}.${match[2]}.${match[3]}` };
}
function versionAtLeast(version, minimum) {
  if (version === null) return false;
  const parts = minimum.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    const actual = [version.major, version.minor, version.patch][i];
    const needed = parts[i] ?? 0;
    if (actual > needed) return true;
    if (actual < needed) return false;
  }
  return true;
}

// src/host/bundle.js
var NVIM_MANIFEST = "bin/nvim/manifest.json";
var TOOLS_MANIFEST = "bin/tools/manifest.json";
function platformKey2(platform, arch) {
  if (platform === "linux" && arch === "x64") return "linux-x64";
  if (platform === "linux" && arch === "arm64") return "linux-arm64";
  return void 0;
}
function readManifest2(packageRoot) {
  const manifest = JSON.parse(readFileSync3(join3(packageRoot, NVIM_MANIFEST), "utf8"));
  if (manifest?.schemaVersion !== 1 || manifest.name !== "nvim") throw new Error("unexpected Neovim manifest");
  if (typeof manifest.version !== "string" || !/^\d+\.\d+\.\d+$/u.test(manifest.version)) throw new Error("unexpected Neovim version");
  if (manifest.assets === null || typeof manifest.assets !== "object") throw new Error("Neovim manifest has no assets");
  return manifest;
}
function resolveBundledNvim({ packageRoot, platform = process.platform, arch = process.arch }) {
  let manifest;
  try {
    manifest = readManifest2(packageRoot);
  } catch (error) {
    return { available: false, platform, arch, version: null, reason: error?.code === "ENOENT" ? "manifest-missing" : "manifest-invalid" };
  }
  const version = manifest.version;
  const key = platformKey2(platform, arch);
  if (key === void 0) return { available: false, platform, arch, version, reason: "unsupported-platform" };
  const asset = manifest.assets[key];
  if (asset === void 0 || typeof asset.binarySha256 !== "string" || !/^[0-9a-f]{64}$/iu.test(asset.binarySha256)) {
    return { available: false, platform, arch, version, reason: "not-bundled" };
  }
  const root = join3(packageRoot, "bin", "nvim", version, key);
  const binary = join3(root, "bin", "nvim");
  try {
    const stat = lstatSync2(binary);
    if (!stat.isFile() || stat.isSymbolicLink()) return { available: false, platform, arch, version, reason: "not-a-file" };
    accessSync2(binary, constants2.X_OK);
    const runtime = join3(root, "share", "nvim", "runtime", "filetype.lua");
    if (lstatSync2(runtime).size <= 0) return { available: false, platform, arch, version, reason: "runtime-missing" };
  } catch {
    return { available: false, platform, arch, version, reason: "not-executable" };
  }
  let actual;
  try {
    actual = createHash3("sha256").update(readFileSync3(binary)).digest("hex");
  } catch {
    return { available: false, platform, arch, version, reason: "unreadable" };
  }
  if (actual.toLowerCase() !== asset.binarySha256.toLowerCase()) {
    return { available: false, platform, arch, version, reason: "checksum-mismatch" };
  }
  return { available: true, platform, arch, version, path: binary, root };
}
function resolveBundledTools({ packageRoot, platform = process.platform, arch = process.arch }) {
  let manifest;
  try {
    manifest = JSON.parse(readFileSync3(join3(packageRoot, TOOLS_MANIFEST), "utf8"));
  } catch (error) {
    const reason = error?.code === "ENOENT" ? "manifest-missing" : "manifest-invalid";
    return { tools: {}, dirs: [], reason };
  }
  const key = platformKey2(platform, arch);
  if (manifest?.schemaVersion !== 1 || manifest.name !== "tools" || manifest.tools === null || typeof manifest.tools !== "object") {
    return { tools: {}, dirs: [], reason: "manifest-invalid" };
  }
  if (key === void 0) return { tools: {}, dirs: [], reason: "unsupported-platform" };
  const tools = {};
  const dirs = [];
  for (const [name, entry] of Object.entries(manifest.tools)) {
    const version = entry?.version;
    const binary = entry?.binary;
    const asset = entry?.assets?.[key];
    if (typeof version !== "string" || typeof binary !== "string" || asset === void 0 || typeof asset.binarySha256 !== "string" || !/^[0-9a-f]{64}$/iu.test(asset.binarySha256)) {
      tools[name] = { available: false, reason: "manifest-invalid" };
      continue;
    }
    const root = join3(packageRoot, "bin", "tools", name, version, key);
    const path = join3(root, binary);
    try {
      const stat = lstatSync2(path);
      if (!stat.isFile() || stat.isSymbolicLink()) throw new Error("not-a-file");
      accessSync2(path, constants2.X_OK);
      const actual = createHash3("sha256").update(readFileSync3(path)).digest("hex");
      if (actual.toLowerCase() !== asset.binarySha256.toLowerCase()) throw new Error("checksum-mismatch");
      tools[name] = { available: true, path, version, root, binary };
      dirs.push(root);
    } catch (error) {
      tools[name] = { available: false, reason: error?.message === "checksum-mismatch" ? "checksum-mismatch" : "not-executable", version };
    }
  }
  return { tools, dirs, reason: dirs.length === 0 ? "none-available" : void 0 };
}
function executableOnPath(name, env) {
  const path = env.PATH;
  if (typeof path !== "string") return null;
  for (const dir of path.split(":")) {
    if (dir === "") continue;
    const candidate = join3(dir, name);
    try {
      accessSync2(candidate, constants2.X_OK);
      if (lstatSync2(candidate).isFile()) return candidate;
    } catch {
    }
  }
  return null;
}
function versionOf(path) {
  try {
    const out = spawnSync(path, ["--version"], { encoding: "utf8", timeout: 1e4 });
    if (out.status !== 0) return null;
    return parseNvimVersion(`${out.stdout}
${out.stderr}`);
  } catch {
    return null;
  }
}
function resolveNvim({ packageRoot, env = process.env, platform = process.platform, arch = process.arch, probe = versionOf } = {}) {
  const bundled = resolveBundledNvim({ packageRoot, platform, arch });
  if (bundled.available) {
    const version2 = parseNvimVersion(`NVIM v${bundled.version}`);
    return {
      available: true,
      source: "bundled",
      path: bundled.path,
      version: bundled.version,
      versionObject: version2,
      reason: void 0
    };
  }
  const override = typeof env.DSH_LAZYVIM_NVIM === "string" && env.DSH_LAZYVIM_NVIM.length > 0 ? env.DSH_LAZYVIM_NVIM : null;
  const systemPath = override ?? executableOnPath("nvim", env);
  if (systemPath === null) {
    return {
      available: false,
      source: "none",
      path: null,
      version: null,
      versionObject: null,
      reason: bundled.reason ?? "not-found",
      bundledReason: bundled.reason
    };
  }
  const version = probe(systemPath);
  if (version === null) {
    return { available: false, source: "system", path: systemPath, version: null, versionObject: null, reason: "version-unreadable" };
  }
  if (!versionAtLeast(version, MIN_NVIM_VERSION)) {
    return { available: false, source: "system", path: systemPath, version: version.text, versionObject: version, reason: "too-old" };
  }
  return { available: true, source: "system", path: systemPath, version: version.text, versionObject: version };
}
function checkCommand(name, env = process.env) {
  const path = executableOnPath(name, env);
  return { ok: path !== null, path };
}
function installHint2({ platform = process.platform } = {}) {
  if (platform !== "linux") return null;
  try {
    const release = readFileSync3("/etc/os-release", "utf8");
    if (/^ID_LIKE=.*\b(arch|manjaro)\b/im.test(release) || /^ID=(arch|manjaro)$/im.test(release)) return "sudo pacman -S neovim";
    if (/^ID_LIKE=.*\b(debian|ubuntu)\b/im.test(release) || /^ID=(debian|ubuntu)$/im.test(release)) return "sudo apt-get install neovim";
    if (/^ID_LIKE=.*\b(fedora|rhel|centos)\b/im.test(release) || /^ID=(fedora|rhel|centos)$/im.test(release)) return "sudo dnf install neovim";
  } catch {
  }
  return null;
}
function readiness({ packageRoot, env = process.env, platform = process.platform, arch = process.arch, nvim = resolveNvim({ packageRoot, env, platform, arch }) } = {}) {
  const bundledTools = resolveBundledTools({ packageRoot, platform, arch });
  const toolCheck = (id, label, { required = false } = {}) => {
    const bundled = bundledTools.tools[id];
    if (bundled?.available === true) return { id, label, ok: true, required, source: "bundled", path: bundled.path, detail: `${bundled.version} (bundled)` };
    const system = checkCommand(id, env);
    return { id, label, required, source: system.ok ? "system" : "none", ...system };
  };
  const checks = [
    { id: "nvim", label: "Neovim", ok: nvim.available, required: true, detail: nvim.available ? `${nvim.version} (${nvim.source})` : nvim.reason ?? "not found" },
    { id: "git", label: "Git", ...checkCommand("git", env), required: true },
    { id: "cc", label: "C compiler (Treesitter)", ...checkCommand("cc", env) },
    { id: "rg", label: "ripgrep", ...checkCommand("rg", env) },
    toolCheck("fd", "fd"),
    toolCheck("fzf", "fzf"),
    toolCheck("rust-analyzer", "rust-analyzer"),
    { id: "rustc", label: "Rust compiler (system)", ...checkCommand("rustc", env) },
    { id: "cargo", label: "Cargo (system)", ...checkCommand("cargo", env) },
    { id: "curl", label: "curl", ...checkCommand("curl", env) },
    { id: "lazygit", label: "lazygit", ...checkCommand("lazygit", env) }
  ];
  return { nvim, checks, tools: bundledTools.tools, installHint: installHint2({ platform }) };
}

// src/host/fence.js
function isLoopbackHostname2(value) {
  if (value === void 0) return false;
  let hostname = String(value).trim().toLowerCase();
  if (hostname.startsWith("[")) {
    const end = hostname.indexOf("]");
    if (end < 0) return false;
    hostname = hostname.slice(1, end);
  } else {
    hostname = hostname.split(":")[0];
  }
  return hostname === "localhost" || hostname === "::1" || hostname === "0:0:0:0:0:0:0:1" || hostname.startsWith("127.");
}
function isLoopbackAddress2(value) {
  if (value === void 0) return false;
  const clean = String(value).replace(/^::ffff:/u, "").toLowerCase();
  return clean === "::1" || clean === "0:0:0:0:0:0:0:1" || clean.startsWith("127.");
}
function rejectionStatus2(rejection) {
  if (rejection === void 0) return void 0;
  return rejection === 401 ? 401 : 403;
}
function getRequestRejection2(req, { peer, connection } = {}) {
  if (peer !== void 0) return void 0;
  if (connection !== void 0 && typeof connection.requestRejection === "function") {
    try {
      return rejectionStatus2(connection.requestRejection(req));
    } catch {
      return 403;
    }
  }
  if (connection !== void 0 && typeof connection.admit === "function") {
    try {
      const admission = connection.admit(req);
      if (admission !== null && typeof admission === "object" && "peer" in admission) return void 0;
      return rejectionStatus2(admission?.rejection) ?? 403;
    } catch {
      return 403;
    }
  }
  const headers = req?.headers ?? {};
  if (headers["sec-fetch-site"] === "cross-site") return 403;
  if (!isLoopbackHostname2(headers.host)) return 403;
  for (const value of [headers.origin, headers.referer]) {
    if (value === void 0) continue;
    try {
      if (!isLoopbackHostname2(new URL(value).hostname)) return 403;
    } catch {
      return 403;
    }
  }
  if (req?.socket !== void 0 && !isLoopbackAddress2(req.socket.remoteAddress)) return 403;
  return void 0;
}

// src/host/rpc.js
var import_msgpack = __toESM(require_dist(), 1);
import { connect } from "node:net";
async function isSocketLive(socketPath, { timeoutMs = 250, signal } = {}) {
  if (typeof socketPath !== "string" || socketPath.length === 0) return false;
  return await new Promise((resolve3) => {
    let settled = false;
    const socket = connect(socketPath);
    const finish = (value) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve3(value);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    const abort = () => finish(false);
    signal?.addEventListener("abort", abort, { once: true });
    socket.once("connect", () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      finish(true);
    });
    socket.once("error", () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      finish(false);
    });
  });
}
function rpcError(value) {
  if (!Array.isArray(value)) return "Neovim RPC error";
  const [type, message] = value;
  return `${String(type ?? "RPC")}: ${String(message ?? "request failed")}`;
}
async function nvimRequest(socketPath, method, params, { timeoutMs = 4e3, signal } = {}) {
  if (signal?.aborted) throw new Error("cancelled");
  const socket = connect(socketPath);
  socket.setNoDelay(true);
  let timer;
  let abort;
  try {
    await new Promise((resolve3, reject) => {
      timer = setTimeout(() => reject(new Error("Neovim RPC timed out")), timeoutMs);
      abort = () => reject(new Error("cancelled"));
      signal?.addEventListener("abort", abort, { once: true });
      socket.once("connect", resolve3);
      socket.once("error", reject);
    });
    const id = 1;
    socket.write((0, import_msgpack.encode)([0, id, method, params]));
    const messages = (0, import_msgpack.decodeMultiStream)(socket);
    for await (const message of messages) {
      if (!Array.isArray(message) || message[0] !== 1 || message[1] !== id) continue;
      if (message[2] !== null && message[2] !== void 0) throw new Error(rpcError(message[2]));
      return message[3];
    }
    throw new Error("Neovim closed the RPC connection without a response");
  } finally {
    if (timer !== void 0) clearTimeout(timer);
    if (abort !== void 0) signal?.removeEventListener("abort", abort);
    socket.destroy();
  }
}
async function nvimLua(socketPath, code, args = [], options = {}) {
  const value = await nvimRequest(socketPath, "nvim_exec_lua", [code, args], options);
  if (typeof value !== "string") throw new Error("Neovim returned a non-JSON tool result");
  try {
    return JSON.parse(value);
  } catch {
    throw new Error("Neovim returned invalid JSON");
  }
}

// src/host/seed.js
import { cpSync, existsSync, mkdirSync as mkdirSync2, renameSync, rmSync } from "node:fs";
import { join as join4 } from "node:path";

// node_modules/tar/dist/esm/index.min.js
import Qr from "events";
import I from "fs";
import { EventEmitter as Di } from "node:events";
import Cs from "node:stream";
import { StringDecoder as Hr } from "node:string_decoder";
import cr from "node:path";
import Kt from "node:fs";
import { dirname as kn, parse as Mn } from "path";
import { EventEmitter as Nn } from "events";
import zi from "assert";
import { Buffer as Ot } from "buffer";
import * as Ps from "zlib";
import en from "zlib";
import { posix as Zt } from "node:path";
import { basename as _n } from "node:path";
import ui from "fs";
import X from "fs";
import js from "path";
import { win32 as zn } from "node:path";
import ar from "path";
import Br from "node:fs";
import fo from "node:assert";
import { randomBytes as vr } from "node:crypto";
import m from "node:fs";
import R from "node:path";
import pr from "fs";
import wi from "node:fs";
import we from "node:path";
import k from "node:fs";
import no from "node:fs/promises";
import Si from "node:path";
import { join as xr } from "node:path";
import M from "node:fs";
import Pr from "node:path";
var zr = Object.defineProperty;
var Ur = (s3, t) => {
  for (var e in t) zr(s3, e, { get: t[e], enumerable: true });
};
var Ds = typeof process == "object" && process ? process : { stdout: null, stderr: null };
var Wr = (s3) => !!s3 && typeof s3 == "object" && (s3 instanceof A || s3 instanceof Cs || Gr(s3) || Zr(s3));
var Gr = (s3) => !!s3 && typeof s3 == "object" && s3 instanceof Di && typeof s3.pipe == "function" && s3.pipe !== Cs.Writable.prototype.pipe;
var Zr = (s3) => !!s3 && typeof s3 == "object" && s3 instanceof Di && typeof s3.write == "function" && typeof s3.end == "function";
var Q = /* @__PURE__ */ Symbol("EOF");
var J = /* @__PURE__ */ Symbol("maybeEmitEnd");
var nt = /* @__PURE__ */ Symbol("emittedEnd");
var De = /* @__PURE__ */ Symbol("emittingEnd");
var qt = /* @__PURE__ */ Symbol("emittedError");
var Ne = /* @__PURE__ */ Symbol("closed");
var Ns = /* @__PURE__ */ Symbol("read");
var Ae = /* @__PURE__ */ Symbol("flush");
var As = /* @__PURE__ */ Symbol("flushChunk");
var z = /* @__PURE__ */ Symbol("encoding");
var vt = /* @__PURE__ */ Symbol("decoder");
var g = /* @__PURE__ */ Symbol("flowing");
var Qt = /* @__PURE__ */ Symbol("paused");
var Bt = /* @__PURE__ */ Symbol("resume");
var b = /* @__PURE__ */ Symbol("buffer");
var N = /* @__PURE__ */ Symbol("pipes");
var _ = /* @__PURE__ */ Symbol("bufferLength");
var bi = /* @__PURE__ */ Symbol("bufferPush");
var Ie = /* @__PURE__ */ Symbol("bufferShift");
var L = /* @__PURE__ */ Symbol("objectMode");
var S = /* @__PURE__ */ Symbol("destroyed");
var _i = /* @__PURE__ */ Symbol("error");
var Oi = /* @__PURE__ */ Symbol("emitData");
var Is = /* @__PURE__ */ Symbol("emitEnd");
var Ti = /* @__PURE__ */ Symbol("emitEnd2");
var Z = /* @__PURE__ */ Symbol("async");
var xi = /* @__PURE__ */ Symbol("abort");
var Ce = /* @__PURE__ */ Symbol("aborted");
var Jt = /* @__PURE__ */ Symbol("signal");
var Rt = /* @__PURE__ */ Symbol("dataListeners");
var C = /* @__PURE__ */ Symbol("discarded");
var jt = (s3) => Promise.resolve().then(s3);
var Yr = (s3) => s3();
var Kr = (s3) => s3 === "end" || s3 === "finish" || s3 === "prefinish";
var $r = (s3) => s3 instanceof ArrayBuffer || !!s3 && typeof s3 == "object" && s3.constructor && s3.constructor.name === "ArrayBuffer" && s3.byteLength >= 0;
var Vr = (s3) => !Buffer.isBuffer(s3) && ArrayBuffer.isView(s3);
var Fe = class {
  src;
  dest;
  opts;
  ondrain;
  constructor(t, e, i) {
    this.src = t, this.dest = e, this.opts = i, this.ondrain = () => t[Bt](), this.dest.on("drain", this.ondrain);
  }
  unpipe() {
    this.dest.removeListener("drain", this.ondrain);
  }
  proxyErrors(t) {
  }
  end() {
    this.unpipe(), this.opts.end && this.dest.end();
  }
};
var Li = class extends Fe {
  unpipe() {
    this.src.removeListener("error", this.proxyErrors), super.unpipe();
  }
  constructor(t, e, i) {
    super(t, e, i), this.proxyErrors = (r) => this.dest.emit("error", r), t.on("error", this.proxyErrors);
  }
};
var Xr = (s3) => !!s3.objectMode;
var qr = (s3) => !s3.objectMode && !!s3.encoding && s3.encoding !== "buffer";
var A = class extends Di {
  [g] = false;
  [Qt] = false;
  [N] = [];
  [b] = [];
  [L];
  [z];
  [Z];
  [vt];
  [Q] = false;
  [nt] = false;
  [De] = false;
  [Ne] = false;
  [qt] = null;
  [_] = 0;
  [S] = false;
  [Jt];
  [Ce] = false;
  [Rt] = 0;
  [C] = false;
  writable = true;
  readable = true;
  constructor(...t) {
    let e = t[0] || {};
    if (super(), e.objectMode && typeof e.encoding == "string") throw new TypeError("Encoding and objectMode may not be used together");
    Xr(e) ? (this[L] = true, this[z] = null) : qr(e) ? (this[z] = e.encoding, this[L] = false) : (this[L] = false, this[z] = null), this[Z] = !!e.async, this[vt] = this[z] ? new Hr(this[z]) : null, e && e.debugExposeBuffer === true && Object.defineProperty(this, "buffer", { get: () => this[b] }), e && e.debugExposePipes === true && Object.defineProperty(this, "pipes", { get: () => this[N] });
    let { signal: i } = e;
    i && (this[Jt] = i, i.aborted ? this[xi]() : i.addEventListener("abort", () => this[xi]()));
  }
  get bufferLength() {
    return this[_];
  }
  get encoding() {
    return this[z];
  }
  set encoding(t) {
    throw new Error("Encoding must be set at instantiation time");
  }
  setEncoding(t) {
    throw new Error("Encoding must be set at instantiation time");
  }
  get objectMode() {
    return this[L];
  }
  set objectMode(t) {
    throw new Error("objectMode must be set at instantiation time");
  }
  get async() {
    return this[Z];
  }
  set async(t) {
    this[Z] = this[Z] || !!t;
  }
  [xi]() {
    this[Ce] = true, this.emit("abort", this[Jt]?.reason), this.destroy(this[Jt]?.reason);
  }
  get aborted() {
    return this[Ce];
  }
  set aborted(t) {
  }
  write(t, e, i) {
    if (this[Ce]) return false;
    if (this[Q]) throw new Error("write after end");
    if (this[S]) return this.emit("error", Object.assign(new Error("Cannot call write after a stream was destroyed"), { code: "ERR_STREAM_DESTROYED" })), true;
    typeof e == "function" && (i = e, e = "utf8"), e || (e = "utf8");
    let r = this[Z] ? jt : Yr;
    if (!this[L] && !Buffer.isBuffer(t)) {
      if (Vr(t)) t = Buffer.from(t.buffer, t.byteOffset, t.byteLength);
      else if ($r(t)) t = Buffer.from(t);
      else if (typeof t != "string") throw new Error("Non-contiguous data written to non-objectMode stream");
    }
    return this[L] ? (this[g] && this[_] !== 0 && this[Ae](true), this[g] ? this.emit("data", t) : this[bi](t), this[_] !== 0 && this.emit("readable"), i && r(i), this[g]) : t.length ? (typeof t == "string" && !(e === this[z] && !this[vt]?.lastNeed) && (t = Buffer.from(t, e)), Buffer.isBuffer(t) && this[z] && (t = this[vt].write(t)), this[g] && this[_] !== 0 && this[Ae](true), this[g] ? this.emit("data", t) : this[bi](t), this[_] !== 0 && this.emit("readable"), i && r(i), this[g]) : (this[_] !== 0 && this.emit("readable"), i && r(i), this[g]);
  }
  read(t) {
    if (this[S]) return null;
    if (this[C] = false, this[_] === 0 || t === 0 || t && t > this[_]) return this[J](), null;
    this[L] && (t = null), this[b].length > 1 && !this[L] && (this[b] = [this[z] ? this[b].join("") : Buffer.concat(this[b], this[_])]);
    let e = this[Ns](t || null, this[b][0]);
    return this[J](), e;
  }
  [Ns](t, e) {
    if (this[L]) this[Ie]();
    else {
      let i = e;
      t === i.length || t === null ? this[Ie]() : typeof i == "string" ? (this[b][0] = i.slice(t), e = i.slice(0, t), this[_] -= t) : (this[b][0] = i.subarray(t), e = i.subarray(0, t), this[_] -= t);
    }
    return this.emit("data", e), !this[b].length && !this[Q] && this.emit("drain"), e;
  }
  end(t, e, i) {
    return typeof t == "function" && (i = t, t = void 0), typeof e == "function" && (i = e, e = "utf8"), t !== void 0 && this.write(t, e), i && this.once("end", i), this[Q] = true, this.writable = false, (this[g] || !this[Qt]) && this[J](), this;
  }
  [Bt]() {
    this[S] || (!this[Rt] && !this[N].length && (this[C] = true), this[Qt] = false, this[g] = true, this.emit("resume"), this[b].length ? this[Ae]() : this[Q] ? this[J]() : this.emit("drain"));
  }
  resume() {
    return this[Bt]();
  }
  pause() {
    this[g] = false, this[Qt] = true, this[C] = false;
  }
  get destroyed() {
    return this[S];
  }
  get flowing() {
    return this[g];
  }
  get paused() {
    return this[Qt];
  }
  [bi](t) {
    this[L] ? this[_] += 1 : this[_] += t.length, this[b].push(t);
  }
  [Ie]() {
    return this[L] ? this[_] -= 1 : this[_] -= this[b][0].length, this[b].shift();
  }
  [Ae](t = false) {
    do
      ;
    while (this[As](this[Ie]()) && this[b].length);
    !t && !this[b].length && !this[Q] && this.emit("drain");
  }
  [As](t) {
    return this.emit("data", t), this[g];
  }
  pipe(t, e) {
    if (this[S]) return t;
    this[C] = false;
    let i = this[nt];
    return e = e || {}, t === Ds.stdout || t === Ds.stderr ? e.end = false : e.end = e.end !== false, e.proxyErrors = !!e.proxyErrors, i ? e.end && t.end() : (this[N].push(e.proxyErrors ? new Li(this, t, e) : new Fe(this, t, e)), this[Z] ? jt(() => this[Bt]()) : this[Bt]()), t;
  }
  unpipe(t) {
    let e = this[N].find((i) => i.dest === t);
    e && (this[N].length === 1 ? (this[g] && this[Rt] === 0 && (this[g] = false), this[N] = []) : this[N].splice(this[N].indexOf(e), 1), e.unpipe());
  }
  addListener(t, e) {
    return this.on(t, e);
  }
  on(t, e) {
    let i = super.on(t, e);
    if (t === "data") this[C] = false, this[Rt]++, !this[N].length && !this[g] && this[Bt]();
    else if (t === "readable" && this[_] !== 0) super.emit("readable");
    else if (Kr(t) && this[nt]) super.emit(t), this.removeAllListeners(t);
    else if (t === "error" && this[qt]) {
      let r = e;
      this[Z] ? jt(() => r.call(this, this[qt])) : r.call(this, this[qt]);
    }
    return i;
  }
  removeListener(t, e) {
    return this.off(t, e);
  }
  off(t, e) {
    let i = super.off(t, e);
    return t === "data" && (this[Rt] = this.listeners("data").length, this[Rt] === 0 && !this[C] && !this[N].length && (this[g] = false)), i;
  }
  removeAllListeners(t) {
    let e = super.removeAllListeners(t);
    return (t === "data" || t === void 0) && (this[Rt] = 0, !this[C] && !this[N].length && (this[g] = false)), e;
  }
  get emittedEnd() {
    return this[nt];
  }
  [J]() {
    !this[De] && !this[nt] && !this[S] && this[b].length === 0 && this[Q] && (this[De] = true, this.emit("end"), this.emit("prefinish"), this.emit("finish"), this[Ne] && this.emit("close"), this[De] = false);
  }
  emit(t, ...e) {
    let i = e[0];
    if (t !== "error" && t !== "close" && t !== S && this[S]) return false;
    if (t === "data") return !this[L] && !i ? false : this[Z] ? (jt(() => this[Oi](i)), true) : this[Oi](i);
    if (t === "end") return this[Is]();
    if (t === "close") {
      if (this[Ne] = true, !this[nt] && !this[S]) return false;
      let n = super.emit("close");
      return this.removeAllListeners("close"), n;
    } else if (t === "error") {
      this[qt] = i, super.emit(_i, i);
      let n = !this[Jt] || this.listeners("error").length ? super.emit("error", i) : false;
      return this[J](), n;
    } else if (t === "resume") {
      let n = super.emit("resume");
      return this[J](), n;
    } else if (t === "finish" || t === "prefinish") {
      let n = super.emit(t);
      return this.removeAllListeners(t), n;
    }
    let r = super.emit(t, ...e);
    return this[J](), r;
  }
  [Oi](t) {
    for (let i of this[N]) i.dest.write(t) === false && this.pause();
    let e = this[C] ? false : super.emit("data", t);
    return this[J](), e;
  }
  [Is]() {
    return this[nt] ? false : (this[nt] = true, this.readable = false, this[Z] ? (jt(() => this[Ti]()), true) : this[Ti]());
  }
  [Ti]() {
    if (this[vt]) {
      let e = this[vt].end();
      if (e) {
        for (let i of this[N]) i.dest.write(e);
        this[C] || super.emit("data", e);
      }
    }
    for (let e of this[N]) e.end();
    let t = super.emit("end");
    return this.removeAllListeners("end"), t;
  }
  async collect() {
    let t = Object.assign([], { dataLength: 0 });
    this[L] || (t.dataLength = 0);
    let e = this.promise();
    return this.on("data", (i) => {
      t.push(i), this[L] || (t.dataLength += i.length);
    }), await e, t;
  }
  async concat() {
    if (this[L]) throw new Error("cannot concat in objectMode");
    let t = await this.collect();
    return this[z] ? t.join("") : Buffer.concat(t, t.dataLength);
  }
  async promise() {
    return new Promise((t, e) => {
      this.on(S, () => e(new Error("stream destroyed"))), this.on("error", (i) => e(i)), this.on("end", () => t());
    });
  }
  [Symbol.asyncIterator]() {
    this[C] = false;
    let t = false, e = async () => (this.pause(), t = true, { value: void 0, done: true });
    return { next: () => {
      if (t) return e();
      let r = this.read();
      if (r !== null) return Promise.resolve({ done: false, value: r });
      if (this[Q]) return e();
      let n, o, h = (d) => {
        this.off("data", a), this.off("end", l), this.off(S, c), e(), o(d);
      }, a = (d) => {
        this.off("error", h), this.off("end", l), this.off(S, c), this.pause(), n({ value: d, done: !!this[Q] });
      }, l = () => {
        this.off("error", h), this.off("data", a), this.off(S, c), e(), n({ done: true, value: void 0 });
      }, c = () => h(new Error("stream destroyed"));
      return new Promise((d, y) => {
        o = y, n = d, this.once(S, c), this.once("error", h), this.once("end", l), this.once("data", a);
      });
    }, throw: e, return: e, [Symbol.asyncIterator]() {
      return this;
    }, [Symbol.asyncDispose]: async () => {
    } };
  }
  [Symbol.iterator]() {
    this[C] = false;
    let t = false, e = () => (this.pause(), this.off(_i, e), this.off(S, e), this.off("end", e), t = true, { done: true, value: void 0 }), i = () => {
      if (t) return e();
      let r = this.read();
      return r === null ? e() : { done: false, value: r };
    };
    return this.once("end", e), this.once(_i, e), this.once(S, e), { next: i, throw: e, return: e, [Symbol.iterator]() {
      return this;
    }, [Symbol.dispose]: () => {
    } };
  }
  destroy(t) {
    if (this[S]) return t ? this.emit("error", t) : this.emit(S), this;
    this[S] = true, this[C] = true, this[b].length = 0, this[_] = 0;
    let e = this;
    return typeof e.close == "function" && !this[Ne] && e.close(), t ? this.emit("error", t) : this.emit(S), this;
  }
  static get isStream() {
    return Wr;
  }
};
var Jr = I.writev;
var ht = /* @__PURE__ */ Symbol("_autoClose");
var H = /* @__PURE__ */ Symbol("_close");
var te = /* @__PURE__ */ Symbol("_ended");
var u = /* @__PURE__ */ Symbol("_fd");
var Ni = /* @__PURE__ */ Symbol("_finished");
var tt = /* @__PURE__ */ Symbol("_flags");
var Ai = /* @__PURE__ */ Symbol("_flush");
var ki = /* @__PURE__ */ Symbol("_handleChunk");
var Mi = /* @__PURE__ */ Symbol("_makeBuf");
var ie = /* @__PURE__ */ Symbol("_mode");
var ke = /* @__PURE__ */ Symbol("_needDrain");
var Ut = /* @__PURE__ */ Symbol("_onerror");
var Ht = /* @__PURE__ */ Symbol("_onopen");
var Ii = /* @__PURE__ */ Symbol("_onread");
var Pt = /* @__PURE__ */ Symbol("_onwrite");
var at = /* @__PURE__ */ Symbol("_open");
var U = /* @__PURE__ */ Symbol("_path");
var ot = /* @__PURE__ */ Symbol("_pos");
var Y = /* @__PURE__ */ Symbol("_queue");
var zt = /* @__PURE__ */ Symbol("_read");
var Ci = /* @__PURE__ */ Symbol("_readSize");
var j = /* @__PURE__ */ Symbol("_reading");
var ee = /* @__PURE__ */ Symbol("_remain");
var Fi = /* @__PURE__ */ Symbol("_size");
var Me = /* @__PURE__ */ Symbol("_write");
var gt = /* @__PURE__ */ Symbol("_writing");
var ve = /* @__PURE__ */ Symbol("_defaultFlag");
var bt = /* @__PURE__ */ Symbol("_errored");
var _t = class extends A {
  [bt] = false;
  [u];
  [U];
  [Ci];
  [j] = false;
  [Fi];
  [ee];
  [ht];
  constructor(t, e) {
    if (e = e || {}, super(e), this.readable = true, this.writable = false, typeof t != "string") throw new TypeError("path must be a string");
    this[bt] = false, this[u] = typeof e.fd == "number" ? e.fd : void 0, this[U] = t, this[Ci] = e.readSize || 16 * 1024 * 1024, this[j] = false, this[Fi] = typeof e.size == "number" ? e.size : 1 / 0, this[ee] = this[Fi], this[ht] = typeof e.autoClose == "boolean" ? e.autoClose : true, typeof this[u] == "number" ? this[zt]() : this[at]();
  }
  get fd() {
    return this[u];
  }
  get path() {
    return this[U];
  }
  write() {
    throw new TypeError("this is a readable stream");
  }
  end() {
    throw new TypeError("this is a readable stream");
  }
  [at]() {
    I.open(this[U], "r", (t, e) => this[Ht](t, e));
  }
  [Ht](t, e) {
    t ? this[Ut](t) : (this[u] = e, this.emit("open", e), this[zt]());
  }
  [Mi]() {
    return Buffer.allocUnsafe(Math.min(this[Ci], this[ee]));
  }
  [zt]() {
    if (!this[j]) {
      this[j] = true;
      let t = this[Mi]();
      if (t.length === 0) return process.nextTick(() => this[Ii](null, 0, t));
      I.read(this[u], t, 0, t.length, null, (e, i, r) => this[Ii](e, i, r));
    }
  }
  [Ii](t, e, i) {
    this[j] = false, t ? this[Ut](t) : this[ki](e, i) && this[zt]();
  }
  [H]() {
    if (this[ht] && typeof this[u] == "number") {
      let t = this[u];
      this[u] = void 0, I.close(t, (e) => e ? this.emit("error", e) : this.emit("close"));
    }
  }
  [Ut](t) {
    this[j] = true, this[H](), this.emit("error", t);
  }
  [ki](t, e) {
    let i = false;
    return this[ee] -= t, t > 0 && (i = super.write(t < e.length ? e.subarray(0, t) : e)), (t === 0 || this[ee] <= 0) && (i = false, this[H](), super.end()), i;
  }
  emit(t, ...e) {
    switch (t) {
      case "prefinish":
      case "finish":
        return false;
      case "drain":
        return typeof this[u] == "number" && this[zt](), false;
      case "error":
        return this[bt] ? false : (this[bt] = true, super.emit(t, ...e));
      default:
        return super.emit(t, ...e);
    }
  }
};
var Be = class extends _t {
  [at]() {
    let t = true;
    try {
      this[Ht](null, I.openSync(this[U], "r")), t = false;
    } finally {
      t && this[H]();
    }
  }
  [zt]() {
    let t = true;
    try {
      if (!this[j]) {
        this[j] = true;
        do {
          let e = this[Mi](), i = e.length === 0 ? 0 : I.readSync(this[u], e, 0, e.length, null);
          if (!this[ki](i, e)) break;
        } while (true);
        this[j] = false;
      }
      t = false;
    } finally {
      t && this[H]();
    }
  }
  [H]() {
    if (this[ht] && typeof this[u] == "number") {
      let t = this[u];
      this[u] = void 0, I.closeSync(t), this.emit("close");
    }
  }
};
var et = class extends Qr {
  readable = false;
  writable = true;
  [bt] = false;
  [gt] = false;
  [te] = false;
  [Y] = [];
  [ke] = false;
  [U];
  [ie];
  [ht];
  [u];
  [ve];
  [tt];
  [Ni] = false;
  [ot];
  constructor(t, e) {
    e = e || {}, super(e), this[U] = t, this[u] = typeof e.fd == "number" ? e.fd : void 0, this[ie] = e.mode === void 0 ? 438 : e.mode, this[ot] = typeof e.start == "number" ? e.start : void 0, this[ht] = typeof e.autoClose == "boolean" ? e.autoClose : true;
    let i = this[ot] !== void 0 ? "r+" : "w";
    this[ve] = e.flags === void 0, this[tt] = e.flags === void 0 ? i : e.flags, this[u] === void 0 && this[at]();
  }
  emit(t, ...e) {
    if (t === "error") {
      if (this[bt]) return false;
      this[bt] = true;
    }
    return super.emit(t, ...e);
  }
  get fd() {
    return this[u];
  }
  get path() {
    return this[U];
  }
  [Ut](t) {
    this[H](), this[gt] = true, this.emit("error", t);
  }
  [at]() {
    I.open(this[U], this[tt], this[ie], (t, e) => this[Ht](t, e));
  }
  [Ht](t, e) {
    this[ve] && this[tt] === "r+" && t && t.code === "ENOENT" ? (this[tt] = "w", this[at]()) : t ? this[Ut](t) : (this[u] = e, this.emit("open", e), this[gt] || this[Ai]());
  }
  end(t, e) {
    return t && this.write(t, e), this[te] = true, !this[gt] && !this[Y].length && typeof this[u] == "number" && this[Pt](null, 0), this;
  }
  write(t, e) {
    return typeof t == "string" && (t = Buffer.from(t, e)), this[te] ? (this.emit("error", new Error("write() after end()")), false) : this[u] === void 0 || this[gt] || this[Y].length ? (this[Y].push(t), this[ke] = true, false) : (this[gt] = true, this[Me](t), true);
  }
  [Me](t) {
    I.write(this[u], t, 0, t.length, this[ot], (e, i) => this[Pt](e, i));
  }
  [Pt](t, e) {
    t ? this[Ut](t) : (this[ot] !== void 0 && typeof e == "number" && (this[ot] += e), this[Y].length ? this[Ai]() : (this[gt] = false, this[te] && !this[Ni] ? (this[Ni] = true, this[H](), this.emit("finish")) : this[ke] && (this[ke] = false, this.emit("drain"))));
  }
  [Ai]() {
    if (this[Y].length === 0) this[te] && this[Pt](null, 0);
    else if (this[Y].length === 1) this[Me](this[Y].pop());
    else {
      let t = this[Y];
      this[Y] = [], Jr(this[u], t, this[ot], (e, i) => this[Pt](e, i));
    }
  }
  [H]() {
    if (this[ht] && typeof this[u] == "number") {
      let t = this[u];
      this[u] = void 0, I.close(t, (e) => e ? this.emit("error", e) : this.emit("close"));
    }
  }
};
var Wt = class extends et {
  [at]() {
    let t;
    if (this[ve] && this[tt] === "r+") try {
      t = I.openSync(this[U], this[tt], this[ie]);
    } catch (e) {
      if (e?.code === "ENOENT") return this[tt] = "w", this[at]();
      throw e;
    }
    else t = I.openSync(this[U], this[tt], this[ie]);
    this[Ht](null, t);
  }
  [H]() {
    if (this[ht] && typeof this[u] == "number") {
      let t = this[u];
      this[u] = void 0, I.closeSync(t), this.emit("close");
    }
  }
  [Me](t) {
    let e = true;
    try {
      this[Pt](null, I.writeSync(this[u], t, 0, t.length, this[ot])), e = false;
    } finally {
      if (e) try {
        this[H]();
      } catch {
      }
    }
  }
};
var jr = /* @__PURE__ */ new Map([["C", "cwd"], ["f", "file"], ["z", "gzip"], ["P", "preservePaths"], ["U", "unlink"], ["strip-components", "strip"], ["stripComponents", "strip"], ["keep-newer", "newer"], ["keepNewer", "newer"], ["keep-newer-files", "newer"], ["keepNewerFiles", "newer"], ["k", "keep"], ["keep-existing", "keep"], ["keepExisting", "keep"], ["m", "noMtime"], ["no-mtime", "noMtime"], ["p", "preserveOwner"], ["L", "follow"], ["h", "follow"], ["onentry", "onReadEntry"]]);
var Fs = (s3) => !!s3.sync && !!s3.file;
var ks = (s3) => !s3.sync && !!s3.file;
var Ms = (s3) => !!s3.sync && !s3.file;
var vs = (s3) => !s3.sync && !s3.file;
var Bs = (s3) => !!s3.file;
var tn = (s3) => {
  let t = jr.get(s3);
  return t || s3;
};
var se = (s3 = {}) => {
  if (!s3) return {};
  let t = {};
  for (let [e, i] of Object.entries(s3)) {
    let r = tn(e);
    t[r] = i;
  }
  return t.chmod === void 0 && t.noChmod === false && (t.chmod = true), delete t.noChmod, t;
};
var K = (s3, t, e, i, r) => Object.assign((n = [], o, h) => {
  Array.isArray(n) && (o = n, n = {}), typeof o == "function" && (h = o, o = void 0), o = o ? Array.from(o) : [];
  let a = se(n);
  if (r?.(a, o), Fs(a)) {
    if (typeof h == "function") throw new TypeError("callback not supported for sync tar functions");
    return s3(a, o);
  } else if (ks(a)) {
    let l = t(a, o);
    return h ? l.then(() => h(), h) : l;
  } else if (Ms(a)) {
    if (typeof h == "function") throw new TypeError("callback not supported for sync tar functions");
    return e(a, o);
  } else if (vs(a)) {
    if (typeof h == "function") throw new TypeError("callback only supported with file option");
    return i(a, o);
  }
  throw new Error("impossible options??");
}, { syncFile: s3, asyncFile: t, syncNoFile: e, asyncNoFile: i, validate: r });
var sn = en.constants || { ZLIB_VERNUM: 4736 };
var v = Object.freeze(Object.assign(/* @__PURE__ */ Object.create(null), { Z_NO_FLUSH: 0, Z_PARTIAL_FLUSH: 1, Z_SYNC_FLUSH: 2, Z_FULL_FLUSH: 3, Z_FINISH: 4, Z_BLOCK: 5, Z_OK: 0, Z_STREAM_END: 1, Z_NEED_DICT: 2, Z_ERRNO: -1, Z_STREAM_ERROR: -2, Z_DATA_ERROR: -3, Z_MEM_ERROR: -4, Z_BUF_ERROR: -5, Z_VERSION_ERROR: -6, Z_NO_COMPRESSION: 0, Z_BEST_SPEED: 1, Z_BEST_COMPRESSION: 9, Z_DEFAULT_COMPRESSION: -1, Z_FILTERED: 1, Z_HUFFMAN_ONLY: 2, Z_RLE: 3, Z_FIXED: 4, Z_DEFAULT_STRATEGY: 0, DEFLATE: 1, INFLATE: 2, GZIP: 3, GUNZIP: 4, DEFLATERAW: 5, INFLATERAW: 6, UNZIP: 7, BROTLI_DECODE: 8, BROTLI_ENCODE: 9, Z_MIN_WINDOWBITS: 8, Z_MAX_WINDOWBITS: 15, Z_DEFAULT_WINDOWBITS: 15, Z_MIN_CHUNK: 64, Z_MAX_CHUNK: 1 / 0, Z_DEFAULT_CHUNK: 16384, Z_MIN_MEMLEVEL: 1, Z_MAX_MEMLEVEL: 9, Z_DEFAULT_MEMLEVEL: 8, Z_MIN_LEVEL: -1, Z_MAX_LEVEL: 9, Z_DEFAULT_LEVEL: -1, BROTLI_OPERATION_PROCESS: 0, BROTLI_OPERATION_FLUSH: 1, BROTLI_OPERATION_FINISH: 2, BROTLI_OPERATION_EMIT_METADATA: 3, BROTLI_MODE_GENERIC: 0, BROTLI_MODE_TEXT: 1, BROTLI_MODE_FONT: 2, BROTLI_DEFAULT_MODE: 0, BROTLI_MIN_QUALITY: 0, BROTLI_MAX_QUALITY: 11, BROTLI_DEFAULT_QUALITY: 11, BROTLI_MIN_WINDOW_BITS: 10, BROTLI_MAX_WINDOW_BITS: 24, BROTLI_LARGE_MAX_WINDOW_BITS: 30, BROTLI_DEFAULT_WINDOW: 22, BROTLI_MIN_INPUT_BLOCK_BITS: 16, BROTLI_MAX_INPUT_BLOCK_BITS: 24, BROTLI_PARAM_MODE: 0, BROTLI_PARAM_QUALITY: 1, BROTLI_PARAM_LGWIN: 2, BROTLI_PARAM_LGBLOCK: 3, BROTLI_PARAM_DISABLE_LITERAL_CONTEXT_MODELING: 4, BROTLI_PARAM_SIZE_HINT: 5, BROTLI_PARAM_LARGE_WINDOW: 6, BROTLI_PARAM_NPOSTFIX: 7, BROTLI_PARAM_NDIRECT: 8, BROTLI_DECODER_RESULT_ERROR: 0, BROTLI_DECODER_RESULT_SUCCESS: 1, BROTLI_DECODER_RESULT_NEEDS_MORE_INPUT: 2, BROTLI_DECODER_RESULT_NEEDS_MORE_OUTPUT: 3, BROTLI_DECODER_PARAM_DISABLE_RING_BUFFER_REALLOCATION: 0, BROTLI_DECODER_PARAM_LARGE_WINDOW: 1, BROTLI_DECODER_NO_ERROR: 0, BROTLI_DECODER_SUCCESS: 1, BROTLI_DECODER_NEEDS_MORE_INPUT: 2, BROTLI_DECODER_NEEDS_MORE_OUTPUT: 3, BROTLI_DECODER_ERROR_FORMAT_EXUBERANT_NIBBLE: -1, BROTLI_DECODER_ERROR_FORMAT_RESERVED: -2, BROTLI_DECODER_ERROR_FORMAT_EXUBERANT_META_NIBBLE: -3, BROTLI_DECODER_ERROR_FORMAT_SIMPLE_HUFFMAN_ALPHABET: -4, BROTLI_DECODER_ERROR_FORMAT_SIMPLE_HUFFMAN_SAME: -5, BROTLI_DECODER_ERROR_FORMAT_CL_SPACE: -6, BROTLI_DECODER_ERROR_FORMAT_HUFFMAN_SPACE: -7, BROTLI_DECODER_ERROR_FORMAT_CONTEXT_MAP_REPEAT: -8, BROTLI_DECODER_ERROR_FORMAT_BLOCK_LENGTH_1: -9, BROTLI_DECODER_ERROR_FORMAT_BLOCK_LENGTH_2: -10, BROTLI_DECODER_ERROR_FORMAT_TRANSFORM: -11, BROTLI_DECODER_ERROR_FORMAT_DICTIONARY: -12, BROTLI_DECODER_ERROR_FORMAT_WINDOW_BITS: -13, BROTLI_DECODER_ERROR_FORMAT_PADDING_1: -14, BROTLI_DECODER_ERROR_FORMAT_PADDING_2: -15, BROTLI_DECODER_ERROR_FORMAT_DISTANCE: -16, BROTLI_DECODER_ERROR_DICTIONARY_NOT_SET: -19, BROTLI_DECODER_ERROR_INVALID_ARGUMENTS: -20, BROTLI_DECODER_ERROR_ALLOC_CONTEXT_MODES: -21, BROTLI_DECODER_ERROR_ALLOC_TREE_GROUPS: -22, BROTLI_DECODER_ERROR_ALLOC_CONTEXT_MAP: -25, BROTLI_DECODER_ERROR_ALLOC_RING_BUFFER_1: -26, BROTLI_DECODER_ERROR_ALLOC_RING_BUFFER_2: -27, BROTLI_DECODER_ERROR_ALLOC_BLOCK_TYPE_TREES: -30, BROTLI_DECODER_ERROR_UNREACHABLE: -31 }, sn));
var rn = Ot.concat;
var zs = Object.getOwnPropertyDescriptor(Ot, "concat");
var nn = (s3) => s3;
var Bi = zs?.writable === true || zs?.set !== void 0 ? (s3) => {
  Ot.concat = s3 ? nn : rn;
} : (s3) => {
};
var Tt = /* @__PURE__ */ Symbol("_superWrite");
var Gt = class extends Error {
  code;
  errno;
  constructor(t, e) {
    super("zlib: " + t.message, { cause: t }), this.code = t.code, this.errno = t.errno, this.code || (this.code = "ZLIB_ERROR"), this.message = "zlib: " + t.message, Error.captureStackTrace(this, e ?? this.constructor);
  }
  get name() {
    return "ZlibError";
  }
};
var Pi = /* @__PURE__ */ Symbol("flushFlag");
var re = class extends A {
  #t = false;
  #i = false;
  #s;
  #n;
  #r;
  #e;
  #o;
  get sawError() {
    return this.#t;
  }
  get handle() {
    return this.#e;
  }
  get flushFlag() {
    return this.#s;
  }
  constructor(t, e) {
    if (!t || typeof t != "object") throw new TypeError("invalid options for ZlibBase constructor");
    if (super(t), this.#s = t.flush ?? 0, this.#n = t.finishFlush ?? 0, this.#r = t.fullFlushFlag ?? 0, typeof Ps[e] != "function") throw new TypeError("Compression method not supported: " + e);
    try {
      this.#e = new Ps[e](t);
    } catch (i) {
      throw new Gt(i, this.constructor);
    }
    this.#o = (i) => {
      this.#t || (this.#t = true, this.close(), this.emit("error", i));
    }, this.#e?.on("error", (i) => this.#o(new Gt(i))), this.once("end", () => this.close);
  }
  close() {
    this.#e && (this.#e.close(), this.#e = void 0, this.emit("close"));
  }
  reset() {
    if (!this.#t) return zi(this.#e, "zlib binding closed"), this.#e.reset?.();
  }
  flush(t) {
    this.ended || (typeof t != "number" && (t = this.#r), this.write(Object.assign(Ot.alloc(0), { [Pi]: t })));
  }
  end(t, e, i) {
    return typeof t == "function" && (i = t, e = void 0, t = void 0), typeof e == "function" && (i = e, e = void 0), t && (e ? this.write(t, e) : this.write(t)), this.flush(this.#n), this.#i = true, super.end(i);
  }
  get ended() {
    return this.#i;
  }
  [Tt](t) {
    return super.write(t);
  }
  write(t, e, i) {
    if (typeof e == "function" && (i = e, e = "utf8"), typeof t == "string" && (t = Ot.from(t, e)), this.#t) return;
    zi(this.#e, "zlib binding closed");
    let r = this.#e._handle, n = r.close;
    r.close = () => {
    };
    let o = this.#e.close;
    this.#e.close = () => {
    }, Bi(true);
    let h;
    try {
      let l = typeof t[Pi] == "number" ? t[Pi] : this.#s;
      h = this.#e._processChunk(t, l), Bi(false);
    } catch (l) {
      Bi(false), this.#o(new Gt(l, this.write));
    } finally {
      this.#e && (this.#e._handle = r, r.close = n, this.#e.close = o, this.#e.removeAllListeners("error"));
    }
    this.#e && this.#e.on("error", (l) => this.#o(new Gt(l, this.write)));
    let a;
    if (h) if (Array.isArray(h) && h.length > 0) {
      let l = h[0];
      a = this[Tt](Ot.from(l));
      for (let c = 1; c < h.length; c++) a = this[Tt](h[c]);
    } else a = this[Tt](Ot.from(h));
    return i && i(), a;
  }
};
var Pe = class extends re {
  #t;
  #i;
  constructor(t, e) {
    t = t || {}, t.flush = t.flush || v.Z_NO_FLUSH, t.finishFlush = t.finishFlush || v.Z_FINISH, t.fullFlushFlag = v.Z_FULL_FLUSH, super(t, e), this.#t = t.level, this.#i = t.strategy;
  }
  params(t, e) {
    if (!this.sawError) {
      if (!this.handle) throw new Error("cannot switch params when binding is closed");
      if (!this.handle.params) throw new Error("not supported in this implementation");
      if (this.#t !== t || this.#i !== e) {
        this.flush(v.Z_SYNC_FLUSH), zi(this.handle, "zlib binding closed");
        let i = this.handle.flush;
        this.handle.flush = (r, n) => {
          typeof r == "function" && (n = r, r = this.flushFlag), this.flush(r), n?.();
        };
        try {
          this.handle.params(t, e);
        } finally {
          this.handle.flush = i;
        }
        this.handle && (this.#t = t, this.#i = e);
      }
    }
  }
};
var ze = class extends Pe {
  #t;
  constructor(t) {
    super(t, "Gzip"), this.#t = t && !!t.portable;
  }
  [Tt](t) {
    return this.#t ? (this.#t = false, t[9] = 255, super[Tt](t)) : super[Tt](t);
  }
};
var Ue = class extends Pe {
  constructor(t) {
    super(t, "Unzip");
  }
};
var He = class extends re {
  constructor(t, e) {
    t = t || {}, t.flush = t.flush || v.BROTLI_OPERATION_PROCESS, t.finishFlush = t.finishFlush || v.BROTLI_OPERATION_FINISH, t.fullFlushFlag = v.BROTLI_OPERATION_FLUSH, super(t, e);
  }
};
var We = class extends He {
  constructor(t) {
    super(t, "BrotliCompress");
  }
};
var Ge = class extends He {
  constructor(t) {
    super(t, "BrotliDecompress");
  }
};
var Ze = class extends re {
  constructor(t, e) {
    t = t || {}, t.flush = t.flush || v.ZSTD_e_continue, t.finishFlush = t.finishFlush || v.ZSTD_e_end, t.fullFlushFlag = v.ZSTD_e_flush, super(t, e);
  }
};
var Ye = class extends Ze {
  constructor(t) {
    super(t, "ZstdCompress");
  }
};
var Ke = class extends Ze {
  constructor(t) {
    super(t, "ZstdDecompress");
  }
};
var Us = (s3, t) => {
  if (Number.isSafeInteger(s3)) s3 < 0 ? an(s3, t) : hn(s3, t);
  else throw Error("cannot encode number outside of javascript safe integer range");
  return t;
};
var hn = (s3, t) => {
  t[0] = 128;
  for (var e = t.length; e > 1; e--) t[e - 1] = s3 & 255, s3 = Math.floor(s3 / 256);
};
var an = (s3, t) => {
  t[0] = 255;
  var e = false;
  s3 = s3 * -1;
  for (var i = t.length; i > 1; i--) {
    var r = s3 & 255;
    s3 = Math.floor(s3 / 256), e ? t[i - 1] = Ws(r) : r === 0 ? t[i - 1] = 0 : (e = true, t[i - 1] = Gs(r));
  }
};
var Hs = (s3) => {
  let t = s3[0], e = t === 128 ? cn(s3.subarray(1, s3.length)) : t === 255 ? ln(s3) : null;
  if (e === null) throw Error("invalid base256 encoding");
  if (!Number.isSafeInteger(e)) throw Error("parsed number outside of javascript safe integer range");
  return e;
};
var ln = (s3) => {
  for (var t = s3.length, e = 0, i = false, r = t - 1; r > -1; r--) {
    var n = Number(s3[r]), o;
    i ? o = Ws(n) : n === 0 ? o = n : (i = true, o = Gs(n)), o !== 0 && (e -= o * Math.pow(256, t - r - 1));
  }
  return e;
};
var cn = (s3) => {
  for (var t = s3.length, e = 0, i = t - 1; i > -1; i--) {
    var r = Number(s3[i]);
    r !== 0 && (e += r * Math.pow(256, t - i - 1));
  }
  return e;
};
var Ws = (s3) => (255 ^ s3) & 255;
var Gs = (s3) => (255 ^ s3) + 1 & 255;
var Hi = {};
Ur(Hi, { code: () => $e, isCode: () => ne, isName: () => dn, name: () => oe, normalFsTypes: () => Ui });
var ne = (s3) => oe.has(s3);
var dn = (s3) => $e.has(s3);
var Ui = /* @__PURE__ */ new Set(["0", "", "1", "2", "3", "4", "5", "6", "7", "D"]);
var oe = /* @__PURE__ */ new Map([["0", "File"], ["", "OldFile"], ["1", "Link"], ["2", "SymbolicLink"], ["3", "CharacterDevice"], ["4", "BlockDevice"], ["5", "Directory"], ["6", "FIFO"], ["7", "ContiguousFile"], ["g", "GlobalExtendedHeader"], ["x", "ExtendedHeader"], ["A", "SolarisACL"], ["D", "GNUDumpDir"], ["I", "Inode"], ["K", "NextFileHasLongLinkpath"], ["L", "NextFileHasLongPath"], ["M", "ContinuationFile"], ["N", "OldGnuLongPath"], ["S", "SparseFile"], ["V", "TapeVolumeHeader"], ["X", "OldExtendedHeader"]]);
var $e = new Map(Array.from(oe).map((s3) => [s3[1], s3[0]]));
var mn = (s3) => s3 === void 0 || s3 < 0 ? void 0 : s3;
var F = class {
  cksumValid = false;
  needPax = false;
  nullBlock = false;
  block;
  path;
  mode;
  uid;
  gid;
  size;
  cksum;
  #t = "Unsupported";
  linkpath;
  uname;
  gname;
  devmaj = 0;
  devmin = 0;
  atime;
  ctime;
  mtime;
  charset;
  comment;
  constructor(t, e = 0, i, r) {
    Buffer.isBuffer(t) ? this.decode(t, e || 0, i, r) : t && this.#i(t);
  }
  decode(t, e, i, r) {
    if (e || (e = 0), !t || !(t.length >= e + 512)) throw new Error("need 512 bytes for header");
    let n = xt(t, e + 156, 1), o = Ui.has(n), h = o ? i : void 0, a = o ? r : void 0;
    if (this.path = h?.path ?? xt(t, e, 100), this.mode = h?.mode ?? a?.mode ?? lt(t, e + 100, 8), this.uid = h?.uid ?? a?.uid ?? lt(t, e + 108, 8), this.gid = h?.gid ?? a?.gid ?? lt(t, e + 116, 8), this.size = mn(h?.size ?? a?.size ?? lt(t, e + 124, 12)), this.mtime = h?.mtime ?? a?.mtime ?? Wi(t, e + 136, 12), this.cksum = lt(t, e + 148, 12), a && this.#i(a, true), h && this.#i(h), ne(n) && (this.#t = n || "0"), this.#t === "0" && this.path.slice(-1) === "/" && (this.#t = "5"), this.#t === "5" && (this.size = 0), this.linkpath = xt(t, e + 157, 100), t.subarray(e + 257, e + 265).toString() === "ustar\x0000") if (this.uname = h?.uname ?? a?.uname ?? xt(t, e + 265, 32), this.gname = h?.gname ?? a?.gname ?? xt(t, e + 297, 32), this.devmaj = h?.devmaj ?? a?.devmaj ?? lt(t, e + 329, 8) ?? 0, this.devmin = h?.devmin ?? a?.devmin ?? lt(t, e + 337, 8) ?? 0, t[e + 475] !== 0) {
      let c = xt(t, e + 345, 155);
      this.path = c + "/" + this.path;
    } else {
      let c = xt(t, e + 345, 130);
      c && (this.path = c + "/" + this.path), this.atime = i?.atime ?? r?.atime ?? Wi(t, e + 476, 12), this.ctime = i?.ctime ?? r?.ctime ?? Wi(t, e + 488, 12);
    }
    let l = 256;
    for (let c = e; c < e + 148; c++) l += t[c];
    for (let c = e + 156; c < e + 512; c++) l += t[c];
    this.cksumValid = l === this.cksum, this.cksum === void 0 && l === 256 && (this.nullBlock = true);
  }
  #i(t, e = false) {
    Object.assign(this, Object.fromEntries(Object.entries(t).filter(([i, r]) => !(r == null || i === "size" && Number(r) < 0 || i === "path" && e || i === "linkpath" && e || i === "global"))));
  }
  encode(t, e = 0) {
    if (t || (t = this.block = Buffer.alloc(512)), this.#t === "Unsupported" && (this.#t = "0"), !(t.length >= e + 512)) throw new Error("need 512 bytes for header");
    let i = this.ctime || this.atime ? 130 : 155, r = un(this.path || "", i), n = r[0], o = r[1];
    this.needPax = !!r[2], this.needPax = Lt(t, e, 100, n) || this.needPax, this.needPax = ct(t, e + 100, 8, this.mode) || this.needPax, this.needPax = ct(t, e + 108, 8, this.uid) || this.needPax, this.needPax = ct(t, e + 116, 8, this.gid) || this.needPax, this.needPax = ct(t, e + 124, 12, this.size) || this.needPax, this.needPax = Gi(t, e + 136, 12, this.mtime) || this.needPax, t[e + 156] = Number(this.#t.codePointAt(0)), this.needPax = Lt(t, e + 157, 100, this.linkpath) || this.needPax, t.write("ustar\x0000", e + 257, 8), this.needPax = Lt(t, e + 265, 32, this.uname) || this.needPax, this.needPax = Lt(t, e + 297, 32, this.gname) || this.needPax, this.needPax = ct(t, e + 329, 8, this.devmaj) || this.needPax, this.needPax = ct(t, e + 337, 8, this.devmin) || this.needPax, this.needPax = Lt(t, e + 345, i, o) || this.needPax, t[e + 475] !== 0 ? this.needPax = Lt(t, e + 345, 155, o) || this.needPax : (this.needPax = Lt(t, e + 345, 130, o) || this.needPax, this.needPax = Gi(t, e + 476, 12, this.atime) || this.needPax, this.needPax = Gi(t, e + 488, 12, this.ctime) || this.needPax);
    let h = 256;
    for (let a = e; a < e + 148; a++) h += t[a];
    for (let a = e + 156; a < e + 512; a++) h += t[a];
    return this.cksum = h, ct(t, e + 148, 8, this.cksum), this.cksumValid = true, this.needPax;
  }
  get type() {
    return this.#t === "Unsupported" ? this.#t : oe.get(this.#t);
  }
  get typeKey() {
    return this.#t;
  }
  set type(t) {
    let e = String($e.get(t));
    if (ne(e) || e === "Unsupported") this.#t = e;
    else if (ne(t)) this.#t = t;
    else throw new TypeError("invalid entry type: " + t);
  }
};
var un = (s3, t) => {
  let i = s3, r = "", n, o = Zt.parse(s3).root || ".";
  if (Buffer.byteLength(i) < 100) n = [i, r, false];
  else {
    r = Zt.dirname(i), i = Zt.basename(i);
    do
      Buffer.byteLength(i) <= 100 && Buffer.byteLength(r) <= t ? n = [i, r, false] : Buffer.byteLength(i) > 100 && Buffer.byteLength(r) <= t ? n = [i.slice(0, 99), r, true] : (i = Zt.join(Zt.basename(r), i), r = Zt.dirname(r));
    while (r !== o && n === void 0);
    n || (n = [s3.slice(0, 99), "", true]);
  }
  return n;
};
var xt = (s3, t, e) => s3.subarray(t, t + e).toString("utf8").replace(/\0.*/, "");
var Wi = (s3, t, e) => pn(lt(s3, t, e));
var pn = (s3) => s3 === void 0 ? void 0 : new Date(s3 * 1e3);
var lt = (s3, t, e) => Number(s3[t]) & 128 ? Hs(s3.subarray(t, t + e)) : wn(s3, t, e);
var En = (s3) => isNaN(s3) ? void 0 : s3;
var wn = (s3, t, e) => En(parseInt(s3.subarray(t, t + e).toString("utf8").replace(/\0.*$/, "").trim(), 8));
var Sn = { 12: 8589934591, 8: 2097151 };
var ct = (s3, t, e, i) => i === void 0 ? false : i > Sn[e] || i < 0 ? (Us(i, s3.subarray(t, t + e)), true) : (yn(s3, t, e, i), false);
var yn = (s3, t, e, i) => s3.write(Rn(i, e), t, e, "ascii");
var Rn = (s3, t) => gn(Math.floor(s3).toString(8), t);
var gn = (s3, t) => (s3.length === t - 1 ? s3 : new Array(t - s3.length - 1).join("0") + s3 + " ") + "\0";
var Gi = (s3, t, e, i) => i === void 0 ? false : ct(s3, t, e, i.getTime() / 1e3);
var bn = new Array(156).join("\0");
var Lt = (s3, t, e, i) => i === void 0 ? false : (s3.write(i + bn, t, e, "utf8"), i.length !== Buffer.byteLength(i) || i.length > e);
var On = /^(?:0|[1-9]\d*)$/;
var ft = class s {
  atime;
  mtime;
  ctime;
  charset;
  comment;
  gid;
  uid;
  gname;
  uname;
  linkpath;
  dev;
  ino;
  nlink;
  path;
  size;
  mode;
  global;
  constructor(t, e = false) {
    this.atime = t.atime, this.charset = t.charset, this.comment = t.comment, this.ctime = t.ctime, this.dev = t.dev, this.gid = t.gid, this.global = e, this.gname = t.gname, this.ino = t.ino, this.linkpath = t.linkpath, this.mtime = t.mtime, this.nlink = t.nlink, this.path = t.path, this.size = t.size, this.uid = t.uid, this.uname = t.uname;
  }
  encode() {
    let t = this.encodeBody();
    if (t === "") return Buffer.allocUnsafe(0);
    let e = Buffer.byteLength(t), i = 512 * Math.ceil(1 + e / 512), r = Buffer.allocUnsafe(i);
    for (let n = 0; n < 512; n++) r[n] = 0;
    new F({ path: ("PaxHeader/" + _n(this.path ?? "")).slice(0, 99), mode: this.mode || 420, uid: this.uid, gid: this.gid, size: e, mtime: this.mtime, type: this.global ? "GlobalExtendedHeader" : "ExtendedHeader", linkpath: "", uname: this.uname || "", gname: this.gname || "", devmaj: 0, devmin: 0, atime: this.atime, ctime: this.ctime }).encode(r), r.write(t, 512, e, "utf8");
    for (let n = e + 512; n < r.length; n++) r[n] = 0;
    return r;
  }
  encodeBody() {
    return this.encodeField("path") + this.encodeField("ctime") + this.encodeField("atime") + this.encodeField("dev") + this.encodeField("ino") + this.encodeField("nlink") + this.encodeField("charset") + this.encodeField("comment") + this.encodeField("gid") + this.encodeField("gname") + this.encodeField("linkpath") + this.encodeField("mtime") + this.encodeField("size") + this.encodeField("uid") + this.encodeField("uname");
  }
  encodeField(t) {
    if (this[t] === void 0) return "";
    let e = this[t], i = e instanceof Date ? e.getTime() / 1e3 : e, r = " " + (t === "dev" || t === "ino" || t === "nlink" ? "SCHILY." : "") + t + "=" + i + `
`, n = Buffer.byteLength(r), o = Math.floor(Math.log(n) / Math.log(10)) + 1;
    return n + o >= Math.pow(10, o) && (o += 1), o + n + r;
  }
  static parse(t, e, i = false) {
    return new s(Tn(xn(t), e), i);
  }
};
var Tn = (s3, t) => t ? Object.assign({}, t, s3) : s3;
var xn = (s3) => s3.replace(/\n$/, "").split(`
`).reduce(Ln, /* @__PURE__ */ Object.create(null));
var Ln = (s3, t) => {
  let e = parseInt(t, 10);
  if (e !== Buffer.byteLength(t) + 1) return s3;
  t = t.slice((e + " ").length);
  let i = t.split("="), r = i.shift();
  if (!r) return s3;
  let n = r.replace(/^SCHILY\.(dev|ino|nlink)/, "$1"), o = i.join("=").replace(/\0.*/, "");
  switch (n) {
    case "path":
    case "linkpath":
    case "type":
    case "charset":
    case "comment":
    case "gname":
    case "uname":
      s3[n] = o;
      break;
    case "ctime":
    case "atime":
    case "mtime":
      s3[n] = new Date(Number(o) * 1e3);
      break;
    case "size":
      if (!On.test(o.trim())) break;
      let h = +o;
      if (!Number.isSafeInteger(h)) break;
      s3[n] = h;
      break;
    case "gid":
    case "uid":
    case "dev":
    case "ino":
    case "nlink":
    case "mode":
      s3[n] = +o;
      break;
  }
  return s3;
};
var Dn = process.env.TESTING_TAR_FAKE_PLATFORM || process.platform;
var f = Dn !== "win32" ? (s3) => String(s3) : (s3) => String(s3).replaceAll(/\\/g, "/");
var Ve = class extends A {
  extended;
  globalExtended;
  header;
  startBlockSize;
  blockRemain;
  remain;
  type;
  meta = false;
  ignore = false;
  path;
  mode;
  uid;
  gid;
  uname;
  gname;
  size = 0;
  mtime;
  atime;
  ctime;
  linkpath;
  dev;
  ino;
  nlink;
  invalid = false;
  absolute;
  unsupported = false;
  constructor(t, e, i) {
    switch (super({}), this.pause(), this.extended = e, this.globalExtended = i, this.header = t, this.remain = t.size ?? 0, this.startBlockSize = 512 * Math.ceil(this.remain / 512), this.blockRemain = this.startBlockSize, this.type = t.type, this.type) {
      case "File":
      case "OldFile":
      case "Link":
      case "SymbolicLink":
      case "CharacterDevice":
      case "BlockDevice":
      case "Directory":
      case "FIFO":
      case "ContiguousFile":
      case "GNUDumpDir":
        break;
      case "NextFileHasLongLinkpath":
      case "NextFileHasLongPath":
      case "OldGnuLongPath":
      case "GlobalExtendedHeader":
      case "ExtendedHeader":
      case "OldExtendedHeader":
        this.meta = true;
        break;
      default:
        this.ignore = true;
    }
    if (!t.path) throw new Error("no path provided for tar.ReadEntry");
    this.path = f(t.path), this.mode = t.mode, this.mode && (this.mode = this.mode & 4095), this.uid = t.uid, this.gid = t.gid, this.uname = t.uname, this.gname = t.gname, this.size = this.remain, this.mtime = t.mtime, this.atime = t.atime, this.ctime = t.ctime, this.linkpath = t.linkpath ? f(t.linkpath) : void 0, this.uname = t.uname, this.gname = t.gname, e && this.#t(e), i && this.#t(i, true);
  }
  write(t) {
    let e = t.length;
    if (e > this.blockRemain) throw new Error("writing more to entry than is appropriate");
    let i = this.remain, r = this.blockRemain;
    return this.remain = Math.max(0, i - e), this.blockRemain = Math.max(0, r - e), this.ignore ? true : i >= e ? super.write(t) : super.write(t.subarray(0, i));
  }
  #t(t, e = false) {
    t.path && (t.path = f(t.path)), t.linkpath && (t.linkpath = f(t.linkpath)), Object.assign(this, Object.fromEntries(Object.entries(t).filter(([i, r]) => !(r == null || i === "path" && e))));
  }
};
var Dt = (s3, t, e, i = {}) => {
  s3.file && (i.file = s3.file), s3.cwd && (i.cwd = s3.cwd), i.code = e instanceof Error && e.code || t, i.tarCode = t, !s3.strict && i.recoverable !== false ? (e instanceof Error && (i = Object.assign(e, i), e = e.message), s3.emit("warn", t, e, i)) : e instanceof Error ? s3.emit("error", Object.assign(e, i)) : s3.emit("error", Object.assign(new Error(`${t}: ${e}`), i));
};
var An = 1024 * 1024;
var Xi = Buffer.from([31, 139]);
var qi = Buffer.from([40, 181, 47, 253]);
var In = Math.max(Xi.length, qi.length);
var B = /* @__PURE__ */ Symbol("state");
var Nt = /* @__PURE__ */ Symbol("writeEntry");
var it = /* @__PURE__ */ Symbol("readEntry");
var Zi = /* @__PURE__ */ Symbol("nextEntry");
var Zs = /* @__PURE__ */ Symbol("processEntry");
var $ = /* @__PURE__ */ Symbol("extendedHeader");
var he = /* @__PURE__ */ Symbol("globalExtendedHeader");
var dt = /* @__PURE__ */ Symbol("meta");
var Ys = /* @__PURE__ */ Symbol("emitMeta");
var p = /* @__PURE__ */ Symbol("buffer");
var st = /* @__PURE__ */ Symbol("queue");
var mt = /* @__PURE__ */ Symbol("ended");
var Yi = /* @__PURE__ */ Symbol("emittedEnd");
var At = /* @__PURE__ */ Symbol("emit");
var w = /* @__PURE__ */ Symbol("unzip");
var Xe = /* @__PURE__ */ Symbol("consumeChunk");
var qe = /* @__PURE__ */ Symbol("consumeChunkSub");
var Ki = /* @__PURE__ */ Symbol("consumeBody");
var Ks = /* @__PURE__ */ Symbol("consumeMeta");
var $s = /* @__PURE__ */ Symbol("consumeHeader");
var ae = /* @__PURE__ */ Symbol("consuming");
var $i = /* @__PURE__ */ Symbol("bufferConcat");
var Qe = /* @__PURE__ */ Symbol("maybeEnd");
var Yt = /* @__PURE__ */ Symbol("writing");
var V = /* @__PURE__ */ Symbol("aborted");
var Je = /* @__PURE__ */ Symbol("onDone");
var It = /* @__PURE__ */ Symbol("sawValidEntry");
var je = /* @__PURE__ */ Symbol("sawNullBlock");
var ti = /* @__PURE__ */ Symbol("sawEOF");
var Vs = /* @__PURE__ */ Symbol("closeStream");
var Cn = 1e3;
var le = /* @__PURE__ */ Symbol("compressedBytesRead");
var Vi = /* @__PURE__ */ Symbol("decompressedBytesRead");
var Xs = /* @__PURE__ */ Symbol("checkDecompressionRatio");
var Fn = () => true;
var rt = class extends Nn {
  file;
  strict;
  maxMetaEntrySize;
  filter;
  brotli;
  zstd;
  maxDecompressionRatio;
  writable = true;
  readable = false;
  [st] = [];
  [p];
  [it];
  [Nt];
  [B] = "begin";
  [dt] = "";
  [$];
  [he];
  [mt] = false;
  [w];
  [V] = false;
  [It];
  [je] = false;
  [ti] = false;
  [Yt] = false;
  [ae] = false;
  [Yi] = false;
  [le] = 0;
  [Vi] = 0;
  constructor(t = {}) {
    super(), this.file = t.file || "", this.on(Je, () => {
      (this[B] === "begin" || this[It] === false) && this.warn("TAR_BAD_ARCHIVE", "Unrecognized archive format");
    }), t.ondone ? this.on(Je, t.ondone) : this.on(Je, () => {
      this.emit("prefinish"), this.emit("finish"), this.emit("end");
    }), this.strict = !!t.strict, this.maxDecompressionRatio = typeof t.maxDecompressionRatio == "number" ? t.maxDecompressionRatio : Cn, this.maxMetaEntrySize = t.maxMetaEntrySize || An, this.filter = typeof t.filter == "function" ? t.filter : Fn;
    let e = t.file && (t.file.endsWith(".tar.br") || t.file.endsWith(".tbr"));
    this.brotli = !(t.gzip || t.zstd) && t.brotli !== void 0 ? t.brotli : e ? void 0 : false;
    let i = t.file && (t.file.endsWith(".tar.zst") || t.file.endsWith(".tzst"));
    this.zstd = !(t.gzip || t.brotli) && t.zstd !== void 0 ? t.zstd : i ? true : void 0, this.on("end", () => this[Vs]()), typeof t.onwarn == "function" && this.on("warn", t.onwarn), typeof t.onReadEntry == "function" && this.on("entry", t.onReadEntry);
  }
  warn(t, e, i = {}) {
    Dt(this, t, e, i);
  }
  [$s](t, e) {
    this[It] === void 0 && (this[It] = false);
    let i;
    try {
      i = new F(t, e, this[$], this[he]);
    } catch (r) {
      return this.warn("TAR_ENTRY_INVALID", r);
    }
    if (i.nullBlock) this[je] ? (this[ti] = true, this[B] === "begin" && (this[B] = "header"), this[At]("eof")) : (this[je] = true, this[At]("nullBlock"));
    else if (this[je] = false, !i.cksumValid) this.warn("TAR_ENTRY_INVALID", "checksum failure", { header: i });
    else if (!i.path) this.warn("TAR_ENTRY_INVALID", "path is required", { header: i });
    else {
      let r = i.type;
      if (/^(Symbolic)?Link$/.test(r) && !i.linkpath) this.warn("TAR_ENTRY_INVALID", "linkpath required", { header: i });
      else if (!/^(Symbolic)?Link$/.test(r) && !/^(Global)?ExtendedHeader$/.test(r) && i.linkpath) this.warn("TAR_ENTRY_INVALID", "linkpath forbidden", { header: i });
      else {
        let n = this[Nt] = new Ve(i, this[$], this[he]);
        if (!this[It]) if (n.remain) {
          let o = () => {
            n.invalid || (this[It] = true);
          };
          n.on("end", o);
        } else this[It] = true;
        n.meta ? n.size > this.maxMetaEntrySize ? (n.ignore = true, this[At]("ignoredEntry", n), this[B] = "ignore", n.resume()) : n.size > 0 && (this[dt] = "", n.on("data", (o) => this[dt] += o), this[B] = "meta") : (this[$] = void 0, n.ignore = n.ignore || !this.filter(n.path, n), n.ignore ? (this[At]("ignoredEntry", n), this[B] = n.remain ? "ignore" : "header", n.resume()) : (n.remain ? this[B] = "body" : (this[B] = "header", n.end()), this[it] ? this[st].push(n) : (this[st].push(n), this[Zi]())));
      }
    }
  }
  [Vs]() {
    queueMicrotask(() => this.emit("close"));
  }
  [Zs](t) {
    let e = true;
    if (!t) this[it] = void 0, e = false;
    else if (Array.isArray(t)) {
      let [i, ...r] = t;
      this.emit(i, ...r);
    } else this[it] = t, this.emit("entry", t), t.emittedEnd || (t.on("end", () => this[Zi]()), e = false);
    return e;
  }
  [Zi]() {
    do
      ;
    while (this[Zs](this[st].shift()));
    if (this[st].length === 0) {
      let t = this[it];
      !t || t.flowing || t.size === t.remain ? this[Yt] || this.emit("drain") : t.once("drain", () => this.emit("drain"));
    }
  }
  [Ki](t, e) {
    let i = this[Nt];
    if (!i) throw new Error("attempt to consume body without entry??");
    let r = i.blockRemain ?? 0, n = r >= t.length && e === 0 ? t : t.subarray(e, e + r);
    return i.write(n), i.blockRemain || (this[B] = "header", this[Nt] = void 0, i.end()), n.length;
  }
  [Ks](t, e) {
    let i = this[Nt], r = this[Ki](t, e);
    return !this[Nt] && i && this[Ys](i), r;
  }
  [At](t, e, i) {
    this[st].length === 0 && !this[it] ? this.emit(t, e, i) : this[st].push([t, e, i]);
  }
  [Ys](t) {
    switch (this[At]("meta", this[dt]), t.type) {
      case "ExtendedHeader":
      case "OldExtendedHeader":
        this[$] = ft.parse(this[dt], this[$], false);
        break;
      case "GlobalExtendedHeader":
        this[he] = ft.parse(this[dt], this[he], true);
        break;
      case "NextFileHasLongPath":
      case "OldGnuLongPath": {
        let e = this[$] ?? /* @__PURE__ */ Object.create(null);
        this[$] = e, e.path = this[dt].replace(/\0.*/, "");
        break;
      }
      case "NextFileHasLongLinkpath": {
        let e = this[$] || /* @__PURE__ */ Object.create(null);
        this[$] = e, e.linkpath = this[dt].replace(/\0.*/, "");
        break;
      }
      default:
        throw new Error("unknown meta: " + t.type);
    }
  }
  abort(t) {
    if (!this[V]) {
      if (this[w]) {
        let e = this[w];
        e.write = () => true, e.end = () => e, e.emit = () => false, e.destroy?.();
      }
      this[V] = true, this.emit("abort", t), this.warn("TAR_ABORT", t, { recoverable: false });
    }
  }
  [Xs](t) {
    this[Vi] += t.length;
    let e = this[Vi] / this[le];
    return e > this.maxDecompressionRatio ? (this.abort(new Error(`max decompression ratio exceeded: ${e.toFixed(2)} > ${this.maxDecompressionRatio}`)), false) : true;
  }
  write(t, e, i) {
    if (typeof e == "function" && (i = e, e = void 0), typeof t == "string" && (t = Buffer.from(t, typeof e == "string" ? e : "utf8")), this[V]) return i?.(), false;
    if ((this[w] === void 0 || this.brotli === void 0 && this[w] === false) && t) {
      if (this[p] && (t = Buffer.concat([this[p], t]), this[p] = void 0), t.length < In) return this[p] = t, i?.(), true;
      for (let a = 0; this[w] === void 0 && a < Xi.length; a++) t[a] !== Xi[a] && (this[w] = false);
      let o = false;
      if (this[w] === false && this.zstd !== false) {
        o = true;
        for (let a = 0; a < qi.length; a++) if (t[a] !== qi[a]) {
          o = false;
          break;
        }
      }
      let h = this.brotli === void 0 && !o;
      if (this[w] === false && h) if (t.length < 512) if (this[mt]) this.brotli = true;
      else return this[p] = t, i?.(), true;
      else try {
        new F(t.subarray(0, 512)), this.brotli = false;
      } catch {
        this.brotli = true;
      }
      if (this[w] === void 0 || this[w] === false && (this.brotli || o)) {
        let a = this[mt];
        this[mt] = false, this[w] = this[w] === void 0 ? new Ue({}) : o ? new Ke({}) : new Ge({}), this[w].on("data", (c) => {
          this[Xs](c) && this[Xe](c);
        }), this[w].on("error", (c) => {
          this[V] || this.abort(c);
        }), this[w].on("end", () => {
          this[mt] = true, this[Xe]();
        }), this[Yt] = true, this[le] += t.length;
        let l = !!this[w][a ? "end" : "write"](t);
        return this[Yt] = false, i?.(), l;
      }
    }
    this[Yt] = true, this[w] ? (this[le] += t.length, this[w].write(t)) : this[Xe](t), this[Yt] = false;
    let n = this[st].length > 0 ? false : this[it] ? this[it].flowing : true;
    return !n && this[st].length === 0 && this[it]?.once("drain", () => this.emit("drain")), i?.(), n;
  }
  [$i](t) {
    t && !this[V] && (this[p] = this[p] ? Buffer.concat([this[p], t]) : t);
  }
  [Qe]() {
    if (this[mt] && !this[Yi] && !this[V] && !this[ae]) {
      this[Yi] = true;
      let t = this[Nt];
      if (t?.blockRemain) {
        let e = this[p] ? this[p].length : 0;
        this.warn("TAR_BAD_ARCHIVE", `Truncated input (needed ${t.blockRemain} more bytes, only ${e} available)`, { entry: t }), this[p] && t.write(this[p]), t.end();
      }
      this[At](Je);
    }
  }
  [Xe](t) {
    if (this[ae] && t) this[$i](t);
    else if (!t && !this[p]) this[Qe]();
    else if (t) {
      if (this[ae] = true, this[p]) {
        this[$i](t);
        let e = this[p];
        this[p] = void 0, this[qe](e);
      } else this[qe](t);
      for (; this[p] && this[p]?.length >= 512 && !this[V] && !this[ti]; ) {
        let e = this[p];
        this[p] = void 0, this[qe](e);
      }
      this[ae] = false;
    }
    (!this[p] || this[mt]) && this[Qe]();
  }
  [qe](t) {
    let e = 0, i = t.length;
    for (; e + 512 <= i && !this[V] && !this[ti]; ) switch (this[B]) {
      case "begin":
      case "header":
        this[$s](t, e), e += 512;
        break;
      case "ignore":
      case "body":
        e += this[Ki](t, e);
        break;
      case "meta":
        e += this[Ks](t, e);
        break;
      default:
        throw new Error("invalid state: " + this[B]);
    }
    e < i && (this[p] = this[p] ? Buffer.concat([t.subarray(e), this[p]]) : t.subarray(e));
  }
  end(t, e, i) {
    return typeof t == "function" && (i = t, e = void 0, t = void 0), typeof e == "function" && (i = e, e = void 0), typeof t == "string" && (t = Buffer.from(t, e)), i && this.once("finish", i), this[V] || (this[w] ? (t && (this[le] += t.length, this[w].write(t)), this[w].end()) : (this[mt] = true, (this.brotli === void 0 || this.zstd === void 0) && (t = t || Buffer.alloc(0)), t && this.write(t), this[Qe]())), this;
  }
};
var ut = (s3) => {
  let t = s3.length - 1, e = -1;
  for (; t > -1 && s3.charAt(t) === "/"; ) e = t, t--;
  return e === -1 ? s3 : s3.slice(0, e);
};
var vn = (s3) => {
  let t = s3.onReadEntry;
  s3.onReadEntry = t ? (e) => {
    t(e), e.resume();
  } : (e) => e.resume();
};
var Qi = (s3, t) => {
  let e = new Map(t.map((o) => [ut(o), true])), i = s3.filter, r = 100, n = (o, h = "", a = 0) => {
    if (a >= r) return e.set(o, false), false;
    let l = h || Mn(o).root || ".", c;
    if (o === l) c = false;
    else {
      let d = e.get(o);
      c = d !== void 0 ? d : n(kn(o), l, a + 1);
    }
    return e.set(o, c), c;
  };
  s3.filter = i ? (o, h) => i(o, h) && n(ut(o)) : (o) => n(ut(o));
};
var Bn = (s3) => {
  let t = new rt(s3), e = s3.file, i;
  try {
    i = Kt.openSync(e, "r");
    let r = Kt.fstatSync(i), n = s3.maxReadSize || 16 * 1024 * 1024;
    if (r.size < n) {
      let o = Buffer.allocUnsafe(r.size), h = Kt.readSync(i, o, 0, r.size, 0);
      t.end(h === o.byteLength ? o : o.subarray(0, h));
    } else {
      let o = 0, h = Buffer.allocUnsafe(n);
      for (; o < r.size; ) {
        let a = Kt.readSync(i, h, 0, n, o);
        if (a === 0) break;
        o += a, t.write(h.subarray(0, a));
      }
      t.end();
    }
  } finally {
    if (typeof i == "number") try {
      Kt.closeSync(i);
    } catch {
    }
  }
};
var Pn = (s3, t) => {
  let e = new rt(s3), i = s3.maxReadSize || 16 * 1024 * 1024, r = s3.file;
  return new Promise((o, h) => {
    e.on("error", h), e.on("end", o), Kt.stat(r, (a, l) => {
      if (a) h(a);
      else {
        let c = new _t(r, { readSize: i, size: l.size });
        c.on("error", h), c.pipe(e);
      }
    });
  });
};
var Ct = K(Bn, Pn, (s3) => new rt(s3), (s3) => new rt(s3), (s3, t) => {
  t?.length && Qi(s3, t), s3.noResume || vn(s3);
});
var Ji = (s3, t, e) => (s3 &= 4095, e && (s3 = (s3 | 384) & -19), t && (s3 & 256 && (s3 |= 64), s3 & 32 && (s3 |= 8), s3 & 4 && (s3 |= 1)), s3);
var { isAbsolute: Un, parse: qs } = zn;
var ce = (s3) => {
  let t = "", e = qs(s3);
  for (; Un(s3) || e.root; ) {
    let i = s3.charAt(0) === "/" && s3.slice(0, 4) !== "//?/" ? "/" : e.root;
    s3 = s3.slice(i.length), t += i, e = qs(s3);
  }
  return [t, s3];
};
var ei = ["|", "<", ">", "?", ":"];
var ji = ei.map((s3) => String.fromCodePoint(61440 + Number(s3.codePointAt(0))));
var Hn = new Map(ei.map((s3, t) => [s3, ji[t]]));
var Wn = new Map(ji.map((s3, t) => [s3, ei[t]]));
var ts = (s3) => ei.reduce((t, e) => t.split(e).join(Hn.get(e)), s3);
var Qs = (s3) => ji.reduce((t, e) => t.split(e).join(Wn.get(e)), s3);
var rr = (s3, t) => t ? (s3 = f(s3).replace(/^\.(\/|$)/, ""), ut(t) + "/" + s3) : f(s3);
var Gn = 16 * 1024 * 1024;
var tr = /* @__PURE__ */ Symbol("process");
var er = /* @__PURE__ */ Symbol("file");
var ir = /* @__PURE__ */ Symbol("directory");
var is = /* @__PURE__ */ Symbol("symlink");
var sr = /* @__PURE__ */ Symbol("hardlink");
var fe = /* @__PURE__ */ Symbol("header");
var ii = /* @__PURE__ */ Symbol("read");
var ss = /* @__PURE__ */ Symbol("lstat");
var si = /* @__PURE__ */ Symbol("onlstat");
var rs = /* @__PURE__ */ Symbol("onread");
var ns = /* @__PURE__ */ Symbol("onreadlink");
var os = /* @__PURE__ */ Symbol("openfile");
var hs = /* @__PURE__ */ Symbol("onopenfile");
var pt = /* @__PURE__ */ Symbol("close");
var ri = /* @__PURE__ */ Symbol("mode");
var as = /* @__PURE__ */ Symbol("awaitDrain");
var es = /* @__PURE__ */ Symbol("ondrain");
var q = /* @__PURE__ */ Symbol("prefix");
var de = class extends A {
  path;
  portable;
  myuid = process.getuid && process.getuid() || 0;
  myuser = process.env.USER || "";
  maxReadSize;
  linkCache;
  statCache;
  preservePaths;
  cwd;
  strict;
  mtime;
  noPax;
  noMtime;
  prefix;
  fd;
  blockLen = 0;
  blockRemain = 0;
  buf;
  pos = 0;
  remain = 0;
  length = 0;
  offset = 0;
  win32;
  absolute;
  header;
  type;
  linkpath;
  stat;
  onWriteEntry;
  #t = false;
  constructor(t, e = {}) {
    let i = se(e);
    super(), this.path = f(t), this.portable = !!i.portable, this.maxReadSize = i.maxReadSize || Gn, this.linkCache = i.linkCache || /* @__PURE__ */ new Map(), this.statCache = i.statCache || /* @__PURE__ */ new Map(), this.preservePaths = !!i.preservePaths, this.cwd = f(i.cwd || process.cwd()), this.strict = !!i.strict, this.noPax = !!i.noPax, this.noMtime = !!i.noMtime, this.mtime = i.mtime, this.prefix = i.prefix ? f(i.prefix) : void 0, this.onWriteEntry = i.onWriteEntry, typeof i.onwarn == "function" && this.on("warn", i.onwarn);
    let r = false;
    if (!this.preservePaths) {
      let [o, h] = ce(this.path);
      o && typeof h == "string" && (this.path = h, r = o);
    }
    this.win32 = !!i.win32 || process.platform === "win32", this.win32 && (this.path = Qs(this.path.replaceAll(/\\/g, "/")), t = t.replaceAll(/\\/g, "/")), this.absolute = f(i.absolute || js.resolve(this.cwd, t)), this.path === "" && (this.path = "./"), r && this.warn("TAR_ENTRY_INFO", `stripping ${r} from absolute path`, { entry: this, path: r + this.path });
    let n = this.statCache.get(this.absolute);
    n ? this[si](n) : this[ss]();
  }
  warn(t, e, i = {}) {
    return Dt(this, t, e, i);
  }
  emit(t, ...e) {
    return t === "error" && (this.#t = true), super.emit(t, ...e);
  }
  [ss]() {
    X.lstat(this.absolute, (t, e) => {
      if (t) return this.emit("error", t);
      this[si](e);
    });
  }
  [si](t) {
    this.statCache.set(this.absolute, t), this.stat = t, t.isFile() || (t.size = 0), this.type = Zn(t), this.emit("stat", t), this[tr]();
  }
  [tr]() {
    switch (this.type) {
      case "File":
        return this[er]();
      case "Directory":
        return this[ir]();
      case "SymbolicLink":
        return this[is]();
      default:
        return this.end();
    }
  }
  [ri](t) {
    return Ji(t, this.type === "Directory", this.portable);
  }
  [q](t) {
    return rr(t, this.prefix);
  }
  [fe]() {
    if (!this.stat) throw new Error("cannot write header before stat");
    this.type === "Directory" && this.portable && (this.noMtime = true), this.onWriteEntry?.(this), this.header = new F({ path: this[q](this.path), linkpath: this.type === "Link" && this.linkpath !== void 0 ? this[q](this.linkpath) : this.linkpath, mode: this[ri](this.stat.mode), uid: this.portable ? void 0 : this.stat.uid, gid: this.portable ? void 0 : this.stat.gid, size: this.stat.size, mtime: this.noMtime ? void 0 : this.mtime || this.stat.mtime, type: this.type === "Unsupported" ? void 0 : this.type, uname: this.portable ? void 0 : this.stat.uid === this.myuid ? this.myuser : "", atime: this.portable ? void 0 : this.stat.atime, ctime: this.portable ? void 0 : this.stat.ctime }), this.header.encode() && !this.noPax && super.write(new ft({ atime: this.portable ? void 0 : this.header.atime, ctime: this.portable ? void 0 : this.header.ctime, gid: this.portable ? void 0 : this.header.gid, mtime: this.noMtime ? void 0 : this.mtime || this.header.mtime, path: this[q](this.path), linkpath: this.type === "Link" && this.linkpath !== void 0 ? this[q](this.linkpath) : this.linkpath, size: this.header.size, uid: this.portable ? void 0 : this.header.uid, uname: this.portable ? void 0 : this.header.uname, dev: this.portable ? void 0 : this.stat.dev, ino: this.portable ? void 0 : this.stat.ino, nlink: this.portable ? void 0 : this.stat.nlink }).encode());
    let t = this.header?.block;
    if (!t) throw new Error("failed to encode header");
    super.write(t);
  }
  [ir]() {
    if (!this.stat) throw new Error("cannot create directory entry without stat");
    this.path.slice(-1) !== "/" && (this.path += "/"), this.stat.size = 0, this[fe](), this.end();
  }
  [is]() {
    X.readlink(this.absolute, (t, e) => {
      if (t) return this.emit("error", t);
      this[ns](e);
    });
  }
  [ns](t) {
    this.linkpath = f(t), this[fe](), this.end();
  }
  [sr](t) {
    if (!this.stat) throw new Error("cannot create link entry without stat");
    this.type = "Link", this.linkpath = f(js.relative(this.cwd, t)), this.stat.size = 0, this[fe](), this.end();
  }
  [er]() {
    if (!this.stat) throw new Error("cannot create file entry without stat");
    if (this.stat.nlink > 1) {
      let t = `${this.stat.dev}:${this.stat.ino}`, e = this.linkCache.get(t);
      if (e?.indexOf(this.cwd) === 0) return this[sr](e);
      this.linkCache.set(t, this.absolute);
    }
    if (this[fe](), this.stat.size === 0) return this.end();
    this[os]();
  }
  [os]() {
    X.open(this.absolute, "r", (t, e) => {
      if (t) return this.emit("error", t);
      this[hs](e);
    });
  }
  [hs](t) {
    if (this.fd = t, this.#t) return this[pt]();
    if (!this.stat) throw new Error("should stat before calling onopenfile");
    this.blockLen = 512 * Math.ceil(this.stat.size / 512), this.blockRemain = this.blockLen;
    let e = Math.min(this.blockLen, this.maxReadSize);
    this.buf = Buffer.allocUnsafe(e), this.offset = 0, this.pos = 0, this.remain = this.stat.size, this.length = this.buf.length, this[ii]();
  }
  [ii]() {
    let { fd: t, buf: e, offset: i, length: r, pos: n } = this;
    if (t === void 0 || e === void 0) throw new Error("cannot read file without first opening");
    X.read(t, e, i, r, n, (o, h) => {
      if (o) return this[pt](() => this.emit("error", o));
      this[rs](h);
    });
  }
  [pt](t = () => {
  }) {
    this.fd !== void 0 && X.close(this.fd, t);
  }
  [rs](t) {
    if (t <= 0 && this.remain > 0) {
      let r = Object.assign(new Error("encountered unexpected EOF"), { path: this.absolute, syscall: "read", code: "EOF" });
      return this[pt](() => this.emit("error", r));
    }
    if (t > this.remain) {
      let r = Object.assign(new Error("did not encounter expected EOF"), { path: this.absolute, syscall: "read", code: "EOF" });
      return this[pt](() => this.emit("error", r));
    }
    if (!this.buf) throw new Error("should have created buffer prior to reading");
    if (t === this.remain) for (let r = t; r < this.length && t < this.blockRemain; r++) this.buf[r + this.offset] = 0, t++, this.remain++;
    let e = this.offset === 0 && t === this.buf.length ? this.buf : this.buf.subarray(this.offset, this.offset + t);
    this.write(e) ? this[es]() : this[as](() => this[es]());
  }
  [as](t) {
    this.once("drain", t);
  }
  write(t, e, i) {
    if (typeof e == "function" && (i = e, e = void 0), typeof t == "string" && (t = Buffer.from(t, typeof e == "string" ? e : "utf8")), this.blockRemain < t.length) {
      let r = Object.assign(new Error("writing more data than expected"), { path: this.absolute });
      return this.emit("error", r);
    }
    return this.remain -= t.length, this.blockRemain -= t.length, this.pos += t.length, this.offset += t.length, super.write(t, null, i);
  }
  [es]() {
    if (!this.remain) return this.blockRemain && super.write(Buffer.alloc(this.blockRemain)), this[pt]((t) => t ? this.emit("error", t) : this.end());
    if (!this.buf) throw new Error("buffer lost somehow in ONDRAIN");
    this.offset >= this.length && (this.buf = Buffer.allocUnsafe(Math.min(this.blockRemain, this.buf.length)), this.offset = 0), this.length = this.buf.length - this.offset, this[ii]();
  }
};
var ni = class extends de {
  sync = true;
  [ss]() {
    this[si](X.lstatSync(this.absolute));
  }
  [is]() {
    this[ns](X.readlinkSync(this.absolute));
  }
  [os]() {
    this[hs](X.openSync(this.absolute, "r"));
  }
  [ii]() {
    let t = true;
    try {
      let { fd: e, buf: i, offset: r, length: n, pos: o } = this;
      if (e === void 0 || i === void 0) throw new Error("fd and buf must be set in READ method");
      let h = X.readSync(e, i, r, n, o);
      this[rs](h), t = false;
    } finally {
      if (t) try {
        this[pt](() => {
        });
      } catch {
      }
    }
  }
  [as](t) {
    t();
  }
  [pt](t = () => {
  }) {
    this.fd !== void 0 && X.closeSync(this.fd), t();
  }
};
var oi = class extends A {
  blockLen = 0;
  blockRemain = 0;
  buf = 0;
  pos = 0;
  remain = 0;
  length = 0;
  preservePaths;
  portable;
  strict;
  noPax;
  noMtime;
  readEntry;
  type;
  prefix;
  path;
  mode;
  uid;
  gid;
  uname;
  gname;
  header;
  mtime;
  atime;
  ctime;
  linkpath;
  size;
  onWriteEntry;
  warn(t, e, i = {}) {
    return Dt(this, t, e, i);
  }
  constructor(t, e = {}) {
    let i = se(e);
    super(), this.preservePaths = !!i.preservePaths, this.portable = !!i.portable, this.strict = !!i.strict, this.noPax = !!i.noPax, this.noMtime = !!i.noMtime, this.onWriteEntry = i.onWriteEntry, this.readEntry = t;
    let { type: r } = t;
    if (r === "Unsupported") throw new Error("writing entry that should be ignored");
    this.type = r, this.type === "Directory" && this.portable && (this.noMtime = true), this.prefix = i.prefix, this.path = f(t.path), this.mode = t.mode !== void 0 ? this[ri](t.mode) : void 0, this.uid = this.portable ? void 0 : t.uid, this.gid = this.portable ? void 0 : t.gid, this.uname = this.portable ? void 0 : t.uname, this.gname = this.portable ? void 0 : t.gname, this.size = t.size, this.mtime = this.noMtime ? void 0 : i.mtime || t.mtime, this.atime = this.portable ? void 0 : t.atime, this.ctime = this.portable ? void 0 : t.ctime, this.linkpath = t.linkpath !== void 0 ? f(t.linkpath) : void 0, typeof i.onwarn == "function" && this.on("warn", i.onwarn);
    let n = false;
    if (!this.preservePaths) {
      let [h, a] = ce(this.path);
      h && typeof a == "string" && (this.path = a, n = h);
    }
    this.remain = t.size, this.blockRemain = t.startBlockSize, this.onWriteEntry?.(this), this.header = new F({ path: this[q](this.path), linkpath: this.type === "Link" && this.linkpath !== void 0 ? this[q](this.linkpath) : this.linkpath, mode: this.mode, uid: this.portable ? void 0 : this.uid, gid: this.portable ? void 0 : this.gid, size: this.size, mtime: this.noMtime ? void 0 : this.mtime, type: this.type, uname: this.portable ? void 0 : this.uname, atime: this.portable ? void 0 : this.atime, ctime: this.portable ? void 0 : this.ctime }), n && this.warn("TAR_ENTRY_INFO", `stripping ${n} from absolute path`, { entry: this, path: n + this.path }), this.header.encode() && !this.noPax && super.write(new ft({ atime: this.portable ? void 0 : this.atime, ctime: this.portable ? void 0 : this.ctime, gid: this.portable ? void 0 : this.gid, mtime: this.noMtime ? void 0 : this.mtime, path: this[q](this.path), linkpath: this.type === "Link" && this.linkpath !== void 0 ? this[q](this.linkpath) : this.linkpath, size: this.size, uid: this.portable ? void 0 : this.uid, uname: this.portable ? void 0 : this.uname, dev: this.portable ? void 0 : this.readEntry.dev, ino: this.portable ? void 0 : this.readEntry.ino, nlink: this.portable ? void 0 : this.readEntry.nlink }).encode());
    let o = this.header?.block;
    if (!o) throw new Error("failed to encode header");
    super.write(o), t.pipe(this);
  }
  [q](t) {
    return rr(t, this.prefix);
  }
  [ri](t) {
    return Ji(t, this.type === "Directory", this.portable);
  }
  write(t, e, i) {
    typeof e == "function" && (i = e, e = void 0), typeof t == "string" && (t = Buffer.from(t, typeof e == "string" ? e : "utf8"));
    let r = t.length;
    if (r > this.blockRemain) throw new Error("writing more to entry than is appropriate");
    return this.blockRemain -= r, super.write(t, i);
  }
  end(t, e, i) {
    return this.blockRemain && super.write(Buffer.alloc(this.blockRemain)), typeof t == "function" && (i = t, e = void 0, t = void 0), typeof e == "function" && (i = e, e = void 0), typeof t == "string" && (t = Buffer.from(t, e ?? "utf8")), i && this.once("finish", i), t ? super.end(t, i) : super.end(i), this;
  }
};
var Zn = (s3) => s3.isFile() ? "File" : s3.isDirectory() ? "Directory" : s3.isSymbolicLink() ? "SymbolicLink" : "Unsupported";
var hi = class s2 {
  tail;
  head;
  length = 0;
  static create(t = []) {
    return new s2(t);
  }
  constructor(t = []) {
    for (let e of t) this.push(e);
  }
  *[Symbol.iterator]() {
    for (let t = this.head; t; t = t.next) yield t.value;
  }
  removeNode(t) {
    if (t.list !== this) throw new Error("removing node which does not belong to this list");
    let e = t.next, i = t.prev;
    return e && (e.prev = i), i && (i.next = e), t === this.head && (this.head = e), t === this.tail && (this.tail = i), this.length--, t.next = void 0, t.prev = void 0, t.list = void 0, e;
  }
  unshiftNode(t) {
    if (t === this.head) return;
    t.list && t.list.removeNode(t);
    let e = this.head;
    t.list = this, t.next = e, e && (e.prev = t), this.head = t, this.tail || (this.tail = t), this.length++;
  }
  pushNode(t) {
    if (t === this.tail) return;
    t.list && t.list.removeNode(t);
    let e = this.tail;
    t.list = this, t.prev = e, e && (e.next = t), this.tail = t, this.head || (this.head = t), this.length++;
  }
  push(...t) {
    for (let e = 0, i = t.length; e < i; e++) Kn(this, t[e]);
    return this.length;
  }
  unshift(...t) {
    for (var e = 0, i = t.length; e < i; e++) $n(this, t[e]);
    return this.length;
  }
  pop() {
    if (!this.tail) return;
    let t = this.tail.value, e = this.tail;
    return this.tail = this.tail.prev, this.tail ? this.tail.next = void 0 : this.head = void 0, e.list = void 0, this.length--, t;
  }
  shift() {
    if (!this.head) return;
    let t = this.head.value, e = this.head;
    return this.head = this.head.next, this.head ? this.head.prev = void 0 : this.tail = void 0, e.list = void 0, this.length--, t;
  }
  forEach(t, e) {
    e = e || this;
    for (let i = this.head, r = 0; i; r++) t.call(e, i.value, r, this), i = i.next;
  }
  forEachReverse(t, e) {
    e = e || this;
    for (let i = this.tail, r = this.length - 1; i; r--) t.call(e, i.value, r, this), i = i.prev;
  }
  get(t) {
    let e = 0, i = this.head;
    for (; i && e < t; e++) i = i.next;
    if (e === t && i) return i.value;
  }
  getReverse(t) {
    let e = 0, i = this.tail;
    for (; i && e < t; e++) i = i.prev;
    if (e === t && i) return i.value;
  }
  map(t, e) {
    e = e || this;
    let i = new s2();
    for (let r = this.head; r; ) i.push(t.call(e, r.value, this)), r = r.next;
    return i;
  }
  mapReverse(t, e) {
    e = e || this;
    var i = new s2();
    for (let r = this.tail; r; ) i.push(t.call(e, r.value, this)), r = r.prev;
    return i;
  }
  reduce(t, e) {
    let i, r = this.head;
    if (arguments.length > 1) i = e;
    else if (this.head) r = this.head.next, i = this.head.value;
    else throw new TypeError("Reduce of empty list with no initial value");
    for (var n = 0; r; n++) i = t(i, r.value, n), r = r.next;
    return i;
  }
  reduceReverse(t, e) {
    let i, r = this.tail;
    if (arguments.length > 1) i = e;
    else if (this.tail) r = this.tail.prev, i = this.tail.value;
    else throw new TypeError("Reduce of empty list with no initial value");
    for (let n = this.length - 1; r; n--) i = t(i, r.value, n), r = r.prev;
    return i;
  }
  toArray() {
    let t = new Array(this.length);
    for (let e = 0, i = this.head; i; e++) t[e] = i.value, i = i.next;
    return t;
  }
  toArrayReverse() {
    let t = new Array(this.length);
    for (let e = 0, i = this.tail; i; e++) t[e] = i.value, i = i.prev;
    return t;
  }
  slice(t = 0, e = this.length) {
    e < 0 && (e += this.length), t < 0 && (t += this.length);
    let i = new s2();
    if (e < t || e < 0) return i;
    t < 0 && (t = 0), e > this.length && (e = this.length);
    let r = this.head, n = 0;
    for (n = 0; r && n < t; n++) r = r.next;
    for (; r && n < e; n++, r = r.next) i.push(r.value);
    return i;
  }
  sliceReverse(t = 0, e = this.length) {
    e < 0 && (e += this.length), t < 0 && (t += this.length);
    let i = new s2();
    if (e < t || e < 0) return i;
    t < 0 && (t = 0), e > this.length && (e = this.length);
    let r = this.length, n = this.tail;
    for (; n && r > e; r--) n = n.prev;
    for (; n && r > t; r--, n = n.prev) i.push(n.value);
    return i;
  }
  splice(t, e = 0, ...i) {
    t > this.length && (t = this.length - 1), t < 0 && (t = this.length + t);
    let r = this.head;
    for (let o = 0; r && o < t; o++) r = r.next;
    let n = [];
    for (let o = 0; r && o < e; o++) n.push(r.value), r = this.removeNode(r);
    r ? r !== this.tail && (r = r.prev) : r = this.tail;
    for (let o of i) r = Yn(this, r, o);
    return n;
  }
  reverse() {
    let t = this.head, e = this.tail;
    for (let i = t; i; i = i.prev) {
      let r = i.prev;
      i.prev = i.next, i.next = r;
    }
    return this.head = e, this.tail = t, this;
  }
};
function Yn(s3, t, e) {
  let i = t, r = t ? t.next : s3.head, n = new me(e, i, r, s3);
  return n.next === void 0 && (s3.tail = n), n.prev === void 0 && (s3.head = n), s3.length++, n;
}
function Kn(s3, t) {
  s3.tail = new me(t, s3.tail, void 0, s3), s3.head || (s3.head = s3.tail), s3.length++;
}
function $n(s3, t) {
  s3.head = new me(t, void 0, s3.head, s3), s3.tail || (s3.tail = s3.head), s3.length++;
}
var me = class {
  list;
  next;
  prev;
  value;
  constructor(t, e, i, r) {
    this.list = r, this.value = t, e ? (e.next = this, this.prev = e) : this.prev = void 0, i ? (i.prev = this, this.next = i) : this.next = void 0;
  }
};
var pi = class {
  path;
  absolute;
  entry;
  stat;
  readdir;
  pending = false;
  pendingLink = false;
  ignore = false;
  piped = false;
  constructor(t, e) {
    this.path = t || "./", this.absolute = e;
  }
};
var nr = Buffer.alloc(1024);
var li = /* @__PURE__ */ Symbol("onStat");
var ue = /* @__PURE__ */ Symbol("ended");
var W = /* @__PURE__ */ Symbol("queue");
var pe = /* @__PURE__ */ Symbol("pendingLinks");
var Et = /* @__PURE__ */ Symbol("current");
var Ft = /* @__PURE__ */ Symbol("process");
var Ee = /* @__PURE__ */ Symbol("processing");
var ai = /* @__PURE__ */ Symbol("processJob");
var G = /* @__PURE__ */ Symbol("jobs");
var ls = /* @__PURE__ */ Symbol("jobDone");
var ci = /* @__PURE__ */ Symbol("addFSEntry");
var or = /* @__PURE__ */ Symbol("addTarEntry");
var ds = /* @__PURE__ */ Symbol("stat");
var ms = /* @__PURE__ */ Symbol("readdir");
var fi = /* @__PURE__ */ Symbol("onreaddir");
var di = /* @__PURE__ */ Symbol("pipe");
var hr = /* @__PURE__ */ Symbol("entry");
var cs = /* @__PURE__ */ Symbol("entryOpt");
var mi = /* @__PURE__ */ Symbol("writeEntryClass");
var lr = /* @__PURE__ */ Symbol("write");
var fs = /* @__PURE__ */ Symbol("ondrain");
var wt = class extends A {
  sync = false;
  opt;
  cwd;
  maxReadSize;
  preservePaths;
  strict;
  noPax;
  prefix;
  linkCache;
  statCache;
  file;
  portable;
  zip;
  readdirCache;
  noDirRecurse;
  follow;
  noMtime;
  mtime;
  filter;
  jobs;
  [mi];
  onWriteEntry;
  [W];
  [pe] = /* @__PURE__ */ new Map();
  [G] = 0;
  [Ee] = false;
  [ue] = false;
  constructor(t = {}) {
    if (super(), this.opt = t, this.file = t.file || "", this.cwd = t.cwd || process.cwd(), this.maxReadSize = t.maxReadSize, this.preservePaths = !!t.preservePaths, this.strict = !!t.strict, this.noPax = !!t.noPax, this.prefix = f(t.prefix || ""), this.linkCache = t.linkCache || /* @__PURE__ */ new Map(), this.statCache = t.statCache || /* @__PURE__ */ new Map(), this.readdirCache = t.readdirCache || /* @__PURE__ */ new Map(), this.onWriteEntry = t.onWriteEntry, this[mi] = de, typeof t.onwarn == "function" && this.on("warn", t.onwarn), this.portable = !!t.portable, t.gzip || t.brotli || t.zstd) {
      if ((t.gzip ? 1 : 0) + (t.brotli ? 1 : 0) + (t.zstd ? 1 : 0) > 1) throw new TypeError("gzip, brotli, zstd are mutually exclusive");
      if (t.gzip && (typeof t.gzip != "object" && (t.gzip = {}), this.portable && (t.gzip.portable = true), this.zip = new ze(t.gzip)), t.brotli && (typeof t.brotli != "object" && (t.brotli = {}), this.zip = new We(t.brotli)), t.zstd && (typeof t.zstd != "object" && (t.zstd = {}), this.zip = new Ye(t.zstd)), !this.zip) throw new Error("impossible");
      let e = this.zip;
      e.on("data", (i) => super.write(i)), e.on("end", () => super.end()), e.on("drain", () => this[fs]()), this.on("resume", () => e.resume());
    } else this.on("drain", this[fs]);
    this.noDirRecurse = !!t.noDirRecurse, this.follow = !!t.follow, this.noMtime = !!t.noMtime, t.mtime && (this.mtime = t.mtime), this.filter = typeof t.filter == "function" ? t.filter : () => true, this[W] = new hi(), this[G] = 0, this.jobs = Number(t.jobs) || 4, this[Ee] = false, this[ue] = false;
  }
  [lr](t) {
    return super.write(t);
  }
  add(t) {
    return this.write(t), this;
  }
  end(t, e, i) {
    return typeof t == "function" && (i = t, t = void 0), typeof e == "function" && (i = e, e = void 0), t && this.add(t), this[ue] = true, this[Ft](), i && i(), this;
  }
  write(t) {
    if (this[ue]) throw new Error("write after end");
    return typeof t == "string" ? this[ci](t) : this[or](t), this.flowing;
  }
  [or](t) {
    let e = f(ar.resolve(this.cwd, t.path));
    if (!this.filter(t.path, t)) t.resume();
    else {
      let i = new pi(t.path, e);
      i.entry = new oi(t, this[cs](i)), i.entry.on("end", () => this[ls](i)), this[G] += 1, this[W].push(i);
    }
    this[Ft]();
  }
  [ci](t) {
    let e = f(ar.resolve(this.cwd, t));
    this[W].push(new pi(t, e)), this[Ft]();
  }
  [ds](t) {
    t.pending = true, this[G] += 1;
    let e = this.follow ? "stat" : "lstat";
    ui[e](t.absolute, (i, r) => {
      t.pending = false, this[G] -= 1, i ? this.emit("error", i) : this[li](t, r);
    });
  }
  [li](t, e) {
    if (this.statCache.set(t.absolute, e), t.stat = e, !this.filter(t.path, e)) t.ignore = true;
    else if (e.isFile() && e.nlink > 1 && !this.linkCache.get(`${e.dev}:${e.ino}`) && !this.sync) if (t === this[Et]) this[ai](t);
    else {
      let i = `${e.dev}:${e.ino}`, r = this[pe].get(i);
      r ? r.push(t) : this[pe].set(i, [t]), t.pendingLink = true, t.pending = true;
    }
    this[Ft]();
  }
  [ms](t) {
    t.pending = true, this[G] += 1, ui.readdir(t.absolute, (e, i) => {
      if (t.pending = false, this[G] -= 1, e) return this.emit("error", e);
      this[fi](t, i);
    });
  }
  [fi](t, e) {
    this.readdirCache.set(t.absolute, e), t.readdir = e, this[Ft]();
  }
  [Ft]() {
    if (!this[Ee]) {
      this[Ee] = true;
      for (let t = this[W].head; t && this[G] < this.jobs; t = t.next) if (this[ai](t.value), t.value.ignore) {
        let e = t.next;
        this[W].removeNode(t), t.next = e;
      }
      this[Ee] = false, this[ue] && this[W].length === 0 && this[G] === 0 && (this.zip ? this.zip.end(nr) : (super.write(nr), super.end()));
    }
  }
  get [Et]() {
    return this[W] && this[W].head && this[W].head.value;
  }
  [ls](t) {
    this[W].shift(), this[G] -= 1;
    let { stat: e } = t;
    if (e && e.isFile() && e.nlink > 1) {
      let i = `${e.dev}:${e.ino}`, r = this[pe].get(i);
      if (r) {
        this[pe].delete(i);
        for (let n of r) n.pending = false, this[ai](n);
      }
    }
    this[Ft]();
  }
  [ai](t) {
    if (t.pending && t.pendingLink && t === this[Et] && (t.pending = false, t.pendingLink = false), !t.pending) {
      if (t.entry) {
        t === this[Et] && !t.piped && this[di](t);
        return;
      }
      if (!t.stat) {
        let e = this.statCache.get(t.absolute);
        e ? this[li](t, e) : this[ds](t);
      }
      if (t.stat && !t.ignore) {
        if (!this.noDirRecurse && t.stat.isDirectory() && !t.readdir) {
          let e = this.readdirCache.get(t.absolute);
          if (e ? this[fi](t, e) : this[ms](t), !t.readdir) return;
        }
        if (t.entry = this[hr](t), !t.entry) {
          t.ignore = true;
          return;
        }
        t === this[Et] && !t.piped && this[di](t);
      }
    }
  }
  [cs](t) {
    return { onwarn: (e, i, r) => this.warn(e, i, r), noPax: this.noPax, cwd: this.cwd, absolute: t.absolute, preservePaths: this.preservePaths, maxReadSize: this.maxReadSize, strict: this.strict, portable: this.portable, linkCache: this.linkCache, statCache: this.statCache, noMtime: this.noMtime, mtime: this.mtime, prefix: this.prefix, onWriteEntry: this.onWriteEntry };
  }
  [hr](t) {
    this[G] += 1;
    try {
      return new this[mi](t.path, this[cs](t)).on("end", () => this[ls](t)).on("error", (i) => this.emit("error", i));
    } catch (e) {
      this.emit("error", e);
    }
  }
  [fs]() {
    this[Et] && this[Et].entry && this[Et].entry.resume();
  }
  [di](t) {
    t.piped = true, t.readdir && t.readdir.forEach((r) => {
      let n = t.path, o = n === "./" ? "" : n.replace(/\/*$/, "/");
      this[ci](o + r);
    });
    let e = t.entry, i = this.zip;
    if (!e) throw new Error("cannot pipe without source");
    i ? e.on("data", (r) => {
      i.write(r) || e.pause();
    }) : e.on("data", (r) => {
      super.write(r) || e.pause();
    });
  }
  pause() {
    return this.zip && this.zip.pause(), super.pause();
  }
  warn(t, e, i = {}) {
    Dt(this, t, e, i);
  }
};
var kt = class extends wt {
  sync = true;
  constructor(t) {
    super(t), this[mi] = ni;
  }
  pause() {
  }
  resume() {
  }
  [ds](t) {
    let e = this.follow ? "statSync" : "lstatSync";
    this[li](t, ui[e](t.absolute));
  }
  [ms](t) {
    this[fi](t, ui.readdirSync(t.absolute));
  }
  [di](t) {
    let e = t.entry, i = this.zip;
    if (t.readdir && t.readdir.forEach((r) => {
      let n = t.path, o = n === "./" ? "" : n.replace(/\/*$/, "/");
      this[ci](o + r);
    }), !e) throw new Error("Cannot pipe without source");
    i ? e.on("data", (r) => {
      i.write(r);
    }) : e.on("data", (r) => {
      super[lr](r);
    });
  }
};
var Vn = (s3, t) => {
  let e = new kt(s3), i = new Wt(s3.file, { mode: s3.mode || 438 });
  e.pipe(i), fr(e, t);
};
var Xn = (s3, t) => {
  let e = new wt(s3), i = new et(s3.file, { mode: s3.mode || 438 });
  e.pipe(i);
  let r = new Promise((n, o) => {
    i.on("error", o), i.on("close", n), e.on("error", o);
  });
  return dr(e, t).catch((n) => e.emit("error", n)), r;
};
var fr = (s3, t) => {
  t.forEach((e) => {
    e.charAt(0) === "@" ? Ct({ file: cr.resolve(s3.cwd, e.slice(1)), sync: true, noResume: true, onReadEntry: (i) => s3.add(i) }) : s3.add(e);
  }), s3.end();
};
var dr = async (s3, t) => {
  for (let e of t) e.charAt(0) === "@" ? await Ct({ file: cr.resolve(String(s3.cwd), e.slice(1)), noResume: true, onReadEntry: (i) => {
    s3.add(i);
  } }) : s3.add(e);
  s3.end();
};
var qn = (s3, t) => {
  let e = new kt(s3);
  return fr(e, t), e;
};
var Qn = (s3, t) => {
  let e = new wt(s3);
  return dr(e, t).catch((i) => e.emit("error", i)), e;
};
var Jn = K(Vn, Xn, qn, Qn, (s3, t) => {
  if (!t?.length) throw new TypeError("no paths specified to add to archive");
});
var jn = process.env.__FAKE_PLATFORM__ || process.platform;
var Er = jn === "win32";
var { O_CREAT: wr, O_NOFOLLOW: mr, O_TRUNC: Sr, O_WRONLY: yr } = pr.constants;
var Rr = Number(process.env.__FAKE_FS_O_FILENAME__) || pr.constants.UV_FS_O_FILEMAP || 0;
var to = Er && !!Rr;
var eo = 512 * 1024;
var io = Rr | Sr | wr | yr;
var ur = !Er && typeof mr == "number" ? mr | Sr | wr | yr : null;
var us = ur !== null ? () => ur : to ? (s3) => s3 < eo ? io : "w" : () => "w";
var ps = (s3, t, e) => {
  try {
    return wi.lchownSync(s3, t, e);
  } catch (i) {
    if (i?.code !== "ENOENT") throw i;
  }
};
var Ei = (s3, t, e, i) => {
  wi.lchown(s3, t, e, (r) => {
    i(r && r?.code !== "ENOENT" ? r : null);
  });
};
var so = (s3, t, e, i, r) => {
  if (t.isDirectory()) Es(we.resolve(s3, t.name), e, i, (n) => {
    if (n) return r(n);
    let o = we.resolve(s3, t.name);
    Ei(o, e, i, r);
  });
  else {
    let n = we.resolve(s3, t.name);
    Ei(n, e, i, r);
  }
};
var Es = (s3, t, e, i) => {
  wi.readdir(s3, { withFileTypes: true }, (r, n) => {
    if (r) {
      if (r.code === "ENOENT") return i();
      if (r.code !== "ENOTDIR" && r.code !== "ENOTSUP") return i(r);
    }
    if (r || !n.length) return Ei(s3, t, e, i);
    let o = n.length, h = null, a = (l) => {
      if (!h) {
        if (l) return i(h = l);
        if (--o === 0) return Ei(s3, t, e, i);
      }
    };
    for (let l of n) so(s3, l, t, e, a);
  });
};
var ro = (s3, t, e, i) => {
  t.isDirectory() && ws(we.resolve(s3, t.name), e, i), ps(we.resolve(s3, t.name), e, i);
};
var ws = (s3, t, e) => {
  let i;
  try {
    i = wi.readdirSync(s3, { withFileTypes: true });
  } catch (r) {
    let n = r;
    if (n?.code === "ENOENT") return;
    if (n?.code === "ENOTDIR" || n?.code === "ENOTSUP") return ps(s3, t, e);
    throw n;
  }
  for (let r of i) ro(s3, r, t, e);
  return ps(s3, t, e);
};
var Se = class extends Error {
  path;
  code;
  syscall = "chdir";
  constructor(t, e) {
    super(`${e}: Cannot cd into '${t}'`), this.path = t, this.code = e;
  }
  get name() {
    return "CwdError";
  }
};
var St = class extends Error {
  path;
  symlink;
  syscall = "symlink";
  code = "TAR_SYMLINK_ERROR";
  constructor(t, e) {
    super("TAR_SYMLINK_ERROR: Cannot extract through symbolic link"), this.symlink = t, this.path = e;
  }
  get name() {
    return "SymlinkError";
  }
};
var oo = (s3, t) => {
  k.stat(s3, (e, i) => {
    (e || !i.isDirectory()) && (e = new Se(s3, e?.code || "ENOTDIR")), t(e);
  });
};
var gr = (s3, t, e) => {
  s3 = f(s3);
  let i = t.umask ?? 18, r = t.mode | 448, n = (r & i) !== 0, o = t.uid, h = t.gid, a = typeof o == "number" && typeof h == "number" && (o !== t.processUid || h !== t.processGid), l = t.preserve, c = t.unlink, d = f(t.cwd), y = (E, x) => {
    E ? e(E) : x && a ? Es(x, o, h, (Le) => y(Le)) : n ? k.chmod(s3, r, e) : e();
  };
  if (s3 === d) return oo(s3, y);
  if (l) return no.mkdir(s3, { mode: r, recursive: true }).then((E) => y(null, E ?? void 0), y);
  let D = f(Si.relative(d, s3)).split("/");
  Ss(d, D, r, c, d, void 0, y);
};
var Ss = (s3, t, e, i, r, n, o) => {
  if (t.length === 0) return o(null, n);
  let h = t.shift(), a = f(Si.resolve(s3 + "/" + h));
  k.mkdir(a, e, br(a, t, e, i, r, n, o));
};
var br = (s3, t, e, i, r, n, o) => (h) => {
  h ? k.lstat(s3, (a, l) => {
    if (a) a.path = a.path && f(a.path), o(a);
    else if (l.isDirectory()) Ss(s3, t, e, i, r, n, o);
    else if (i) k.unlink(s3, (c) => {
      if (c) return o(c);
      k.mkdir(s3, e, br(s3, t, e, i, r, n, o));
    });
    else {
      if (l.isSymbolicLink()) return o(new St(s3, s3 + "/" + t.join("/")));
      o(h);
    }
  }) : (n = n || s3, Ss(s3, t, e, i, r, n, o));
};
var ho = (s3) => {
  let t = false, e;
  try {
    t = k.statSync(s3).isDirectory();
  } catch (i) {
    e = i?.code;
  } finally {
    if (!t) throw new Se(s3, e ?? "ENOTDIR");
  }
};
var _r = (s3, t) => {
  s3 = f(s3);
  let e = t.umask ?? 18, i = t.mode | 448, r = (i & e) !== 0, n = t.uid, o = t.gid, h = typeof n == "number" && typeof o == "number" && (n !== t.processUid || o !== t.processGid), a = t.preserve, l = t.unlink, c = f(t.cwd), d = (E) => {
    E && h && ws(E, n, o), r && k.chmodSync(s3, i);
  };
  if (s3 === c) return ho(c), d();
  if (a) return d(k.mkdirSync(s3, { mode: i, recursive: true }) ?? void 0);
  let T = f(Si.relative(c, s3)).split("/"), D;
  for (let E = T.shift(), x = c; E && (x += "/" + E); E = T.shift()) {
    x = f(Si.resolve(x));
    try {
      k.mkdirSync(x, i), D = D || x;
    } catch {
      let Le = k.lstatSync(x);
      if (Le.isDirectory()) continue;
      if (l) {
        k.unlinkSync(x), k.mkdirSync(x, i), D = D || x;
        continue;
      } else if (Le.isSymbolicLink()) return new St(x, x + "/" + T.join("/"));
    }
  }
  return d(D);
};
var ys = /* @__PURE__ */ Object.create(null);
var Or = 1e4;
var $t = /* @__PURE__ */ new Set();
var Tr = (s3) => {
  $t.has(s3) ? $t.delete(s3) : ys[s3] = s3.normalize("NFD").toLocaleLowerCase("en").toLocaleUpperCase("en"), $t.add(s3);
  let t = ys[s3], e = $t.size - Or;
  if (e > Or / 10) {
    for (let i of $t) if ($t.delete(i), delete ys[i], --e <= 0) break;
  }
  return t;
};
var ao = process.env.TESTING_TAR_FAKE_PLATFORM || process.platform;
var lo = ao === "win32";
var co = (s3) => s3.split("/").slice(0, -1).reduce((e, i) => {
  let r = e.at(-1);
  return r !== void 0 && (i = xr(r, i)), e.push(i || "/"), e;
}, []);
var yi = class {
  #t = /* @__PURE__ */ new Map();
  #i = /* @__PURE__ */ new Map();
  #s = /* @__PURE__ */ new Set();
  reserve(t, e) {
    t = lo ? ["win32 parallelization disabled"] : t.map((r) => ut(xr(Tr(r))));
    let i = new Set(t.map((r) => co(r)).reduce((r, n) => r.concat(n)));
    this.#i.set(e, { dirs: i, paths: t });
    for (let r of t) {
      let n = this.#t.get(r);
      n ? n.push(e) : this.#t.set(r, [e]);
    }
    for (let r of i) {
      let n = this.#t.get(r);
      if (!n) this.#t.set(r, [/* @__PURE__ */ new Set([e])]);
      else {
        let o = n.at(-1);
        o instanceof Set ? o.add(e) : n.push(/* @__PURE__ */ new Set([e]));
      }
    }
    return this.#r(e);
  }
  #n(t) {
    let e = this.#i.get(t);
    if (!e) throw new Error("function does not have any path reservations");
    return { paths: e.paths.map((i) => this.#t.get(i)), dirs: [...e.dirs].map((i) => this.#t.get(i)) };
  }
  check(t) {
    let { paths: e, dirs: i } = this.#n(t);
    return e.every((r) => r && r[0] === t) && i.every((r) => r && r[0] instanceof Set && r[0].has(t));
  }
  #r(t) {
    return this.#s.has(t) || !this.check(t) ? false : (this.#s.add(t), t(() => this.#e(t)), true);
  }
  #e(t) {
    if (!this.#s.has(t)) return false;
    let e = this.#i.get(t);
    if (!e) throw new Error("invalid reservation");
    let { paths: i, dirs: r } = e, n = /* @__PURE__ */ new Set();
    for (let o of i) {
      let h = this.#t.get(o);
      if (!h || h?.[0] !== t) continue;
      let a = h[1];
      if (!a) {
        this.#t.delete(o);
        continue;
      }
      if (h.shift(), typeof a == "function") n.add(a);
      else for (let l of a) n.add(l);
    }
    for (let o of r) {
      let h = this.#t.get(o), a = h?.[0];
      if (!(!h || !(a instanceof Set))) if (a.size === 1 && h.length === 1) {
        this.#t.delete(o);
        continue;
      } else if (a.size === 1) {
        h.shift();
        let l = h[0];
        typeof l == "function" && n.add(l);
      } else a.delete(t);
    }
    return this.#s.delete(t), n.forEach((o) => this.#r(o)), true;
  }
};
var Lr = () => process.umask();
var Dr = /* @__PURE__ */ Symbol("onEntry");
var _s = /* @__PURE__ */ Symbol("checkFs");
var Nr = /* @__PURE__ */ Symbol("checkFs2");
var Os = /* @__PURE__ */ Symbol("isReusable");
var P = /* @__PURE__ */ Symbol("makeFs");
var Ts = /* @__PURE__ */ Symbol("file");
var xs = /* @__PURE__ */ Symbol("directory");
var gi = /* @__PURE__ */ Symbol("link");
var Ar = /* @__PURE__ */ Symbol("symlink");
var Ir = /* @__PURE__ */ Symbol("hardlink");
var Re = /* @__PURE__ */ Symbol("ensureNoSymlink");
var Cr = /* @__PURE__ */ Symbol("unsupported");
var Fr = /* @__PURE__ */ Symbol("checkPath");
var Rs = /* @__PURE__ */ Symbol("stripAbsolutePath");
var yt = /* @__PURE__ */ Symbol("mkdir");
var O = /* @__PURE__ */ Symbol("onError");
var Ri = /* @__PURE__ */ Symbol("pending");
var kr = /* @__PURE__ */ Symbol("pend");
var Vt = /* @__PURE__ */ Symbol("unpend");
var gs = /* @__PURE__ */ Symbol("ended");
var bs = /* @__PURE__ */ Symbol("maybeClose");
var Ls = /* @__PURE__ */ Symbol("skip");
var ge = /* @__PURE__ */ Symbol("doChown");
var be = /* @__PURE__ */ Symbol("uid");
var _e = /* @__PURE__ */ Symbol("gid");
var Oe = /* @__PURE__ */ Symbol("checkedCwd");
var mo = process.env.TESTING_TAR_FAKE_PLATFORM || process.platform;
var Te = mo === "win32";
var uo = 1024;
var po = (s3, t) => {
  if (!Te) return m.unlink(s3, t);
  let e = s3 + ".DELETE." + vr(16).toString("hex");
  m.rename(s3, e, (i) => {
    if (i) return t(i);
    m.unlink(e, t);
  });
};
var Eo = (s3) => {
  if (!Te) return m.unlinkSync(s3);
  let t = s3 + ".DELETE." + vr(16).toString("hex");
  m.renameSync(s3, t), m.unlinkSync(t);
};
var Mr = (s3, t, e) => s3 !== void 0 && s3 === s3 >>> 0 ? s3 : t !== void 0 && t === t >>> 0 ? t : e;
var Xt = class extends rt {
  [gs] = false;
  [Oe] = false;
  [Ri] = 0;
  reservations = new yi();
  transform;
  writable = true;
  readable = false;
  uid;
  gid;
  setOwner;
  preserveOwner;
  processGid;
  processUid;
  maxDepth;
  forceChown;
  win32;
  newer;
  keep;
  noMtime;
  preservePaths;
  unlink;
  cwd;
  strip;
  processUmask;
  umask;
  dmode;
  fmode;
  chmod;
  constructor(t = {}) {
    if (t.ondone = () => {
      this[gs] = true, this[bs]();
    }, super(t), this.transform = t.transform, this.chmod = !!t.chmod, typeof t.uid == "number" || typeof t.gid == "number") {
      if (typeof t.uid != "number" || typeof t.gid != "number") throw new TypeError("cannot set owner without number uid and gid");
      if (t.preserveOwner) throw new TypeError("cannot preserve owner in archive and also set owner explicitly");
      this.uid = t.uid, this.gid = t.gid, this.setOwner = true;
    } else this.uid = void 0, this.gid = void 0, this.setOwner = false;
    this.preserveOwner = t.preserveOwner === void 0 && typeof t.uid != "number" ? process.getuid?.() === 0 : !!t.preserveOwner, this.processUid = (this.preserveOwner || this.setOwner) && process.getuid ? process.getuid() : void 0, this.processGid = (this.preserveOwner || this.setOwner) && process.getgid ? process.getgid() : void 0, this.maxDepth = typeof t.maxDepth == "number" ? t.maxDepth : uo, this.forceChown = t.forceChown === true, this.win32 = !!t.win32 || Te, this.newer = !!t.newer, this.keep = !!t.keep, this.noMtime = !!t.noMtime, this.preservePaths = !!t.preservePaths, this.unlink = !!t.unlink, this.cwd = f(R.resolve(t.cwd || process.cwd())), this.strip = Number(t.strip) || 0, this.processUmask = this.chmod ? typeof t.processUmask == "number" ? t.processUmask : Lr() : 0, this.umask = typeof t.umask == "number" ? t.umask : this.processUmask, this.dmode = t.dmode || 511 & ~this.umask, this.fmode = t.fmode || 438 & ~this.umask, this.on("entry", (e) => this[Dr](e));
  }
  warn(t, e, i = {}) {
    return (t === "TAR_BAD_ARCHIVE" || t === "TAR_ABORT") && (i.recoverable = false), super.warn(t, e, i);
  }
  [bs]() {
    this[gs] && this[Ri] === 0 && (this.emit("prefinish"), this.emit("finish"), this.emit("end"));
  }
  [Rs](t, e) {
    let i = t[e], { type: r } = t;
    if (!i || this.preservePaths) return true;
    let [n, o] = ce(i), h = o.replaceAll(/\\/g, "/").split("/");
    if (h.includes("..") || Te && /^[a-z]:\.\.$/i.test(h[0] ?? "")) {
      if (e === "path" || r === "Link") return this.warn("TAR_ENTRY_ERROR", `${e} contains '..'`, { entry: t, [e]: i }), false;
      let a = R.posix.dirname(t.path), l = R.posix.normalize(R.posix.join(a, h.join("/")));
      if (l.startsWith("../") || l === "..") return this.warn("TAR_ENTRY_ERROR", `${e} escapes extraction directory`, { entry: t, [e]: i }), false;
    }
    return n && (t[e] = String(o), this.warn("TAR_ENTRY_INFO", `stripping ${n} from absolute ${e}`, { entry: t, [e]: i })), true;
  }
  [Fr](t) {
    let e = f(t.path), i = e.split("/");
    if (this.strip) {
      if (i.length < this.strip) return false;
      if (t.type === "Link") {
        let r = f(String(t.linkpath)).split("/");
        if (r.length >= this.strip) t.linkpath = r.slice(this.strip).join("/");
        else return false;
      }
      i.splice(0, this.strip), t.path = i.join("/");
    }
    if (isFinite(this.maxDepth) && i.length > this.maxDepth) return this.warn("TAR_ENTRY_ERROR", "path excessively deep", { entry: t, path: e, depth: i.length, maxDepth: this.maxDepth }), false;
    if (!this[Rs](t, "path") || !this[Rs](t, "linkpath")) return false;
    if (t.absolute = R.isAbsolute(t.path) ? f(R.resolve(t.path)) : f(R.resolve(this.cwd, t.path)), !this.preservePaths && typeof t.absolute == "string" && t.absolute.indexOf(this.cwd + "/") !== 0 && t.absolute !== this.cwd) return this.warn("TAR_ENTRY_ERROR", "path escaped extraction target", { entry: t, path: f(t.path), resolvedPath: t.absolute, cwd: this.cwd }), false;
    if (t.absolute === this.cwd && t.type !== "Directory" && t.type !== "GNUDumpDir") return false;
    if (this.win32) {
      let { root: r } = R.win32.parse(String(t.absolute));
      t.absolute = r + ts(String(t.absolute).slice(r.length));
      let { root: n } = R.win32.parse(t.path);
      t.path = n + ts(t.path.slice(n.length));
    }
    return true;
  }
  [Dr](t) {
    if (!this[Fr](t)) return t.resume();
    switch (fo.equal(typeof t.absolute, "string"), t.type) {
      case "Directory":
      case "GNUDumpDir":
        t.mode && (t.mode = t.mode | 448);
      case "File":
      case "OldFile":
      case "ContiguousFile":
      case "Link":
      case "SymbolicLink":
        return this[_s](t);
      default:
        return this[Cr](t);
    }
  }
  [O](t, e) {
    t.name === "CwdError" ? this.emit("error", t) : (this.warn("TAR_ENTRY_ERROR", t, { entry: e }), this[Vt](), e.resume());
  }
  [yt](t, e, i) {
    gr(f(t), { uid: this.uid, gid: this.gid, processUid: this.processUid, processGid: this.processGid, umask: this.processUmask, preserve: this.preservePaths, unlink: this.unlink, cwd: this.cwd, mode: e }, i);
  }
  [ge](t) {
    return this.forceChown || this.preserveOwner && (typeof t.uid == "number" && t.uid !== this.processUid || typeof t.gid == "number" && t.gid !== this.processGid) || typeof this.uid == "number" && this.uid !== this.processUid || typeof this.gid == "number" && this.gid !== this.processGid;
  }
  [be](t) {
    return Mr(this.uid, t.uid, this.processUid);
  }
  [_e](t) {
    return Mr(this.gid, t.gid, this.processGid);
  }
  [Ts](t, e) {
    let i = typeof t.mode == "number" ? t.mode & 4095 : this.fmode, r = new et(String(t.absolute), { flags: us(t.size), mode: i, autoClose: false });
    r.on("error", (a) => {
      r.fd && m.close(r.fd, () => {
      }), r.write = () => true, this[O](a, t), e();
    });
    let n = 1, o = (a) => {
      if (a) {
        r.fd && m.close(r.fd, () => {
        }), this[O](a, t), e();
        return;
      }
      --n === 0 && r.fd !== void 0 && m.close(r.fd, (l) => {
        l ? this[O](l, t) : this[Vt](), e();
      });
    };
    r.on("finish", () => {
      let a = String(t.absolute), l = r.fd;
      if (typeof l == "number" && t.mtime && !this.noMtime) {
        n++;
        let c = t.atime || /* @__PURE__ */ new Date(), d = t.mtime;
        m.futimes(l, c, d, (y) => y ? m.utimes(a, c, d, (T) => o(T && y)) : o());
      }
      if (typeof l == "number" && this[ge](t)) {
        n++;
        let c = this[be](t), d = this[_e](t);
        typeof c == "number" && typeof d == "number" && m.fchown(l, c, d, (y) => y ? m.chown(a, c, d, (T) => o(T && y)) : o());
      }
      o();
    });
    let h = this.transform && this.transform(t) || t;
    h !== t && (h.on("error", (a) => {
      this[O](a, t), e();
    }), t.pipe(h)), h.pipe(r);
  }
  [xs](t, e) {
    let i = typeof t.mode == "number" ? t.mode & 4095 : this.dmode;
    this[yt](String(t.absolute), i, (r) => {
      if (r) {
        this[O](r, t), e();
        return;
      }
      let n = 1, o = () => {
        --n === 0 && (e(), this[Vt](), t.resume());
      };
      t.mtime && !this.noMtime && (n++, m.utimes(String(t.absolute), t.atime || /* @__PURE__ */ new Date(), t.mtime, o)), this[ge](t) && (n++, m.chown(String(t.absolute), Number(this[be](t)), Number(this[_e](t)), o)), o();
    });
  }
  [Cr](t) {
    t.unsupported = true, this.warn("TAR_ENTRY_UNSUPPORTED", `unsupported entry type: ${t.type}`, { entry: t }), t.resume();
  }
  [Ar](t, e) {
    let i = f(R.relative(this.cwd, R.resolve(R.dirname(String(t.absolute)), String(t.linkpath)))).split("/");
    this[Re](t, this.cwd, i, () => this[gi](t, String(t.linkpath), "symlink", e), (r) => {
      this[O](r, t), e();
    });
  }
  [Ir](t, e) {
    let i = f(R.resolve(this.cwd, String(t.linkpath))), r = f(String(t.linkpath)).split("/");
    this[Re](t, this.cwd, r, () => this[gi](t, i, "link", e), (n) => {
      this[O](n, t), e();
    });
  }
  [Re](t, e, i, r, n) {
    let o = i.shift();
    if (this.preservePaths || o === void 0) return r();
    let h = R.resolve(e, o);
    m.lstat(h, (a, l) => {
      if (a) return r();
      if (l?.isSymbolicLink()) return n(new St(h, R.resolve(h, i.join("/"))));
      this[Re](t, h, i, r, n);
    });
  }
  [kr]() {
    this[Ri]++;
  }
  [Vt]() {
    this[Ri]--, this[bs]();
  }
  [Ls](t) {
    this[Vt](), t.resume();
  }
  [Os](t, e) {
    return t.type === "File" && !this.unlink && e.isFile() && e.nlink <= 1 && !Te;
  }
  [_s](t) {
    this[kr]();
    let e = [t.path];
    t.linkpath && e.push(t.linkpath), this.reservations.reserve(e, (i) => this[Nr](t, i));
  }
  [Nr](t, e) {
    let i = (h) => {
      e(h);
    }, r = () => {
      this[yt](this.cwd, this.dmode, (h) => {
        if (h) {
          this[O](h, t), i();
          return;
        }
        this[Oe] = true, n();
      });
    }, n = () => {
      if (t.absolute !== this.cwd) {
        let h = f(R.dirname(String(t.absolute)));
        if (h !== this.cwd) return this[yt](h, this.dmode, (a) => {
          if (a) {
            this[O](a, t), i();
            return;
          }
          o();
        });
      }
      o();
    }, o = () => {
      m.lstat(String(t.absolute), (h, a) => {
        if (a && (this.keep || this.newer && a.mtime > (t.mtime ?? a.mtime))) {
          this[Ls](t), i();
          return;
        }
        if (h || this[Os](t, a)) return this[P](null, t, i);
        if (a.isDirectory()) {
          if (t.type === "Directory") {
            let l = this.chmod && t.mode && (a.mode & 4095) !== t.mode, c = (d) => this[P](d ?? null, t, i);
            return l ? m.chmod(String(t.absolute), Number(t.mode), c) : c();
          }
          if (t.absolute !== this.cwd) return m.rmdir(String(t.absolute), (l) => this[P](l ?? null, t, i));
        }
        if (t.absolute === this.cwd) return this[P](null, t, i);
        po(String(t.absolute), (l) => this[P](l ?? null, t, i));
      });
    };
    this[Oe] ? n() : r();
  }
  [P](t, e, i) {
    if (t) {
      this[O](t, e), i();
      return;
    }
    switch (e.type) {
      case "File":
      case "OldFile":
      case "ContiguousFile":
        return this[Ts](e, i);
      case "Link":
        return this[Ir](e, i);
      case "SymbolicLink":
        return this[Ar](e, i);
      case "Directory":
      case "GNUDumpDir":
        return this[xs](e, i);
    }
  }
  [gi](t, e, i, r) {
    m[i](e, String(t.absolute), (n) => {
      n ? this[O](n, t) : (this[Vt](), t.resume()), r();
    });
  }
};
var ye = (s3) => {
  try {
    return [null, s3()];
  } catch (t) {
    return [t, null];
  }
};
var xe = class extends Xt {
  sync = true;
  [P](t, e) {
    return super[P](t, e, () => {
    });
  }
  [_s](t) {
    if (!this[Oe]) {
      let n = this[yt](this.cwd, this.dmode);
      if (n) return this[O](n, t);
      this[Oe] = true;
    }
    if (t.absolute !== this.cwd) {
      let n = f(R.dirname(String(t.absolute)));
      if (n !== this.cwd) {
        let o = this[yt](n, this.dmode);
        if (o) return this[O](o, t);
      }
    }
    let [e, i] = ye(() => m.lstatSync(String(t.absolute)));
    if (i && (this.keep || this.newer && i.mtime > (t.mtime ?? i.mtime))) return this[Ls](t);
    if (e || this[Os](t, i)) return this[P](null, t);
    if (i.isDirectory()) {
      if (t.type === "Directory") {
        let o = this.chmod && t.mode && (i.mode & 4095) !== t.mode, [h] = o ? ye(() => {
          m.chmodSync(String(t.absolute), Number(t.mode));
        }) : [];
        return this[P](h, t);
      }
      let [n] = ye(() => m.rmdirSync(String(t.absolute)));
      this[P](n, t);
    }
    let [r] = t.absolute === this.cwd ? [] : ye(() => Eo(String(t.absolute)));
    this[P](r, t);
  }
  [Ts](t, e) {
    let i = typeof t.mode == "number" ? t.mode & 4095 : this.fmode, r = (h) => {
      let a;
      try {
        m.closeSync(n);
      } catch (l) {
        a = l;
      }
      (h || a) && this[O](h || a, t), e();
    }, n;
    try {
      n = m.openSync(String(t.absolute), us(t.size), i);
    } catch (h) {
      return r(h);
    }
    let o = this.transform && this.transform(t) || t;
    o !== t && (o.on("error", (h) => this[O](h, t)), t.pipe(o)), o.on("data", (h) => {
      try {
        m.writeSync(n, h, 0, h.length);
      } catch (a) {
        r(a);
      }
    }), o.on("end", () => {
      let h = null;
      if (t.mtime && !this.noMtime) {
        let a = t.atime || /* @__PURE__ */ new Date(), l = t.mtime;
        try {
          m.futimesSync(n, a, l);
        } catch (c) {
          try {
            m.utimesSync(String(t.absolute), a, l);
          } catch {
            h = c;
          }
        }
      }
      if (this[ge](t)) {
        let a = this[be](t), l = this[_e](t);
        try {
          m.fchownSync(n, Number(a), Number(l));
        } catch (c) {
          try {
            m.chownSync(String(t.absolute), Number(a), Number(l));
          } catch {
            h = h || c;
          }
        }
      }
      r(h);
    });
  }
  [xs](t, e) {
    let i = typeof t.mode == "number" ? t.mode & 4095 : this.dmode, r = this[yt](String(t.absolute), i);
    if (r) {
      this[O](r, t), e();
      return;
    }
    if (t.mtime && !this.noMtime) try {
      m.utimesSync(String(t.absolute), t.atime || /* @__PURE__ */ new Date(), t.mtime);
    } catch {
    }
    if (this[ge](t)) try {
      m.chownSync(String(t.absolute), Number(this[be](t)), Number(this[_e](t)));
    } catch {
    }
    e(), t.resume();
  }
  [yt](t, e) {
    try {
      return _r(f(t), { uid: this.uid, gid: this.gid, processUid: this.processUid, processGid: this.processGid, umask: this.processUmask, preserve: this.preservePaths, unlink: this.unlink, cwd: this.cwd, mode: e });
    } catch (i) {
      return i;
    }
  }
  [Re](t, e, i, r, n) {
    if (this.preservePaths || i.length === 0) return r();
    let o = e;
    for (let h of i) {
      o = R.resolve(o, h);
      let [a, l] = ye(() => m.lstatSync(o));
      if (a) return r();
      if (l.isSymbolicLink()) return n(new St(o, R.resolve(e, i.join("/"))));
    }
    r();
  }
  [gi](t, e, i, r) {
    let n = `${i}Sync`;
    try {
      m[n](e, String(t.absolute)), r(), t.resume();
    } catch (o) {
      return this[O](o, t);
    }
  }
};
var wo = (s3) => {
  let t = new xe(s3), e = s3.file, i = Br.statSync(e), r = s3.maxReadSize || 16 * 1024 * 1024;
  new Be(e, { readSize: r, size: i.size }).pipe(t);
};
var So = (s3, t) => {
  let e = new Xt(s3), i = s3.maxReadSize || 16 * 1024 * 1024, r = s3.file;
  return new Promise((o, h) => {
    e.on("error", h), e.on("close", o), Br.stat(r, (a, l) => {
      if (a) h(a);
      else {
        let c = new _t(r, { readSize: i, size: l.size });
        c.on("error", h), c.pipe(e);
      }
    });
  });
};
var yo = K(wo, So, (s3) => new xe(s3), (s3) => new Xt(s3), (s3, t) => {
  t?.length && Qi(s3, t);
});
var Ro = (s3, t) => {
  let e = new kt(s3), i = true, r, n;
  try {
    try {
      r = M.openSync(s3.file, "r+");
    } catch (a) {
      if (a?.code === "ENOENT") r = M.openSync(s3.file, "w+");
      else throw a;
    }
    let o = M.fstatSync(r), h = Buffer.alloc(512);
    t: for (n = 0; n < o.size; n += 512) {
      for (let c = 0, d = 0; c < 512; c += d) {
        if (d = M.readSync(r, h, c, h.length - c, n + c), n === 0 && h[0] === 31 && h[1] === 139) throw new Error("cannot append to compressed archives");
        if (!d) break t;
      }
      let a = new F(h);
      if (!a.cksumValid) break;
      let l = 512 * Math.ceil((a.size || 0) / 512);
      if (n + l + 512 > o.size) break;
      n += l, s3.mtimeCache && a.mtime && s3.mtimeCache.set(String(a.path), a.mtime);
    }
    i = false, go(s3, e, n, r, t);
  } finally {
    if (i) try {
      M.closeSync(r);
    } catch {
    }
  }
};
var go = (s3, t, e, i, r) => {
  let n = new Wt(s3.file, { fd: i, start: e });
  t.pipe(n), _o(t, r);
};
var bo = (s3, t) => {
  t = Array.from(t);
  let e = new wt(s3), i = (n, o, h) => {
    let a = (T, D) => {
      T ? M.close(n, (E) => h(T)) : h(null, D);
    }, l = 0;
    if (o === 0) return a(null, 0);
    let c = 0, d = Buffer.alloc(512), y = (T, D) => {
      if (T || D === void 0) return a(T);
      if (c += D, c < 512 && D) return M.read(n, d, c, d.length - c, l + c, y);
      if (l === 0 && d[0] === 31 && d[1] === 139) return a(new Error("cannot append to compressed archives"));
      if (c < 512) return a(null, l);
      let E = new F(d);
      if (!E.cksumValid) return a(null, l);
      let x = 512 * Math.ceil((E.size ?? 0) / 512);
      if (l + x + 512 > o || (l += x + 512, l >= o)) return a(null, l);
      s3.mtimeCache && E.mtime && s3.mtimeCache.set(String(E.path), E.mtime), c = 0, M.read(n, d, 0, 512, l, y);
    };
    M.read(n, d, 0, 512, l, y);
  };
  return new Promise((n, o) => {
    e.on("error", o);
    let h = "r+", a = (l, c) => {
      if (l && l.code === "ENOENT" && h === "r+") return h = "w+", M.open(s3.file, h, a);
      if (l || !c) return o(l);
      M.fstat(c, (d, y) => {
        if (d) return M.close(c, () => o(d));
        i(c, y.size, (T, D) => {
          if (T) return o(T);
          let E = new et(s3.file, { fd: c, start: D });
          e.pipe(E), E.on("error", o), E.on("close", n), Oo(e, t);
        });
      });
    };
    M.open(s3.file, h, a);
  });
};
var _o = (s3, t) => {
  t.forEach((e) => {
    e.charAt(0) === "@" ? Ct({ file: Pr.resolve(s3.cwd, e.slice(1)), sync: true, noResume: true, onReadEntry: (i) => s3.add(i) }) : s3.add(e);
  }), s3.end();
};
var Oo = async (s3, t) => {
  for (let e of t) e.charAt(0) === "@" ? await Ct({ file: Pr.resolve(String(s3.cwd), e.slice(1)), noResume: true, onReadEntry: (i) => s3.add(i) }) : s3.add(e);
  s3.end();
};
var Mt = K(Ro, bo, () => {
  throw new TypeError("file is required");
}, () => {
  throw new TypeError("file is required");
}, (s3, t) => {
  if (!Bs(s3)) throw new TypeError("file is required");
  if (s3.gzip || s3.brotli || s3.zstd || s3.file.endsWith(".br") || s3.file.endsWith(".tbr")) throw new TypeError("cannot append to compressed archives");
  if (!t?.length) throw new TypeError("no paths specified to add/replace");
});
var To = K(Mt.syncFile, Mt.asyncFile, Mt.syncNoFile, Mt.asyncNoFile, (s3, t = []) => {
  Mt.validate?.(s3, t), xo(s3);
});
var xo = (s3) => {
  let t = s3.filter;
  s3.mtimeCache || (s3.mtimeCache = /* @__PURE__ */ new Map()), s3.filter = t ? (e, i) => t(e, i) && !((s3.mtimeCache?.get(e) ?? i.mtime ?? 0) > (i.mtime ?? 0)) : (e, i) => !((s3.mtimeCache?.get(e) ?? i.mtime ?? 0) > (i.mtime ?? 0));
};

// src/host/seed.js
function hasInit(configDir) {
  return existsSync(join4(configDir, "init.lua"));
}
function hasLazyManager(lazyDir) {
  return existsSync(join4(lazyDir, "lazy.nvim"));
}
async function seedConfig({ packageRoot, paths }) {
  if (hasInit(paths.configDir)) return false;
  const starter = join4(packageRoot, "starter", "nvim");
  if (!existsSync(join4(starter, "init.lua"))) throw new Error("LazyVim starter is missing from the package");
  mkdirSync2(paths.configDir, { recursive: true });
  cpSync(starter, paths.configDir, { recursive: true, force: false, errorOnExist: false });
  return true;
}
async function seedLazy({ packageRoot, paths }) {
  if (hasLazyManager(paths.lazyDir)) return false;
  if (existsSync(paths.lazyDir)) throw new Error("LazyVim data directory exists but has no lazy.nvim; refusing to overwrite it");
  const archive = join4(packageRoot, "starter", "lazy-core.tar.gz");
  if (!existsSync(archive)) throw new Error("LazyVim plugin archive is missing from the package");
  mkdirSync2(paths.dataDir, { recursive: true });
  const temp = join4(paths.dataDir, ".dsh-lazyvim-seed");
  rmSync(temp, { recursive: true, force: true });
  mkdirSync2(temp, { recursive: true });
  try {
    await yo({ file: archive, cwd: temp, strict: true });
    const seeded = join4(temp, "lazy");
    if (!existsSync(join4(seeded, "lazy.nvim"))) throw new Error("LazyVim plugin archive did not contain lazy.nvim");
    renameSync(seeded, paths.lazyDir);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  return true;
}
async function seedProfile({ packageRoot, paths }) {
  const configSeeded = await seedConfig({ packageRoot, paths });
  const lazySeeded = await seedLazy({ packageRoot, paths });
  return { configDir: paths.configDir, dataDir: paths.dataDir, lazyDir: paths.lazyDir, configSeeded, lazySeeded };
}

// src/host/settings.js
import { execFile } from "node:child_process";
import { cp, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { existsSync as existsSync2 } from "node:fs";
import { tmpdir as tmpdir2 } from "node:os";
import { dirname, join as join5 } from "node:path";
import { promisify } from "node:util";
var SETTINGS_FILE = "dsh-lazyvim.json";
var DEFAULT_SETTINGS = Object.freeze({ dotfilesRepo: "", dotfilesBranch: "main" });
var run = promisify(execFile);
function settingsPath(paths) {
  return join5(paths.configDir, SETTINGS_FILE);
}
async function readSettings(paths) {
  try {
    const raw = JSON.parse(await readFile(settingsPath(paths), "utf8"));
    return normalizeSettings(raw);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}
function normalizeSettings(raw) {
  const source = raw !== null && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return {
    dotfilesRepo: typeof source.dotfilesRepo === "string" ? source.dotfilesRepo : DEFAULT_SETTINGS.dotfilesRepo,
    dotfilesBranch: typeof source.dotfilesBranch === "string" && source.dotfilesBranch.length > 0 ? source.dotfilesBranch : DEFAULT_SETTINGS.dotfilesBranch
  };
}
async function writeSettings(paths, patch) {
  let raw = {};
  try {
    const parsed = JSON.parse(await readFile(settingsPath(paths), "utf8"));
    if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) raw = parsed;
  } catch {
    raw = {};
  }
  const merged = { ...raw };
  if (patch.dotfilesRepo !== void 0) {
    if (typeof patch.dotfilesRepo !== "string" || patch.dotfilesRepo.length > 2048 || /[\0\r\n]/u.test(patch.dotfilesRepo)) throw new Error("invalid dotfiles repository");
    merged.dotfilesRepo = patch.dotfilesRepo.trim();
  }
  if (patch.dotfilesBranch !== void 0) {
    if (typeof patch.dotfilesBranch !== "string" || patch.dotfilesBranch.length > 255 || /[\0\r\n ]/u.test(patch.dotfilesBranch)) throw new Error("invalid dotfiles branch");
    merged.dotfilesBranch = patch.dotfilesBranch.trim() || DEFAULT_SETTINGS.dotfilesBranch;
  }
  await mkdir(paths.configDir, { recursive: true });
  const file = settingsPath(paths);
  const temp = `${file}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify(merged, null, 2)}
`, { mode: 384 });
  await rename(temp, file);
  return normalizeSettings(merged);
}
function archiveFilter(path) {
  const parts = String(path).split("/");
  return !parts.includes(".git") && !parts.includes(".DS_Store");
}
async function exportConfig(paths) {
  const dir = await mkdtemp(join5(tmpdir2(), "dsh-lazyvim-export-"));
  const file = join5(dir, "dsh-lazyvim-config.tar.gz");
  await Jn({ gzip: true, cwd: paths.configDir, file, filter: archiveFilter }, ["."]);
  return { file, directory: dir, filename: "dsh-lazyvim-config.tar.gz" };
}
async function backupConfig(paths) {
  const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/gu, "-");
  const dir = join5(paths.dataDir, "backups", `config-${stamp}`);
  await mkdir(dirname(dir), { recursive: true });
  await cp(paths.configDir, dir, { recursive: true, filter: (source) => !source.split("/").includes(".git") });
  return dir;
}
async function validateArchive(dir) {
  if (!existsSync2(join5(dir, "init.lua")) && !existsSync2(join5(dir, "lua"))) throw new Error("archive is not a LazyVim config folder");
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (entry.isSymbolicLink()) throw new Error("archive contains a symbolic link");
    if (entry.isFile()) {
      const info = await lstat(join5(entry.parentPath ?? dir, entry.name));
      if (info.isSymbolicLink()) throw new Error("archive contains a symbolic link");
    }
  }
}
async function replaceConfig(paths, source) {
  const backup = await backupConfig(paths);
  for (const name of await readdir(paths.configDir)) {
    if (name === ".git") continue;
    await rm(join5(paths.configDir, name), { recursive: true, force: true });
  }
  for (const name of await readdir(source)) {
    if (name === ".git") continue;
    await cp(join5(source, name), join5(paths.configDir, name), { recursive: true });
  }
  return backup;
}
async function importConfig(paths, buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) throw new Error("empty config archive");
  const work = await mkdtemp(join5(tmpdir2(), "dsh-lazyvim-import-"));
  const archive = join5(work, "upload.tar.gz");
  const extracted = join5(work, "config");
  try {
    await writeFile(archive, buffer);
    await mkdir(extracted, { recursive: true });
    await yo({ file: archive, cwd: extracted, strict: true, filter: archiveFilter });
    await validateArchive(extracted);
    const backup = await replaceConfig(paths, extracted);
    return { backup, restartRequired: true };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}
async function git(args, cwd, env) {
  try {
    const result = await run("git", args, {
      cwd,
      env: { ...env, GIT_TERMINAL_PROMPT: "0" },
      timeout: 12e4,
      maxBuffer: 8 * 1024 * 1024
    });
    return result.stdout;
  } catch (error) {
    const detail = error?.stderr?.toString?.().trim() || error?.message || "git failed";
    const wrapped = new Error(detail);
    wrapped.cause = error;
    throw wrapped;
  }
}
async function checkoutBranch(dir, branch, env) {
  const refExists = (ref) => git(["rev-parse", "--verify", "--quiet", ref], dir, env).then(() => true, () => false);
  if (await refExists(`refs/remotes/origin/${branch}`)) {
    await git(["checkout", "--quiet", branch], dir, env);
    return;
  }
  if (await refExists(`refs/heads/${branch}`)) {
    await git(["checkout", "--quiet", branch], dir, env);
    return;
  }
  if (!await refExists("HEAD")) {
    await git(["symbolic-ref", "HEAD", `refs/heads/${branch}`], dir, env);
    return;
  }
  await git(["checkout", "--quiet", "-b", branch], dir, env);
}
async function cloneRepo(repo, branch, env) {
  if (!repo) throw new Error("no dotfiles repository configured");
  const parent = await mkdtemp(join5(tmpdir2(), "dsh-lazyvim-repo-"));
  const dir = join5(parent, "repo");
  try {
    await git(["clone", "--quiet", repo, dir], parent, env);
    await checkoutBranch(dir, branch, env);
    return { dir, parent };
  } catch (error) {
    await rm(parent, { recursive: true, force: true });
    throw error;
  }
}
async function mirror(source, target) {
  for (const name of await readdir(target)) {
    if (name === ".git") continue;
    await rm(join5(target, name), { recursive: true, force: true });
  }
  for (const name of await readdir(source)) {
    if (name === ".git") continue;
    await cp(join5(source, name), join5(target, name), { recursive: true });
  }
}
async function backupDotfiles(paths, env = process.env) {
  const settings = await readSettings(paths);
  const { dir, parent } = await cloneRepo(settings.dotfilesRepo, settings.dotfilesBranch, env);
  try {
    await mirror(paths.configDir, dir);
    await git(["add", "-A"], dir, env);
    const status = await git(["status", "--porcelain"], dir, env);
    if (status.trim() === "") return { changed: false, branch: settings.dotfilesBranch };
    await git(["commit", "-m", "Backup LazyVim config"], dir, env);
    await git(["push", "-u", "origin", settings.dotfilesBranch], dir, env);
    return { changed: true, branch: settings.dotfilesBranch };
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
}
async function restoreDotfiles(paths, env = process.env) {
  const settings = await readSettings(paths);
  const { dir, parent } = await cloneRepo(settings.dotfilesRepo, settings.dotfilesBranch, env);
  try {
    if (!existsSync2(join5(dir, "init.lua")) && !existsSync2(join5(dir, "lua"))) throw new Error("dotfiles repository is not a LazyVim config folder");
    const backup = await replaceConfig(paths, dir);
    return { backup, restartRequired: true };
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
}

// src/host/starter.js
import { existsSync as existsSync3, lstatSync as lstatSync3, unlinkSync } from "node:fs";
function validSessionId(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 256 && !/[\0\r\n]/u.test(value);
}
function createStarter(options) {
  const env = options.env ?? process.env;
  const paths = options.paths ?? editorPaths(env);
  const packageRoot = options.packageRoot;
  const resolve3 = options.resolve ?? ((args) => resolveNvim({ packageRoot, env, ...args }));
  const seed = options.seed ?? seedProfile;
  const live = options.live ?? isSocketLive;
  const toolsPath = resolveBundledTools({ packageRoot, env, platform: process.platform, arch: process.arch }).dirs.join(":");
  const starts = /* @__PURE__ */ new Map();
  function cancel(sessionId, terminalId) {
    const entry = starts.get(sessionId);
    if (entry === void 0) return;
    if (terminalId !== void 0 && entry.terminalId !== terminalId) return;
    starts.delete(sessionId);
  }
  function pending(sessionId, terminalId) {
    if (!validSessionId(sessionId) || terminalId === void 0) return { status: 400, body: { error: "invalid-session" } };
    const entry = starts.get(sessionId);
    if (entry === void 0 || entry.terminalId !== terminalId) return { status: 200, body: { state: "idle" } };
    if (entry.body === null) return { status: 200, body: { state: "starting", sessionId } };
    return { status: 200, body: entry.body };
  }
  async function launch(sessionId, { terminalId } = {}) {
    if (!validSessionId(sessionId)) return { status: 400, body: { error: "invalid-session" } };
    const socket = sessionSocketPath(sessionId, paths);
    if (await live(socket)) return { status: 200, body: { state: "live", sessionId, socket } };
    const current = starts.get(sessionId);
    if (current !== void 0) {
      if (terminalId !== void 0 && current.terminalId === terminalId) return { status: 200, body: current.body };
      return { status: 200, body: { state: "starting", sessionId } };
    }
    const record = { at: Date.now(), terminalId, body: null };
    starts.set(sessionId, record);
    setTimeout(() => {
      const entry = starts.get(sessionId);
      if (entry !== void 0 && entry.at === record.at) starts.delete(sessionId);
    }, 3e4).unref?.();
    try {
      const nvim = resolve3();
      if (!nvim.available) {
        const command2 = buildLaunchCommand({
          nvimPath: null,
          socketPath: socket,
          env: paths,
          toolsPath,
          installHint: installHint2() ?? "Neovim 0.11.2 or newer was not found."
        });
        record.body = {
          state: "missing",
          sessionId,
          command: command2,
          nvim,
          checks: readiness({ packageRoot, env, nvim }).checks
        };
        return { status: 200, body: record.body };
      }
      ensurePrivateDir(paths.runtimeDir);
      if (existsSync3(socket)) {
        try {
          const stat = lstatSync3(socket);
          if (stat.isSocket() || stat.isFile()) unlinkSync(socket);
        } catch {
        }
      }
      const seeded = await seed({ packageRoot, paths, env });
      const command = buildLaunchCommand({
        nvimPath: nvim.path,
        socketPath: socket,
        env: paths,
        toolsPath
      });
      record.body = {
        state: "ready",
        sessionId,
        socket,
        command,
        nvim,
        seeded,
        checks: readiness({ packageRoot, env, nvim }).checks
      };
      return { status: 200, body: record.body };
    } catch (error) {
      starts.delete(sessionId);
      throw error;
    }
  }
  return { launch, pending, cancel };
}

// src/host/tools.js
import { existsSync as existsSync4, realpathSync, statSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { basename, dirname as dirname2, isAbsolute as isAbsolute2, join as join6, relative, resolve as resolve2 } from "node:path";

// src/host/lua.js
var READ_LUA = String.raw`
local function truncate(s, n)
  s = tostring(s or "")
  if #s > n then return s:sub(1, n), true end
  return s, false
end

local function buf_path(buf)
  local name = vim.api.nvim_buf_get_name(buf)
  if name == nil or name == "" then return "" end
  local absolute = vim.fn.fnamemodify(name, ":p")
  local ok, resolved = pcall(vim.fn.resolve, absolute)
  if ok and resolved ~= "" then return resolved end
  return absolute
end

local buf = vim.api.nvim_get_current_buf()
local win = vim.api.nvim_get_current_win()
local mode = vim.api.nvim_get_mode().mode
local cursor = vim.api.nvim_win_get_cursor(win)
local selection = nil

if mode == "v" or mode == "V" or mode == "\22" then
  local vpos = vim.fn.getpos("v")
  local cpos = vim.fn.getpos(".")
  local smode = vim.fn.visualmode()
  if smode == "" then smode = mode end
  if smode ~= "" then
    local ok, region = pcall(vim.fn.getregion, vpos, cpos, { type = smode })
    if ok then
      local text
      if type(region) == "table" then text = table.concat(region, "\n") else text = tostring(region) end
      local clipped, truncated = truncate(text, 20000)
      selection = {
        mode = smode,
        start_line = math.min(vpos[2], cpos[2]),
        end_line = math.max(vpos[2], cpos[2]),
        start_col = vpos[3],
        end_col = cpos[3],
        text = clipped,
        truncated = truncated,
      }
    end
  end
end

local current_line = ""
local ok_line, line = pcall(vim.api.nvim_buf_get_lines, buf, cursor[1] - 1, cursor[1], false)
if ok_line and line[1] ~= nil then current_line = line[1] end

local diagnostics = {}
local total_diagnostics = 0
if vim.diagnostic ~= nil then
  local ok_diag, diags = pcall(vim.diagnostic.get, buf)
  if ok_diag then
    total_diagnostics = #diags
    for i = 1, math.min(total_diagnostics, 20) do
      local d = diags[i]
      local msg = truncate(d.message, 600)
      diagnostics[#diagnostics + 1] = {
        line = (d.lnum or 0) + 1,
        col = (d.col or 0) + 1,
        severity = d.severity,
        message = msg,
        source = d.source,
      }
    end
  end
end

local result = {
  path = buf_path(buf),
  modified = vim.bo[buf].modified,
  filetype = vim.bo[buf].filetype,
  mode = mode,
  cursor = { line = cursor[1], col = cursor[2] + 1 },
  line_count = vim.api.nvim_buf_line_count(buf),
  current_line = current_line,
  selection = selection,
  diagnostics = diagnostics,
  diagnostic_total = total_diagnostics,
}
return vim.json.encode(result)
`;
var NOTIFY_LUA = String.raw`
local path, start_line, end_line, col = ...

local function same_path(a, b)
  if a == nil or a == "" or b == nil or b == "" then return false end
  local ra = vim.fn.resolve(vim.fn.fnamemodify(a, ":p"))
  local rb = vim.fn.resolve(vim.fn.fnamemodify(b, ":p"))
  return ra == rb
end

local target = nil
for _, b in ipairs(vim.api.nvim_list_bufs()) do
  if vim.api.nvim_buf_is_loaded(b) then
    local name = vim.api.nvim_buf_get_name(b)
    if same_path(name, path) then target = b; break end
  end
end

local lines = {}
local total = nil
if target ~= nil then
  total = vim.api.nvim_buf_line_count(target)
  if end_line == nil then end_line = math.min(total, start_line + 79) end
  end_line = math.min(total, end_line)
  if end_line >= start_line then
    lines = vim.api.nvim_buf_get_lines(target, start_line - 1, end_line, false)
  end
else
  local file, err = io.open(path, "r")
  if file == nil then error(tostring(err or "file is not readable")) end
  if end_line == nil then end_line = start_line + 79 end
  local current = 0
  for line in file:lines() do
    current = current + 1
    if current >= start_line then
      lines[#lines + 1] = line
      if current >= end_line or #lines >= 400 then break end
    end
  end
  file:close()
end

local preview = _G.__dsh_lazyvim_preview
if preview ~= nil then
  if preview.win ~= nil and vim.api.nvim_win_is_valid(preview.win) then
    pcall(vim.api.nvim_win_close, preview.win, true)
  end
  if preview.buf ~= nil and vim.api.nvim_buf_is_valid(preview.buf) then
    pcall(vim.api.nvim_buf_delete, preview.buf, { force = true })
  end
  _G.__dsh_lazyvim_preview = nil
end

local pbuf = vim.api.nvim_create_buf(false, true)
vim.bo[pbuf].buftype = "nofile"
vim.bo[pbuf].bufhidden = "wipe"
vim.bo[pbuf].swapfile = false
vim.bo[pbuf].modifiable = true
vim.api.nvim_buf_set_lines(pbuf, 0, -1, false, #lines > 0 and lines or { "(no lines in this range)" })
vim.bo[pbuf].modifiable = false

local ft = ""
if target ~= nil then
  ft = vim.bo[target].filetype
else
  local ok_ft, detected = pcall(vim.filetype.match, { filename = path })
  if ok_ft and detected ~= nil then ft = detected end
end
if ft ~= "" then vim.bo[pbuf].filetype = ft end

local ok_text, path_text = pcall(vim.fn.fnamemodify, path, ":.")
if not ok_text or path_text == nil or path_text == "" then path_text = path end
local title = path_text .. ":" .. tostring(start_line)

local columns = vim.o.columns
local rows = vim.o.lines
local width = math.max(20, math.min(math.floor(columns * 0.6), columns - 4, 100))
local height = math.max(3, math.min(#lines, rows - 4, 30))
local win = vim.api.nvim_open_win(pbuf, false, {
  relative = "editor",
  width = width,
  height = height,
  row = 1,
  col = math.max(0, columns - width - 2),
  style = "minimal",
  border = "rounded",
  title = title,
  title_pos = "left",
  focusable = false,
  noautocmd = true,
})
vim.wo[win].wrap = true
vim.wo[win].linebreak = true
vim.wo[win].number = true
vim.wo[win].signcolumn = "no"
vim.wo[win].winhl = "Normal:NormalFloat,FloatBorder:FloatBorder"
if #lines > 0 then
  local ns = vim.api.nvim_create_namespace("dsh-lazyvim-preview")
  pcall(vim.api.nvim_buf_add_highlight, pbuf, ns, "Visual", 0, 0, -1)
end
_G.__dsh_lazyvim_preview = { win = win, buf = pbuf }

return vim.json.encode({
  shown = true,
  path = path,
  line = start_line,
  end_line = end_line,
  col = col,
  visible_lines = #lines,
})
`;
var SHOW_LUA = String.raw`
local path, line, end_line, col = ...

local function close_notify_preview()
  local preview = _G.__dsh_lazyvim_preview
  if preview == nil then return end
  if preview.win ~= nil and vim.api.nvim_win_is_valid(preview.win) then
    pcall(vim.api.nvim_win_close, preview.win, true)
  end
  if preview.buf ~= nil and vim.api.nvim_buf_is_valid(preview.buf) then
    pcall(vim.api.nvim_buf_delete, preview.buf, { force = true })
  end
  _G.__dsh_lazyvim_preview = nil
end

close_notify_preview()

local function same_path(a, b)
  if a == nil or a == "" or b == nil or b == "" then return false end
  local ra = vim.fn.resolve(vim.fn.fnamemodify(a, ":p"))
  local rb = vim.fn.resolve(vim.fn.fnamemodify(b, ":p"))
  return ra == rb
end

local target = nil
for _, b in ipairs(vim.api.nvim_list_bufs()) do
  if same_path(vim.api.nvim_buf_get_name(b), path) then target = b; break end
end
if target == nil then
  if vim.fn.filereadable(path) == 0 then error("file is not readable") end
  target = vim.fn.bufadd(path)
end
if not vim.api.nvim_buf_is_loaded(target) then
  local ok_load, load_err = pcall(vim.fn.bufload, target)
  if not ok_load then error(tostring(load_err or "file could not be loaded")) end
end
if not vim.api.nvim_buf_is_valid(target) then error("target buffer is unavailable") end

local total = vim.api.nvim_buf_line_count(target)
if line < 1 or line > total then
  error(string.format("line %d is outside the buffer's %d lines", line, total))
end
if end_line < line or end_line > total then
  error(string.format("range %d-%d is outside the buffer's %d lines", line, end_line, total))
end

-- Always use a fresh tab: the person's current tab, window, cursor, mode and
-- unsaved buffer state stay exactly where they were.
local opened = true
local ok_tab = pcall(vim.cmd, "tabnew")
if not ok_tab then error("could not open a new tab for the target buffer") end
local win = vim.api.nvim_get_current_win()
local blank = vim.api.nvim_win_get_buf(win)
vim.api.nvim_win_set_buf(win, target)
if blank ~= target and vim.api.nvim_buf_is_valid(blank)
  and vim.api.nvim_buf_get_name(blank) == "" and not vim.bo[blank].modified then
  pcall(vim.api.nvim_buf_delete, blank, { force = true })
end

local text = vim.api.nvim_buf_get_lines(target, line - 1, line, false)[1] or ""
local cursor_col = math.max(1, math.min(col or 1, #text + 1))
vim.api.nvim_win_set_cursor(win, { line, cursor_col - 1 })

local ns = vim.api.nvim_create_namespace("dsh-lazyvim-reveal")
local previous = _G.__dsh_lazyvim_reveal
if previous ~= nil and previous.buf ~= nil and vim.api.nvim_buf_is_valid(previous.buf) then
  pcall(vim.api.nvim_buf_clear_namespace, previous.buf, ns, 0, -1)
end

vim.api.nvim_set_hl(0, "DshLazyVimReveal", { link = "Visual", default = true })
local end_row = end_line
local end_col = 0
if end_line >= total then
  local last = vim.api.nvim_buf_get_lines(target, end_line - 1, end_line, false)[1] or ""
  end_row = end_line - 1
  end_col = #last
end
local mark_id = vim.api.nvim_buf_set_extmark(target, ns, line - 1, 0, {
  end_row = end_row,
  end_col = end_col,
  hl_group = "DshLazyVimReveal",
  hl_eol = true,
  priority = 200,
  sign_text = "▶",
  sign_hl_group = "DshLazyVimReveal",
})
_G.__dsh_lazyvim_reveal = { buf = target, id = mark_id }

return vim.json.encode({
  path = vim.fn.resolve(vim.fn.fnamemodify(path, ":p")),
  line = line,
  end_line = end_line,
  col = cursor_col,
  opened = opened,
  focused = true,
  marked = true,
  window = win,
  tab = vim.api.nvim_get_current_tabpage(),
  cursor = { line = line, col = cursor_col },
  total_lines = total,
})
`;
var EDIT_LUA = String.raw`
local path, start_line, end_line, replacement = ...

local function same_path(a, b)
  if a == nil or a == "" or b == nil or b == "" then return false end
  local ra = vim.fn.resolve(vim.fn.fnamemodify(a, ":p"))
  local rb = vim.fn.resolve(vim.fn.fnamemodify(b, ":p"))
  return ra == rb
end

local target = nil
for _, b in ipairs(vim.api.nvim_list_bufs()) do
  local name = vim.api.nvim_buf_get_name(b)
  if same_path(name, path) then target = b; break end
end

local loaded = true
if target == nil then
  if vim.fn.filereadable(path) == 0 then error("file is not readable") end
  target = vim.fn.bufadd(path)
  vim.fn.bufload(target)
end
if not vim.api.nvim_buf_is_loaded(target) then
  vim.fn.bufload(target)
  loaded = false
end

local line_count = vim.api.nvim_buf_line_count(target)
if start_line < 1 or end_line < start_line or end_line > line_count then
  error(string.format("range %d-%d is outside the buffer's %d lines", start_line, end_line, line_count))
end
if not vim.bo[target].modifiable then error("target buffer is not modifiable") end

local before = vim.api.nvim_buf_get_lines(target, start_line - 1, end_line, false)
local tick_before = vim.api.nvim_buf_get_changedtick(target)
vim.api.nvim_buf_set_lines(target, start_line - 1, end_line, false, replacement)
local tick_after = vim.api.nvim_buf_get_changedtick(target)
local after = vim.api.nvim_buf_get_lines(target, start_line - 1, start_line - 1 + #replacement, false)

local visible = false
for _, win in ipairs(vim.api.nvim_list_wins()) do
  if vim.api.nvim_win_get_buf(win) == target then visible = true; break end
end
local opened = false
if not visible then
  local ok_tab = pcall(vim.cmd, "tabnew")
  if ok_tab then
    local blank = vim.api.nvim_get_current_buf()
    vim.api.nvim_win_set_buf(0, target)
    if blank ~= target and vim.api.nvim_buf_is_valid(blank) then
      pcall(vim.api.nvim_buf_delete, blank, { force = true })
    end
    opened = true
    visible = true
  end
end

return vim.json.encode({
  path = vim.fn.resolve(vim.fn.fnamemodify(path, ":p")),
  start_line = start_line,
  end_line = end_line,
  removed = before,
  added = after,
  modified = vim.bo[target].modified,
  changedtick = tick_after,
  tick_before = tick_before,
  opened = opened,
  visible = visible,
  loaded = loaded,
})
`;
var EXEC_LUA = String.raw`
local command = ...
local ok, result = pcall(vim.api.nvim_exec2, command, { output = true })
if not ok then
  return vim.json.encode({ ok = false, error = tostring(result), output = "" })
end
return vim.json.encode({ ok = true, output = result.output or "" })
`;
var KEYSEND_LUA = String.raw`
local keys = ...
local expanded = vim.api.nvim_replace_termcodes(keys, true, true, true)

-- which-key adds prefix mappings such as "g" that consume a following key
-- when a whole sequence is fed at once. Detach its trigger mappings while the
-- batch is processed, then put them back.
local triggers = package.loaded["which-key.triggers"]
local saved = {}
if type(triggers) == "table" and type(triggers._triggers) == "table"
  and type(triggers.del) == "function" and type(triggers.add) == "function" then
  local buf = vim.api.nvim_get_current_buf()
  for _, trigger in pairs(triggers._triggers) do
    if trigger.buf == buf or trigger.buf == 0 then
      saved[#saved + 1] = trigger
    end
  end
  for _, trigger in ipairs(saved) do
    pcall(triggers.del, trigger)
  end
else
  triggers = nil
end

local ok, err = pcall(vim.api.nvim_feedkeys, expanded, "mx", false)
if triggers then
  for _, trigger in ipairs(saved) do
    pcall(triggers.add, trigger)
  end
end
if not ok then
  return vim.json.encode({ ok = false, error = tostring(err) })
end
return vim.json.encode({ ok = true, bytes = #expanded })
`;

// src/host/health.js
var HEALTH_LUA = String.raw`
local function close_health_tab(buf, before_tab)
  if buf == nil or not vim.api.nvim_buf_is_valid(buf) then return end
  local tabs = {}
  for _, tab in ipairs(vim.api.nvim_list_tabpages()) do
    for _, win in ipairs(vim.api.nvim_tabpage_list_wins(tab)) do
      if vim.api.nvim_win_is_valid(win) and vim.api.nvim_win_get_buf(win) == buf then
        if not vim.tbl_contains(tabs, tab) then tabs[#tabs+1] = tab end
      end
    end
  end
  if #tabs == 0 then return end
  if before_tab ~= nil and vim.api.nvim_tabpage_is_valid(before_tab) then
    vim.api.nvim_set_current_tabpage(before_tab)
  end
  for _, tab in ipairs(tabs) do
    if vim.api.nvim_tabpage_is_valid(tab) and tab ~= before_tab then
      vim.api.nvim_set_current_tabpage(tab)
      pcall(vim.cmd, 'tabclose')
    end
  end
  if before_tab ~= nil and vim.api.nvim_tabpage_is_valid(before_tab) then
    vim.api.nvim_set_current_tabpage(before_tab)
  end
end

local before_tab = vim.api.nvim_get_current_tabpage()
local async = require('vim.async')
local original_run = async.run
local check_done = false
local check_err = nil
async.run = function(name, fn, ...)
  local task = original_run(name, fn, ...)
  if name == 'checkhealth' then
    task:on_complete(function(err)
      check_done = true
      check_err = err
    end)
  end
  return task
end

local ok_cmd, cmd_err = pcall(vim.cmd, 'LazyHealth')
if not ok_cmd then
  ok_cmd, cmd_err = pcall(function()
    vim.cmd('Lazy! load all')
    vim.cmd('checkhealth')
  end)
end
local deadline = vim.uv.now() + 120000
while ok_cmd and not check_done and vim.uv.now() < deadline do vim.wait(200) end
async.run = original_run

local lines = {}
local b = vim.fn.bufnr('health://')
if b ~= -1 and vim.api.nvim_buf_is_valid(b) then
  lines = vim.api.nvim_buf_get_lines(b, 0, -1, false)
end
close_health_tab(b, before_tab)
if b ~= -1 and vim.api.nvim_buf_is_valid(b) then pcall(vim.api.nvim_buf_delete, b, { force = true }) end
if vim.api.nvim_tabpage_is_valid(before_tab) then vim.api.nvim_set_current_tabpage(before_tab) end

return vim.json.encode({
  ok = ok_cmd,
  complete = check_done,
  error = tostring(cmd_err or check_err or ''),
  lines = lines,
})
`;
async function captureHealth({ socket, signal, timeoutMs = 15e4 }) {
  return await nvimLua(socket, HEALTH_LUA, [], { timeoutMs, signal });
}
function parseHealth(lines) {
  const sections = [];
  let current = null;
  let i = 0;
  while (i < lines.length) {
    const line = String(lines[i]);
    if (/^={10,}$/u.test(line)) {
      let j2 = i + 1;
      while (j2 < lines.length && String(lines[j2]).trim() === "") j2++;
      const header = String(lines[j2] ?? "").trim();
      const match = /^([^:]+):/u.exec(header);
      if (match !== null) {
        current = {
          name: match[1].trim(),
          header,
          ok: 0,
          warning: 0,
          error: 0,
          info: 0,
          findings: []
        };
        sections.push(current);
        i = j2;
      }
    } else if (current !== null) {
      const match = /^\s*-\s+(✅|⚠️|❌|ℹ️)\s*(.*)$/u.exec(line);
      if (match !== null) {
        const icon = match[1];
        const rest = match[2].trim();
        const level = icon === "\u2705" ? "ok" : icon === "\u26A0\uFE0F" ? "warning" : icon === "\u274C" ? "error" : "info";
        const message = rest.replace(/^(?:OK|WARNING|ERROR|INFO)\s*/u, "");
        current[level] += 1;
        current.findings.push({ level, message });
      }
    }
    i++;
  }
  const findings = sections.flatMap((section) => section.findings.map((finding) => ({ section: section.name, ...finding })));
  const counts = { ok: 0, warning: 0, error: 0, info: 0 };
  for (const section of sections) {
    counts.ok += section.ok;
    counts.warning += section.warning;
    counts.error += section.error;
    counts.info += section.info;
  }
  return { sections, findings, counts };
}
var NOISE = /(?:unknown filetype|overlaps with|overlaps |setup \{|no deprecated|up to date)/iu;
var INFRA_SECTIONS = /* @__PURE__ */ new Set(["vim.health", "vim.pack", "vim.provider", "snacks", "render-markdown", "lazy"]);
var ACTIONABLE = /(?:not (?:installed|found|available|supported|executable|downloaded|built|in \$PATH)|missing|unavailable|failed|could not|no .*found|no usable|must be in \$PATH|not in \$PATH|none of the tools|tool not found|absent|requires|conflict)/iu;
var TERMINAL_LIMITATIONS = /* @__PURE__ */ new Map([
  ["vim.health", [/^Graphics protocol: not supported by this terminal\.$/u]],
  ["snacks", [
    /^None of the tools found: '(?:kitty|wezterm|ghostty|magick|convert|tectonic|pdflatex)'/u,
    /^Tool not found: '(?:gs|mmdc)'$/u,
    /^your terminal does not support the kitty graphics protocol$/u,
    /^`magick` is required to convert images\./u
  ]]
]);
function isTerminalLimitation(section, message) {
  return TERMINAL_LIMITATIONS.get(section)?.some((pattern) => pattern.test(message)) === true;
}
function isIgnoredEnvironmentError(section, finding, findings) {
  if (isTerminalLimitation(section, finding.message)) return true;
  return section === "lazy" && /luarocks/u.test(finding.message) && findings.some((item) => item.level === "ok" && /no plugins require `luarocks`/u.test(item.message));
}
function sectionHeader(section) {
  const counts = [];
  if (section.warning > 0) counts.push(`${section.warning} \u26A0\uFE0F`);
  if (section.error > 0) counts.push(`${section.error} \u274C`);
  if (section.info > 0) counts.push(`${section.info} \u2139\uFE0F`);
  return `${section.name}: ${counts.length > 0 ? counts.join("  ") : "\u2705"}`;
}
function reclassifyEnvironmentErrors(parsed) {
  const sections = parsed.sections.map((section) => {
    let changed = 0;
    const findings = section.findings.map((finding) => {
      if (finding.level !== "error" || !isIgnoredEnvironmentError(section.name, finding, section.findings)) return finding;
      changed += 1;
      return { ...finding, level: "warning" };
    });
    if (changed === 0) return section;
    const next = {
      ...section,
      findings,
      error: section.error - changed,
      warning: section.warning + changed
    };
    return { ...next, header: sectionHeader(next) };
  });
  const counts = { ok: 0, warning: 0, error: 0, info: 0 };
  for (const section of sections) {
    counts.ok += section.ok;
    counts.warning += section.warning;
    counts.error += section.error;
    counts.info += section.info;
  }
  return {
    sections,
    findings: sections.flatMap((section) => section.findings.map((finding) => ({ section: section.name, ...finding }))),
    counts
  };
}
function notableFindings(findings) {
  return findings.filter((finding) => finding.level === "warning" || finding.level === "error").filter((finding) => !INFRA_SECTIONS.has(finding.section)).filter((finding) => finding.level === "error" || ACTIONABLE.test(finding.message) && !NOISE.test(finding.message));
}
async function healthReport({ socket, packageRoot, env = process.env, section, signal }) {
  const staticReadiness = readiness({ packageRoot, env });
  const required = staticReadiness.checks.filter((check) => check.required);
  const coreBase = {
    readiness: required.map(({ id, label, ok, source, detail }) => {
      const check = { id, label, ok };
      if (source !== void 0) check.source = source;
      if (detail !== void 0) check.detail = detail;
      return check;
    })
  };
  if (!await isSocketLive(socket, { signal })) {
    return {
      editor: "not-running",
      complete: false,
      core: { ok: false, ...coreBase },
      summary: { warning: 0, error: 0, ok: 0, info: 0, sections: 0 },
      sections: [],
      notable: [],
      notable_total: 0
    };
  }
  const capture = await captureHealth({ socket, signal });
  if (capture?.ok !== true) {
    return {
      editor: "running",
      complete: false,
      error: capture?.error ?? "LazyHealth failed",
      core: { ok: false, ...coreBase },
      summary: { warning: 0, error: 0, ok: 0, info: 0, sections: 0 },
      sections: [],
      notable: [],
      notable_total: 0
    };
  }
  const parsed = reclassifyEnvironmentErrors(parseHealth(Array.isArray(capture.lines) ? capture.lines : []));
  const lazyvim = parsed.sections.find((s3) => s3.name === "lazyvim");
  const coreOk = Boolean(lazyvim) && lazyvim.warning === 0 && lazyvim.error === 0 && required.every((check) => check.ok);
  const notable = notableFindings(parsed.findings);
  const sectionView = parsed.sections.filter((s3) => s3.warning > 0 || s3.error > 0).map(({ name, header, ok, warning, error, info }) => ({ name, header, ok, warning, error, info }));
  const details = section === void 0 ? void 0 : {
    section: parsed.sections.find((s3) => s3.name === section)?.name ?? section,
    findings: parsed.sections.find((s3) => s3.name === section)?.findings ?? []
  };
  return {
    editor: "running",
    complete: capture.complete === true,
    lines: Array.isArray(capture.lines) ? capture.lines.length : 0,
    core: {
      ok: coreOk && capture.complete === true,
      lazyvim: lazyvim === void 0 ? null : { ok: lazyvim.warning === 0 && lazyvim.error === 0, warning: lazyvim.warning, error: lazyvim.error },
      ...coreBase
    },
    summary: { ...parsed.counts, sections: parsed.sections.length },
    sections: sectionView,
    notable: notable.slice(0, 40),
    notable_total: notable.length,
    ...details === void 0 ? {} : details
  };
}

// src/host/tools.js
var OUTPUT = {
  schema: { type: "object", additionalProperties: true },
  render(_args, value) {
    return [{ type: "text", text: JSON.stringify(value, null, 2) }];
  }
};
var NO_EDITOR = "LazyVim editor is not running in this Session.";
function requireString(value, name, { max = 4096 } = {}) {
  if (typeof value !== "string" || value.length === 0) throw new Error(`${name} must be a non-empty string`);
  if (value.length > max) throw new Error(`${name} is too long`);
  return value;
}
function optionalInt(value, name, { min = 1, max = 1e7 } = {}) {
  if (value === void 0 || value === null) return void 0;
  if (!Number.isInteger(value) || value < min || value > max) throw new Error(`${name} must be an integer from ${min} to ${max}`);
  return value;
}
function requiredInt(value, name) {
  const parsed = optionalInt(value, name);
  if (parsed === void 0) throw new Error(`${name} is required`);
  return parsed;
}
function resolveWorkspacePath(workspace, input, { mustExist = false, trustedRoots = [] } = {}) {
  if (typeof workspace !== "string" || workspace.length === 0) throw new Error("Session workspace is unavailable");
  if (typeof input !== "string" || input.length === 0) throw new Error("path must be a non-empty string");
  const root = realpathSync(workspace);
  const candidate = isAbsolute2(input) ? resolve2(input) : resolve2(root, input);
  let canonical;
  if (existsSync4(candidate)) {
    canonical = realpathSync(candidate);
  } else {
    const parent = realpathSync(dirname2(candidate));
    canonical = join6(parent, basename(candidate));
    if (mustExist) throw new Error(`not found: ${input}`);
  }
  const roots = [root];
  for (const trusted of trustedRoots) {
    if (typeof trusted !== "string" || trusted.length === 0) continue;
    try {
      const resolved = realpathSync(trusted);
      if (resolved !== root && !roots.includes(resolved)) roots.push(resolved);
    } catch {
    }
  }
  const matched = roots.find((candidateRoot) => isInside(candidateRoot, canonical));
  if (matched === void 0) throw new Error("path is outside this Session workspace");
  return { root: matched, path: canonical };
}
function withRelative(root, absolute) {
  const rel = relative(root, absolute);
  return rel.length === 0 ? "." : rel;
}
function diffFor(path, start, removed, added) {
  return [
    `--- a/${path}`,
    `+++ b/${path}`,
    `@@ -${start},${removed.length} +${start},${added.length} @@`,
    ...removed.map((line) => `-${line}`),
    ...added.map((line) => `+${line}`)
  ].join("\n");
}
async function connect2(socket, signal) {
  if (!await isSocketLive(socket, { signal })) throw new Error(NO_EDITOR);
}
async function readEditor({ socket, workspace, signal, trustedRoots = [] }) {
  await connect2(socket, signal);
  const value = await nvimLua(socket, READ_LUA, [], { signal });
  if (typeof value?.path !== "string" || value.path.length === 0) throw new Error("the active buffer has no file path");
  const { root, path } = resolveWorkspacePath(workspace, value.path, { trustedRoots });
  if (statSync(path).isDirectory()) throw new Error("the active buffer is a directory (file explorer); open a file first");
  return {
    path,
    relative_path: withRelative(root, path),
    modified: value.modified === true,
    filetype: value.filetype ?? "",
    mode: value.mode ?? "",
    cursor: value.cursor,
    line_count: value.line_count,
    current_line: typeof value.current_line === "string" ? value.current_line.slice(0, 2e3) : "",
    selection: value.selection ?? null,
    diagnostics: Array.isArray(value.diagnostics) ? value.diagnostics.slice(0, 20) : [],
    diagnostic_total: Number.isInteger(value.diagnostic_total) ? value.diagnostic_total : 0
  };
}
async function notifyEditor({ socket, workspace, path, line, end_line, col, signal, trustedRoots = [] }) {
  const rangeStart = optionalInt(line, "line") ?? 1;
  const rangeEndInput = optionalInt(end_line, "end_line");
  if (rangeEndInput !== void 0 && rangeEndInput < rangeStart) throw new Error("end_line must not be before line");
  if (rangeEndInput !== void 0 && rangeEndInput - rangeStart >= 400) throw new Error("preview range is limited to 400 lines");
  const target = resolveWorkspacePath(workspace, path, { trustedRoots });
  const start = rangeStart;
  const end = rangeEndInput ?? null;
  await connect2(socket, signal);
  const result = await nvimLua(socket, NOTIFY_LUA, [target.path, start, end, optionalInt(col, "col") ?? 1], { signal });
  return { ...result, relative_path: withRelative(target.root, target.path) };
}
async function showEditor({ socket, workspace, path, line, end_line, col, signal, trustedRoots = [] }) {
  const start = requiredInt(line, "line");
  const rangeEndInput = optionalInt(end_line, "end_line");
  if (rangeEndInput !== void 0 && rangeEndInput < start) throw new Error("end_line must not be before line");
  if (rangeEndInput !== void 0 && rangeEndInput - start >= 400) throw new Error("reveal range is limited to 400 lines");
  const target = resolveWorkspacePath(workspace, path, { mustExist: true, trustedRoots });
  if (statSync(target.path).isDirectory()) throw new Error("path is a directory");
  await connect2(socket, signal);
  const result = await nvimLua(socket, SHOW_LUA, [
    target.path,
    start,
    rangeEndInput ?? start,
    optionalInt(col, "col") ?? 1
  ], { signal });
  return { ...result, path: target.path, relative_path: withRelative(target.root, target.path) };
}
async function editEditor({ socket, workspace, path, start_line, end_line, lines, signal, trustedRoots = [] }) {
  if (typeof start_line !== "number" || !Number.isInteger(start_line) || start_line < 1) throw new Error("start_line must be a positive integer");
  if (typeof end_line !== "number" || !Number.isInteger(end_line) || end_line < start_line) throw new Error("end_line must be an integer not before start_line");
  if (!Array.isArray(lines) || lines.length > 1e3 || !lines.every((line) => typeof line === "string")) {
    throw new Error("lines must be an array of at most 1000 strings");
  }
  if (lines.some((line) => line.length > 1e5)) throw new Error("a replacement line is too long");
  const target = resolveWorkspacePath(workspace, path, { trustedRoots });
  if (existsSync4(target.path) && statSync(target.path).isDirectory()) throw new Error("path is a directory");
  await connect2(socket, signal);
  const result = await nvimLua(socket, EDIT_LUA, [target.path, start_line, end_line, lines], { signal });
  const rel = withRelative(target.root, target.path);
  return {
    ...result,
    path: target.path,
    relative_path: rel,
    diff: diffFor(rel, start_line, result.removed ?? [], result.added ?? []),
    saved: false
  };
}
async function execEditor({ socket, command, signal }) {
  if (typeof command !== "string" || command.trim() === "") throw new Error("command must be a non-empty string");
  if (command.length > 1e5) throw new Error("command is too long");
  await connect2(socket, signal);
  const value = await nvimLua(socket, EXEC_LUA, [command], { signal });
  const output = typeof value?.output === "string" ? value.output : "";
  const error = typeof value?.error === "string" ? value.error : "";
  return {
    ok: value?.ok === true,
    command,
    output: output.slice(0, 2e4),
    truncated: output.length > 2e4,
    ...value?.ok === true ? {} : { error: (error || "command failed").slice(0, 4e3) }
  };
}
async function keysendEditor({ socket, keys, signal }) {
  if (typeof keys !== "string" || keys.length === 0) throw new Error("keys must be a non-empty string");
  if (keys.length > 8192) throw new Error("keys is too long");
  await connect2(socket, signal);
  const value = await nvimLua(socket, KEYSEND_LUA, [keys], { signal });
  if (value?.ok !== true) throw new Error(typeof value?.error === "string" ? value.error : "could not send keys");
  return { keys, bytes: typeof value.bytes === "number" ? value.bytes : null };
}
function registerTools(scope, { paths, starter, packageRoot }) {
  const socketFor = (exec) => {
    const session = exec.agent?.session;
    if (session === void 0) throw new Error("vim tools require an agent Session");
    return sessionSocketPath(session.id, paths);
  };
  const workspaceFor = (exec) => {
    const session = exec.agent?.session;
    if (session === void 0) throw new Error("vim tools require an agent Session");
    return scope.workingDirectory.get(session);
  };
  const trustedRoots = [paths.configDir];
  const startForShow = async (exec, socket) => {
    const session = exec.agent?.session;
    if (session === void 0) throw new Error("vim tools require an agent Session");
    if (scope.typertGateway?.hasLiveClient?.() !== true) {
      throw new Error("LazyVim is not running and no Web client is open to start it.");
    }
    if (starter === void 0 || scope.terminalController === void 0) {
      throw new Error("LazyVim cannot be started from this Host.");
    }
    const terminalId = `lazyvim-${randomUUID()}`;
    const plan = await starter.launch(session.id, { terminalId });
    if (plan.body.state === "live") return;
    if (plan.body.state === "missing") throw new Error("Neovim is not available, so LazyVim cannot be started.");
    if (plan.body.state !== "ready") throw new Error("A LazyVim start is already in progress. Try again shortly.");
    const environment = await scope.terminalController.environment(exec.agent, exec.signal);
    try {
      await scope.terminalController.create(exec.agent, {
        id: terminalId,
        cols: Math.min(120, environment.maxCols),
        rows: Math.min(32, environment.maxRows)
      }, exec.signal);
    } catch (error) {
      starter.cancel(session.id, terminalId);
      throw error;
    }
    const deadline = Date.now() + 25e3;
    while (Date.now() < deadline) {
      if (await isSocketLive(socket, { signal: exec.signal })) return;
      await new Promise((resolve3) => setTimeout(resolve3, 250));
    }
    throw new Error("LazyVim did not become ready in time. The terminal was opened; open LazyVim there or use the guide.");
  };
  const definitions = [
    {
      name: "lazyvim_health",
      description: "Run LazyVim's :LazyHealth in the Session editor, capture the health buffer, and return a compact diagnostic: core pass/fail, warning/error totals, non-OK sections and notable findings. Use before installing or fixing language tooling; it returns the filtered overview, not the full multi-thousand-line buffer. Requires a live editor (vim_show can start one).",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          section: { type: "string", description: "Optional health section name to return its findings in full, for example lazyvim or mason." }
        }
      },
      output: OUTPUT,
      timeoutMs: 18e4,
      async execute(args, exec) {
        const report = await healthReport({
          socket: socketFor(exec),
          packageRoot,
          env: process.env,
          section: typeof args?.section === "string" ? args.section : void 0,
          signal: exec.signal
        });
        return JSON.parse(JSON.stringify(report));
      }
    },
    {
      name: "vim_read",
      description: "Read the Session's live LazyVim editor: active file, cursor, visual selection and LSP diagnostics. This is read-only and never changes the editor. Use when the user refers to what they see or selected.",
      parameters: { type: "object", additionalProperties: false, properties: {} },
      output: OUTPUT,
      timeoutMs: 1e4,
      async execute(_args, exec) {
        return await readEditor({ socket: socketFor(exec), workspace: workspaceFor(exec), signal: exec.signal, trustedRoots });
      }
    },
    {
      name: "vim_notify",
      description: "Notify the Session's live LazyVim editor with a read-only floating preview of a file or line range. It does not change the active buffer, cursor, selection or unsaved state. Use vim_show when the person should be taken to the real file.",
      parameters: {
        type: "object",
        additionalProperties: false,
        required: ["path"],
        properties: {
          path: { type: "string", description: "Path inside the Session workspace or the live LazyVim config folder, absolute or relative." },
          line: { type: "integer", minimum: 1, description: "First line to preview (default 1)." },
          end_line: { type: "integer", minimum: 1, description: "Last line to preview (default line + 79, at most 400 lines)." },
          col: { type: "integer", minimum: 1, description: "Column to note in the result; the preview itself is read-only." }
        }
      },
      output: OUTPUT,
      timeoutMs: 1e4,
      async execute(args, exec) {
        return await notifyEditor({
          socket: socketFor(exec),
          workspace: workspaceFor(exec),
          path: requireString(args?.path, "path"),
          line: args?.line,
          end_line: args?.end_line,
          col: args?.col,
          signal: exec.signal,
          trustedRoots
        });
      }
    },
    {
      name: "vim_show",
      description: "Show a file and line range in the Session's LazyVim editor in a new tab. This is read-only: it never changes buffer text or saves. It always uses a fresh tab, so the previous tab, window, cursor and unsaved state stay as they were; in the new tab it moves the cursor to the line, highlights the range and leaves visual/insert mode. If no editor is live, starts LazyVim in a new core terminal tab when the Web client is open. Use vim_notify for a non-intrusive floating preview.",
      parameters: {
        type: "object",
        additionalProperties: false,
        required: ["path", "line"],
        properties: {
          path: { type: "string", description: "Path inside the Session workspace or the live LazyVim config folder, absolute or relative." },
          line: { type: "integer", minimum: 1, description: "Line to focus (1-based)." },
          end_line: { type: "integer", minimum: 1, description: "Last line to mark (default line, at most 400 lines from line)." },
          col: { type: "integer", minimum: 1, description: "Column to focus (1-based, clamped to the line)." }
        }
      },
      output: OUTPUT,
      timeoutMs: 45e3,
      async execute(args, exec) {
        const socket = socketFor(exec);
        const workspace = workspaceFor(exec);
        const request = {
          socket,
          workspace,
          path: requireString(args?.path, "path"),
          line: requiredInt(args?.line, "line"),
          end_line: args?.end_line,
          col: args?.col,
          signal: exec.signal,
          trustedRoots
        };
        try {
          return await showEditor(request);
        } catch (error) {
          if (!(error instanceof Error) || error.message !== NO_EDITOR) throw error;
          await startForShow(exec, socket);
          return await showEditor(request);
        }
      }
    },
    {
      name: "vim_exec",
      description: "Run an Ex command or multi-line Ex script in the Session's live LazyVim editor and return bounded output/errors. This is a read/write tool: it can change buffers, save, quit, run a shell and open plugin UIs such as :Lazy, :Mason and :checkhealth. Requires a live editor.",
      parameters: {
        type: "object",
        additionalProperties: false,
        required: ["command"],
        properties: {
          command: { type: "string", description: "Ex command or multi-line Ex script to run." }
        }
      },
      output: OUTPUT,
      timeoutMs: 6e4,
      async execute(args, exec) {
        return await execEditor({
          socket: socketFor(exec),
          command: requireString(args?.command, "command", { max: 1e5 }),
          signal: exec.signal
        });
      }
    },
    {
      name: "vim_keysend",
      description: "Send actual keys to the Session's live LazyVim editor. Uses Neovim key notation; mappings and the current mode apply. This is a read/write tool: keys can change buffers and editor state, and can drive any keyboard interaction. Requires a live editor.",
      parameters: {
        type: "object",
        additionalProperties: false,
        required: ["keys"],
        properties: {
          keys: { type: "string", description: "Key sequence in Neovim notation, for example <Esc>:Lazy<CR> or <leader>c." }
        }
      },
      output: OUTPUT,
      timeoutMs: 1e4,
      async execute(args, exec) {
        return await keysendEditor({
          socket: socketFor(exec),
          keys: requireString(args?.keys, "keys", { max: 8192 }),
          signal: exec.signal
        });
      }
    },
    {
      name: "vim_edit",
      description: "Edit an inclusive line range in a file in the Session's live LazyVim editor. This is a read/write buffer change: it is applied to the buffer, undoable with Neovim's undo, and is not saved to disk. Returns a diff.",
      parameters: {
        type: "object",
        additionalProperties: false,
        required: ["path", "start_line", "end_line", "lines"],
        properties: {
          path: { type: "string", description: "Path inside the Session workspace or the live LazyVim config folder, absolute or relative." },
          start_line: { type: "integer", minimum: 1, description: "First line to replace, 1-based." },
          end_line: { type: "integer", minimum: 1, description: "Last line to replace, inclusive." },
          lines: { type: "array", items: { type: "string" }, description: "Replacement lines. An empty array deletes the range." }
        }
      },
      output: OUTPUT,
      timeoutMs: 1e4,
      async execute(args, exec) {
        return await editEditor({
          socket: socketFor(exec),
          workspace: workspaceFor(exec),
          path: requireString(args?.path, "path"),
          start_line: requiredInt(args?.start_line, "start_line"),
          end_line: requiredInt(args?.end_line, "end_line"),
          lines: args?.lines,
          signal: exec.signal,
          trustedRoots
        });
      }
    }
  ];
  for (const definition of definitions) {
    scope.effect(() => scope.tools.register(definition), `dsh-lazyvim: tool ${definition.name}`);
  }
  scope.effect(() => scope.systemPrompt.section({
    name: "dsh-lazyvim:editor",
    order: 2250,
    text: [
      "The Session can have a live LazyVim/Neovim editor.",
      "lazyvim_health runs :LazyHealth and returns a filtered diagnostic: core pass/fail, warning/error totals, non-OK sections and notable findings. Use it before installing or fixing language tooling; it may load all LazyVim plugins and needs a live editor.",
      "vim_read, vim_notify and vim_show are read-only. vim_read reports the current file, cursor, visual selection and LSP diagnostics; use it when the user refers to what they see or selected. vim_notify makes a floating preview without moving the active buffer or selection; use it for a non-intrusive preview. vim_show opens the real file in a new tab, moves the cursor, highlights the range and intentionally leaves visual/insert mode; use it when the person should look at the real file. If no editor is live, vim_show starts LazyVim in a new core terminal tab when the Web client is open.",
      "vim_edit changes an explicit line range in the buffer but does not save; it is undoable in Neovim. vim_exec runs an Ex command or multi-line Ex script and returns bounded output; vim_keysend sends actual keys with the current mode and mappings. vim_edit, vim_exec and vim_keysend are read/write tools; vim_exec and vim_keysend can save, quit, run a shell, open plugin UIs and drive any keyboard interaction.",
      "vim_read, vim_notify, vim_show and vim_edit may also read or edit the live config root (~/.config/dsh-lazyvim) outside the Session workspace; the starter in the repo remains the template for new profiles.",
      "These tools are scoped to this Session and its workspace; a second Session must not reach this editor."
    ].join(" ")
  }), "dsh-lazyvim: editor prompt");
}

// src/host/routes.js
var INFO_PATH2 = "/dsh-lazyvim/info";
var LAUNCH_PATH = "/dsh-lazyvim/launch";
var EDITOR_PATH = "/dsh-lazyvim/editor";
var SELECTION_PATH = "/dsh-lazyvim/selection";
var SETTINGS_PATH = "/dsh-lazyvim/settings";
var CONFIG_EXPORT_PATH = "/dsh-lazyvim/config/export";
var CONFIG_IMPORT_PATH = "/dsh-lazyvim/config/import";
var DOTFILES_BACKUP_PATH = "/dsh-lazyvim/dotfiles/backup";
var DOTFILES_RESTORE_PATH = "/dsh-lazyvim/dotfiles/restore";
var FONT_PATH = "/dsh-lazyvim/fonts/JetBrainsMonoNerdFont-Regular.ttf";
var FONT_FILE = "assets/fonts/JetBrainsMonoNerdFont-Regular.ttf";
function sendJson2(res, status, body) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(JSON.stringify(body));
}
async function readRawBody(req, limit = 32 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error("request body is too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
async function readJsonBody(req, limit = 8192) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error("request body is too large");
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString("utf8");
  if (text.length === 0) return {};
  return JSON.parse(text);
}
function validSessionId2(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 256 && !/[\0\r\n]/u.test(value);
}
function createRoutes(options) {
  const env = options.env ?? process.env;
  const paths = options.paths ?? editorPaths(env, options.home);
  const packageRoot = options.packageRoot;
  const resolve3 = options.resolve ?? ((args) => resolveNvim({ packageRoot, env, ...args }));
  const seed = options.seed ?? seedProfile;
  const live = options.live ?? isSocketLive;
  const read = options.readEditor ?? readEditor;
  const workspaceFor = options.workspaceFor;
  const starter = options.starter ?? createStarter({ packageRoot, env, paths, resolve: resolve3, seed, live });
  async function info() {
    const report = readiness({ packageRoot, env, nvim: resolve3() });
    return {
      v: 1,
      plugin: "dsh-lazyvim",
      platform: process.platform,
      arch: process.arch,
      configDir: paths.configDir,
      dataDir: paths.dataDir,
      minNvim: "0.11.2",
      ...report,
      installHint: report.installHint ?? installHint2()
    };
  }
  async function launch(sessionId, options2 = {}) {
    return await starter.launch(sessionId, options2);
  }
  async function editorStatus(sessionId) {
    if (!validSessionId2(sessionId)) return { status: 400, body: { error: "invalid-session" } };
    return {
      status: 200,
      body: { state: await live(sessionSocketPath(sessionId, paths)) ? "live" : "idle" }
    };
  }
  async function selection(sessionId) {
    if (!validSessionId2(sessionId)) return { status: 400, body: { error: "invalid-session" } };
    let workspace;
    try {
      workspace = typeof workspaceFor === "function" ? await workspaceFor(sessionId) : void 0;
    } catch {
      workspace = void 0;
    }
    if (typeof workspace !== "string" || workspace.length === 0) {
      return { status: 409, body: { error: "editor-unavailable" } };
    }
    const socket = sessionSocketPath(sessionId, paths);
    try {
      const editor = await read({ socket, workspace, trustedRoots: [paths.configDir] });
      const found = editor.selection;
      if (found === null || typeof found !== "object" || typeof found.text !== "string" || found.text.trim() === "") {
        return { status: 409, body: { error: "no-selection" } };
      }
      return {
        status: 200,
        body: {
          state: "selection",
          path: editor.path,
          relative_path: editor.relative_path,
          mode: found.mode,
          start_line: found.start_line,
          end_line: found.end_line,
          text: found.text,
          truncated: found.truncated === true
        }
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message === NO_EDITOR) return { status: 409, body: { error: "editor-unavailable" } };
      if (message === "the active buffer has no file path" || message.startsWith("the active buffer is a directory")) {
        return { status: 409, body: { error: "no-file" } };
      }
      return { status: 500, body: { error: "selection-unavailable" } };
    }
  }
  function handler(scope) {
    return async (req, res, peer) => {
      let connection;
      try {
        connection = typeof scope.get === "function" ? scope.get("connection") : void 0;
      } catch {
        connection = void 0;
      }
      const rejection = getRequestRejection2(req, { peer, connection });
      if (rejection !== void 0) {
        sendJson2(res, rejection, { error: "unauthorized" });
        return;
      }
      if (req.method === "GET" && req.url?.split("?")[0] === INFO_PATH2) {
        try {
          sendJson2(res, 200, await info());
        } catch {
          sendJson2(res, 500, { error: "status-unavailable" });
        }
        return;
      }
      if (req.method === "POST" && req.url?.split("?")[0] === LAUNCH_PATH) {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          sendJson2(res, 400, { error: "invalid-json" });
          return;
        }
        try {
          const result = body.terminalId !== void 0 ? starter.pending(body.sessionId, body.terminalId) : await starter.launch(body.sessionId);
          sendJson2(res, result.status, result.body);
        } catch (error) {
          sendJson2(res, 500, { error: "launch-failed", message: error instanceof Error ? error.message : "unknown" });
        }
        return;
      }
      if (req.method === "POST" && req.url?.split("?")[0] === EDITOR_PATH) {
        let body;
        try {
          body = await readJsonBody(req, 2048);
        } catch {
          sendJson2(res, 400, { error: "invalid-json" });
          return;
        }
        try {
          const result = await editorStatus(body.sessionId);
          sendJson2(res, result.status, result.body);
        } catch {
          sendJson2(res, 500, { error: "editor-status-unavailable" });
        }
        return;
      }
      if (req.method === "GET" && req.url?.split("?")[0] === SETTINGS_PATH) {
        try {
          sendJson2(res, 200, await readSettings(paths));
        } catch {
          sendJson2(res, 500, { error: "settings-unavailable" });
        }
        return;
      }
      if (req.method === "POST" && req.url?.split("?")[0] === SETTINGS_PATH) {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          sendJson2(res, 400, { error: "invalid-json" });
          return;
        }
        try {
          sendJson2(res, 200, await writeSettings(paths, body));
        } catch (error) {
          sendJson2(res, 400, { error: "invalid-settings", message: error instanceof Error ? error.message : "invalid" });
        }
        return;
      }
      if (req.method === "GET" && req.url?.split("?")[0] === CONFIG_EXPORT_PATH) {
        let archive;
        try {
          archive = await exportConfig(paths);
        } catch {
          sendJson2(res, 500, { error: "export-failed" });
          return;
        }
        res.writeHead(200, {
          "content-type": "application/gzip",
          "content-disposition": `attachment; filename="${archive.filename}"`,
          "cache-control": "no-store",
          "x-content-type-options": "nosniff"
        });
        const cleanup = () => {
          void rm2(archive.directory, { recursive: true, force: true });
        };
        res.on("close", cleanup);
        createReadStream(archive.file).on("error", () => res.destroy()).pipe(res);
        return;
      }
      if (req.method === "POST" && req.url?.split("?")[0] === CONFIG_IMPORT_PATH) {
        let body;
        try {
          body = await readRawBody(req);
        } catch {
          sendJson2(res, 413, { error: "import-too-large" });
          return;
        }
        try {
          const result = await importConfig(paths, body);
          sendJson2(res, 200, result);
        } catch (error) {
          sendJson2(res, 400, { error: "import-failed", message: error instanceof Error ? error.message : "invalid archive" });
        }
        return;
      }
      if (req.method === "POST" && (req.url?.split("?")[0] === DOTFILES_BACKUP_PATH || req.url?.split("?")[0] === DOTFILES_RESTORE_PATH)) {
        const backup = req.url.split("?")[0] === DOTFILES_BACKUP_PATH;
        try {
          const result = backup ? await backupDotfiles(paths, env) : await restoreDotfiles(paths, env);
          sendJson2(res, 200, result);
        } catch (error) {
          sendJson2(res, 400, { error: "dotfiles-failed", message: error instanceof Error ? error.message : "git failed" });
        }
        return;
      }
      if (req.method === "POST" && req.url?.split("?")[0] === SELECTION_PATH) {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          sendJson2(res, 400, { error: "invalid-json" });
          return;
        }
        try {
          const result = await selection(body.sessionId);
          sendJson2(res, result.status, result.body);
        } catch {
          sendJson2(res, 500, { error: "selection-unavailable" });
        }
        return;
      }
      res.setHeader("allow", "GET, POST");
      sendJson2(res, req.method === "OPTIONS" ? 204 : 405, req.method === "OPTIONS" ? {} : { error: "method-not-allowed" });
    };
  }
  function fontHandler(req, res) {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.setHeader("allow", "GET, HEAD");
      sendJson2(res, 405, { error: "method-not-allowed" });
      return;
    }
    const file = join7(packageRoot, FONT_FILE);
    let stat;
    try {
      stat = statSync2(file);
    } catch {
      sendJson2(res, 404, { error: "font-unavailable" });
      return;
    }
    res.writeHead(200, {
      "content-type": "font/ttf",
      "content-length": stat.size,
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff"
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    createReadStream(file).on("error", () => res.destroy()).pipe(res);
  }
  return { paths, info, launch, editorStatus, selection, handler, fontHandler };
}
function registerRoutes(scope, options) {
  const routes = createRoutes(options);
  const handler = routes.handler(scope);
  scope.effect(() => scope.webServer.register({
    kind: "exact",
    path: INFO_PATH2,
    auth: "required",
    handler
  }), "dsh-lazyvim: info route");
  scope.effect(() => scope.webServer.register({
    kind: "exact",
    path: LAUNCH_PATH,
    auth: "required",
    handler
  }), "dsh-lazyvim: launch route");
  scope.effect(() => scope.webServer.register({
    kind: "exact",
    path: EDITOR_PATH,
    auth: "required",
    handler
  }), "dsh-lazyvim: editor status route");
  scope.effect(() => scope.webServer.register({
    kind: "exact",
    path: SELECTION_PATH,
    auth: "required",
    handler
  }), "dsh-lazyvim: selection route");
  for (const [path, label] of [
    [SETTINGS_PATH, "settings"],
    [CONFIG_EXPORT_PATH, "config export"],
    [CONFIG_IMPORT_PATH, "config import"],
    [DOTFILES_BACKUP_PATH, "dotfiles backup"],
    [DOTFILES_RESTORE_PATH, "dotfiles restore"]
  ]) {
    scope.effect(() => scope.webServer.register({
      kind: "exact",
      path,
      auth: "required",
      handler
    }), `dsh-lazyvim: ${label} route`);
  }
  scope.effect(() => scope.webServer.register({
    kind: "exact",
    path: FONT_PATH,
    handler: routes.fontHandler
  }), "dsh-lazyvim: font route");
  return routes;
}

// src/host/index.js
var PACKAGE_ROOT2 = fileURLToPath2(new URL("../", import.meta.url));
function apply2(ctx) {
  const paths = editorPaths(process.env);
  const starter = createStarter({ packageRoot: PACKAGE_ROOT2, env: process.env, paths });
  apply(ctx, { packageRoot: PACKAGE_ROOT2 });
  if (typeof ctx.inject === "function") {
    ctx.inject(["webServer", "agents", "workingDirectory"], (scope) => {
      registerRoutes(scope, {
        packageRoot: PACKAGE_ROOT2,
        env: process.env,
        paths,
        starter,
        workspaceFor: (sessionId) => {
          const agent = scope.agents.get(sessionId);
          return agent === void 0 ? void 0 : scope.workingDirectory.get(agent.session);
        }
      });
    });
    ctx.inject(["tools", "systemPrompt", "workingDirectory", "terminalController", "typertGateway"], (scope) => {
      registerTools(scope, { paths, starter, packageRoot: PACKAGE_ROOT2 });
    });
  } else {
    if (ctx.webServer !== void 0) {
      registerRoutes(ctx, {
        packageRoot: PACKAGE_ROOT2,
        env: process.env,
        paths,
        starter,
        workspaceFor: (sessionId) => {
          const agent = ctx.agents?.get?.(sessionId);
          return agent === void 0 ? void 0 : ctx.workingDirectory?.get?.(agent.session);
        }
      });
    }
    if (ctx.tools !== void 0 && ctx.systemPrompt !== void 0 && ctx.workingDirectory !== void 0) {
      registerTools(ctx, { paths, starter, packageRoot: PACKAGE_ROOT2 });
    }
  }
}
export {
  PACKAGE_ROOT2 as PACKAGE_ROOT,
  apply2 as apply
};
