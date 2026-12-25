// \0rolldown/runtime.js
var ce = Object.create, k = Object.defineProperty, n = Object.getOwnPropertyDescriptor, r = Object.getOwnPropertyNames, i = Object.getPrototypeOf, a = Object.prototype.hasOwnProperty, o = (e, t, i, o) => {
	if (t && typeof t == "object" || typeof t == "function") for (let s of r(t)) !a.call(e, s) && s !== i && (o = n(t, s), k(e, s, {
		get: o && o.get && !o.configurable ? o.get : () => t[s],
		enumerable: !o || o.enumerable
	}));
	return e;
}, 
// node_modules/html5-qrcode/esm/core.js
s;
{
	let e = s ||= {};
	e[e.QR_CODE = 0] = "QR_CODE", e[e.AZTEC = 1] = "AZTEC", e[e.CODABAR = 2] = "CODABAR", e[e.CODE_39 = 3] = "CODE_39", e[e.CODE_93 = 4] = "CODE_93", e[e.CODE_128 = 5] = "CODE_128", e[e.DATA_MATRIX = 6] = "DATA_MATRIX", e[e.MAXICODE = 7] = "MAXICODE", e[e.ITF = 8] = "ITF", e[e.EAN_13 = 9] = "EAN_13", e[e.EAN_8 = 10] = "EAN_8", e[e.PDF_417 = 11] = "PDF_417", e[e.RSS_14 = 12] = "RSS_14", e[e.RSS_EXPANDED = 13] = "RSS_EXPANDED", e[e.UPC_A = 14] = "UPC_A", e[e.UPC_E = 15] = "UPC_E", e[e.UPC_EAN_EXTENSION = 16] = "UPC_EAN_EXTENSION";
}
var c = /* @__PURE__ */ new Map([
	[s.QR_CODE, "QR_CODE"],
	[s.AZTEC, "AZTEC"],
	[s.CODABAR, "CODABAR"],
	[s.CODE_39, "CODE_39"],
	[s.CODE_93, "CODE_93"],
	[s.CODE_128, "CODE_128"],
	[s.DATA_MATRIX, "DATA_MATRIX"],
	[s.MAXICODE, "MAXICODE"],
	[s.ITF, "ITF"],
	[s.EAN_13, "EAN_13"],
	[s.EAN_8, "EAN_8"],
	[s.PDF_417, "PDF_417"],
	[s.RSS_14, "RSS_14"],
	[s.RSS_EXPANDED, "RSS_EXPANDED"],
	[s.UPC_A, "UPC_A"],
	[s.UPC_E, "UPC_E"],
	[s.UPC_EAN_EXTENSION, "UPC_EAN_EXTENSION"]
]), l;
{
	let e = l ||= {};
	e[e.UNKNOWN = 0] = "UNKNOWN", e[e.URL = 1] = "URL";
}
function u(e) {
	return Object.values(s).includes(e);
}
var d;
{
	let e = d ||= {};
	e[e.SCAN_TYPE_CAMERA = 0] = "SCAN_TYPE_CAMERA", e[e.SCAN_TYPE_FILE = 1] = "SCAN_TYPE_FILE";
}
var f = function() {
	function e() {}
	return e.GITHUB_PROJECT_URL = "https://github.com/mebjas/html5-qrcode", e.SCAN_DEFAULT_FPS = 2, e.DEFAULT_DISABLE_FLIP = !1, e.DEFAULT_REMEMBER_LAST_CAMERA_USED = !0, e.DEFAULT_SUPPORTED_SCAN_TYPE = [d.SCAN_TYPE_CAMERA, d.SCAN_TYPE_FILE], e;
}(), p = function() {
	function e(e, t) {
		this.format = e, this.formatName = t;
	}
	return e.prototype.toString = function() {
		return this.formatName;
	}, e.create = function(t) {
		if (!c.has(t)) throw `${t} not in html5QrcodeSupportedFormatsTextMap`;
		return new e(t, c.get(t));
	}, e;
}(), m = function() {
	function e() {}
	return e.createFromText = function(e) {
		return {
			decodedText: e,
			result: { text: e }
		};
	}, e.createFromQrcodeResult = function(e) {
		return {
			decodedText: e.text,
			result: e
		};
	}, e;
}(), h;
{
	let e = h ||= {};
	e[e.UNKWOWN_ERROR = 0] = "UNKWOWN_ERROR", e[e.IMPLEMENTATION_ERROR = 1] = "IMPLEMENTATION_ERROR", e[e.NO_CODE_FOUND_ERROR = 2] = "NO_CODE_FOUND_ERROR";
}
var g = function() {
	function e() {}
	return e.createFrom = function(e) {
		return {
			errorMessage: e,
			type: h.UNKWOWN_ERROR
		};
	}, e;
}(), _ = function() {
	function e(e) {
		this.verbose = e;
	}
	return e.prototype.log = function(e) {
		this.verbose && console.log(e);
	}, e.prototype.warn = function(e) {
		this.verbose && console.warn(e);
	}, e.prototype.logError = function(e, t) {
		(this.verbose || t === !0) && console.error(e);
	}, e.prototype.logErrors = function(e) {
		if (e.length === 0) throw "Logger#logError called without arguments";
		this.verbose && console.error(e);
	}, e;
}();
function v(e) {
	return e == null;
}
// node_modules/html5-qrcode/esm/strings.js
var y = function() {
	function e() {}
	return e.codeParseError = function(e) {
		return `QR code parse error, error = ${e}`;
	}, e.errorGettingUserMedia = function(e) {
		return `Error getting userMedia, error = ${e}`;
	}, e.onlyDeviceSupportedError = function() {
		return "The device doesn't support navigator.mediaDevices , only supported cameraIdOrConfig in this case is deviceId parameter (string).";
	}, e.cameraStreamingNotSupported = function() {
		return "Camera streaming not supported by the browser.";
	}, e.unableToQuerySupportedDevices = function() {
		return "Unable to query supported devices, unknown error.";
	}, e.insecureContextCameraQueryError = function() {
		return "Camera access is only supported in secure context like https or localhost.";
	}, e.scannerPaused = function() {
		return "Scanner paused";
	}, e;
}(), b = function() {
	function e() {}
	return e.scanningStatus = function() {
		return "Scanning";
	}, e.idleStatus = function() {
		return "Idle";
	}, e.errorStatus = function() {
		return "Error";
	}, e.permissionStatus = function() {
		return "Permission";
	}, e.noCameraFoundErrorStatus = function() {
		return "No Cameras";
	}, e.lastMatch = function(e) {
		return `Last Match: ${e}`;
	}, e.codeScannerTitle = function() {
		return "Code Scanner";
	}, e.cameraPermissionTitle = function() {
		return "Request Camera Permissions";
	}, e.cameraPermissionRequesting = function() {
		return "Requesting camera permissions...";
	}, e.noCameraFound = function() {
		return "No camera found";
	}, e.scanButtonStopScanningText = function() {
		return "Stop Scanning";
	}, e.scanButtonStartScanningText = function() {
		return "Start Scanning";
	}, e.torchOnButton = function() {
		return "Switch On Torch";
	}, e.torchOffButton = function() {
		return "Switch Off Torch";
	}, e.torchOnFailedMessage = function() {
		return "Failed to turn on torch";
	}, e.torchOffFailedMessage = function() {
		return "Failed to turn off torch";
	}, e.scanButtonScanningStarting = function() {
		return "Launching Camera...";
	}, e.textIfCameraScanSelected = function() {
		return "Scan an Image File";
	}, e.textIfFileScanSelected = function() {
		return "Scan using camera directly";
	}, e.selectCamera = function() {
		return "Select Camera";
	}, e.fileSelectionChooseImage = function() {
		return "Choose Image";
	}, e.fileSelectionChooseAnother = function() {
		return "Choose Another";
	}, e.fileSelectionNoImageSelected = function() {
		return "No image choosen";
	}, e.anonymousCameraPrefix = function() {
		return "Anonymous Camera";
	}, e.dragAndDropMessage = function() {
		return "Or drop an image to scan";
	}, e.dragAndDropMessageOnlyImages = function() {
		return "Or drop an image to scan (other files not supported)";
	}, e.zoom = function() {
		return "zoom";
	}, e.loadingImage = function() {
		return "Loading image...";
	}, e.cameraScanAltText = function() {
		return "Camera based scan";
	}, e.fileScanAltText = function() {
		return "Fule based scan";
	}, e;
}(), ee = function() {
	function e() {}
	return e.poweredBy = function() {
		return "Powered by ";
	}, e.reportIssues = function() {
		return "Report issues";
	}, e;
}(), 
// node_modules/html5-qrcode/esm/utils.js
te = function() {
	function e() {}
	return e.isMediaStreamConstraintsValid = function(e, t) {
		if (typeof e != "object") {
			var n = typeof e;
			return t.logError(`videoConstraints should be of type object, the object passed is of type ${n}.`, !0), !1;
		}
		for (var r = /* @__PURE__ */ new Set([
			"autoGainControl",
			"channelCount",
			"echoCancellation",
			"latency",
			"noiseSuppression",
			"sampleRate",
			"sampleSize",
			"volume"
		]), i = Object.keys(e), a = 0, o = i; a < o.length; a++) {
			var s = o[a];
			if (r.has(s)) return t.logError(`${s} is not supported videoConstaints.`, !0), !1;
		}
		return !0;
	}, e;
}(), 
// node_modules/html5-qrcode/esm/zxing-html5-qrcode-decoder.js
x = /* @__PURE__ */ ((e, t, n) => (n = e == null ? {} : ce(i(e)), o(!e || !e.__esModule || !a.call(e, "default") ? k(n, "default", {
	value: e,
	enumerable: !0
}) : n, e)))((/* @__PURE__ */ ((e, t) => () => (t || (e((t = { exports: {} }).exports, t, t.exports), e = null), t.exports))(((e, t, n) => {
	var r;
	(function(n, i) {
		typeof e == "object" && t !== void 0 ? i(e) : typeof r == "function" && r.amd ? r(["exports"], i) : (n = typeof globalThis < "u" ? globalThis : n || self, i(n.ZXing = {}));
	})(n, (function(e) {
		function t(e) {
			return e == null;
		}
		var n = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(e, t) {
			e.__proto__ = t;
		} || function(e, t) {
			for (var n in t) t.hasOwnProperty(n) && (e[n] = t[n]);
		}, r = (function(e) {
			(function(e, t) {
				function r() {
					this.constructor = e;
				}
				n(e, t), e.prototype = t === null ? Object.create(t) : (r.prototype = t.prototype, new r());
			})(t, e);
			function t(t) {
				var n = this.constructor, r = e.call(this, t) || this;
				return Object.defineProperty(r, "name", {
					value: n.name,
					enumerable: !1
				}), function(e, t) {
					var n = Object.setPrototypeOf;
					n ? n(e, t) : e.__proto__ = t;
				}(r, n.prototype), function(e, t) {
					t === void 0 && (t = e.constructor);
					var n = Error.captureStackTrace;
					n && n(e, t);
				}(r), r;
			}
			return t;
		})(Error);
		class i extends r {
			constructor(e = void 0) {
				super(e), this.message = e;
			}
			getKind() {
				return this.constructor.kind;
			}
		}
		i.kind = "Exception";
		class a extends i {}
		a.kind = "ArgumentException";
		class o extends i {}
		o.kind = "IllegalArgumentException";
		class s {
			constructor(e) {
				if (this.binarizer = e, e === null) throw new o("Binarizer must be non-null.");
			}
			getWidth() {
				return this.binarizer.getWidth();
			}
			getHeight() {
				return this.binarizer.getHeight();
			}
			getBlackRow(e, t) {
				return this.binarizer.getBlackRow(e, t);
			}
			getBlackMatrix() {
				return (this.matrix === null || this.matrix === void 0) && (this.matrix = this.binarizer.getBlackMatrix()), this.matrix;
			}
			isCropSupported() {
				return this.binarizer.getLuminanceSource().isCropSupported();
			}
			crop(e, t, n, r) {
				let i = this.binarizer.getLuminanceSource().crop(e, t, n, r);
				return new s(this.binarizer.createBinarizer(i));
			}
			isRotateSupported() {
				return this.binarizer.getLuminanceSource().isRotateSupported();
			}
			rotateCounterClockwise() {
				let e = this.binarizer.getLuminanceSource().rotateCounterClockwise();
				return new s(this.binarizer.createBinarizer(e));
			}
			rotateCounterClockwise45() {
				let e = this.binarizer.getLuminanceSource().rotateCounterClockwise45();
				return new s(this.binarizer.createBinarizer(e));
			}
			toString() {
				try {
					return this.getBlackMatrix().toString();
				} catch {
					return "";
				}
			}
		}
		class c extends i {
			static getChecksumInstance() {
				return new c();
			}
		}
		c.kind = "ChecksumException";
		class l {
			constructor(e) {
				this.source = e;
			}
			getLuminanceSource() {
				return this.source;
			}
			getWidth() {
				return this.source.getWidth();
			}
			getHeight() {
				return this.source.getHeight();
			}
		}
		class u {
			static arraycopy(e, t, n, r, i) {
				for (; i--;) n[r++] = e[t++];
			}
			static currentTimeMillis() {
				return Date.now();
			}
		}
		class d extends i {}
		d.kind = "IndexOutOfBoundsException";
		class f extends d {
			constructor(e = void 0, t = void 0) {
				super(t), this.index = e, this.message = t;
			}
		}
		f.kind = "ArrayIndexOutOfBoundsException";
		class p {
			static fill(e, t) {
				for (let n = 0, r = e.length; n < r; n++) e[n] = t;
			}
			static fillWithin(e, t, n, r) {
				p.rangeCheck(e.length, t, n);
				for (let i = t; i < n; i++) e[i] = r;
			}
			static rangeCheck(e, t, n) {
				if (t > n) throw new o("fromIndex(" + t + ") > toIndex(" + n + ")");
				if (t < 0) throw new f(t);
				if (n > e) throw new f(n);
			}
			static asList(...e) {
				return e;
			}
			static create(e, t, n) {
				return Array.from({ length: e }).map((e) => Array.from({ length: t }).fill(n));
			}
			static createInt32Array(e, t, n) {
				return Array.from({ length: e }).map((e) => Int32Array.from({ length: t }).fill(n));
			}
			static equals(e, t) {
				if (!e || !t || !e.length || !t.length || e.length !== t.length) return !1;
				for (let n = 0, r = e.length; n < r; n++) if (e[n] !== t[n]) return !1;
				return !0;
			}
			static hashCode(e) {
				if (e === null) return 0;
				let t = 1;
				for (let n of e) t = 31 * t + n;
				return t;
			}
			static fillUint8Array(e, t) {
				for (let n = 0; n !== e.length; n++) e[n] = t;
			}
			static copyOf(e, t) {
				return e.slice(0, t);
			}
			static copyOfUint8Array(e, t) {
				if (e.length <= t) {
					let n = new Uint8Array(t);
					return n.set(e), n;
				}
				return e.slice(0, t);
			}
			static copyOfRange(e, t, n) {
				let r = n - t, i = new Int32Array(r);
				return u.arraycopy(e, t, i, 0, r), i;
			}
			static binarySearch(e, t, n) {
				n === void 0 && (n = p.numberComparator);
				let r = 0, i = e.length - 1;
				for (; r <= i;) {
					let a = i + r >> 1, o = n(t, e[a]);
					if (o > 0) r = a + 1;
					else if (o < 0) i = a - 1;
					else return a;
				}
				return -r - 1;
			}
			static numberComparator(e, t) {
				return e - t;
			}
		}
		class m {
			static numberOfTrailingZeros(e) {
				let t;
				if (e === 0) return 32;
				let n = 31;
				return (t = e << 16) != 0 && (n -= 16, e = t), (t = e << 8) != 0 && (n -= 8, e = t), (t = e << 4) != 0 && (n -= 4, e = t), (t = e << 2) != 0 && (n -= 2, e = t), n - (e << 1 >>> 31);
			}
			static numberOfLeadingZeros(e) {
				if (e === 0) return 32;
				let t = 1;
				return e >>> 16 || (t += 16, e <<= 16), e >>> 24 || (t += 8, e <<= 8), e >>> 28 || (t += 4, e <<= 4), e >>> 30 || (t += 2, e <<= 2), t -= e >>> 31;
			}
			static toHexString(e) {
				return e.toString(16);
			}
			static toBinaryString(e) {
				return String(parseInt(String(e), 2));
			}
			static bitCount(e) {
				return e -= e >>> 1 & 0x55555555, e = (e & 858993459) + (e >>> 2 & 858993459), e = e + (e >>> 4) & 0xf0f0f0f, e += e >>> 8, (e += e >>> 16) & 63;
			}
			static truncDivision(e, t) {
				return Math.trunc(e / t);
			}
			static parseInt(e, t = void 0) {
				return parseInt(e, t);
			}
		}
		m.MIN_VALUE_32_BITS = -0x80000000, m.MAX_VALUE = 2 ** 53 - 1;
		class h {
			constructor(e, t) {
				e === void 0 ? (this.size = 0, this.bits = /* @__PURE__ */ new Int32Array(1)) : (this.size = e, this.bits = t ?? h.makeArray(e));
			}
			getSize() {
				return this.size;
			}
			getSizeInBytes() {
				return Math.floor((this.size + 7) / 8);
			}
			ensureCapacity(e) {
				if (e > this.bits.length * 32) {
					let t = h.makeArray(e);
					u.arraycopy(this.bits, 0, t, 0, this.bits.length), this.bits = t;
				}
			}
			get(e) {
				return !!(this.bits[Math.floor(e / 32)] & 1 << (e & 31));
			}
			set(e) {
				this.bits[Math.floor(e / 32)] |= 1 << (e & 31);
			}
			flip(e) {
				this.bits[Math.floor(e / 32)] ^= 1 << (e & 31);
			}
			getNextSet(e) {
				let t = this.size;
				if (e >= t) return t;
				let n = this.bits, r = Math.floor(e / 32), i = n[r];
				i &= ~((1 << (e & 31)) - 1);
				let a = n.length;
				for (; i === 0;) {
					if (++r === a) return t;
					i = n[r];
				}
				let o = r * 32 + m.numberOfTrailingZeros(i);
				return o > t ? t : o;
			}
			getNextUnset(e) {
				let t = this.size;
				if (e >= t) return t;
				let n = this.bits, r = Math.floor(e / 32), i = ~n[r];
				i &= ~((1 << (e & 31)) - 1);
				let a = n.length;
				for (; i === 0;) {
					if (++r === a) return t;
					i = ~n[r];
				}
				let o = r * 32 + m.numberOfTrailingZeros(i);
				return o > t ? t : o;
			}
			setBulk(e, t) {
				this.bits[Math.floor(e / 32)] = t;
			}
			setRange(e, t) {
				if (t < e || e < 0 || t > this.size) throw new o();
				if (t === e) return;
				t--;
				let n = Math.floor(e / 32), r = Math.floor(t / 32), i = this.bits;
				for (let a = n; a <= r; a++) {
					let o = a > n ? 0 : e & 31, s = (2 << (a < r ? 31 : t & 31)) - (1 << o);
					i[a] |= s;
				}
			}
			clear() {
				let e = this.bits.length, t = this.bits;
				for (let n = 0; n < e; n++) t[n] = 0;
			}
			isRange(e, t, n) {
				if (t < e || e < 0 || t > this.size) throw new o();
				if (t === e) return !0;
				t--;
				let r = Math.floor(e / 32), i = Math.floor(t / 32), a = this.bits;
				for (let o = r; o <= i; o++) {
					let s = o > r ? 0 : e & 31, c = (2 << (o < i ? 31 : t & 31)) - (1 << s) | 0;
					if ((a[o] & c) !== (n ? c : 0)) return !1;
				}
				return !0;
			}
			appendBit(e) {
				this.ensureCapacity(this.size + 1), e && (this.bits[Math.floor(this.size / 32)] |= 1 << (this.size & 31)), this.size++;
			}
			appendBits(e, t) {
				if (t < 0 || t > 32) throw new o("Num bits must be between 0 and 32");
				this.ensureCapacity(this.size + t);
				for (let n = t; n > 0; n--) this.appendBit((e >> n - 1 & 1) == 1);
			}
			appendBitArray(e) {
				let t = e.size;
				this.ensureCapacity(this.size + t);
				for (let n = 0; n < t; n++) this.appendBit(e.get(n));
			}
			xor(e) {
				if (this.size !== e.size) throw new o("Sizes don't match");
				let t = this.bits;
				for (let n = 0, r = t.length; n < r; n++) t[n] ^= e.bits[n];
			}
			toBytes(e, t, n, r) {
				for (let i = 0; i < r; i++) {
					let r = 0;
					for (let t = 0; t < 8; t++) this.get(e) && (r |= 1 << 7 - t), e++;
					t[n + i] = r;
				}
			}
			getBitArray() {
				return this.bits;
			}
			reverse() {
				let e = new Int32Array(this.bits.length), t = Math.floor((this.size - 1) / 32), n = t + 1, r = this.bits;
				for (let i = 0; i < n; i++) {
					let n = r[i];
					n = n >> 1 & 0x55555555 | (n & 0x55555555) << 1, n = n >> 2 & 858993459 | (n & 858993459) << 2, n = n >> 4 & 0xf0f0f0f | (n & 0xf0f0f0f) << 4, n = n >> 8 & 0xff00ff | (n & 0xff00ff) << 8, n = n >> 16 & 65535 | (n & 65535) << 16, e[t - i] = n;
				}
				if (this.size !== n * 32) {
					let t = n * 32 - this.size, r = e[0] >>> t;
					for (let i = 1; i < n; i++) {
						let n = e[i];
						r |= n << 32 - t, e[i - 1] = r, r = n >>> t;
					}
					e[n - 1] = r;
				}
				this.bits = e;
			}
			static makeArray(e) {
				return new Int32Array(Math.floor((e + 31) / 32));
			}
			equals(e) {
				return e instanceof h && this.size === e.size && p.equals(this.bits, e.bits);
			}
			hashCode() {
				return 31 * this.size + p.hashCode(this.bits);
			}
			toString() {
				let e = "";
				for (let t = 0, n = this.size; t < n; t++) t & 7 || (e += " "), e += this.get(t) ? "X" : ".";
				return e;
			}
			clone() {
				return new h(this.size, this.bits.slice());
			}
		}
		var g;
		{
			let e = g ||= {};
			e[e.OTHER = 0] = "OTHER", e[e.PURE_BARCODE = 1] = "PURE_BARCODE", e[e.POSSIBLE_FORMATS = 2] = "POSSIBLE_FORMATS", e[e.TRY_HARDER = 3] = "TRY_HARDER", e[e.CHARACTER_SET = 4] = "CHARACTER_SET", e[e.ALLOWED_LENGTHS = 5] = "ALLOWED_LENGTHS", e[e.ASSUME_CODE_39_CHECK_DIGIT = 6] = "ASSUME_CODE_39_CHECK_DIGIT", e[e.ASSUME_GS1 = 7] = "ASSUME_GS1", e[e.RETURN_CODABAR_START_END = 8] = "RETURN_CODABAR_START_END", e[e.NEED_RESULT_POINT_CALLBACK = 9] = "NEED_RESULT_POINT_CALLBACK", e[e.ALLOWED_EAN_EXTENSIONS = 10] = "ALLOWED_EAN_EXTENSIONS";
		}
		var _ = g;
		class v extends i {
			static getFormatInstance() {
				return new v();
			}
		}
		v.kind = "FormatException";
		var y;
		{
			let e = y ||= {};
			e[e.Cp437 = 0] = "Cp437", e[e.ISO8859_1 = 1] = "ISO8859_1", e[e.ISO8859_2 = 2] = "ISO8859_2", e[e.ISO8859_3 = 3] = "ISO8859_3", e[e.ISO8859_4 = 4] = "ISO8859_4", e[e.ISO8859_5 = 5] = "ISO8859_5", e[e.ISO8859_6 = 6] = "ISO8859_6", e[e.ISO8859_7 = 7] = "ISO8859_7", e[e.ISO8859_8 = 8] = "ISO8859_8", e[e.ISO8859_9 = 9] = "ISO8859_9", e[e.ISO8859_10 = 10] = "ISO8859_10", e[e.ISO8859_11 = 11] = "ISO8859_11", e[e.ISO8859_13 = 12] = "ISO8859_13", e[e.ISO8859_14 = 13] = "ISO8859_14", e[e.ISO8859_15 = 14] = "ISO8859_15", e[e.ISO8859_16 = 15] = "ISO8859_16", e[e.SJIS = 16] = "SJIS", e[e.Cp1250 = 17] = "Cp1250", e[e.Cp1251 = 18] = "Cp1251", e[e.Cp1252 = 19] = "Cp1252", e[e.Cp1256 = 20] = "Cp1256", e[e.UnicodeBigUnmarked = 21] = "UnicodeBigUnmarked", e[e.UTF8 = 22] = "UTF8", e[e.ASCII = 23] = "ASCII", e[e.Big5 = 24] = "Big5", e[e.GB18030 = 25] = "GB18030", e[e.EUC_KR = 26] = "EUC_KR";
		}
		class b {
			constructor(e, t, n, ...r) {
				this.valueIdentifier = e, this.name = n, this.values = typeof t == "number" ? Int32Array.from([t]) : t, this.otherEncodingNames = r, b.VALUE_IDENTIFIER_TO_ECI.set(e, this), b.NAME_TO_ECI.set(n, this);
				let i = this.values;
				for (let e = 0, t = i.length; e !== t; e++) {
					let t = i[e];
					b.VALUES_TO_ECI.set(t, this);
				}
				for (let e of r) b.NAME_TO_ECI.set(e, this);
			}
			getValueIdentifier() {
				return this.valueIdentifier;
			}
			getName() {
				return this.name;
			}
			getValue() {
				return this.values[0];
			}
			static getCharacterSetECIByValue(e) {
				if (e < 0 || e >= 900) throw new v("incorect value");
				let t = b.VALUES_TO_ECI.get(e);
				if (t === void 0) throw new v("incorect value");
				return t;
			}
			static getCharacterSetECIByName(e) {
				let t = b.NAME_TO_ECI.get(e);
				if (t === void 0) throw new v("incorect value");
				return t;
			}
			equals(e) {
				return e instanceof b && this.getName() === e.getName();
			}
		}
		b.VALUE_IDENTIFIER_TO_ECI = /* @__PURE__ */ new Map(), b.VALUES_TO_ECI = /* @__PURE__ */ new Map(), b.NAME_TO_ECI = /* @__PURE__ */ new Map(), b.Cp437 = new b(y.Cp437, Int32Array.from([0, 2]), "Cp437"), b.ISO8859_1 = new b(y.ISO8859_1, Int32Array.from([1, 3]), "ISO-8859-1", "ISO88591", "ISO8859_1"), b.ISO8859_2 = new b(y.ISO8859_2, 4, "ISO-8859-2", "ISO88592", "ISO8859_2"), b.ISO8859_3 = new b(y.ISO8859_3, 5, "ISO-8859-3", "ISO88593", "ISO8859_3"), b.ISO8859_4 = new b(y.ISO8859_4, 6, "ISO-8859-4", "ISO88594", "ISO8859_4"), b.ISO8859_5 = new b(y.ISO8859_5, 7, "ISO-8859-5", "ISO88595", "ISO8859_5"), b.ISO8859_6 = new b(y.ISO8859_6, 8, "ISO-8859-6", "ISO88596", "ISO8859_6"), b.ISO8859_7 = new b(y.ISO8859_7, 9, "ISO-8859-7", "ISO88597", "ISO8859_7"), b.ISO8859_8 = new b(y.ISO8859_8, 10, "ISO-8859-8", "ISO88598", "ISO8859_8"), b.ISO8859_9 = new b(y.ISO8859_9, 11, "ISO-8859-9", "ISO88599", "ISO8859_9"), b.ISO8859_10 = new b(y.ISO8859_10, 12, "ISO-8859-10", "ISO885910", "ISO8859_10"), b.ISO8859_11 = new b(y.ISO8859_11, 13, "ISO-8859-11", "ISO885911", "ISO8859_11"), b.ISO8859_13 = new b(y.ISO8859_13, 15, "ISO-8859-13", "ISO885913", "ISO8859_13"), b.ISO8859_14 = new b(y.ISO8859_14, 16, "ISO-8859-14", "ISO885914", "ISO8859_14"), b.ISO8859_15 = new b(y.ISO8859_15, 17, "ISO-8859-15", "ISO885915", "ISO8859_15"), b.ISO8859_16 = new b(y.ISO8859_16, 18, "ISO-8859-16", "ISO885916", "ISO8859_16"), b.SJIS = new b(y.SJIS, 20, "SJIS", "Shift_JIS"), b.Cp1250 = new b(y.Cp1250, 21, "Cp1250", "windows-1250"), b.Cp1251 = new b(y.Cp1251, 22, "Cp1251", "windows-1251"), b.Cp1252 = new b(y.Cp1252, 23, "Cp1252", "windows-1252"), b.Cp1256 = new b(y.Cp1256, 24, "Cp1256", "windows-1256"), b.UnicodeBigUnmarked = new b(y.UnicodeBigUnmarked, 25, "UnicodeBigUnmarked", "UTF-16BE", "UnicodeBig"), b.UTF8 = new b(y.UTF8, 26, "UTF8", "UTF-8"), b.ASCII = new b(y.ASCII, Int32Array.from([27, 170]), "ASCII", "US-ASCII"), b.Big5 = new b(y.Big5, 28, "Big5"), b.GB18030 = new b(y.GB18030, 29, "GB18030", "GB2312", "EUC_CN", "GBK"), b.EUC_KR = new b(y.EUC_KR, 30, "EUC_KR", "EUC-KR");
		class ee extends i {}
		ee.kind = "UnsupportedOperationException";
		class te {
			static decode(e, t) {
				let n = this.encodingName(t);
				return this.customDecoder ? this.customDecoder(e, n) : typeof TextDecoder > "u" || this.shouldDecodeOnFallback(n) ? this.decodeFallback(e, n) : new TextDecoder(n).decode(e);
			}
			static shouldDecodeOnFallback(e) {
				return !te.isBrowser() && e === "ISO-8859-1";
			}
			static encode(e, t) {
				let n = this.encodingName(t);
				return this.customEncoder ? this.customEncoder(e, n) : typeof TextEncoder > "u" ? this.encodeFallback(e) : new TextEncoder().encode(e);
			}
			static isBrowser() {
				return typeof window < "u" && {}.toString.call(window) === "[object Window]";
			}
			static encodingName(e) {
				return typeof e == "string" ? e : e.getName();
			}
			static encodingCharacterSet(e) {
				return e instanceof b ? e : b.getCharacterSetECIByName(e);
			}
			static decodeFallback(e, t) {
				let n = this.encodingCharacterSet(t);
				if (te.isDecodeFallbackSupported(n)) {
					let t = "";
					for (let n = 0, r = e.length; n < r; n++) {
						let r = e[n].toString(16);
						r.length < 2 && (r = "0" + r), t += "%" + r;
					}
					return decodeURIComponent(t);
				}
				if (n.equals(b.UnicodeBigUnmarked)) return String.fromCharCode.apply(null, new Uint16Array(e.buffer));
				throw new ee(`Encoding ${this.encodingName(t)} not supported by fallback.`);
			}
			static isDecodeFallbackSupported(e) {
				return e.equals(b.UTF8) || e.equals(b.ISO8859_1) || e.equals(b.ASCII);
			}
			static encodeFallback(e) {
				let t = btoa(unescape(encodeURIComponent(e))).split(""), n = [];
				for (let e = 0; e < t.length; e++) n.push(t[e].charCodeAt(0));
				return new Uint8Array(n);
			}
		}
		class x {
			static castAsNonUtf8Char(e, t = null) {
				let n = t ? t.getName() : this.ISO88591;
				return te.decode(new Uint8Array([e]), n);
			}
			static guessEncoding(e, t) {
				if (t != null && t.get(_.CHARACTER_SET) !== void 0) return t.get(_.CHARACTER_SET).toString();
				let n = e.length, r = !0, i = !0, a = !0, o = 0, s = 0, c = 0, l = 0, u = 0, d = 0, f = 0, p = 0, m = 0, h = 0, g = 0, v = e.length > 3 && e[0] === 239 && e[1] === 187 && e[2] === 191;
				for (let t = 0; t < n && (r || i || a); t++) {
					let n = e[t] & 255;
					a && (o > 0 ? n & 128 ? o-- : a = !1 : n & 128 && (n & 64 ? (o++, n & 32 ? (o++, n & 16 ? (o++, n & 8 ? a = !1 : l++) : c++) : s++) : a = !1)), r && (n > 127 && n < 160 ? r = !1 : n > 159 && (n < 192 || n === 215 || n === 247) && g++), i && (u > 0 ? n < 64 || n === 127 || n > 252 ? i = !1 : u-- : n === 128 || n === 160 || n > 239 ? i = !1 : n > 160 && n < 224 ? (d++, p = 0, ++f > m && (m = f)) : n > 127 ? (u++, f = 0, ++p > h && (h = p)) : p = f = 0);
				}
				return a && o > 0 && (a = !1), i && u > 0 && (i = !1), a && (v || s + c + l > 0) ? x.UTF8 : i && (x.ASSUME_SHIFT_JIS || m >= 3 || h >= 3) ? x.SHIFT_JIS : r && i ? m === 2 && d === 2 || g * 10 >= n ? x.SHIFT_JIS : x.ISO88591 : r ? x.ISO88591 : i ? x.SHIFT_JIS : a ? x.UTF8 : x.PLATFORM_DEFAULT_ENCODING;
			}
			static format(e, ...t) {
				let n = -1;
				return e.replace(/%(-)?(0?[0-9]+)?([.][0-9]+)?([#][0-9]+)?([scfpexd%])/g, function(e, r, i, a, o, s) {
					if (e === "%%") return "%";
					if (t[++n] === void 0) return;
					e = a ? parseInt(a.substr(1)) : void 0;
					let c = o ? parseInt(o.substr(1)) : void 0, l;
					switch (s) {
						case "s":
							l = t[n];
							break;
						case "c":
							l = t[n][0];
							break;
						case "f":
							l = parseFloat(t[n]).toFixed(e);
							break;
						case "p":
							l = parseFloat(t[n]).toPrecision(e);
							break;
						case "e":
							l = parseFloat(t[n]).toExponential(e);
							break;
						case "x":
							l = parseInt(t[n]).toString(c || 16);
							break;
						case "d": l = parseFloat(parseInt(t[n], c || 10).toPrecision(e)).toFixed(0);
					}
					l = typeof l == "object" ? JSON.stringify(l) : (+l).toString(c);
					let u = parseInt(i), d = i && i[0] + "" == "0" ? "0" : " ";
					for (; l.length < u;) l = r === void 0 ? d + l : l + d;
					return l;
				});
			}
			static getBytes(e, t) {
				return te.encode(e, t);
			}
			static getCharCode(e, t = 0) {
				return e.charCodeAt(t);
			}
			static getCharAt(e) {
				return String.fromCharCode(e);
			}
		}
		x.SHIFT_JIS = b.SJIS.getName(), x.GB2312 = "GB2312", x.ISO88591 = b.ISO8859_1.getName(), x.EUC_JP = "EUC_JP", x.UTF8 = b.UTF8.getName(), x.PLATFORM_DEFAULT_ENCODING = x.UTF8, x.ASSUME_SHIFT_JIS = !1;
		class S {
			constructor(e = "") {
				this.value = e;
			}
			enableDecoding(e) {
				return this.encoding = e, this;
			}
			append(e) {
				return typeof e == "string" ? this.value += e.toString() : this.encoding ? this.value += x.castAsNonUtf8Char(e, this.encoding) : this.value += String.fromCharCode(e), this;
			}
			appendChars(e, t, n) {
				for (let r = t; t < t + n; r++) this.append(e[r]);
				return this;
			}
			length() {
				return this.value.length;
			}
			charAt(e) {
				return this.value.charAt(e);
			}
			deleteCharAt(e) {
				this.value = this.value.substr(0, e) + this.value.substring(e + 1);
			}
			setCharAt(e, t) {
				this.value = this.value.substr(0, e) + t + this.value.substr(e + 1);
			}
			substring(e, t) {
				return this.value.substring(e, t);
			}
			setLengthToZero() {
				this.value = "";
			}
			toString() {
				return this.value;
			}
			insert(e, t) {
				this.value = this.value.substr(0, e) + t + this.value.substr(e + t.length);
			}
		}
		class ne {
			constructor(e, t, n, r) {
				if (this.width = e, this.height = t, this.rowSize = n, this.bits = r, t ??= e, this.height = t, e < 1 || t < 1) throw new o("Both dimensions must be greater than 0");
				n ??= Math.floor((e + 31) / 32), this.rowSize = n, r ?? (this.bits = new Int32Array(this.rowSize * this.height));
			}
			static parseFromBooleanArray(e) {
				let t = e.length, n = e[0].length, r = new ne(n, t);
				for (let i = 0; i < t; i++) {
					let t = e[i];
					for (let e = 0; e < n; e++) t[e] && r.set(e, i);
				}
				return r;
			}
			static parseFromString(e, t, n) {
				if (e === null) throw new o("stringRepresentation cannot be null");
				let r = Array(e.length), i = 0, a = 0, s = -1, c = 0, l = 0;
				for (; l < e.length;) if (e.charAt(l) === "\n" || e.charAt(l) === "\r") {
					if (i > a) {
						if (s === -1) s = i - a;
						else if (i - a !== s) throw new o("row lengths do not match");
						a = i, c++;
					}
					l++;
				} else if (e.substring(l, l + t.length) === t) l += t.length, r[i] = !0, i++;
				else if (e.substring(l, l + n.length) === n) l += n.length, r[i] = !1, i++;
				else throw new o("illegal character encountered: " + e.substring(l));
				if (i > a) {
					if (s === -1) s = i - a;
					else if (i - a !== s) throw new o("row lengths do not match");
					c++;
				}
				let u = new ne(s, c);
				for (let e = 0; e < i; e++) r[e] && u.set(Math.floor(e % s), Math.floor(e / s));
				return u;
			}
			get(e, t) {
				let n = t * this.rowSize + Math.floor(e / 32);
				return !!(this.bits[n] >>> (e & 31) & 1);
			}
			set(e, t) {
				let n = t * this.rowSize + Math.floor(e / 32);
				this.bits[n] |= 1 << (e & 31);
			}
			unset(e, t) {
				let n = t * this.rowSize + Math.floor(e / 32);
				this.bits[n] &= ~(1 << (e & 31));
			}
			flip(e, t) {
				let n = t * this.rowSize + Math.floor(e / 32);
				this.bits[n] ^= 1 << (e & 31);
			}
			xor(e) {
				if (this.width !== e.getWidth() || this.height !== e.getHeight() || this.rowSize !== e.getRowSize()) throw new o("input matrix dimensions do not match");
				let t = new h(Math.floor(this.width / 32) + 1), n = this.rowSize, r = this.bits;
				for (let i = 0, a = this.height; i < a; i++) {
					let a = i * n, o = e.getRow(i, t).getBitArray();
					for (let e = 0; e < n; e++) r[a + e] ^= o[e];
				}
			}
			clear() {
				let e = this.bits, t = e.length;
				for (let n = 0; n < t; n++) e[n] = 0;
			}
			setRegion(e, t, n, r) {
				if (t < 0 || e < 0) throw new o("Left and top must be nonnegative");
				if (r < 1 || n < 1) throw new o("Height and width must be at least 1");
				let i = e + n, a = t + r;
				if (a > this.height || i > this.width) throw new o("The region must fit inside the matrix");
				let s = this.rowSize, c = this.bits;
				for (let n = t; n < a; n++) {
					let t = n * s;
					for (let n = e; n < i; n++) c[t + Math.floor(n / 32)] |= 1 << (n & 31);
				}
			}
			getRow(e, t) {
				t == null || t.getSize() < this.width ? t = new h(this.width) : t.clear();
				let n = this.rowSize, r = this.bits, i = e * n;
				for (let e = 0; e < n; e++) t.setBulk(e * 32, r[i + e]);
				return t;
			}
			setRow(e, t) {
				u.arraycopy(t.getBitArray(), 0, this.bits, e * this.rowSize, this.rowSize);
			}
			rotate180() {
				let e = this.getWidth(), t = this.getHeight(), n = new h(e), r = new h(e);
				for (let e = 0, i = Math.floor((t + 1) / 2); e < i; e++) n = this.getRow(e, n), r = this.getRow(t - 1 - e, r), n.reverse(), r.reverse(), this.setRow(e, r), this.setRow(t - 1 - e, n);
			}
			getEnclosingRectangle() {
				let e = this.width, t = this.height, n = this.rowSize, r = this.bits, i = e, a = t, o = -1, s = -1;
				for (let e = 0; e < t; e++) for (let t = 0; t < n; t++) {
					let c = r[e * n + t];
					if (c !== 0) {
						if (e < a && (a = e), e > s && (s = e), t * 32 < i) {
							let e = 0;
							for (; !(c << 31 - e);) e++;
							t * 32 + e < i && (i = t * 32 + e);
						}
						if (t * 32 + 31 > o) {
							let e = 31;
							for (; !(c >>> e);) e--;
							t * 32 + e > o && (o = t * 32 + e);
						}
					}
				}
				return o < i || s < a ? null : Int32Array.from([
					i,
					a,
					o - i + 1,
					s - a + 1
				]);
			}
			getTopLeftOnBit() {
				let e = this.rowSize, t = this.bits, n = 0;
				for (; n < t.length && t[n] === 0;) n++;
				if (n === t.length) return null;
				let r = n / e, i = n % e * 32, a = t[n], o = 0;
				for (; !(a << 31 - o);) o++;
				return i += o, Int32Array.from([i, r]);
			}
			getBottomRightOnBit() {
				let e = this.rowSize, t = this.bits, n = t.length - 1;
				for (; n >= 0 && t[n] === 0;) n--;
				if (n < 0) return null;
				let r = Math.floor(n / e), i = Math.floor(n % e) * 32, a = t[n], o = 31;
				for (; !(a >>> o);) o--;
				return i += o, Int32Array.from([i, r]);
			}
			getWidth() {
				return this.width;
			}
			getHeight() {
				return this.height;
			}
			getRowSize() {
				return this.rowSize;
			}
			equals(e) {
				return e instanceof ne && this.width === e.width && this.height === e.height && this.rowSize === e.rowSize && p.equals(this.bits, e.bits);
			}
			hashCode() {
				let e = this.width;
				return e = 31 * e + this.width, e = 31 * e + this.height, e = 31 * e + this.rowSize, e = 31 * e + p.hashCode(this.bits);
			}
			toString(e = "X ", t = "  ", n = "\n") {
				return this.buildToString(e, t, n);
			}
			buildToString(e, t, n) {
				let r = new S();
				for (let i = 0, a = this.height; i < a; i++) {
					for (let n = 0, a = this.width; n < a; n++) r.append(this.get(n, i) ? e : t);
					r.append(n);
				}
				return r.toString();
			}
			clone() {
				return new ne(this.width, this.height, this.rowSize, this.bits.slice());
			}
		}
		class C extends i {
			static getNotFoundInstance() {
				return new C();
			}
		}
		C.kind = "NotFoundException";
		class re extends l {
			constructor(e) {
				super(e), this.luminances = re.EMPTY, this.buckets = new Int32Array(re.LUMINANCE_BUCKETS);
			}
			getBlackRow(e, t) {
				let n = this.getLuminanceSource(), r = n.getWidth();
				t == null || t.getSize() < r ? t = new h(r) : t.clear(), this.initArrays(r);
				let i = n.getRow(e, this.luminances), a = this.buckets;
				for (let e = 0; e < r; e++) a[(i[e] & 255) >> re.LUMINANCE_SHIFT]++;
				let o = re.estimateBlackPoint(a);
				if (r < 3) for (let e = 0; e < r; e++) (i[e] & 255) < o && t.set(e);
				else {
					let e = i[0] & 255, n = i[1] & 255;
					for (let a = 1; a < r - 1; a++) {
						let r = i[a + 1] & 255;
						(n * 4 - e - r) / 2 < o && t.set(a), e = n, n = r;
					}
				}
				return t;
			}
			getBlackMatrix() {
				let e = this.getLuminanceSource(), t = e.getWidth(), n = e.getHeight(), r = new ne(t, n);
				this.initArrays(t);
				let i = this.buckets;
				for (let r = 1; r < 5; r++) {
					let a = Math.floor(n * r / 5), o = e.getRow(a, this.luminances), s = Math.floor(t * 4 / 5);
					for (let e = Math.floor(t / 5); e < s; e++) {
						let t = o[e] & 255;
						i[t >> re.LUMINANCE_SHIFT]++;
					}
				}
				let a = re.estimateBlackPoint(i), o = e.getMatrix();
				for (let e = 0; e < n; e++) {
					let n = e * t;
					for (let i = 0; i < t; i++) (o[n + i] & 255) < a && r.set(i, e);
				}
				return r;
			}
			createBinarizer(e) {
				return new re(e);
			}
			initArrays(e) {
				this.luminances.length < e && (this.luminances = new Uint8ClampedArray(e));
				let t = this.buckets;
				for (let e = 0; e < re.LUMINANCE_BUCKETS; e++) t[e] = 0;
			}
			static estimateBlackPoint(e) {
				let t = e.length, n = 0, r = 0, i = 0;
				for (let a = 0; a < t; a++) e[a] > i && (r = a, i = e[a]), e[a] > n && (n = e[a]);
				let a = 0, o = 0;
				for (let n = 0; n < t; n++) {
					let t = n - r, i = e[n] * t * t;
					i > o && (a = n, o = i);
				}
				if (r > a) {
					let e = r;
					r = a, a = e;
				}
				if (a - r <= t / 16) throw new C();
				let s = a - 1, c = -1;
				for (let t = a - 1; t > r; t--) {
					let i = t - r, o = i * i * (a - t) * (n - e[t]);
					o > c && (s = t, c = o);
				}
				return s << re.LUMINANCE_SHIFT;
			}
		}
		re.LUMINANCE_BITS = 5, re.LUMINANCE_SHIFT = 8 - re.LUMINANCE_BITS, re.LUMINANCE_BUCKETS = 1 << re.LUMINANCE_BITS, re.EMPTY = Uint8ClampedArray.from([0]);
		class w extends re {
			constructor(e) {
				super(e), this.matrix = null;
			}
			getBlackMatrix() {
				if (this.matrix !== null) return this.matrix;
				let e = this.getLuminanceSource(), t = e.getWidth(), n = e.getHeight();
				if (t >= w.MINIMUM_DIMENSION && n >= w.MINIMUM_DIMENSION) {
					let r = e.getMatrix(), i = t >> w.BLOCK_SIZE_POWER;
					(t & w.BLOCK_SIZE_MASK) !== 0 && i++;
					let a = n >> w.BLOCK_SIZE_POWER;
					(n & w.BLOCK_SIZE_MASK) !== 0 && a++;
					let o = w.calculateBlackPoints(r, i, a, t, n), s = new ne(t, n);
					w.calculateThresholdForBlock(r, i, a, t, n, o, s), this.matrix = s;
				} else this.matrix = super.getBlackMatrix();
				return this.matrix;
			}
			createBinarizer(e) {
				return new w(e);
			}
			static calculateThresholdForBlock(e, t, n, r, i, a, o) {
				let s = i - w.BLOCK_SIZE, c = r - w.BLOCK_SIZE;
				for (let i = 0; i < n; i++) {
					let l = i << w.BLOCK_SIZE_POWER;
					l > s && (l = s);
					let u = w.cap(i, 2, n - 3);
					for (let n = 0; n < t; n++) {
						let i = n << w.BLOCK_SIZE_POWER;
						i > c && (i = c);
						let s = w.cap(n, 2, t - 3), d = 0;
						for (let e = -2; e <= 2; e++) {
							let t = a[u + e];
							d += t[s - 2] + t[s - 1] + t[s] + t[s + 1] + t[s + 2];
						}
						let f = d / 25;
						w.thresholdBlock(e, i, l, f, r, o);
					}
				}
			}
			static cap(e, t, n) {
				return e < t ? t : e > n ? n : e;
			}
			static thresholdBlock(e, t, n, r, i, a) {
				for (let o = 0, s = n * i + t; o < w.BLOCK_SIZE; o++, s += i) for (let i = 0; i < w.BLOCK_SIZE; i++) (e[s + i] & 255) <= r && a.set(t + i, n + o);
			}
			static calculateBlackPoints(e, t, n, r, i) {
				let a = i - w.BLOCK_SIZE, o = r - w.BLOCK_SIZE, s = Array(n);
				for (let i = 0; i < n; i++) {
					s[i] = new Int32Array(t);
					let n = i << w.BLOCK_SIZE_POWER;
					n > a && (n = a);
					for (let a = 0; a < t; a++) {
						let t = a << w.BLOCK_SIZE_POWER;
						t > o && (t = o);
						let c = 0, l = 255, u = 0;
						for (let i = 0, a = n * r + t; i < w.BLOCK_SIZE; i++, a += r) {
							for (let t = 0; t < w.BLOCK_SIZE; t++) {
								let n = e[a + t] & 255;
								c += n, n < l && (l = n), n > u && (u = n);
							}
							if (u - l > w.MIN_DYNAMIC_RANGE) for (i++, a += r; i < w.BLOCK_SIZE; i++, a += r) for (let t = 0; t < w.BLOCK_SIZE; t++) c += e[a + t] & 255;
						}
						let d = c >> w.BLOCK_SIZE_POWER * 2;
						if (u - l <= w.MIN_DYNAMIC_RANGE && (d = l / 2, i > 0 && a > 0)) {
							let e = (s[i - 1][a] + 2 * s[i][a - 1] + s[i - 1][a - 1]) / 4;
							l < e && (d = e);
						}
						s[i][a] = d;
					}
				}
				return s;
			}
		}
		w.BLOCK_SIZE_POWER = 3, w.BLOCK_SIZE = 1 << w.BLOCK_SIZE_POWER, w.BLOCK_SIZE_MASK = w.BLOCK_SIZE - 1, w.MINIMUM_DIMENSION = w.BLOCK_SIZE * 5, w.MIN_DYNAMIC_RANGE = 24;
		class ie {
			constructor(e, t) {
				this.width = e, this.height = t;
			}
			getWidth() {
				return this.width;
			}
			getHeight() {
				return this.height;
			}
			isCropSupported() {
				return !1;
			}
			crop(e, t, n, r) {
				throw new ee("This luminance source does not support cropping.");
			}
			isRotateSupported() {
				return !1;
			}
			rotateCounterClockwise() {
				throw new ee("This luminance source does not support rotation by 90 degrees.");
			}
			rotateCounterClockwise45() {
				throw new ee("This luminance source does not support rotation by 45 degrees.");
			}
			toString() {
				let e = new Uint8ClampedArray(this.width), t = new S();
				for (let n = 0; n < this.height; n++) {
					let r = this.getRow(n, e);
					for (let e = 0; e < this.width; e++) {
						let n = r[e] & 255, i;
						i = n < 64 ? "#" : n < 128 ? "+" : n < 192 ? "." : " ", t.append(i);
					}
					t.append("\n");
				}
				return t.toString();
			}
		}
		class ae extends ie {
			constructor(e) {
				super(e.getWidth(), e.getHeight()), this.delegate = e;
			}
			getRow(e, t) {
				let n = this.delegate.getRow(e, t), r = this.getWidth();
				for (let e = 0; e < r; e++) n[e] = 255 - (n[e] & 255);
				return n;
			}
			getMatrix() {
				let e = this.delegate.getMatrix(), t = this.getWidth() * this.getHeight(), n = new Uint8ClampedArray(t);
				for (let r = 0; r < t; r++) n[r] = 255 - (e[r] & 255);
				return n;
			}
			isCropSupported() {
				return this.delegate.isCropSupported();
			}
			crop(e, t, n, r) {
				return new ae(this.delegate.crop(e, t, n, r));
			}
			isRotateSupported() {
				return this.delegate.isRotateSupported();
			}
			invert() {
				return this.delegate;
			}
			rotateCounterClockwise() {
				return new ae(this.delegate.rotateCounterClockwise());
			}
			rotateCounterClockwise45() {
				return new ae(this.delegate.rotateCounterClockwise45());
			}
		}
		class oe extends ie {
			constructor(e) {
				super(e.width, e.height), this.canvas = e, this.tempCanvasElement = null, this.buffer = oe.makeBufferFromCanvasImageData(e);
			}
			static makeBufferFromCanvasImageData(e) {
				let t = e.getContext("2d").getImageData(0, 0, e.width, e.height);
				return oe.toGrayscaleBuffer(t.data, e.width, e.height);
			}
			static toGrayscaleBuffer(e, t, n) {
				let r = new Uint8ClampedArray(t * n);
				for (let t = 0, n = 0, i = e.length; t < i; t += 4, n++) {
					let i;
					if (e[t + 3] === 0) i = 255;
					else {
						let n = e[t], r = e[t + 1], a = e[t + 2];
						i = 306 * n + 601 * r + 117 * a + 512 >> 10;
					}
					r[n] = i;
				}
				return r;
			}
			getRow(e, t) {
				if (e < 0 || e >= this.getHeight()) throw new o("Requested row is outside the image: " + e);
				let n = this.getWidth(), r = e * n;
				return t === null ? t = this.buffer.slice(r, r + n) : (t.length < n && (t = new Uint8ClampedArray(n)), t.set(this.buffer.slice(r, r + n))), t;
			}
			getMatrix() {
				return this.buffer;
			}
			isCropSupported() {
				return !0;
			}
			crop(e, t, n, r) {
				return super.crop(e, t, n, r), this;
			}
			isRotateSupported() {
				return !0;
			}
			rotateCounterClockwise() {
				return this.rotate(-90), this;
			}
			rotateCounterClockwise45() {
				return this.rotate(-45), this;
			}
			getTempCanvasElement() {
				if (this.tempCanvasElement === null) {
					let e = this.canvas.ownerDocument.createElement("canvas");
					e.width = this.canvas.width, e.height = this.canvas.height, this.tempCanvasElement = e;
				}
				return this.tempCanvasElement;
			}
			rotate(e) {
				let t = this.getTempCanvasElement(), n = t.getContext("2d"), r = e * oe.DEGREE_TO_RADIANS, i = this.canvas.width, a = this.canvas.height, o = Math.ceil(Math.abs(Math.cos(r)) * i + Math.abs(Math.sin(r)) * a), s = Math.ceil(Math.abs(Math.sin(r)) * i + Math.abs(Math.cos(r)) * a);
				return t.width = o, t.height = s, n.translate(o / 2, s / 2), n.rotate(r), n.drawImage(this.canvas, i / -2, a / -2), this.buffer = oe.makeBufferFromCanvasImageData(t), this;
			}
			invert() {
				return new ae(this);
			}
		}
		oe.DEGREE_TO_RADIANS = Math.PI / 180;
		class se {
			constructor(e, t, n) {
				this.deviceId = e, this.label = t, this.kind = "videoinput", this.groupId = n || void 0;
			}
			toJSON() {
				return {
					kind: this.kind,
					groupId: this.groupId,
					deviceId: this.deviceId,
					label: this.label
				};
			}
		}
		var ce = (globalThis || global || self || window || void 0) && (globalThis || global || self || window || void 0).__awaiter || function(e, t, n, r) {
			return new (n ||= Promise)(function(i, a) {
				function o(e) {
					try {
						c(r.next(e));
					} catch (e) {
						a(e);
					}
				}
				function s(e) {
					try {
						c(r.throw(e));
					} catch (e) {
						a(e);
					}
				}
				function c(e) {
					e.done ? i(e.value) : function(e) {
						return e instanceof n ? e : new n(function(t) {
							t(e);
						});
					}(e.value).then(o, s);
				}
				c((r = r.apply(e, t || [])).next());
			});
		};
		class le {
			constructor(e, t = 500, n) {
				this.reader = e, this.timeBetweenScansMillis = t, this._hints = n, this._stopContinuousDecode = !1, this._stopAsyncDecode = !1, this._timeBetweenDecodingAttempts = 0;
			}
			get hasNavigator() {
				return typeof navigator < "u";
			}
			get isMediaDevicesSuported() {
				return this.hasNavigator && !!navigator.mediaDevices;
			}
			get canEnumerateDevices() {
				return !!(this.isMediaDevicesSuported && navigator.mediaDevices.enumerateDevices);
			}
			get timeBetweenDecodingAttempts() {
				return this._timeBetweenDecodingAttempts;
			}
			set timeBetweenDecodingAttempts(e) {
				this._timeBetweenDecodingAttempts = e < 0 ? 0 : e;
			}
			set hints(e) {
				this._hints = e || null;
			}
			get hints() {
				return this._hints;
			}
			listVideoInputDevices() {
				return ce(this, void 0, void 0, function* () {
					if (!this.hasNavigator) throw Error("Can't enumerate devices, navigator is not present.");
					if (!this.canEnumerateDevices) throw Error("Can't enumerate devices, method not supported.");
					let e = yield navigator.mediaDevices.enumerateDevices(), t = [];
					for (let n of e) {
						let e = n.kind === "video" ? "videoinput" : n.kind;
						if (e !== "videoinput") continue;
						let r = {
							deviceId: n.deviceId || n.id,
							label: n.label || `Video device ${t.length + 1}`,
							kind: e,
							groupId: n.groupId
						};
						t.push(r);
					}
					return t;
				});
			}
			getVideoInputDevices() {
				return ce(this, void 0, void 0, function* () {
					return (yield this.listVideoInputDevices()).map((e) => new se(e.deviceId, e.label));
				});
			}
			findDeviceById(e) {
				return ce(this, void 0, void 0, function* () {
					let t = yield this.listVideoInputDevices();
					return t ? t.find((t) => t.deviceId === e) : null;
				});
			}
			decodeFromInputVideoDevice(e, t) {
				return ce(this, void 0, void 0, function* () {
					return yield this.decodeOnceFromVideoDevice(e, t);
				});
			}
			decodeOnceFromVideoDevice(e, t) {
				return ce(this, void 0, void 0, function* () {
					this.reset();
					let n;
					n = e ? { deviceId: { exact: e } } : { facingMode: "environment" };
					let r = { video: n };
					return yield this.decodeOnceFromConstraints(r, t);
				});
			}
			decodeOnceFromConstraints(e, t) {
				return ce(this, void 0, void 0, function* () {
					let n = yield navigator.mediaDevices.getUserMedia(e);
					return yield this.decodeOnceFromStream(n, t);
				});
			}
			decodeOnceFromStream(e, t) {
				return ce(this, void 0, void 0, function* () {
					this.reset();
					let n = yield this.attachStreamToVideo(e, t);
					return yield this.decodeOnce(n);
				});
			}
			decodeFromInputVideoDeviceContinuously(e, t, n) {
				return ce(this, void 0, void 0, function* () {
					return yield this.decodeFromVideoDevice(e, t, n);
				});
			}
			decodeFromVideoDevice(e, t, n) {
				return ce(this, void 0, void 0, function* () {
					let r;
					r = e ? { deviceId: { exact: e } } : { facingMode: "environment" };
					let i = { video: r };
					return yield this.decodeFromConstraints(i, t, n);
				});
			}
			decodeFromConstraints(e, t, n) {
				return ce(this, void 0, void 0, function* () {
					let r = yield navigator.mediaDevices.getUserMedia(e);
					return yield this.decodeFromStream(r, t, n);
				});
			}
			decodeFromStream(e, t, n) {
				return ce(this, void 0, void 0, function* () {
					this.reset();
					let r = yield this.attachStreamToVideo(e, t);
					return yield this.decodeContinuously(r, n);
				});
			}
			stopAsyncDecode() {
				this._stopAsyncDecode = !0;
			}
			stopContinuousDecode() {
				this._stopContinuousDecode = !0;
			}
			attachStreamToVideo(e, t) {
				return ce(this, void 0, void 0, function* () {
					let n = this.prepareVideoElement(t);
					return this.addVideoSource(n, e), this.videoElement = n, this.stream = e, yield this.playVideoOnLoadAsync(n), n;
				});
			}
			playVideoOnLoadAsync(e) {
				return new Promise((t, n) => this.playVideoOnLoad(e, () => t()));
			}
			playVideoOnLoad(e, t) {
				this.videoEndedListener = () => this.stopStreams(), this.videoCanPlayListener = () => this.tryPlayVideo(e), e.addEventListener("ended", this.videoEndedListener), e.addEventListener("canplay", this.videoCanPlayListener), e.addEventListener("playing", t), this.tryPlayVideo(e);
			}
			isVideoPlaying(e) {
				return e.currentTime > 0 && !e.paused && !e.ended && e.readyState > 2;
			}
			tryPlayVideo(e) {
				return ce(this, void 0, void 0, function* () {
					if (this.isVideoPlaying(e)) console.warn("Trying to play video that is already playing.");
					else try {
						yield e.play();
					} catch {
						console.warn("It was not possible to play the video.");
					}
				});
			}
			getMediaElement(e, t) {
				let n = document.getElementById(e);
				if (!n) throw new a(`element with id '${e}' not found`);
				if (n.nodeName.toLowerCase() !== t.toLowerCase()) throw new a(`element with id '${e}' must be an ${t} element`);
				return n;
			}
			decodeFromImage(e, t) {
				if (!e && !t) throw new a("either imageElement with a src set or an url must be provided");
				return t && !e ? this.decodeFromImageUrl(t) : this.decodeFromImageElement(e);
			}
			decodeFromVideo(e, t) {
				if (!e && !t) throw new a("Either an element with a src set or an URL must be provided");
				return t && !e ? this.decodeFromVideoUrl(t) : this.decodeFromVideoElement(e);
			}
			decodeFromVideoContinuously(e, t, n) {
				if (e === void 0 && t === void 0) throw new a("Either an element with a src set or an URL must be provided");
				return t && !e ? this.decodeFromVideoUrlContinuously(t, n) : this.decodeFromVideoElementContinuously(e, n);
			}
			decodeFromImageElement(e) {
				if (!e) throw new a("An image element must be provided.");
				this.reset();
				let t = this.prepareImageElement(e);
				return this.imageElement = t, this.isImageLoaded(t) ? this.decodeOnce(t, !1, !0) : this._decodeOnLoadImage(t);
			}
			decodeFromVideoElement(e) {
				let t = this._decodeFromVideoElementSetup(e);
				return this._decodeOnLoadVideo(t);
			}
			decodeFromVideoElementContinuously(e, t) {
				let n = this._decodeFromVideoElementSetup(e);
				return this._decodeOnLoadVideoContinuously(n, t);
			}
			_decodeFromVideoElementSetup(e) {
				if (!e) throw new a("A video element must be provided.");
				this.reset();
				let t = this.prepareVideoElement(e);
				return this.videoElement = t, t;
			}
			decodeFromImageUrl(e) {
				if (!e) throw new a("An URL must be provided.");
				this.reset();
				let t = this.prepareImageElement();
				this.imageElement = t;
				let n = this._decodeOnLoadImage(t);
				return t.src = e, n;
			}
			decodeFromVideoUrl(e) {
				if (!e) throw new a("An URL must be provided.");
				this.reset();
				let t = this.prepareVideoElement(), n = this.decodeFromVideoElement(t);
				return t.src = e, n;
			}
			decodeFromVideoUrlContinuously(e, t) {
				if (!e) throw new a("An URL must be provided.");
				this.reset();
				let n = this.prepareVideoElement(), r = this.decodeFromVideoElementContinuously(n, t);
				return n.src = e, r;
			}
			_decodeOnLoadImage(e) {
				return new Promise((t, n) => {
					this.imageLoadedListener = () => this.decodeOnce(e, !1, !0).then(t, n), e.addEventListener("load", this.imageLoadedListener);
				});
			}
			_decodeOnLoadVideo(e) {
				return ce(this, void 0, void 0, function* () {
					return yield this.playVideoOnLoadAsync(e), yield this.decodeOnce(e);
				});
			}
			_decodeOnLoadVideoContinuously(e, t) {
				return ce(this, void 0, void 0, function* () {
					yield this.playVideoOnLoadAsync(e), this.decodeContinuously(e, t);
				});
			}
			isImageLoaded(e) {
				return !(!e.complete || e.naturalWidth === 0);
			}
			prepareImageElement(e) {
				let t;
				return e === void 0 && (t = document.createElement("img"), t.width = 200, t.height = 200), typeof e == "string" && (t = this.getMediaElement(e, "img")), e instanceof HTMLImageElement && (t = e), t;
			}
			prepareVideoElement(e) {
				let t;
				return !e && typeof document < "u" && (t = document.createElement("video"), t.width = 200, t.height = 200), typeof e == "string" && (t = this.getMediaElement(e, "video")), e instanceof HTMLVideoElement && (t = e), t.setAttribute("autoplay", "true"), t.setAttribute("muted", "true"), t.setAttribute("playsinline", "true"), t;
			}
			decodeOnce(e, t = !0, n = !0) {
				this._stopAsyncDecode = !1;
				let r = (i, a) => {
					if (this._stopAsyncDecode) a(new C("Video stream has ended before any code could be detected.")), this._stopAsyncDecode = void 0;
					else try {
						i(this.decode(e));
					} catch (e) {
						let o = t && e instanceof C, s = (e instanceof c || e instanceof v) && n;
						if (o || s) return setTimeout(r, this._timeBetweenDecodingAttempts, i, a);
						a(e);
					}
				};
				return new Promise((e, t) => r(e, t));
			}
			decodeContinuously(e, t) {
				this._stopContinuousDecode = !1;
				let n = () => {
					if (this._stopContinuousDecode) this._stopContinuousDecode = void 0;
					else try {
						t(this.decode(e), null), setTimeout(n, this.timeBetweenScansMillis);
					} catch (e) {
						t(null, e);
						let r = e instanceof c || e instanceof v, i = e instanceof C;
						(r || i) && setTimeout(n, this._timeBetweenDecodingAttempts);
					}
				};
				n();
			}
			decode(e) {
				let t = this.createBinaryBitmap(e);
				return this.decodeBitmap(t);
			}
			_isHTMLVideoElement(e) {
				return e.videoWidth !== 0;
			}
			drawFrameOnCanvas(e, t, n) {
				t ||= {
					sx: 0,
					sy: 0,
					sWidth: e.videoWidth,
					sHeight: e.videoHeight,
					dx: 0,
					dy: 0,
					dWidth: e.videoWidth,
					dHeight: e.videoHeight
				}, (n ||= this.captureCanvasContext).drawImage(e, t.sx, t.sy, t.sWidth, t.sHeight, t.dx, t.dy, t.dWidth, t.dHeight);
			}
			drawImageOnCanvas(e, t, n = this.captureCanvasContext) {
				t ||= {
					sx: 0,
					sy: 0,
					sWidth: e.naturalWidth,
					sHeight: e.naturalHeight,
					dx: 0,
					dy: 0,
					dWidth: e.naturalWidth,
					dHeight: e.naturalHeight
				}, (n ||= this.captureCanvasContext).drawImage(e, t.sx, t.sy, t.sWidth, t.sHeight, t.dx, t.dy, t.dWidth, t.dHeight);
			}
			createBinaryBitmap(e) {
				this.getCaptureCanvasContext(e), this._isHTMLVideoElement(e) ? this.drawFrameOnCanvas(e) : this.drawImageOnCanvas(e);
				let t = this.getCaptureCanvas(e), n = new oe(t), r = new w(n);
				return new s(r);
			}
			getCaptureCanvasContext(e) {
				if (!this.captureCanvasContext) {
					let t = this.getCaptureCanvas(e).getContext("2d");
					this.captureCanvasContext = t;
				}
				return this.captureCanvasContext;
			}
			getCaptureCanvas(e) {
				if (!this.captureCanvas) {
					let t = this.createCaptureCanvas(e);
					this.captureCanvas = t;
				}
				return this.captureCanvas;
			}
			decodeBitmap(e) {
				return this.reader.decode(e, this._hints);
			}
			createCaptureCanvas(e) {
				if (typeof document > "u") return this._destroyCaptureCanvas(), null;
				let t = document.createElement("canvas"), n, r;
				return e !== void 0 && (e instanceof HTMLVideoElement ? (n = e.videoWidth, r = e.videoHeight) : e instanceof HTMLImageElement && (n = e.naturalWidth || e.width, r = e.naturalHeight || e.height)), t.style.width = n + "px", t.style.height = r + "px", t.width = n, t.height = r, t;
			}
			stopStreams() {
				this.stream &&= (this.stream.getVideoTracks().forEach((e) => e.stop()), void 0), this._stopAsyncDecode === !1 && this.stopAsyncDecode(), this._stopContinuousDecode === !1 && this.stopContinuousDecode();
			}
			reset() {
				this.stopStreams(), this._destroyVideoElement(), this._destroyImageElement(), this._destroyCaptureCanvas();
			}
			_destroyVideoElement() {
				this.videoElement &&= (this.videoEndedListener !== void 0 && this.videoElement.removeEventListener("ended", this.videoEndedListener), this.videoPlayingEventListener !== void 0 && this.videoElement.removeEventListener("playing", this.videoPlayingEventListener), this.videoCanPlayListener !== void 0 && this.videoElement.removeEventListener("loadedmetadata", this.videoCanPlayListener), this.cleanVideoSource(this.videoElement), void 0);
			}
			_destroyImageElement() {
				this.imageElement &&= (this.imageLoadedListener !== void 0 && this.imageElement.removeEventListener("load", this.imageLoadedListener), this.imageElement.src = void 0, this.imageElement.removeAttribute("src"), void 0);
			}
			_destroyCaptureCanvas() {
				this.captureCanvasContext = void 0, this.captureCanvas = void 0;
			}
			addVideoSource(e, t) {
				try {
					e.srcObject = t;
				} catch {
					e.src = URL.createObjectURL(t);
				}
			}
			cleanVideoSource(e) {
				try {
					e.srcObject = null;
				} catch {
					e.src = "";
				}
				this.videoElement.removeAttribute("src");
			}
		}
		class ue {
			constructor(e, t, n = t == null ? 0 : 8 * t.length, r, i, a = u.currentTimeMillis()) {
				this.text = e, this.rawBytes = t, this.numBits = n, this.resultPoints = r, this.format = i, this.timestamp = a, this.text = e, this.rawBytes = t, this.numBits = n ?? (t == null ? 0 : 8 * t.length), this.resultPoints = r, this.format = i, this.resultMetadata = null, this.timestamp = a ?? u.currentTimeMillis();
			}
			getText() {
				return this.text;
			}
			getRawBytes() {
				return this.rawBytes;
			}
			getNumBits() {
				return this.numBits;
			}
			getResultPoints() {
				return this.resultPoints;
			}
			getBarcodeFormat() {
				return this.format;
			}
			getResultMetadata() {
				return this.resultMetadata;
			}
			putMetadata(e, t) {
				this.resultMetadata === null && (this.resultMetadata = /* @__PURE__ */ new Map()), this.resultMetadata.set(e, t);
			}
			putAllMetadata(e) {
				e !== null && (this.resultMetadata = this.resultMetadata === null ? e : new Map(e));
			}
			addResultPoints(e) {
				let t = this.resultPoints;
				if (t === null) this.resultPoints = e;
				else if (e !== null && e.length > 0) {
					let n = Array(t.length + e.length);
					u.arraycopy(t, 0, n, 0, t.length), u.arraycopy(e, 0, n, t.length, e.length), this.resultPoints = n;
				}
			}
			getTimestamp() {
				return this.timestamp;
			}
			toString() {
				return this.text;
			}
		}
		var de;
		{
			let e = de ||= {};
			e[e.AZTEC = 0] = "AZTEC", e[e.CODABAR = 1] = "CODABAR", e[e.CODE_39 = 2] = "CODE_39", e[e.CODE_93 = 3] = "CODE_93", e[e.CODE_128 = 4] = "CODE_128", e[e.DATA_MATRIX = 5] = "DATA_MATRIX", e[e.EAN_8 = 6] = "EAN_8", e[e.EAN_13 = 7] = "EAN_13", e[e.ITF = 8] = "ITF", e[e.MAXICODE = 9] = "MAXICODE", e[e.PDF_417 = 10] = "PDF_417", e[e.QR_CODE = 11] = "QR_CODE", e[e.RSS_14 = 12] = "RSS_14", e[e.RSS_EXPANDED = 13] = "RSS_EXPANDED", e[e.UPC_A = 14] = "UPC_A", e[e.UPC_E = 15] = "UPC_E", e[e.UPC_EAN_EXTENSION = 16] = "UPC_EAN_EXTENSION";
		}
		var T = de, et;
		{
			let e = et ||= {};
			e[e.OTHER = 0] = "OTHER", e[e.ORIENTATION = 1] = "ORIENTATION", e[e.BYTE_SEGMENTS = 2] = "BYTE_SEGMENTS", e[e.ERROR_CORRECTION_LEVEL = 3] = "ERROR_CORRECTION_LEVEL", e[e.ISSUE_NUMBER = 4] = "ISSUE_NUMBER", e[e.SUGGESTED_PRICE = 5] = "SUGGESTED_PRICE", e[e.POSSIBLE_COUNTRY = 6] = "POSSIBLE_COUNTRY", e[e.UPC_EAN_EXTENSION = 7] = "UPC_EAN_EXTENSION", e[e.PDF417_EXTRA_METADATA = 8] = "PDF417_EXTRA_METADATA", e[e.STRUCTURED_APPEND_SEQUENCE = 9] = "STRUCTURED_APPEND_SEQUENCE", e[e.STRUCTURED_APPEND_PARITY = 10] = "STRUCTURED_APPEND_PARITY";
		}
		var tt = et;
		class nt {
			constructor(e, t, n, r, i = -1, a = -1) {
				this.rawBytes = e, this.text = t, this.byteSegments = n, this.ecLevel = r, this.structuredAppendSequenceNumber = i, this.structuredAppendParity = a, this.numBits = e == null ? 0 : 8 * e.length;
			}
			getRawBytes() {
				return this.rawBytes;
			}
			getNumBits() {
				return this.numBits;
			}
			setNumBits(e) {
				this.numBits = e;
			}
			getText() {
				return this.text;
			}
			getByteSegments() {
				return this.byteSegments;
			}
			getECLevel() {
				return this.ecLevel;
			}
			getErrorsCorrected() {
				return this.errorsCorrected;
			}
			setErrorsCorrected(e) {
				this.errorsCorrected = e;
			}
			getErasures() {
				return this.erasures;
			}
			setErasures(e) {
				this.erasures = e;
			}
			getOther() {
				return this.other;
			}
			setOther(e) {
				this.other = e;
			}
			hasStructuredAppend() {
				return this.structuredAppendParity >= 0 && this.structuredAppendSequenceNumber >= 0;
			}
			getStructuredAppendParity() {
				return this.structuredAppendParity;
			}
			getStructuredAppendSequenceNumber() {
				return this.structuredAppendSequenceNumber;
			}
		}
		class rt {
			exp(e) {
				return this.expTable[e];
			}
			log(e) {
				if (e === 0) throw new o();
				return this.logTable[e];
			}
			static addOrSubtract(e, t) {
				return e ^ t;
			}
		}
		class it {
			constructor(e, t) {
				if (t.length === 0) throw new o();
				this.field = e;
				let n = t.length;
				if (n > 1 && t[0] === 0) {
					let e = 1;
					for (; e < n && t[e] === 0;) e++;
					e === n ? this.coefficients = Int32Array.from([0]) : (this.coefficients = new Int32Array(n - e), u.arraycopy(t, e, this.coefficients, 0, this.coefficients.length));
				} else this.coefficients = t;
			}
			getCoefficients() {
				return this.coefficients;
			}
			getDegree() {
				return this.coefficients.length - 1;
			}
			isZero() {
				return this.coefficients[0] === 0;
			}
			getCoefficient(e) {
				return this.coefficients[this.coefficients.length - 1 - e];
			}
			evaluateAt(e) {
				if (e === 0) return this.getCoefficient(0);
				let t = this.coefficients, n;
				if (e === 1) {
					n = 0;
					for (let e = 0, r = t.length; e !== r; e++) {
						let r = t[e];
						n = rt.addOrSubtract(n, r);
					}
					return n;
				}
				n = t[0];
				let r = t.length, i = this.field;
				for (let a = 1; a < r; a++) n = rt.addOrSubtract(i.multiply(e, n), t[a]);
				return n;
			}
			addOrSubtract(e) {
				if (!this.field.equals(e.field)) throw new o("GenericGFPolys do not have same GenericGF field");
				if (this.isZero()) return e;
				if (e.isZero()) return this;
				let t = this.coefficients, n = e.coefficients;
				if (t.length > n.length) {
					let e = t;
					t = n, n = e;
				}
				let r = new Int32Array(n.length), i = n.length - t.length;
				u.arraycopy(n, 0, r, 0, i);
				for (let e = i; e < n.length; e++) r[e] = rt.addOrSubtract(t[e - i], n[e]);
				return new it(this.field, r);
			}
			multiply(e) {
				if (!this.field.equals(e.field)) throw new o("GenericGFPolys do not have same GenericGF field");
				if (this.isZero() || e.isZero()) return this.field.getZero();
				let t = this.coefficients, n = t.length, r = e.coefficients, i = r.length, a = new Int32Array(n + i - 1), s = this.field;
				for (let e = 0; e < n; e++) {
					let n = t[e];
					for (let t = 0; t < i; t++) a[e + t] = rt.addOrSubtract(a[e + t], s.multiply(n, r[t]));
				}
				return new it(s, a);
			}
			multiplyScalar(e) {
				if (e === 0) return this.field.getZero();
				if (e === 1) return this;
				let t = this.coefficients.length, n = this.field, r = new Int32Array(t), i = this.coefficients;
				for (let a = 0; a < t; a++) r[a] = n.multiply(i[a], e);
				return new it(n, r);
			}
			multiplyByMonomial(e, t) {
				if (e < 0) throw new o();
				if (t === 0) return this.field.getZero();
				let n = this.coefficients, r = n.length, i = new Int32Array(r + e), a = this.field;
				for (let e = 0; e < r; e++) i[e] = a.multiply(n[e], t);
				return new it(a, i);
			}
			divide(e) {
				if (!this.field.equals(e.field)) throw new o("GenericGFPolys do not have same GenericGF field");
				if (e.isZero()) throw new o("Divide by 0");
				let t = this.field, n = t.getZero(), r = this, i = e.getCoefficient(e.getDegree()), a = t.inverse(i);
				for (; r.getDegree() >= e.getDegree() && !r.isZero();) {
					let i = r.getDegree() - e.getDegree(), o = t.multiply(r.getCoefficient(r.getDegree()), a), s = e.multiplyByMonomial(i, o), c = t.buildMonomial(i, o);
					n = n.addOrSubtract(c), r = r.addOrSubtract(s);
				}
				return [n, r];
			}
			toString() {
				let e = "";
				for (let t = this.getDegree(); t >= 0; t--) {
					let n = this.getCoefficient(t);
					if (n !== 0) {
						if (n < 0 ? (e += " - ", n = -n) : e.length > 0 && (e += " + "), t === 0 || n !== 1) {
							let t = this.field.log(n);
							t === 0 ? e += "1" : t === 1 ? e += "a" : (e += "a^", e += t);
						}
						t !== 0 && (t === 1 ? e += "x" : (e += "x^", e += t));
					}
				}
				return e;
			}
		}
		class at extends i {}
		at.kind = "ArithmeticException";
		class E extends rt {
			constructor(e, t, n) {
				super(), this.primitive = e, this.size = t, this.generatorBase = n;
				let r = new Int32Array(t), i = 1;
				for (let n = 0; n < t; n++) r[n] = i, (i *= 2) >= t && (i ^= e, i &= t - 1);
				this.expTable = r;
				let a = new Int32Array(t);
				for (let e = 0; e < t - 1; e++) a[r[e]] = e;
				this.logTable = a, this.zero = new it(this, Int32Array.from([0])), this.one = new it(this, Int32Array.from([1]));
			}
			getZero() {
				return this.zero;
			}
			getOne() {
				return this.one;
			}
			buildMonomial(e, t) {
				if (e < 0) throw new o();
				if (t === 0) return this.zero;
				let n = new Int32Array(e + 1);
				return n[0] = t, new it(this, n);
			}
			inverse(e) {
				if (e === 0) throw new at();
				return this.expTable[this.size - this.logTable[e] - 1];
			}
			multiply(e, t) {
				return e === 0 || t === 0 ? 0 : this.expTable[(this.logTable[e] + this.logTable[t]) % (this.size - 1)];
			}
			getSize() {
				return this.size;
			}
			getGeneratorBase() {
				return this.generatorBase;
			}
			toString() {
				return "GF(0x" + m.toHexString(this.primitive) + "," + this.size + ")";
			}
			equals(e) {
				return e === this;
			}
		}
		E.AZTEC_DATA_12 = new E(4201, 4096, 1), E.AZTEC_DATA_10 = new E(1033, 1024, 1), E.AZTEC_DATA_6 = new E(67, 64, 1), E.AZTEC_PARAM = new E(19, 16, 1), E.QR_CODE_FIELD_256 = new E(285, 256, 0), E.DATA_MATRIX_FIELD_256 = new E(301, 256, 1), E.AZTEC_DATA_8 = E.DATA_MATRIX_FIELD_256, E.MAXICODE_FIELD_64 = E.AZTEC_DATA_6;
		class ot extends i {}
		ot.kind = "ReedSolomonException";
		class st extends i {}
		st.kind = "IllegalStateException";
		class ct {
			constructor(e) {
				this.field = e;
			}
			decode(e, t) {
				let n = this.field, r = new it(n, e), i = new Int32Array(t), a = !0;
				for (let e = 0; e < t; e++) {
					let t = r.evaluateAt(n.exp(e + n.getGeneratorBase()));
					i[i.length - 1 - e] = t, t !== 0 && (a = !1);
				}
				if (a) return;
				let o = new it(n, i), s = this.runEuclideanAlgorithm(n.buildMonomial(t, 1), o, t), c = s[0], l = s[1], u = this.findErrorLocations(c), d = this.findErrorMagnitudes(l, u);
				for (let t = 0; t < u.length; t++) {
					let r = e.length - 1 - n.log(u[t]);
					if (r < 0) throw new ot("Bad error location");
					e[r] = E.addOrSubtract(e[r], d[t]);
				}
			}
			runEuclideanAlgorithm(e, t, n) {
				if (e.getDegree() < t.getDegree()) {
					let n = e;
					e = t, t = n;
				}
				let r = this.field, i = e, a = t, o = r.getZero(), s = r.getOne();
				for (; a.getDegree() >= (n / 2 | 0);) {
					let e = i, t = o;
					if (i = a, o = s, i.isZero()) throw new ot("r_{i-1} was zero");
					a = e;
					let n = r.getZero(), c = i.getCoefficient(i.getDegree()), l = r.inverse(c);
					for (; a.getDegree() >= i.getDegree() && !a.isZero();) {
						let e = a.getDegree() - i.getDegree(), t = r.multiply(a.getCoefficient(a.getDegree()), l);
						n = n.addOrSubtract(r.buildMonomial(e, t)), a = a.addOrSubtract(i.multiplyByMonomial(e, t));
					}
					if (s = n.multiply(o).addOrSubtract(t), a.getDegree() >= i.getDegree()) throw new st("Division algorithm failed to reduce polynomial?");
				}
				let c = s.getCoefficient(0);
				if (c === 0) throw new ot("sigmaTilde(0) was zero");
				let l = r.inverse(c);
				return [s.multiplyScalar(l), a.multiplyScalar(l)];
			}
			findErrorLocations(e) {
				let t = e.getDegree();
				if (t === 1) return Int32Array.from([e.getCoefficient(1)]);
				let n = new Int32Array(t), r = 0, i = this.field;
				for (let a = 1; a < i.getSize() && r < t; a++) e.evaluateAt(a) === 0 && (n[r] = i.inverse(a), r++);
				if (r !== t) throw new ot("Error locator degree does not match number of roots");
				return n;
			}
			findErrorMagnitudes(e, t) {
				let n = t.length, r = new Int32Array(n), i = this.field;
				for (let a = 0; a < n; a++) {
					let o = i.inverse(t[a]), s = 1;
					for (let e = 0; e < n; e++) if (a !== e) {
						let n = i.multiply(t[e], o), r = n & 1 ? n & -2 : n | 1;
						s = i.multiply(s, r);
					}
					r[a] = i.multiply(e.evaluateAt(o), i.inverse(s)), i.getGeneratorBase() !== 0 && (r[a] = i.multiply(r[a], o));
				}
				return r;
			}
		}
		var lt;
		{
			let e = lt ||= {};
			e[e.UPPER = 0] = "UPPER", e[e.LOWER = 1] = "LOWER", e[e.MIXED = 2] = "MIXED", e[e.DIGIT = 3] = "DIGIT", e[e.PUNCT = 4] = "PUNCT", e[e.BINARY = 5] = "BINARY";
		}
		class D {
			decode(e) {
				this.ddata = e;
				let t = e.getBits(), n = this.extractBits(t), r = this.correctBits(n), i = D.convertBoolArrayToByteArray(r), a = D.getEncodedData(r), o = new nt(i, a, null, null);
				return o.setNumBits(r.length), o;
			}
			static highLevelDecode(e) {
				return this.getEncodedData(e);
			}
			static getEncodedData(e) {
				let t = e.length, n = lt.UPPER, r = lt.UPPER, i = "", a = 0;
				for (; a < t;) if (r === lt.BINARY) {
					if (t - a < 5) break;
					let o = D.readCode(e, a, 5);
					if (a += 5, o === 0) {
						if (t - a < 11) break;
						o = D.readCode(e, a, 11) + 31, a += 11;
					}
					for (let n = 0; n < o; n++) {
						if (t - a < 8) {
							a = t;
							break;
						}
						let n = D.readCode(e, a, 8);
						i += x.castAsNonUtf8Char(n), a += 8;
					}
					r = n;
				} else {
					let o = r === lt.DIGIT ? 4 : 5;
					if (t - a < o) break;
					let s = D.readCode(e, a, o);
					a += o;
					let c = D.getCharacter(r, s);
					c.startsWith("CTRL_") ? (n = r, r = D.getTable(c.charAt(5)), c.charAt(6) === "L" && (n = r)) : (i += c, r = n);
				}
				return i;
			}
			static getTable(e) {
				switch (e) {
					case "L": return lt.LOWER;
					case "P": return lt.PUNCT;
					case "M": return lt.MIXED;
					case "D": return lt.DIGIT;
					case "B": return lt.BINARY;
					default: return lt.UPPER;
				}
			}
			static getCharacter(e, t) {
				switch (e) {
					case lt.UPPER: return D.UPPER_TABLE[t];
					case lt.LOWER: return D.LOWER_TABLE[t];
					case lt.MIXED: return D.MIXED_TABLE[t];
					case lt.PUNCT: return D.PUNCT_TABLE[t];
					case lt.DIGIT: return D.DIGIT_TABLE[t];
					default: throw new st("Bad table");
				}
			}
			correctBits(e) {
				let t, n;
				this.ddata.getNbLayers() <= 2 ? (n = 6, t = E.AZTEC_DATA_6) : this.ddata.getNbLayers() <= 8 ? (n = 8, t = E.AZTEC_DATA_8) : this.ddata.getNbLayers() <= 22 ? (n = 10, t = E.AZTEC_DATA_10) : (n = 12, t = E.AZTEC_DATA_12);
				let r = this.ddata.getNbDatablocks(), i = e.length / n;
				if (i < r) throw new v();
				let a = e.length % n, o = new Int32Array(i);
				for (let t = 0; t < i; t++, a += n) o[t] = D.readCode(e, a, n);
				try {
					new ct(t).decode(o, i - r);
				} catch (e) {
					throw new v(e);
				}
				let s = (1 << n) - 1, c = 0;
				for (let e = 0; e < r; e++) {
					let t = o[e];
					if (t === 0 || t === s) throw new v();
					(t === 1 || t === s - 1) && c++;
				}
				let l = Array(r * n - c), u = 0;
				for (let e = 0; e < r; e++) {
					let t = o[e];
					if (t === 1 || t === s - 1) l.fill(t > 1, u, u + n - 1), u += n - 1;
					else for (let e = n - 1; e >= 0; --e) l[u++] = !!(t & 1 << e);
				}
				return l;
			}
			extractBits(e) {
				let t = this.ddata.isCompact(), n = this.ddata.getNbLayers(), r = (t ? 11 : 14) + n * 4, i = new Int32Array(r), a = Array(this.totalBitsInLayer(n, t));
				if (t) for (let e = 0; e < i.length; e++) i[e] = e;
				else {
					let e = r + 1 + 2 * m.truncDivision(m.truncDivision(r, 2) - 1, 15), t = r / 2, n = m.truncDivision(e, 2);
					for (let e = 0; e < t; e++) {
						let r = e + m.truncDivision(e, 15);
						i[t - e - 1] = n - r - 1, i[t + e] = n + r + 1;
					}
				}
				for (let o = 0, s = 0; o < n; o++) {
					let c = (n - o) * 4 + (t ? 9 : 12), l = o * 2, u = r - 1 - l;
					for (let t = 0; t < c; t++) {
						let n = t * 2;
						for (let r = 0; r < 2; r++) a[s + n + r] = e.get(i[l + r], i[l + t]), a[s + 2 * c + n + r] = e.get(i[l + t], i[u - r]), a[s + 4 * c + n + r] = e.get(i[u - r], i[u - t]), a[s + 6 * c + n + r] = e.get(i[u - t], i[l + r]);
					}
					s += c * 8;
				}
				return a;
			}
			static readCode(e, t, n) {
				let r = 0;
				for (let i = t; i < t + n; i++) r <<= 1, e[i] && (r |= 1);
				return r;
			}
			static readByte(e, t) {
				let n = e.length - t;
				return n >= 8 ? D.readCode(e, t, 8) : D.readCode(e, t, n) << 8 - n;
			}
			static convertBoolArrayToByteArray(e) {
				let t = new Uint8Array((e.length + 7) / 8);
				for (let n = 0; n < t.length; n++) t[n] = D.readByte(e, 8 * n);
				return t;
			}
			totalBitsInLayer(e, t) {
				return ((t ? 88 : 112) + 16 * e) * e;
			}
		}
		D.UPPER_TABLE = /* @__PURE__ */ "CTRL_PS. .A.B.C.D.E.F.G.H.I.J.K.L.M.N.O.P.Q.R.S.T.U.V.W.X.Y.Z.CTRL_LL.CTRL_ML.CTRL_DL.CTRL_BS".split("."), D.LOWER_TABLE = /* @__PURE__ */ "CTRL_PS. .a.b.c.d.e.f.g.h.i.j.k.l.m.n.o.p.q.r.s.t.u.v.w.x.y.z.CTRL_US.CTRL_ML.CTRL_DL.CTRL_BS".split("."), D.MIXED_TABLE = /* @__PURE__ */ "CTRL_PS. .\\1.\\2.\\3.\\4.\\5.\\6.\\7.\b.	.\n.\\13.\f.\r.\\33.\\34.\\35.\\36.\\37.@.\\.^._.`.|.~.\\177.CTRL_LL.CTRL_UL.CTRL_PL.CTRL_BS".split("."), D.PUNCT_TABLE = [
			"",
			"\r",
			"\r\n",
			". ",
			", ",
			": ",
			"!",
			"\"",
			"#",
			"$",
			"%",
			"&",
			"'",
			"(",
			")",
			"*",
			"+",
			",",
			"-",
			".",
			"/",
			":",
			";",
			"<",
			"=",
			">",
			"?",
			"[",
			"]",
			"{",
			"}",
			"CTRL_UL"
		], D.DIGIT_TABLE = [
			"CTRL_PS",
			" ",
			"0",
			"1",
			"2",
			"3",
			"4",
			"5",
			"6",
			"7",
			"8",
			"9",
			",",
			".",
			"CTRL_UL",
			"CTRL_US"
		];
		class O {
			constructor() {}
			static round(e) {
				return e === NaN ? 0 : e <= -(2 ** 53 - 1) ? -(2 ** 53 - 1) : e >= 2 ** 53 - 1 ? 2 ** 53 - 1 : e + (e < 0 ? -.5 : .5) | 0;
			}
			static distance(e, t, n, r) {
				let i = e - n, a = t - r;
				return Math.sqrt(i * i + a * a);
			}
			static sum(e) {
				let t = 0;
				for (let n = 0, r = e.length; n !== r; n++) {
					let r = e[n];
					t += r;
				}
				return t;
			}
		}
		class ut {
			static floatToIntBits(e) {
				return e;
			}
		}
		ut.MAX_VALUE = 2 ** 53 - 1;
		class k {
			constructor(e, t) {
				this.x = e, this.y = t;
			}
			getX() {
				return this.x;
			}
			getY() {
				return this.y;
			}
			equals(e) {
				return e instanceof k && this.x === e.x && this.y === e.y;
			}
			hashCode() {
				return 31 * ut.floatToIntBits(this.x) + ut.floatToIntBits(this.y);
			}
			toString() {
				return "(" + this.x + "," + this.y + ")";
			}
			static orderBestPatterns(e) {
				let t = this.distance(e[0], e[1]), n = this.distance(e[1], e[2]), r = this.distance(e[0], e[2]), i, a, o;
				if (n >= t && n >= r ? (a = e[0], i = e[1], o = e[2]) : r >= n && r >= t ? (a = e[1], i = e[0], o = e[2]) : (a = e[2], i = e[0], o = e[1]), this.crossProductZ(i, a, o) < 0) {
					let e = i;
					i = o, o = e;
				}
				e[0] = i, e[1] = a, e[2] = o;
			}
			static distance(e, t) {
				return O.distance(e.x, e.y, t.x, t.y);
			}
			static crossProductZ(e, t, n) {
				let r = t.x, i = t.y;
				return (n.x - r) * (e.y - i) - (n.y - i) * (e.x - r);
			}
		}
		class dt {
			constructor(e, t) {
				this.bits = e, this.points = t;
			}
			getBits() {
				return this.bits;
			}
			getPoints() {
				return this.points;
			}
		}
		class en extends dt {
			constructor(e, t, n, r, i) {
				super(e, t), this.compact = n, this.nbDatablocks = r, this.nbLayers = i;
			}
			getNbLayers() {
				return this.nbLayers;
			}
			getNbDatablocks() {
				return this.nbDatablocks;
			}
			isCompact() {
				return this.compact;
			}
		}
		class tn {
			constructor(e, t, n, r) {
				this.image = e, this.height = e.getHeight(), this.width = e.getWidth(), t ??= tn.INIT_SIZE, n ??= e.getWidth() / 2 | 0, r ??= e.getHeight() / 2 | 0;
				let i = t / 2 | 0;
				if (this.leftInit = n - i, this.rightInit = n + i, this.upInit = r - i, this.downInit = r + i, this.upInit < 0 || this.leftInit < 0 || this.downInit >= this.height || this.rightInit >= this.width) throw new C();
			}
			detect() {
				let e = this.leftInit, t = this.rightInit, n = this.upInit, r = this.downInit, i = !1, a = !0, o = !1, s = !1, c = !1, l = !1, u = !1, d = this.width, f = this.height;
				for (; a;) {
					a = !1;
					let p = !0;
					for (; (p || !s) && t < d;) (p = this.containsBlackPoint(n, r, t, !1)) ? (t++, s = a = !0) : s || t++;
					if (t >= d) {
						i = !0;
						break;
					}
					let m = !0;
					for (; (m || !c) && r < f;) (m = this.containsBlackPoint(e, t, r, !0)) ? (r++, c = a = !0) : c || r++;
					if (r >= f) {
						i = !0;
						break;
					}
					let h = !0;
					for (; (h || !l) && e >= 0;) (h = this.containsBlackPoint(n, r, e, !1)) ? (e--, l = a = !0) : l || e--;
					if (e < 0) {
						i = !0;
						break;
					}
					let g = !0;
					for (; (g || !u) && n >= 0;) (g = this.containsBlackPoint(e, t, n, !0)) ? (n--, u = a = !0) : u || n--;
					if (n < 0) {
						i = !0;
						break;
					}
					a && (o = !0);
				}
				if (!i && o) {
					let i = t - e, a = null;
					for (let t = 1; a === null && t < i; t++) a = this.getBlackPointOnSegment(e, r - t, e + t, r);
					if (a == null) throw new C();
					let o = null;
					for (let t = 1; o === null && t < i; t++) o = this.getBlackPointOnSegment(e, n + t, e + t, n);
					if (o == null) throw new C();
					let s = null;
					for (let e = 1; s === null && e < i; e++) s = this.getBlackPointOnSegment(t, n + e, t - e, n);
					if (s == null) throw new C();
					let c = null;
					for (let e = 1; c === null && e < i; e++) c = this.getBlackPointOnSegment(t, r - e, t - e, r);
					if (c == null) throw new C();
					return this.centerEdges(c, a, s, o);
				}
				throw new C();
			}
			getBlackPointOnSegment(e, t, n, r) {
				let i = O.round(O.distance(e, t, n, r)), a = (n - e) / i, o = (r - t) / i, s = this.image;
				for (let n = 0; n < i; n++) {
					let r = O.round(e + n * a), i = O.round(t + n * o);
					if (s.get(r, i)) return new k(r, i);
				}
				return null;
			}
			centerEdges(e, t, n, r) {
				let i = e.getX(), a = e.getY(), o = t.getX(), s = t.getY(), c = n.getX(), l = n.getY(), u = r.getX(), d = r.getY(), f = tn.CORR;
				return i < this.width / 2 ? [
					new k(u - f, d + f),
					new k(o + f, s + f),
					new k(c - f, l - f),
					new k(i + f, a - f)
				] : [
					new k(u + f, d + f),
					new k(o + f, s - f),
					new k(c - f, l + f),
					new k(i - f, a - f)
				];
			}
			containsBlackPoint(e, t, n, r) {
				let i = this.image;
				if (r) {
					for (let r = e; r <= t; r++) if (i.get(r, n)) return !0;
				} else for (let r = e; r <= t; r++) if (i.get(n, r)) return !0;
				return !1;
			}
		}
		tn.INIT_SIZE = 10, tn.CORR = 1;
		class nn {
			static checkAndNudgePoints(e, t) {
				let n = e.getWidth(), r = e.getHeight(), i = !0;
				for (let e = 0; e < t.length && i; e += 2) {
					let a = Math.floor(t[e]), o = Math.floor(t[e + 1]);
					if (a < -1 || a > n || o < -1 || o > r) throw new C();
					i = !1, a === -1 ? (t[e] = 0, i = !0) : a === n && (t[e] = n - 1, i = !0), o === -1 ? (t[e + 1] = 0, i = !0) : o === r && (t[e + 1] = r - 1, i = !0);
				}
				i = !0;
				for (let e = t.length - 2; e >= 0 && i; e -= 2) {
					let a = Math.floor(t[e]), o = Math.floor(t[e + 1]);
					if (a < -1 || a > n || o < -1 || o > r) throw new C();
					i = !1, a === -1 ? (t[e] = 0, i = !0) : a === n && (t[e] = n - 1, i = !0), o === -1 ? (t[e + 1] = 0, i = !0) : o === r && (t[e + 1] = r - 1, i = !0);
				}
			}
		}
		class rn {
			constructor(e, t, n, r, i, a, o, s, c) {
				this.a11 = e, this.a21 = t, this.a31 = n, this.a12 = r, this.a22 = i, this.a32 = a, this.a13 = o, this.a23 = s, this.a33 = c;
			}
			static quadrilateralToQuadrilateral(e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, h) {
				let g = rn.quadrilateralToSquare(e, t, n, r, i, a, o, s);
				return rn.squareToQuadrilateral(c, l, u, d, f, p, m, h).times(g);
			}
			transformPoints(e) {
				let t = e.length, n = this.a11, r = this.a12, i = this.a13, a = this.a21, o = this.a22, s = this.a23, c = this.a31, l = this.a32, u = this.a33;
				for (let d = 0; d < t; d += 2) {
					let t = e[d], f = e[d + 1], p = i * t + s * f + u;
					e[d] = (n * t + a * f + c) / p, e[d + 1] = (r * t + o * f + l) / p;
				}
			}
			transformPointsWithValues(e, t) {
				let n = this.a11, r = this.a12, i = this.a13, a = this.a21, o = this.a22, s = this.a23, c = this.a31, l = this.a32, u = this.a33, d = e.length;
				for (let f = 0; f < d; f++) {
					let d = e[f], p = t[f], m = i * d + s * p + u;
					e[f] = (n * d + a * p + c) / m, t[f] = (r * d + o * p + l) / m;
				}
			}
			static squareToQuadrilateral(e, t, n, r, i, a, o, s) {
				let c = e - n + i - o, l = t - r + a - s;
				if (c === 0 && l === 0) return new rn(n - e, i - n, e, r - t, a - r, t, 0, 0, 1);
				{
					let u = n - i, d = o - i, f = r - a, p = s - a, m = u * p - d * f, h = (c * p - d * l) / m, g = (u * l - c * f) / m;
					return new rn(n - e + h * n, o - e + g * o, e, r - t + h * r, s - t + g * s, t, h, g, 1);
				}
			}
			static quadrilateralToSquare(e, t, n, r, i, a, o, s) {
				return rn.squareToQuadrilateral(e, t, n, r, i, a, o, s).buildAdjoint();
			}
			buildAdjoint() {
				return new rn(this.a22 * this.a33 - this.a23 * this.a32, this.a23 * this.a31 - this.a21 * this.a33, this.a21 * this.a32 - this.a22 * this.a31, this.a13 * this.a32 - this.a12 * this.a33, this.a11 * this.a33 - this.a13 * this.a31, this.a12 * this.a31 - this.a11 * this.a32, this.a12 * this.a23 - this.a13 * this.a22, this.a13 * this.a21 - this.a11 * this.a23, this.a11 * this.a22 - this.a12 * this.a21);
			}
			times(e) {
				return new rn(this.a11 * e.a11 + this.a21 * e.a12 + this.a31 * e.a13, this.a11 * e.a21 + this.a21 * e.a22 + this.a31 * e.a23, this.a11 * e.a31 + this.a21 * e.a32 + this.a31 * e.a33, this.a12 * e.a11 + this.a22 * e.a12 + this.a32 * e.a13, this.a12 * e.a21 + this.a22 * e.a22 + this.a32 * e.a23, this.a12 * e.a31 + this.a22 * e.a32 + this.a32 * e.a33, this.a13 * e.a11 + this.a23 * e.a12 + this.a33 * e.a13, this.a13 * e.a21 + this.a23 * e.a22 + this.a33 * e.a23, this.a13 * e.a31 + this.a23 * e.a32 + this.a33 * e.a33);
			}
		}
		class an extends nn {
			sampleGrid(e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, h, g, _, v) {
				let y = rn.quadrilateralToQuadrilateral(r, i, a, o, s, c, l, u, d, f, p, m, h, g, _, v);
				return this.sampleGridWithTransform(e, t, n, y);
			}
			sampleGridWithTransform(e, t, n, r) {
				if (t <= 0 || n <= 0) throw new C();
				let i = new ne(t, n), a = new Float32Array(2 * t);
				for (let t = 0; t < n; t++) {
					let n = a.length, o = t + .5;
					for (let e = 0; e < n; e += 2) a[e] = e / 2 + .5, a[e + 1] = o;
					r.transformPoints(a), nn.checkAndNudgePoints(e, a);
					try {
						for (let r = 0; r < n; r += 2) e.get(Math.floor(a[r]), Math.floor(a[r + 1])) && i.set(r / 2, t);
					} catch {
						throw new C();
					}
				}
				return i;
			}
		}
		class on {
			static setGridSampler(e) {
				on.gridSampler = e;
			}
			static getInstance() {
				return on.gridSampler;
			}
		}
		on.gridSampler = new an();
		class sn {
			constructor(e, t) {
				this.x = e, this.y = t;
			}
			toResultPoint() {
				return new k(this.getX(), this.getY());
			}
			getX() {
				return this.x;
			}
			getY() {
				return this.y;
			}
		}
		class cn {
			constructor(e) {
				this.EXPECTED_CORNER_BITS = new Int32Array([
					3808,
					476,
					2107,
					1799
				]), this.image = e;
			}
			detect() {
				return this.detectMirror(!1);
			}
			detectMirror(e) {
				let t = this.getMatrixCenter(), n = this.getBullsEyeCorners(t);
				if (e) {
					let e = n[0];
					n[0] = n[2], n[2] = e;
				}
				this.extractParameters(n);
				let r = this.sampleGrid(this.image, n[this.shift % 4], n[(this.shift + 1) % 4], n[(this.shift + 2) % 4], n[(this.shift + 3) % 4]), i = this.getMatrixCornerPoints(n);
				return new en(r, i, this.compact, this.nbDataBlocks, this.nbLayers);
			}
			extractParameters(e) {
				if (!this.isValidPoint(e[0]) || !this.isValidPoint(e[1]) || !this.isValidPoint(e[2]) || !this.isValidPoint(e[3])) throw new C();
				let t = 2 * this.nbCenterLayers, n = new Int32Array([
					this.sampleLine(e[0], e[1], t),
					this.sampleLine(e[1], e[2], t),
					this.sampleLine(e[2], e[3], t),
					this.sampleLine(e[3], e[0], t)
				]);
				this.shift = this.getRotation(n, t);
				let r = 0;
				for (let e = 0; e < 4; e++) {
					let t = n[(this.shift + e) % 4];
					this.compact ? (r <<= 7, r += t >> 1 & 127) : (r <<= 10, r += (t >> 2 & 992) + (t >> 1 & 31));
				}
				let i = this.getCorrectedParameterData(r, this.compact);
				this.compact ? (this.nbLayers = (i >> 6) + 1, this.nbDataBlocks = (i & 63) + 1) : (this.nbLayers = (i >> 11) + 1, this.nbDataBlocks = (i & 2047) + 1);
			}
			getRotation(e, t) {
				let n = 0;
				e.forEach((e, r, i) => {
					let a = (e >> t - 2 << 1) + (e & 1);
					n = (n << 3) + a;
				}), n = ((n & 1) << 11) + (n >> 1);
				for (let e = 0; e < 4; e++) if (m.bitCount(n ^ this.EXPECTED_CORNER_BITS[e]) <= 2) return e;
				throw new C();
			}
			getCorrectedParameterData(e, t) {
				let n, r;
				t ? (n = 7, r = 2) : (n = 10, r = 4);
				let i = n - r, a = new Int32Array(n);
				for (let t = n - 1; t >= 0; --t) a[t] = e & 15, e >>= 4;
				try {
					new ct(E.AZTEC_PARAM).decode(a, i);
				} catch {
					throw new C();
				}
				let o = 0;
				for (let e = 0; e < r; e++) o = (o << 4) + a[e];
				return o;
			}
			getBullsEyeCorners(e) {
				let t = e, n = e, r = e, i = e, a = !0;
				for (this.nbCenterLayers = 1; this.nbCenterLayers < 9; this.nbCenterLayers++) {
					let e = this.getFirstDifferent(t, a, 1, -1), o = this.getFirstDifferent(n, a, 1, 1), s = this.getFirstDifferent(r, a, -1, 1), c = this.getFirstDifferent(i, a, -1, -1);
					if (this.nbCenterLayers > 2) {
						let n = this.distancePoint(c, e) * this.nbCenterLayers / (this.distancePoint(i, t) * (this.nbCenterLayers + 2));
						if (n < .75 || n > 1.25 || !this.isWhiteOrBlackRectangle(e, o, s, c)) break;
					}
					t = e, n = o, r = s, i = c, a = !a;
				}
				if (this.nbCenterLayers !== 5 && this.nbCenterLayers !== 7) throw new C();
				this.compact = this.nbCenterLayers === 5;
				let o = new k(t.getX() + .5, t.getY() - .5), s = new k(n.getX() + .5, n.getY() + .5), c = new k(r.getX() - .5, r.getY() + .5), l = new k(i.getX() - .5, i.getY() - .5);
				return this.expandSquare([
					o,
					s,
					c,
					l
				], 2 * this.nbCenterLayers - 3, 2 * this.nbCenterLayers);
			}
			getMatrixCenter() {
				let e, t, n, r;
				try {
					let i = new tn(this.image).detect();
					e = i[0], t = i[1], n = i[2], r = i[3];
				} catch {
					let i = this.image.getWidth() / 2, a = this.image.getHeight() / 2;
					e = this.getFirstDifferent(new sn(i + 7, a - 7), !1, 1, -1).toResultPoint(), t = this.getFirstDifferent(new sn(i + 7, a + 7), !1, 1, 1).toResultPoint(), n = this.getFirstDifferent(new sn(i - 7, a + 7), !1, -1, 1).toResultPoint(), r = this.getFirstDifferent(new sn(i - 7, a - 7), !1, -1, -1).toResultPoint();
				}
				let i = O.round((e.getX() + r.getX() + t.getX() + n.getX()) / 4), a = O.round((e.getY() + r.getY() + t.getY() + n.getY()) / 4);
				try {
					let o = new tn(this.image, 15, i, a).detect();
					e = o[0], t = o[1], n = o[2], r = o[3];
				} catch {
					e = this.getFirstDifferent(new sn(i + 7, a - 7), !1, 1, -1).toResultPoint(), t = this.getFirstDifferent(new sn(i + 7, a + 7), !1, 1, 1).toResultPoint(), n = this.getFirstDifferent(new sn(i - 7, a + 7), !1, -1, 1).toResultPoint(), r = this.getFirstDifferent(new sn(i - 7, a - 7), !1, -1, -1).toResultPoint();
				}
				return i = O.round((e.getX() + r.getX() + t.getX() + n.getX()) / 4), a = O.round((e.getY() + r.getY() + t.getY() + n.getY()) / 4), new sn(i, a);
			}
			getMatrixCornerPoints(e) {
				return this.expandSquare(e, 2 * this.nbCenterLayers, this.getDimension());
			}
			sampleGrid(e, t, n, r, i) {
				let a = on.getInstance(), o = this.getDimension(), s = o / 2 - this.nbCenterLayers, c = o / 2 + this.nbCenterLayers;
				return a.sampleGrid(e, o, o, s, s, c, s, c, c, s, c, t.getX(), t.getY(), n.getX(), n.getY(), r.getX(), r.getY(), i.getX(), i.getY());
			}
			sampleLine(e, t, n) {
				let r = 0, i = this.distanceResultPoint(e, t), a = i / n, o = e.getX(), s = e.getY(), c = a * (t.getX() - e.getX()) / i, l = a * (t.getY() - e.getY()) / i;
				for (let e = 0; e < n; e++) this.image.get(O.round(o + e * c), O.round(s + e * l)) && (r |= 1 << n - e - 1);
				return r;
			}
			isWhiteOrBlackRectangle(e, t, n, r) {
				e = new sn(e.getX() - 3, e.getY() + 3), t = new sn(t.getX() - 3, t.getY() - 3), n = new sn(n.getX() + 3, n.getY() - 3), r = new sn(r.getX() + 3, r.getY() + 3);
				let i = this.getColor(r, e);
				if (i === 0) return !1;
				let a = this.getColor(e, t);
				return a !== i || (a = this.getColor(t, n)) !== i ? !1 : (a = this.getColor(n, r)) === i;
			}
			getColor(e, t) {
				let n = this.distancePoint(e, t), r = (t.getX() - e.getX()) / n, i = (t.getY() - e.getY()) / n, a = 0, o = e.getX(), s = e.getY(), c = this.image.get(e.getX(), e.getY()), l = Math.ceil(n);
				for (let e = 0; e < l; e++) o += r, s += i, this.image.get(O.round(o), O.round(s)) !== c && a++;
				let u = a / n;
				return u > .1 && u < .9 ? 0 : u <= .1 === c ? 1 : -1;
			}
			getFirstDifferent(e, t, n, r) {
				let i = e.getX() + n, a = e.getY() + r;
				for (; this.isValid(i, a) && this.image.get(i, a) === t;) i += n, a += r;
				for (i -= n, a -= r; this.isValid(i, a) && this.image.get(i, a) === t;) i += n;
				for (i -= n; this.isValid(i, a) && this.image.get(i, a) === t;) a += r;
				return a -= r, new sn(i, a);
			}
			expandSquare(e, t, n) {
				let r = n / (2 * t), i = e[0].getX() - e[2].getX(), a = e[0].getY() - e[2].getY(), o = (e[0].getX() + e[2].getX()) / 2, s = (e[0].getY() + e[2].getY()) / 2, c = new k(o + r * i, s + r * a), l = new k(o - r * i, s - r * a);
				return i = e[1].getX() - e[3].getX(), a = e[1].getY() - e[3].getY(), o = (e[1].getX() + e[3].getX()) / 2, s = (e[1].getY() + e[3].getY()) / 2, [
					c,
					new k(o + r * i, s + r * a),
					l,
					new k(o - r * i, s - r * a)
				];
			}
			isValid(e, t) {
				return e >= 0 && e < this.image.getWidth() && t > 0 && t < this.image.getHeight();
			}
			isValidPoint(e) {
				let t = O.round(e.getX()), n = O.round(e.getY());
				return this.isValid(t, n);
			}
			distancePoint(e, t) {
				return O.distance(e.getX(), e.getY(), t.getX(), t.getY());
			}
			distanceResultPoint(e, t) {
				return O.distance(e.getX(), e.getY(), t.getX(), t.getY());
			}
			getDimension() {
				return this.compact ? 4 * this.nbLayers + 11 : this.nbLayers <= 4 ? 4 * this.nbLayers + 15 : 4 * this.nbLayers + 2 * (m.truncDivision(this.nbLayers - 4, 8) + 1) + 15;
			}
		}
		class ln {
			decode(e, t = null) {
				let n = null, r = new cn(e.getBlackMatrix()), i = null, a = null;
				try {
					let e = r.detectMirror(!1);
					i = e.getPoints(), this.reportFoundResultPoints(t, i), a = new D().decode(e);
				} catch (e) {
					n = e;
				}
				if (a == null) try {
					let e = r.detectMirror(!0);
					i = e.getPoints(), this.reportFoundResultPoints(t, i), a = new D().decode(e);
				} catch (e) {
					throw n ?? e;
				}
				let o = new ue(a.getText(), a.getRawBytes(), a.getNumBits(), i, T.AZTEC, u.currentTimeMillis()), s = a.getByteSegments();
				s != null && o.putMetadata(tt.BYTE_SEGMENTS, s);
				let c = a.getECLevel();
				return c != null && o.putMetadata(tt.ERROR_CORRECTION_LEVEL, c), o;
			}
			reportFoundResultPoints(e, t) {
				if (e != null) {
					let n = e.get(_.NEED_RESULT_POINT_CALLBACK);
					n != null && t.forEach((e, t, r) => {
						n.foundPossibleResultPoint(e);
					});
				}
			}
			reset() {}
		}
		class un extends le {
			constructor(e = 500) {
				super(new ln(), e);
			}
		}
		class A {
			decode(e, t) {
				try {
					return this.doDecode(e, t);
				} catch {
					if (t && t.get(_.TRY_HARDER) === !0 && e.isRotateSupported()) {
						let n = e.rotateCounterClockwise(), r = this.doDecode(n, t), i = r.getResultMetadata(), a = 270;
						i !== null && i.get(tt.ORIENTATION) === !0 && (a += i.get(tt.ORIENTATION) % 360), r.putMetadata(tt.ORIENTATION, a);
						let o = r.getResultPoints();
						if (o !== null) {
							let e = n.getHeight();
							for (let t = 0; t < o.length; t++) o[t] = new k(e - o[t].getY() - 1, o[t].getX());
						}
						return r;
					}
					throw new C();
				}
			}
			reset() {}
			doDecode(e, t) {
				let n = e.getWidth(), r = e.getHeight(), i = new h(n), a = t && t.get(_.TRY_HARDER) === !0, o = Math.max(1, r >> (a ? 8 : 5)), s;
				s = a ? r : 15;
				let c = Math.trunc(r / 2);
				for (let a = 0; a < s; a++) {
					let s = Math.trunc((a + 1) / 2), l = c + o * (a & 1 ? -s : s);
					if (l < 0 || l >= r) break;
					try {
						i = e.getBlackRow(l, i);
					} catch {
						continue;
					}
					for (let e = 0; e < 2; e++) {
						if (e === 1 && (i.reverse(), t && t.get(_.NEED_RESULT_POINT_CALLBACK) === !0)) {
							let e = /* @__PURE__ */ new Map();
							t.forEach((t, n) => e.set(n, t)), e.delete(_.NEED_RESULT_POINT_CALLBACK), t = e;
						}
						try {
							let r = this.decodeRow(l, i, t);
							if (e === 1) {
								r.putMetadata(tt.ORIENTATION, 180);
								let e = r.getResultPoints();
								e !== null && (e[0] = new k(n - e[0].getX() - 1, e[0].getY()), e[1] = new k(n - e[1].getX() - 1, e[1].getY()));
							}
							return r;
						} catch {}
					}
				}
				throw new C();
			}
			static recordPattern(e, t, n) {
				let r = n.length;
				for (let e = 0; e < r; e++) n[e] = 0;
				let i = e.getSize();
				if (t >= i) throw new C();
				let a = !e.get(t), o = 0, s = t;
				for (; s < i;) {
					if (e.get(s) !== a) n[o]++;
					else if (++o === r) break;
					else n[o] = 1, a = !a;
					s++;
				}
				if (!(o === r || o === r - 1 && s === i)) throw new C();
			}
			static recordPatternInReverse(e, t, n) {
				let r = n.length, i = e.get(t);
				for (; t > 0 && r >= 0;) e.get(--t) !== i && (r--, i = !i);
				if (r >= 0) throw new C();
				A.recordPattern(e, t + 1, n);
			}
			static patternMatchVariance(e, t, n) {
				let r = e.length, i = 0, a = 0;
				for (let n = 0; n < r; n++) i += e[n], a += t[n];
				if (i < a) return 1e400;
				let o = i / a;
				n *= o;
				let s = 0;
				for (let i = 0; i < r; i++) {
					let r = e[i], a = t[i] * o, c = r > a ? r - a : a - r;
					if (c > n) return 1e400;
					s += c;
				}
				return s / i;
			}
		}
		class j extends A {
			static findStartPattern(e) {
				let t = e.getSize(), n = e.getNextSet(0), r = 0, i = Int32Array.from([
					0,
					0,
					0,
					0,
					0,
					0
				]), a = n, o = !1;
				for (let s = n; s < t; s++) if (e.get(s) !== o) i[r]++;
				else {
					if (r === 5) {
						let t = j.MAX_AVG_VARIANCE, n = -1;
						for (let e = j.CODE_START_A; e <= j.CODE_START_C; e++) {
							let r = A.patternMatchVariance(i, j.CODE_PATTERNS[e], j.MAX_INDIVIDUAL_VARIANCE);
							r < t && (t = r, n = e);
						}
						if (n >= 0 && e.isRange(Math.max(0, a - (s - a) / 2), a, !1)) return Int32Array.from([
							a,
							s,
							n
						]);
						a += i[0] + i[1], i = i.slice(2, i.length - 1), i[r - 1] = 0, i[r] = 0, r--;
					} else r++;
					i[r] = 1, o = !o;
				}
				throw new C();
			}
			static decodeCode(e, t, n) {
				A.recordPattern(e, n, t);
				let r = j.MAX_AVG_VARIANCE, i = -1;
				for (let e = 0; e < j.CODE_PATTERNS.length; e++) {
					let n = j.CODE_PATTERNS[e], a = this.patternMatchVariance(t, n, j.MAX_INDIVIDUAL_VARIANCE);
					a < r && (r = a, i = e);
				}
				if (i >= 0) return i;
				throw new C();
			}
			decodeRow(e, t, n) {
				let r = n && n.get(_.ASSUME_GS1) === !0, i = j.findStartPattern(t), a = i[2], o = 0, s = /* @__PURE__ */ new Uint8Array(20), l;
				switch (s[o++] = a, a) {
					case j.CODE_START_A:
						l = j.CODE_CODE_A;
						break;
					case j.CODE_START_B:
						l = j.CODE_CODE_B;
						break;
					case j.CODE_START_C:
						l = j.CODE_CODE_C;
						break;
					default: throw new v();
				}
				let u = !1, d = !1, f = "", p = i[0], m = i[1], h = Int32Array.from([
					0,
					0,
					0,
					0,
					0,
					0
				]), g = 0, y = 0, b = a, ee = 0, te = !0, x = !1, S = !1;
				for (; !u;) {
					let e = d;
					switch (d = !1, g = y, y = j.decodeCode(t, h, m), s[o++] = y, y !== j.CODE_STOP && (te = !0), y !== j.CODE_STOP && (ee++, b += ee * y), p = m, m += h.reduce((e, t) => e + t, 0), y) {
						case j.CODE_START_A:
						case j.CODE_START_B:
						case j.CODE_START_C: throw new v();
					}
					switch (l) {
						case j.CODE_CODE_A:
							if (y < 64) f += String.fromCharCode(S === x ? 32 + y : 32 + y + 128), S = !1;
							else if (y < 96) f += String.fromCharCode(S === x ? y - 64 : y + 64), S = !1;
							else switch (y !== j.CODE_STOP && (te = !1), y) {
								case j.CODE_FNC_1:
									r && (f.length === 0 ? f += "]C1" : f += "");
									break;
								case j.CODE_FNC_2:
								case j.CODE_FNC_3: break;
								case j.CODE_FNC_4_A:
									!x && S ? (x = !0, S = !1) : S = x && S ? x = !1 : !0;
									break;
								case j.CODE_SHIFT:
									d = !0, l = j.CODE_CODE_B;
									break;
								case j.CODE_CODE_B:
									l = j.CODE_CODE_B;
									break;
								case j.CODE_CODE_C:
									l = j.CODE_CODE_C;
									break;
								case j.CODE_STOP: u = !0;
							}
							break;
						case j.CODE_CODE_B:
							if (y < 96) f += String.fromCharCode(S === x ? 32 + y : 32 + y + 128), S = !1;
							else switch (y !== j.CODE_STOP && (te = !1), y) {
								case j.CODE_FNC_1:
									r && (f.length === 0 ? f += "]C1" : f += "");
									break;
								case j.CODE_FNC_2:
								case j.CODE_FNC_3: break;
								case j.CODE_FNC_4_B:
									!x && S ? (x = !0, S = !1) : S = x && S ? x = !1 : !0;
									break;
								case j.CODE_SHIFT:
									d = !0, l = j.CODE_CODE_A;
									break;
								case j.CODE_CODE_A:
									l = j.CODE_CODE_A;
									break;
								case j.CODE_CODE_C:
									l = j.CODE_CODE_C;
									break;
								case j.CODE_STOP: u = !0;
							}
							break;
						case j.CODE_CODE_C: if (y < 100) y < 10 && (f += "0"), f += y;
						else switch (y !== j.CODE_STOP && (te = !1), y) {
							case j.CODE_FNC_1:
								r && (f.length === 0 ? f += "]C1" : f += "");
								break;
							case j.CODE_CODE_A:
								l = j.CODE_CODE_A;
								break;
							case j.CODE_CODE_B:
								l = j.CODE_CODE_B;
								break;
							case j.CODE_STOP: u = !0;
						}
					}
					e && (l = l === j.CODE_CODE_A ? j.CODE_CODE_B : j.CODE_CODE_A);
				}
				let ne = m - p;
				if (m = t.getNextUnset(m), !t.isRange(m, Math.min(t.getSize(), m + (m - p) / 2), !1)) throw new C();
				if ((b -= ee * g) % 103 !== g) throw new c();
				let re = f.length;
				if (re === 0) throw new C();
				re > 0 && te && (f = l === j.CODE_CODE_C ? f.substring(0, re - 2) : f.substring(0, re - 1));
				let w = (i[1] + i[0]) / 2, ie = p + ne / 2, ae = s.length, oe = new Uint8Array(ae);
				for (let e = 0; e < ae; e++) oe[e] = s[e];
				let se = [new k(w, e), new k(ie, e)];
				return new ue(f, oe, 0, se, T.CODE_128, (/* @__PURE__ */ new Date()).getTime());
			}
		}
		j.CODE_PATTERNS = [
			Int32Array.from([
				2,
				1,
				2,
				2,
				2,
				2
			]),
			Int32Array.from([
				2,
				2,
				2,
				1,
				2,
				2
			]),
			Int32Array.from([
				2,
				2,
				2,
				2,
				2,
				1
			]),
			Int32Array.from([
				1,
				2,
				1,
				2,
				2,
				3
			]),
			Int32Array.from([
				1,
				2,
				1,
				3,
				2,
				2
			]),
			Int32Array.from([
				1,
				3,
				1,
				2,
				2,
				2
			]),
			Int32Array.from([
				1,
				2,
				2,
				2,
				1,
				3
			]),
			Int32Array.from([
				1,
				2,
				2,
				3,
				1,
				2
			]),
			Int32Array.from([
				1,
				3,
				2,
				2,
				1,
				2
			]),
			Int32Array.from([
				2,
				2,
				1,
				2,
				1,
				3
			]),
			Int32Array.from([
				2,
				2,
				1,
				3,
				1,
				2
			]),
			Int32Array.from([
				2,
				3,
				1,
				2,
				1,
				2
			]),
			Int32Array.from([
				1,
				1,
				2,
				2,
				3,
				2
			]),
			Int32Array.from([
				1,
				2,
				2,
				1,
				3,
				2
			]),
			Int32Array.from([
				1,
				2,
				2,
				2,
				3,
				1
			]),
			Int32Array.from([
				1,
				1,
				3,
				2,
				2,
				2
			]),
			Int32Array.from([
				1,
				2,
				3,
				1,
				2,
				2
			]),
			Int32Array.from([
				1,
				2,
				3,
				2,
				2,
				1
			]),
			Int32Array.from([
				2,
				2,
				3,
				2,
				1,
				1
			]),
			Int32Array.from([
				2,
				2,
				1,
				1,
				3,
				2
			]),
			Int32Array.from([
				2,
				2,
				1,
				2,
				3,
				1
			]),
			Int32Array.from([
				2,
				1,
				3,
				2,
				1,
				2
			]),
			Int32Array.from([
				2,
				2,
				3,
				1,
				1,
				2
			]),
			Int32Array.from([
				3,
				1,
				2,
				1,
				3,
				1
			]),
			Int32Array.from([
				3,
				1,
				1,
				2,
				2,
				2
			]),
			Int32Array.from([
				3,
				2,
				1,
				1,
				2,
				2
			]),
			Int32Array.from([
				3,
				2,
				1,
				2,
				2,
				1
			]),
			Int32Array.from([
				3,
				1,
				2,
				2,
				1,
				2
			]),
			Int32Array.from([
				3,
				2,
				2,
				1,
				1,
				2
			]),
			Int32Array.from([
				3,
				2,
				2,
				2,
				1,
				1
			]),
			Int32Array.from([
				2,
				1,
				2,
				1,
				2,
				3
			]),
			Int32Array.from([
				2,
				1,
				2,
				3,
				2,
				1
			]),
			Int32Array.from([
				2,
				3,
				2,
				1,
				2,
				1
			]),
			Int32Array.from([
				1,
				1,
				1,
				3,
				2,
				3
			]),
			Int32Array.from([
				1,
				3,
				1,
				1,
				2,
				3
			]),
			Int32Array.from([
				1,
				3,
				1,
				3,
				2,
				1
			]),
			Int32Array.from([
				1,
				1,
				2,
				3,
				1,
				3
			]),
			Int32Array.from([
				1,
				3,
				2,
				1,
				1,
				3
			]),
			Int32Array.from([
				1,
				3,
				2,
				3,
				1,
				1
			]),
			Int32Array.from([
				2,
				1,
				1,
				3,
				1,
				3
			]),
			Int32Array.from([
				2,
				3,
				1,
				1,
				1,
				3
			]),
			Int32Array.from([
				2,
				3,
				1,
				3,
				1,
				1
			]),
			Int32Array.from([
				1,
				1,
				2,
				1,
				3,
				3
			]),
			Int32Array.from([
				1,
				1,
				2,
				3,
				3,
				1
			]),
			Int32Array.from([
				1,
				3,
				2,
				1,
				3,
				1
			]),
			Int32Array.from([
				1,
				1,
				3,
				1,
				2,
				3
			]),
			Int32Array.from([
				1,
				1,
				3,
				3,
				2,
				1
			]),
			Int32Array.from([
				1,
				3,
				3,
				1,
				2,
				1
			]),
			Int32Array.from([
				3,
				1,
				3,
				1,
				2,
				1
			]),
			Int32Array.from([
				2,
				1,
				1,
				3,
				3,
				1
			]),
			Int32Array.from([
				2,
				3,
				1,
				1,
				3,
				1
			]),
			Int32Array.from([
				2,
				1,
				3,
				1,
				1,
				3
			]),
			Int32Array.from([
				2,
				1,
				3,
				3,
				1,
				1
			]),
			Int32Array.from([
				2,
				1,
				3,
				1,
				3,
				1
			]),
			Int32Array.from([
				3,
				1,
				1,
				1,
				2,
				3
			]),
			Int32Array.from([
				3,
				1,
				1,
				3,
				2,
				1
			]),
			Int32Array.from([
				3,
				3,
				1,
				1,
				2,
				1
			]),
			Int32Array.from([
				3,
				1,
				2,
				1,
				1,
				3
			]),
			Int32Array.from([
				3,
				1,
				2,
				3,
				1,
				1
			]),
			Int32Array.from([
				3,
				3,
				2,
				1,
				1,
				1
			]),
			Int32Array.from([
				3,
				1,
				4,
				1,
				1,
				1
			]),
			Int32Array.from([
				2,
				2,
				1,
				4,
				1,
				1
			]),
			Int32Array.from([
				4,
				3,
				1,
				1,
				1,
				1
			]),
			Int32Array.from([
				1,
				1,
				1,
				2,
				2,
				4
			]),
			Int32Array.from([
				1,
				1,
				1,
				4,
				2,
				2
			]),
			Int32Array.from([
				1,
				2,
				1,
				1,
				2,
				4
			]),
			Int32Array.from([
				1,
				2,
				1,
				4,
				2,
				1
			]),
			Int32Array.from([
				1,
				4,
				1,
				1,
				2,
				2
			]),
			Int32Array.from([
				1,
				4,
				1,
				2,
				2,
				1
			]),
			Int32Array.from([
				1,
				1,
				2,
				2,
				1,
				4
			]),
			Int32Array.from([
				1,
				1,
				2,
				4,
				1,
				2
			]),
			Int32Array.from([
				1,
				2,
				2,
				1,
				1,
				4
			]),
			Int32Array.from([
				1,
				2,
				2,
				4,
				1,
				1
			]),
			Int32Array.from([
				1,
				4,
				2,
				1,
				1,
				2
			]),
			Int32Array.from([
				1,
				4,
				2,
				2,
				1,
				1
			]),
			Int32Array.from([
				2,
				4,
				1,
				2,
				1,
				1
			]),
			Int32Array.from([
				2,
				2,
				1,
				1,
				1,
				4
			]),
			Int32Array.from([
				4,
				1,
				3,
				1,
				1,
				1
			]),
			Int32Array.from([
				2,
				4,
				1,
				1,
				1,
				2
			]),
			Int32Array.from([
				1,
				3,
				4,
				1,
				1,
				1
			]),
			Int32Array.from([
				1,
				1,
				1,
				2,
				4,
				2
			]),
			Int32Array.from([
				1,
				2,
				1,
				1,
				4,
				2
			]),
			Int32Array.from([
				1,
				2,
				1,
				2,
				4,
				1
			]),
			Int32Array.from([
				1,
				1,
				4,
				2,
				1,
				2
			]),
			Int32Array.from([
				1,
				2,
				4,
				1,
				1,
				2
			]),
			Int32Array.from([
				1,
				2,
				4,
				2,
				1,
				1
			]),
			Int32Array.from([
				4,
				1,
				1,
				2,
				1,
				2
			]),
			Int32Array.from([
				4,
				2,
				1,
				1,
				1,
				2
			]),
			Int32Array.from([
				4,
				2,
				1,
				2,
				1,
				1
			]),
			Int32Array.from([
				2,
				1,
				2,
				1,
				4,
				1
			]),
			Int32Array.from([
				2,
				1,
				4,
				1,
				2,
				1
			]),
			Int32Array.from([
				4,
				1,
				2,
				1,
				2,
				1
			]),
			Int32Array.from([
				1,
				1,
				1,
				1,
				4,
				3
			]),
			Int32Array.from([
				1,
				1,
				1,
				3,
				4,
				1
			]),
			Int32Array.from([
				1,
				3,
				1,
				1,
				4,
				1
			]),
			Int32Array.from([
				1,
				1,
				4,
				1,
				1,
				3
			]),
			Int32Array.from([
				1,
				1,
				4,
				3,
				1,
				1
			]),
			Int32Array.from([
				4,
				1,
				1,
				1,
				1,
				3
			]),
			Int32Array.from([
				4,
				1,
				1,
				3,
				1,
				1
			]),
			Int32Array.from([
				1,
				1,
				3,
				1,
				4,
				1
			]),
			Int32Array.from([
				1,
				1,
				4,
				1,
				3,
				1
			]),
			Int32Array.from([
				3,
				1,
				1,
				1,
				4,
				1
			]),
			Int32Array.from([
				4,
				1,
				1,
				1,
				3,
				1
			]),
			Int32Array.from([
				2,
				1,
				1,
				4,
				1,
				2
			]),
			Int32Array.from([
				2,
				1,
				1,
				2,
				1,
				4
			]),
			Int32Array.from([
				2,
				1,
				1,
				2,
				3,
				2
			]),
			Int32Array.from([
				2,
				3,
				3,
				1,
				1,
				1,
				2
			])
		], j.MAX_AVG_VARIANCE = .25, j.MAX_INDIVIDUAL_VARIANCE = .7, j.CODE_SHIFT = 98, j.CODE_CODE_C = 99, j.CODE_CODE_B = 100, j.CODE_CODE_A = 101, j.CODE_FNC_1 = 102, j.CODE_FNC_2 = 97, j.CODE_FNC_3 = 96, j.CODE_FNC_4_A = 101, j.CODE_FNC_4_B = 100, j.CODE_START_A = 103, j.CODE_START_B = 104, j.CODE_START_C = 105, j.CODE_STOP = 106;
		class M extends A {
			constructor(e = !1, t = !1) {
				super(), this.usingCheckDigit = e, this.extendedMode = t, this.decodeRowResult = "", this.counters = /* @__PURE__ */ new Int32Array(9);
			}
			decodeRow(e, t, n) {
				let r = this.counters;
				r.fill(0), this.decodeRowResult = "";
				let i = M.findAsteriskPattern(t, r), a = t.getNextSet(i[1]), o = t.getSize(), s, l;
				do {
					M.recordPattern(t, a, r);
					let e = M.toNarrowWidePattern(r);
					if (e < 0) throw new C();
					s = M.patternToChar(e), this.decodeRowResult += s, l = a;
					for (let e of r) a += e;
					a = t.getNextSet(a);
				} while (s !== "*");
				this.decodeRowResult = this.decodeRowResult.substring(0, this.decodeRowResult.length - 1);
				let u = 0;
				for (let e of r) u += e;
				let d = a - l - u, f;
				if (a !== o && d * 2 < u) throw new C();
				if (this.usingCheckDigit) {
					let e = this.decodeRowResult.length - 1, t = 0;
					for (let n = 0; n < e; n++) t += M.ALPHABET_STRING.indexOf(this.decodeRowResult.charAt(n));
					if (this.decodeRowResult.charAt(e) !== M.ALPHABET_STRING.charAt(t % 43)) throw new c();
					this.decodeRowResult = this.decodeRowResult.substring(0, e);
				}
				if (this.decodeRowResult.length === 0) throw new C();
				f = this.extendedMode ? M.decodeExtended(this.decodeRowResult) : this.decodeRowResult;
				let p = (i[1] + i[0]) / 2, m = l + u / 2;
				return new ue(f, null, 0, [new k(p, e), new k(m, e)], T.CODE_39, (/* @__PURE__ */ new Date()).getTime());
			}
			static findAsteriskPattern(e, t) {
				let n = e.getSize(), r = e.getNextSet(0), i = 0, a = r, o = !1, s = t.length;
				for (let c = r; c < n; c++) if (e.get(c) !== o) t[i]++;
				else {
					if (i === s - 1) {
						if (this.toNarrowWidePattern(t) === M.ASTERISK_ENCODING && e.isRange(Math.max(0, a - Math.floor((c - a) / 2)), a, !1)) return [a, c];
						a += t[0] + t[1], t.copyWithin(0, 2, 2 + i - 1), t[i - 1] = 0, t[i] = 0, i--;
					} else i++;
					t[i] = 1, o = !o;
				}
				throw new C();
			}
			static toNarrowWidePattern(e) {
				let t = e.length, n = 0, r;
				do {
					let i = 0x7fffffff;
					for (let t of e) t < i && t > n && (i = t);
					n = i, r = 0;
					let a = 0, o = 0;
					for (let i = 0; i < t; i++) {
						let s = e[i];
						s > n && (o |= 1 << t - 1 - i, r++, a += s);
					}
					if (r === 3) {
						for (let i = 0; i < t && r > 0; i++) {
							let t = e[i];
							if (t > n && (r--, t * 2 >= a)) return -1;
						}
						return o;
					}
				} while (r > 3);
				return -1;
			}
			static patternToChar(e) {
				for (let t = 0; t < M.CHARACTER_ENCODINGS.length; t++) if (M.CHARACTER_ENCODINGS[t] === e) return M.ALPHABET_STRING.charAt(t);
				if (e === M.ASTERISK_ENCODING) return "*";
				throw new C();
			}
			static decodeExtended(e) {
				let t = e.length, n = "";
				for (let r = 0; r < t; r++) {
					let t = e.charAt(r);
					if (t === "+" || t === "$" || t === "%" || t === "/") {
						let i = e.charAt(r + 1), a = "\0";
						switch (t) {
							case "+":
								if (i >= "A" && i <= "Z") a = String.fromCharCode(i.charCodeAt(0) + 32);
								else throw new v();
								break;
							case "$":
								if (i >= "A" && i <= "Z") a = String.fromCharCode(i.charCodeAt(0) - 64);
								else throw new v();
								break;
							case "%":
								if (i >= "A" && i <= "E") a = String.fromCharCode(i.charCodeAt(0) - 38);
								else if (i >= "F" && i <= "J") a = String.fromCharCode(i.charCodeAt(0) - 11);
								else if (i >= "K" && i <= "O") a = String.fromCharCode(i.charCodeAt(0) + 16);
								else if (i >= "P" && i <= "T") a = String.fromCharCode(i.charCodeAt(0) + 43);
								else if (i === "U") a = "\0";
								else if (i === "V") a = "@";
								else if (i === "W") a = "`";
								else if (i === "X" || i === "Y" || i === "Z") a = "";
								else throw new v();
								break;
							case "/": if (i >= "A" && i <= "O") a = String.fromCharCode(i.charCodeAt(0) - 32);
							else if (i === "Z") a = ":";
							else throw new v();
						}
						n += a, r++;
					} else n += t;
				}
				return n;
			}
		}
		M.ALPHABET_STRING = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%", M.CHARACTER_ENCODINGS = [
			52,
			289,
			97,
			352,
			49,
			304,
			112,
			37,
			292,
			100,
			265,
			73,
			328,
			25,
			280,
			88,
			13,
			268,
			76,
			28,
			259,
			67,
			322,
			19,
			274,
			82,
			7,
			262,
			70,
			22,
			385,
			193,
			448,
			145,
			400,
			208,
			133,
			388,
			196,
			168,
			162,
			138,
			42
		], M.ASTERISK_ENCODING = 148;
		class N extends A {
			constructor() {
				super(...arguments), this.narrowLineWidth = -1;
			}
			decodeRow(e, t, n) {
				let r = this.decodeStart(t), i = this.decodeEnd(t), a = new S();
				N.decodeMiddle(t, r[1], i[0], a);
				let o = a.toString(), s = null;
				n != null && (s = n.get(_.ALLOWED_LENGTHS)), s ??= N.DEFAULT_ALLOWED_LENGTHS;
				let c = o.length, l = !1, u = 0;
				for (let e of s) {
					if (c === e) {
						l = !0;
						break;
					}
					e > u && (u = e);
				}
				if (!l && c > u && (l = !0), !l) throw new v();
				let d = [new k(r[1], e), new k(i[0], e)];
				return new ue(o, null, 0, d, T.ITF, (/* @__PURE__ */ new Date()).getTime());
			}
			static decodeMiddle(e, t, n, r) {
				let i = /* @__PURE__ */ new Int32Array(10), a = /* @__PURE__ */ new Int32Array(5), o = /* @__PURE__ */ new Int32Array(5);
				for (i.fill(0), a.fill(0), o.fill(0); t < n;) {
					A.recordPattern(e, t, i);
					for (let e = 0; e < 5; e++) {
						let t = 2 * e;
						a[e] = i[t], o[e] = i[t + 1];
					}
					let n = N.decodeDigit(a);
					r.append(n.toString()), n = this.decodeDigit(o), r.append(n.toString()), i.forEach(function(e) {
						t += e;
					});
				}
			}
			decodeStart(e) {
				let t = N.skipWhiteSpace(e), n = N.findGuardPattern(e, t, N.START_PATTERN);
				return this.narrowLineWidth = (n[1] - n[0]) / 4, this.validateQuietZone(e, n[0]), n;
			}
			validateQuietZone(e, t) {
				let n = this.narrowLineWidth * 10;
				n = n < t ? n : t;
				for (let r = t - 1; n > 0 && r >= 0 && !e.get(r); r--) n--;
				if (n !== 0) throw new C();
			}
			static skipWhiteSpace(e) {
				let t = e.getSize(), n = e.getNextSet(0);
				if (n === t) throw new C();
				return n;
			}
			decodeEnd(e) {
				e.reverse();
				try {
					let t = N.skipWhiteSpace(e), n;
					try {
						n = N.findGuardPattern(e, t, N.END_PATTERN_REVERSED[0]);
					} catch (r) {
						r instanceof C && (n = N.findGuardPattern(e, t, N.END_PATTERN_REVERSED[1]));
					}
					this.validateQuietZone(e, n[0]);
					let r = n[0];
					return n[0] = e.getSize() - n[1], n[1] = e.getSize() - r, n;
				} finally {
					e.reverse();
				}
			}
			static findGuardPattern(e, t, n) {
				let r = n.length, i = new Int32Array(r), a = e.getSize(), o = !1, s = 0, c = t;
				i.fill(0);
				for (let l = t; l < a; l++) if (e.get(l) !== o) i[s]++;
				else {
					if (s === r - 1) {
						if (A.patternMatchVariance(i, n, N.MAX_INDIVIDUAL_VARIANCE) < N.MAX_AVG_VARIANCE) return [c, l];
						c += i[0] + i[1], u.arraycopy(i, 2, i, 0, s - 1), i[s - 1] = 0, i[s] = 0, s--;
					} else s++;
					i[s] = 1, o = !o;
				}
				throw new C();
			}
			static decodeDigit(e) {
				let t = N.MAX_AVG_VARIANCE, n = -1, r = N.PATTERNS.length;
				for (let i = 0; i < r; i++) {
					let r = N.PATTERNS[i], a = A.patternMatchVariance(e, r, N.MAX_INDIVIDUAL_VARIANCE);
					a < t ? (t = a, n = i) : a === t && (n = -1);
				}
				if (n >= 0) return n % 10;
				throw new C();
			}
		}
		N.PATTERNS = [
			Int32Array.from([
				1,
				1,
				2,
				2,
				1
			]),
			Int32Array.from([
				2,
				1,
				1,
				1,
				2
			]),
			Int32Array.from([
				1,
				2,
				1,
				1,
				2
			]),
			Int32Array.from([
				2,
				2,
				1,
				1,
				1
			]),
			Int32Array.from([
				1,
				1,
				2,
				1,
				2
			]),
			Int32Array.from([
				2,
				1,
				2,
				1,
				1
			]),
			Int32Array.from([
				1,
				2,
				2,
				1,
				1
			]),
			Int32Array.from([
				1,
				1,
				1,
				2,
				2
			]),
			Int32Array.from([
				2,
				1,
				1,
				2,
				1
			]),
			Int32Array.from([
				1,
				2,
				1,
				2,
				1
			]),
			Int32Array.from([
				1,
				1,
				3,
				3,
				1
			]),
			Int32Array.from([
				3,
				1,
				1,
				1,
				3
			]),
			Int32Array.from([
				1,
				3,
				1,
				1,
				3
			]),
			Int32Array.from([
				3,
				3,
				1,
				1,
				1
			]),
			Int32Array.from([
				1,
				1,
				3,
				1,
				3
			]),
			Int32Array.from([
				3,
				1,
				3,
				1,
				1
			]),
			Int32Array.from([
				1,
				3,
				3,
				1,
				1
			]),
			Int32Array.from([
				1,
				1,
				1,
				3,
				3
			]),
			Int32Array.from([
				3,
				1,
				1,
				3,
				1
			]),
			Int32Array.from([
				1,
				3,
				1,
				3,
				1
			])
		], N.MAX_AVG_VARIANCE = .38, N.MAX_INDIVIDUAL_VARIANCE = .5, N.DEFAULT_ALLOWED_LENGTHS = [
			6,
			8,
			10,
			12,
			14
		], N.START_PATTERN = Int32Array.from([
			1,
			1,
			1,
			1
		]), N.END_PATTERN_REVERSED = [Int32Array.from([
			1,
			1,
			2
		]), Int32Array.from([
			1,
			1,
			3
		])];
		class dn extends A {
			constructor() {
				super(...arguments), this.decodeRowStringBuffer = "";
			}
			static findStartGuardPattern(e) {
				let t = !1, n, r = 0, i = Int32Array.from([
					0,
					0,
					0
				]);
				for (; !t;) {
					i = Int32Array.from([
						0,
						0,
						0
					]), n = dn.findGuardPattern(e, r, !1, this.START_END_PATTERN, i);
					let a = n[0];
					r = n[1];
					let o = a - (r - a);
					o >= 0 && (t = e.isRange(o, a, !1));
				}
				return n;
			}
			static checkChecksum(e) {
				return dn.checkStandardUPCEANChecksum(e);
			}
			static checkStandardUPCEANChecksum(e) {
				let t = e.length;
				if (t === 0) return !1;
				let n = parseInt(e.charAt(t - 1), 10);
				return dn.getStandardUPCEANChecksum(e.substring(0, t - 1)) === n;
			}
			static getStandardUPCEANChecksum(e) {
				let t = e.length, n = 0;
				for (let r = t - 1; r >= 0; r -= 2) {
					let t = e.charAt(r).charCodeAt(0) - 48;
					if (t < 0 || t > 9) throw new v();
					n += t;
				}
				n *= 3;
				for (let r = t - 2; r >= 0; r -= 2) {
					let t = e.charAt(r).charCodeAt(0) - 48;
					if (t < 0 || t > 9) throw new v();
					n += t;
				}
				return (1e3 - n) % 10;
			}
			static decodeEnd(e, t) {
				return dn.findGuardPattern(e, t, !1, dn.START_END_PATTERN, new Int32Array(dn.START_END_PATTERN.length).fill(0));
			}
			static findGuardPatternWithoutCounters(e, t, n, r) {
				return this.findGuardPattern(e, t, n, r, new Int32Array(r.length));
			}
			static findGuardPattern(e, t, n, r, i) {
				let a = e.getSize();
				t = n ? e.getNextUnset(t) : e.getNextSet(t);
				let o = 0, s = t, c = r.length, l = n;
				for (let n = t; n < a; n++) if (e.get(n) !== l) i[o]++;
				else {
					if (o === c - 1) {
						if (A.patternMatchVariance(i, r, dn.MAX_INDIVIDUAL_VARIANCE) < dn.MAX_AVG_VARIANCE) return Int32Array.from([s, n]);
						s += i[0] + i[1];
						let e = i.slice(2, i.length - 1);
						for (let t = 0; t < o - 1; t++) i[t] = e[t];
						i[o - 1] = 0, i[o] = 0, o--;
					} else o++;
					i[o] = 1, l = !l;
				}
				throw new C();
			}
			static decodeDigit(e, t, n, r) {
				this.recordPattern(e, n, t);
				let i = this.MAX_AVG_VARIANCE, a = -1, o = r.length;
				for (let e = 0; e < o; e++) {
					let n = r[e], o = A.patternMatchVariance(t, n, dn.MAX_INDIVIDUAL_VARIANCE);
					o < i && (i = o, a = e);
				}
				if (a >= 0) return a;
				throw new C();
			}
		}
		dn.MAX_AVG_VARIANCE = .48, dn.MAX_INDIVIDUAL_VARIANCE = .7, dn.START_END_PATTERN = Int32Array.from([
			1,
			1,
			1
		]), dn.MIDDLE_PATTERN = Int32Array.from([
			1,
			1,
			1,
			1,
			1
		]), dn.END_PATTERN = Int32Array.from([
			1,
			1,
			1,
			1,
			1,
			1
		]), dn.L_PATTERNS = [
			Int32Array.from([
				3,
				2,
				1,
				1
			]),
			Int32Array.from([
				2,
				2,
				2,
				1
			]),
			Int32Array.from([
				2,
				1,
				2,
				2
			]),
			Int32Array.from([
				1,
				4,
				1,
				1
			]),
			Int32Array.from([
				1,
				1,
				3,
				2
			]),
			Int32Array.from([
				1,
				2,
				3,
				1
			]),
			Int32Array.from([
				1,
				1,
				1,
				4
			]),
			Int32Array.from([
				1,
				3,
				1,
				2
			]),
			Int32Array.from([
				1,
				2,
				1,
				3
			]),
			Int32Array.from([
				3,
				1,
				1,
				2
			])
		];
		class er {
			constructor() {
				this.CHECK_DIGIT_ENCODINGS = [
					24,
					20,
					18,
					17,
					12,
					6,
					3,
					10,
					9,
					5
				], this.decodeMiddleCounters = Int32Array.from([
					0,
					0,
					0,
					0
				]), this.decodeRowStringBuffer = "";
			}
			decodeRow(e, t, n) {
				let r = this.decodeRowStringBuffer, i = this.decodeMiddle(t, n, r), a = r.toString(), o = er.parseExtensionString(a), s = [new k((n[0] + n[1]) / 2, e), new k(i, e)], c = new ue(a, null, 0, s, T.UPC_EAN_EXTENSION, (/* @__PURE__ */ new Date()).getTime());
				return o != null && c.putAllMetadata(o), c;
			}
			decodeMiddle(e, t, n) {
				let r = this.decodeMiddleCounters;
				r[0] = 0, r[1] = 0, r[2] = 0, r[3] = 0;
				let i = e.getSize(), a = t[1], o = 0;
				for (let t = 0; t < 5 && a < i; t++) {
					let i = dn.decodeDigit(e, r, a, dn.L_AND_G_PATTERNS);
					n += String.fromCharCode(48 + i % 10);
					for (let e of r) a += e;
					i >= 10 && (o |= 1 << 4 - t), t !== 4 && (a = e.getNextSet(a), a = e.getNextUnset(a));
				}
				if (n.length !== 5) throw new C();
				let s = this.determineCheckDigit(o);
				if (er.extensionChecksum(n.toString()) !== s) throw new C();
				return a;
			}
			static extensionChecksum(e) {
				let t = e.length, n = 0;
				for (let r = t - 2; r >= 0; r -= 2) n += e.charAt(r).charCodeAt(0) - 48;
				n *= 3;
				for (let r = t - 1; r >= 0; r -= 2) n += e.charAt(r).charCodeAt(0) - 48;
				return (n *= 3) % 10;
			}
			determineCheckDigit(e) {
				for (let t = 0; t < 10; t++) if (e === this.CHECK_DIGIT_ENCODINGS[t]) return t;
				throw new C();
			}
			static parseExtensionString(e) {
				if (e.length !== 5) return null;
				let t = er.parseExtension5String(e);
				return t == null ? null : /* @__PURE__ */ new Map([[tt.SUGGESTED_PRICE, t]]);
			}
			static parseExtension5String(e) {
				let t;
				switch (e.charAt(0)) {
					case "0":
						t = "£";
						break;
					case "5":
						t = "$";
						break;
					case "9":
						switch (e) {
							case "90000": return null;
							case "99991": return "0.00";
							case "99990": return "Used";
						}
						t = "";
						break;
					default: t = "";
				}
				let n = parseInt(e.substring(1)), r = (n / 100).toString(), i = n % 100, a = i < 10 ? "0" + i : i.toString();
				return t + r + "." + a;
			}
		}
		class tr {
			constructor() {
				this.decodeMiddleCounters = Int32Array.from([
					0,
					0,
					0,
					0
				]), this.decodeRowStringBuffer = "";
			}
			decodeRow(e, t, n) {
				let r = this.decodeRowStringBuffer, i = this.decodeMiddle(t, n, r), a = r.toString(), o = tr.parseExtensionString(a), s = [new k((n[0] + n[1]) / 2, e), new k(i, e)], c = new ue(a, null, 0, s, T.UPC_EAN_EXTENSION, (/* @__PURE__ */ new Date()).getTime());
				return o != null && c.putAllMetadata(o), c;
			}
			decodeMiddle(e, t, n) {
				let r = this.decodeMiddleCounters;
				r[0] = 0, r[1] = 0, r[2] = 0, r[3] = 0;
				let i = e.getSize(), a = t[1], o = 0;
				for (let t = 0; t < 2 && a < i; t++) {
					let i = dn.decodeDigit(e, r, a, dn.L_AND_G_PATTERNS);
					n += String.fromCharCode(48 + i % 10);
					for (let e of r) a += e;
					i >= 10 && (o |= 1 << 1 - t), t !== 1 && (a = e.getNextSet(a), a = e.getNextUnset(a));
				}
				if (n.length !== 2 || parseInt(n.toString()) % 4 !== o) throw new C();
				return a;
			}
			static parseExtensionString(e) {
				return e.length === 2 ? /* @__PURE__ */ new Map([[tt.ISSUE_NUMBER, parseInt(e)]]) : null;
			}
		}
		class nr {
			static decodeRow(e, t, n) {
				let r = dn.findGuardPattern(t, n, !1, this.EXTENSION_START_PATTERN, new Int32Array(this.EXTENSION_START_PATTERN.length).fill(0));
				try {
					return new er().decodeRow(e, t, r);
				} catch {
					return new tr().decodeRow(e, t, r);
				}
			}
		}
		nr.EXTENSION_START_PATTERN = Int32Array.from([
			1,
			1,
			2
		]);
		class P extends dn {
			constructor() {
				super(), this.decodeRowStringBuffer = "", P.L_AND_G_PATTERNS = P.L_PATTERNS.map((e) => Int32Array.from(e));
				for (let e = 10; e < 20; e++) {
					let t = P.L_PATTERNS[e - 10], n = new Int32Array(t.length);
					for (let e = 0; e < t.length; e++) n[e] = t[t.length - e - 1];
					P.L_AND_G_PATTERNS[e] = n;
				}
			}
			decodeRow(e, t, n) {
				let r = P.findStartGuardPattern(t), i = n == null ? null : n.get(_.NEED_RESULT_POINT_CALLBACK);
				if (i != null) {
					let t = new k((r[0] + r[1]) / 2, e);
					i.foundPossibleResultPoint(t);
				}
				let a = this.decodeMiddle(t, r, this.decodeRowStringBuffer), o = a.rowOffset, s = a.resultString;
				if (i != null) {
					let t = new k(o, e);
					i.foundPossibleResultPoint(t);
				}
				let l = this.decodeEnd(t, o);
				if (i != null) {
					let t = new k((l[0] + l[1]) / 2, e);
					i.foundPossibleResultPoint(t);
				}
				let u = l[1], d = u + (u - l[0]);
				if (d >= t.getSize() || !t.isRange(u, d, !1)) throw new C();
				let f = s.toString();
				if (f.length < 8) throw new v();
				if (!P.checkChecksum(f)) throw new c();
				let p = (r[1] + r[0]) / 2, m = (l[1] + l[0]) / 2, h = this.getBarcodeFormat(), g = [new k(p, e), new k(m, e)], y = new ue(f, null, 0, g, h, (/* @__PURE__ */ new Date()).getTime()), b = 0;
				try {
					let n = nr.decodeRow(e, t, l[1]);
					y.putMetadata(tt.UPC_EAN_EXTENSION, n.getText()), y.putAllMetadata(n.getResultMetadata()), y.addResultPoints(n.getResultPoints()), b = n.getText().length;
				} catch {}
				let ee = n == null ? null : n.get(_.ALLOWED_EAN_EXTENSIONS);
				if (ee != null) {
					let e = !1;
					for (let t in ee) if (b.toString() === t) {
						e = !0;
						break;
					}
					if (!e) throw new C();
				}
				return y;
			}
			decodeEnd(e, t) {
				return P.findGuardPattern(e, t, !1, P.START_END_PATTERN, new Int32Array(P.START_END_PATTERN.length).fill(0));
			}
			static checkChecksum(e) {
				return P.checkStandardUPCEANChecksum(e);
			}
			static checkStandardUPCEANChecksum(e) {
				let t = e.length;
				if (t === 0) return !1;
				let n = parseInt(e.charAt(t - 1), 10);
				return P.getStandardUPCEANChecksum(e.substring(0, t - 1)) === n;
			}
			static getStandardUPCEANChecksum(e) {
				let t = e.length, n = 0;
				for (let r = t - 1; r >= 0; r -= 2) {
					let t = e.charAt(r).charCodeAt(0) - 48;
					if (t < 0 || t > 9) throw new v();
					n += t;
				}
				n *= 3;
				for (let r = t - 2; r >= 0; r -= 2) {
					let t = e.charAt(r).charCodeAt(0) - 48;
					if (t < 0 || t > 9) throw new v();
					n += t;
				}
				return (1e3 - n) % 10;
			}
		}
		class rr extends P {
			constructor() {
				super(), this.decodeMiddleCounters = Int32Array.from([
					0,
					0,
					0,
					0
				]);
			}
			decodeMiddle(e, t, n) {
				let r = this.decodeMiddleCounters;
				r[0] = 0, r[1] = 0, r[2] = 0, r[3] = 0;
				let i = e.getSize(), a = t[1], o = 0;
				for (let t = 0; t < 6 && a < i; t++) {
					let i = P.decodeDigit(e, r, a, P.L_AND_G_PATTERNS);
					n += String.fromCharCode(48 + i % 10);
					for (let e of r) a += e;
					i >= 10 && (o |= 1 << 5 - t);
				}
				n = rr.determineFirstDigit(n, o), a = P.findGuardPattern(e, a, !0, P.MIDDLE_PATTERN, new Int32Array(P.MIDDLE_PATTERN.length).fill(0))[1];
				for (let t = 0; t < 6 && a < i; t++) {
					let t = P.decodeDigit(e, r, a, P.L_PATTERNS);
					n += String.fromCharCode(48 + t);
					for (let e of r) a += e;
				}
				return {
					rowOffset: a,
					resultString: n
				};
			}
			getBarcodeFormat() {
				return T.EAN_13;
			}
			static determineFirstDigit(e, t) {
				for (let n = 0; n < 10; n++) if (t === this.FIRST_DIGIT_ENCODINGS[n]) return e = String.fromCharCode(48 + n) + e;
				throw new C();
			}
		}
		rr.FIRST_DIGIT_ENCODINGS = [
			0,
			11,
			13,
			14,
			19,
			25,
			28,
			21,
			22,
			26
		];
		class ir extends P {
			constructor() {
				super(), this.decodeMiddleCounters = Int32Array.from([
					0,
					0,
					0,
					0
				]);
			}
			decodeMiddle(e, t, n) {
				let r = this.decodeMiddleCounters;
				r[0] = 0, r[1] = 0, r[2] = 0, r[3] = 0;
				let i = e.getSize(), a = t[1];
				for (let t = 0; t < 4 && a < i; t++) {
					let t = P.decodeDigit(e, r, a, P.L_PATTERNS);
					n += String.fromCharCode(48 + t);
					for (let e of r) a += e;
				}
				a = P.findGuardPattern(e, a, !0, P.MIDDLE_PATTERN, new Int32Array(P.MIDDLE_PATTERN.length).fill(0))[1];
				for (let t = 0; t < 4 && a < i; t++) {
					let t = P.decodeDigit(e, r, a, P.L_PATTERNS);
					n += String.fromCharCode(48 + t);
					for (let e of r) a += e;
				}
				return {
					rowOffset: a,
					resultString: n
				};
			}
			getBarcodeFormat() {
				return T.EAN_8;
			}
		}
		class ar extends P {
			constructor() {
				super(...arguments), this.ean13Reader = new rr();
			}
			getBarcodeFormat() {
				return T.UPC_A;
			}
			decode(e, t) {
				return this.maybeReturnResult(this.ean13Reader.decode(e));
			}
			decodeRow(e, t, n) {
				return this.maybeReturnResult(this.ean13Reader.decodeRow(e, t, n));
			}
			decodeMiddle(e, t, n) {
				return this.ean13Reader.decodeMiddle(e, t, n);
			}
			maybeReturnResult(e) {
				let t = e.getText();
				if (t.charAt(0) === "0") {
					let n = new ue(t.substring(1), null, null, e.getResultPoints(), T.UPC_A);
					return e.getResultMetadata() != null && n.putAllMetadata(e.getResultMetadata()), n;
				}
				throw new C();
			}
			reset() {
				this.ean13Reader.reset();
			}
		}
		class or extends P {
			constructor() {
				super(), this.decodeMiddleCounters = /* @__PURE__ */ new Int32Array(4);
			}
			decodeMiddle(e, t, n) {
				let r = this.decodeMiddleCounters.map((e) => e);
				r[0] = 0, r[1] = 0, r[2] = 0, r[3] = 0;
				let i = e.getSize(), a = t[1], o = 0;
				for (let t = 0; t < 6 && a < i; t++) {
					let i = or.decodeDigit(e, r, a, or.L_AND_G_PATTERNS);
					n += String.fromCharCode(48 + i % 10);
					for (let e of r) a += e;
					i >= 10 && (o |= 1 << 5 - t);
				}
				let s = or.determineNumSysAndCheckDigit(n, o);
				return {
					rowOffset: a,
					resultString: s
				};
			}
			decodeEnd(e, t) {
				return or.findGuardPatternWithoutCounters(e, t, !0, or.MIDDLE_END_PATTERN);
			}
			checkChecksum(e) {
				return P.checkChecksum(or.convertUPCEtoUPCA(e));
			}
			static determineNumSysAndCheckDigit(e, t) {
				for (let n = 0; n <= 1; n++) for (let r = 0; r < 10; r++) if (t === this.NUMSYS_AND_CHECK_DIGIT_PATTERNS[n][r]) {
					let t = String.fromCharCode(48 + n), i = String.fromCharCode(48 + r);
					return t + e + i;
				}
				throw C.getNotFoundInstance();
			}
			getBarcodeFormat() {
				return T.UPC_E;
			}
			static convertUPCEtoUPCA(e) {
				let t = e.slice(1, 7).split("").map((e) => e.charCodeAt(0)), n = new S();
				n.append(e.charAt(0));
				let r = t[5];
				switch (r) {
					case 0:
					case 1:
					case 2:
						n.appendChars(t, 0, 2), n.append(r), n.append("0000"), n.appendChars(t, 2, 3);
						break;
					case 3:
						n.appendChars(t, 0, 3), n.append("00000"), n.appendChars(t, 3, 2);
						break;
					case 4:
						n.appendChars(t, 0, 4), n.append("00000"), n.append(t[4]);
						break;
					default: n.appendChars(t, 0, 5), n.append("0000"), n.append(r);
				}
				return e.length >= 8 && n.append(e.charAt(7)), n.toString();
			}
		}
		or.MIDDLE_END_PATTERN = Int32Array.from([
			1,
			1,
			1,
			1,
			1,
			1
		]), or.NUMSYS_AND_CHECK_DIGIT_PATTERNS = [Int32Array.from([
			56,
			52,
			50,
			49,
			44,
			38,
			35,
			42,
			41,
			37
		]), Int32Array.from([
			7,
			11,
			13,
			14,
			19,
			25,
			28,
			21,
			22,
			26
		])];
		class sr extends A {
			constructor(e) {
				super();
				let n = e == null ? null : e.get(_.POSSIBLE_FORMATS), r = [];
				t(n) ? (r.push(new rr()), r.push(new ar()), r.push(new ir()), r.push(new or())) : (n.indexOf(T.EAN_13) > -1 && r.push(new rr()), n.indexOf(T.UPC_A) > -1 && r.push(new ar()), n.indexOf(T.EAN_8) > -1 && r.push(new ir()), n.indexOf(T.UPC_E) > -1 && r.push(new or())), this.readers = r;
			}
			decodeRow(e, t, n) {
				for (let r of this.readers) try {
					let i = r.decodeRow(e, t, n), a = i.getBarcodeFormat() === T.EAN_13 && i.getText().charAt(0) === "0", o = n == null ? null : n.get(_.POSSIBLE_FORMATS), s = o == null || o.includes(T.UPC_A);
					if (a && s) {
						let e = i.getRawBytes(), t = new ue(i.getText().substring(1), e, e ? e.length : null, i.getResultPoints(), T.UPC_A);
						return t.putAllMetadata(i.getResultMetadata()), t;
					}
					return i;
				} catch {}
				throw new C();
			}
			reset() {
				for (let e of this.readers) e.reset();
			}
		}
		class cr extends A {
			constructor() {
				super(), this.decodeFinderCounters = /* @__PURE__ */ new Int32Array(4), this.dataCharacterCounters = /* @__PURE__ */ new Int32Array(8), this.oddRoundingErrors = [
					,
					,
					,
					,
				], this.evenRoundingErrors = [
					,
					,
					,
					,
				], this.oddCounts = Array(this.dataCharacterCounters.length / 2), this.evenCounts = Array(this.dataCharacterCounters.length / 2);
			}
			getDecodeFinderCounters() {
				return this.decodeFinderCounters;
			}
			getDataCharacterCounters() {
				return this.dataCharacterCounters;
			}
			getOddRoundingErrors() {
				return this.oddRoundingErrors;
			}
			getEvenRoundingErrors() {
				return this.evenRoundingErrors;
			}
			getOddCounts() {
				return this.oddCounts;
			}
			getEvenCounts() {
				return this.evenCounts;
			}
			parseFinderValue(e, t) {
				for (let n = 0; n < t.length; n++) if (A.patternMatchVariance(e, t[n], cr.MAX_INDIVIDUAL_VARIANCE) < cr.MAX_AVG_VARIANCE) return n;
				throw new C();
			}
			static count(e) {
				return O.sum(new Int32Array(e));
			}
			static increment(e, t) {
				let n = 0, r = t[0];
				for (let i = 1; i < e.length; i++) t[i] > r && (r = t[i], n = i);
				e[n]++;
			}
			static decrement(e, t) {
				let n = 0, r = t[0];
				for (let i = 1; i < e.length; i++) t[i] < r && (r = t[i], n = i);
				e[n]--;
			}
			static isFinderPattern(e) {
				let t = e[0] + e[1], n = t / (t + e[2] + e[3]);
				if (n >= cr.MIN_FINDER_PATTERN_RATIO && n <= cr.MAX_FINDER_PATTERN_RATIO) {
					let t = 2 ** 53 - 1, n = -(2 ** 53 - 1);
					for (let r of e) r > n && (n = r), r < t && (t = r);
					return n < 10 * t;
				}
				return !1;
			}
		}
		cr.MAX_AVG_VARIANCE = .2, cr.MAX_INDIVIDUAL_VARIANCE = .45, cr.MIN_FINDER_PATTERN_RATIO = 9.5 / 12, cr.MAX_FINDER_PATTERN_RATIO = 12.5 / 14;
		class lr {
			constructor(e, t) {
				this.value = e, this.checksumPortion = t;
			}
			getValue() {
				return this.value;
			}
			getChecksumPortion() {
				return this.checksumPortion;
			}
			toString() {
				return this.value + "(" + this.checksumPortion + ")";
			}
			equals(e) {
				return e instanceof lr && this.value === e.value && this.checksumPortion === e.checksumPortion;
			}
			hashCode() {
				return this.value ^ this.checksumPortion;
			}
		}
		class ur {
			constructor(e, t, n, r, i) {
				this.value = e, this.startEnd = t, this.value = e, this.startEnd = t, this.resultPoints = [], this.resultPoints.push(new k(n, i)), this.resultPoints.push(new k(r, i));
			}
			getValue() {
				return this.value;
			}
			getStartEnd() {
				return this.startEnd;
			}
			getResultPoints() {
				return this.resultPoints;
			}
			equals(e) {
				return e instanceof ur && this.value === e.value;
			}
			hashCode() {
				return this.value;
			}
		}
		class dr {
			constructor() {}
			static getRSSvalue(e, t, n) {
				let r = 0;
				for (let t of e) r += t;
				let i = 0, a = 0, o = e.length;
				for (let s = 0; s < o - 1; s++) {
					let c = 1;
					for (a |= 1 << s; c < e[s]; c++, a &= ~(1 << s)) {
						let e = dr.combins(r - c - 1, o - s - 2);
						if (n && a === 0 && r - c - (o - s - 1) >= o - s - 1 && (e -= dr.combins(r - c - (o - s), o - s - 2)), o - s - 1 > 1) {
							let n = 0;
							for (let e = r - c - (o - s - 2); e > t; e--) n += dr.combins(r - c - e - 1, o - s - 3);
							e -= n * (o - 1 - s);
						} else r - c > t && e--;
						i += e;
					}
					r -= c;
				}
				return i;
			}
			static combins(e, t) {
				let n, r;
				e - t > t ? (r = t, n = e - t) : (r = e - t, n = t);
				let i = 1, a = 1;
				for (let t = e; t > n; t--) i *= t, a <= r && (i /= a, a++);
				for (; a <= r;) i /= a, a++;
				return i;
			}
		}
		class ei {
			static buildBitArray(e) {
				let t = e.length * 2 - 1;
				e[e.length - 1].getRightChar() ?? --t;
				let n = 12 * t, r = new h(n), i = 0, a = e[0].getRightChar().getValue();
				for (let e = 11; e >= 0; --e) a & 1 << e && r.set(i), i++;
				for (let t = 1; t < e.length; ++t) {
					let n = e[t], a = n.getLeftChar().getValue();
					for (let e = 11; e >= 0; --e) a & 1 << e && r.set(i), i++;
					if (n.getRightChar() != null) {
						let e = n.getRightChar().getValue();
						for (let t = 11; t >= 0; --t) e & 1 << t && r.set(i), i++;
					}
				}
				return r;
			}
		}
		class ti {
			constructor(e, t) {
				t ? this.decodedInformation = null : (this.finished = e, this.decodedInformation = t);
			}
			getDecodedInformation() {
				return this.decodedInformation;
			}
			isFinished() {
				return this.finished;
			}
		}
		class ni {
			constructor(e) {
				this.newPosition = e;
			}
			getNewPosition() {
				return this.newPosition;
			}
		}
		class ri extends ni {
			constructor(e, t) {
				super(e), this.value = t;
			}
			getValue() {
				return this.value;
			}
			isFNC1() {
				return this.value === ri.FNC1;
			}
		}
		ri.FNC1 = "$";
		class ii extends ni {
			constructor(e, t, n) {
				super(e), n ? (this.remaining = !0, this.remainingValue = this.remainingValue) : (this.remaining = !1, this.remainingValue = 0), this.newString = t;
			}
			getNewString() {
				return this.newString;
			}
			isRemaining() {
				return this.remaining;
			}
			getRemainingValue() {
				return this.remainingValue;
			}
		}
		class ai extends ni {
			constructor(e, t, n) {
				if (super(e), t < 0 || t > 10 || n < 0 || n > 10) throw new v();
				this.firstDigit = t, this.secondDigit = n;
			}
			getFirstDigit() {
				return this.firstDigit;
			}
			getSecondDigit() {
				return this.secondDigit;
			}
			getValue() {
				return this.firstDigit * 10 + this.secondDigit;
			}
			isFirstDigitFNC1() {
				return this.firstDigit === ai.FNC1;
			}
			isSecondDigitFNC1() {
				return this.secondDigit === ai.FNC1;
			}
			isAnyFNC1() {
				return this.firstDigit === ai.FNC1 || this.secondDigit === ai.FNC1;
			}
		}
		ai.FNC1 = 10;
		class F {
			constructor() {}
			static parseFieldsInGeneralPurpose(e) {
				if (!e) return null;
				if (e.length < 2) throw new C();
				let t = e.substring(0, 2);
				for (let n of F.TWO_DIGIT_DATA_LENGTH) if (n[0] === t) return n[1] === F.VARIABLE_LENGTH ? F.processVariableAI(2, n[2], e) : F.processFixedAI(2, n[1], e);
				if (e.length < 3) throw new C();
				let n = e.substring(0, 3);
				for (let t of F.THREE_DIGIT_DATA_LENGTH) if (t[0] === n) return t[1] === F.VARIABLE_LENGTH ? F.processVariableAI(3, t[2], e) : F.processFixedAI(3, t[1], e);
				for (let t of F.THREE_DIGIT_PLUS_DIGIT_DATA_LENGTH) if (t[0] === n) return t[1] === F.VARIABLE_LENGTH ? F.processVariableAI(4, t[2], e) : F.processFixedAI(4, t[1], e);
				if (e.length < 4) throw new C();
				let r = e.substring(0, 4);
				for (let t of F.FOUR_DIGIT_DATA_LENGTH) if (t[0] === r) return t[1] === F.VARIABLE_LENGTH ? F.processVariableAI(4, t[2], e) : F.processFixedAI(4, t[1], e);
				throw new C();
			}
			static processFixedAI(e, t, n) {
				if (n.length < e) throw new C();
				let r = n.substring(0, e);
				if (n.length < e + t) throw new C();
				let i = n.substring(e, e + t), a = n.substring(e + t), o = "(" + r + ")" + i, s = F.parseFieldsInGeneralPurpose(a);
				return s == null ? o : o + s;
			}
			static processVariableAI(e, t, n) {
				let r = n.substring(0, e), i;
				i = n.length < e + t ? n.length : e + t;
				let a = n.substring(e, i), o = n.substring(i), s = "(" + r + ")" + a, c = F.parseFieldsInGeneralPurpose(o);
				return c == null ? s : s + c;
			}
		}
		F.VARIABLE_LENGTH = [], F.TWO_DIGIT_DATA_LENGTH = [
			["00", 18],
			["01", 14],
			["02", 14],
			[
				"10",
				F.VARIABLE_LENGTH,
				20
			],
			["11", 6],
			["12", 6],
			["13", 6],
			["15", 6],
			["17", 6],
			["20", 2],
			[
				"21",
				F.VARIABLE_LENGTH,
				20
			],
			[
				"22",
				F.VARIABLE_LENGTH,
				29
			],
			[
				"30",
				F.VARIABLE_LENGTH,
				8
			],
			[
				"37",
				F.VARIABLE_LENGTH,
				8
			],
			[
				"90",
				F.VARIABLE_LENGTH,
				30
			],
			[
				"91",
				F.VARIABLE_LENGTH,
				30
			],
			[
				"92",
				F.VARIABLE_LENGTH,
				30
			],
			[
				"93",
				F.VARIABLE_LENGTH,
				30
			],
			[
				"94",
				F.VARIABLE_LENGTH,
				30
			],
			[
				"95",
				F.VARIABLE_LENGTH,
				30
			],
			[
				"96",
				F.VARIABLE_LENGTH,
				30
			],
			[
				"97",
				F.VARIABLE_LENGTH,
				3
			],
			[
				"98",
				F.VARIABLE_LENGTH,
				30
			],
			[
				"99",
				F.VARIABLE_LENGTH,
				30
			]
		], F.THREE_DIGIT_DATA_LENGTH = [
			[
				"240",
				F.VARIABLE_LENGTH,
				30
			],
			[
				"241",
				F.VARIABLE_LENGTH,
				30
			],
			[
				"242",
				F.VARIABLE_LENGTH,
				6
			],
			[
				"250",
				F.VARIABLE_LENGTH,
				30
			],
			[
				"251",
				F.VARIABLE_LENGTH,
				30
			],
			[
				"253",
				F.VARIABLE_LENGTH,
				17
			],
			[
				"254",
				F.VARIABLE_LENGTH,
				20
			],
			[
				"400",
				F.VARIABLE_LENGTH,
				30
			],
			[
				"401",
				F.VARIABLE_LENGTH,
				30
			],
			["402", 17],
			[
				"403",
				F.VARIABLE_LENGTH,
				30
			],
			["410", 13],
			["411", 13],
			["412", 13],
			["413", 13],
			["414", 13],
			[
				"420",
				F.VARIABLE_LENGTH,
				20
			],
			[
				"421",
				F.VARIABLE_LENGTH,
				15
			],
			["422", 3],
			[
				"423",
				F.VARIABLE_LENGTH,
				15
			],
			["424", 3],
			["425", 3],
			["426", 3]
		], F.THREE_DIGIT_PLUS_DIGIT_DATA_LENGTH = [
			["310", 6],
			["311", 6],
			["312", 6],
			["313", 6],
			["314", 6],
			["315", 6],
			["316", 6],
			["320", 6],
			["321", 6],
			["322", 6],
			["323", 6],
			["324", 6],
			["325", 6],
			["326", 6],
			["327", 6],
			["328", 6],
			["329", 6],
			["330", 6],
			["331", 6],
			["332", 6],
			["333", 6],
			["334", 6],
			["335", 6],
			["336", 6],
			["340", 6],
			["341", 6],
			["342", 6],
			["343", 6],
			["344", 6],
			["345", 6],
			["346", 6],
			["347", 6],
			["348", 6],
			["349", 6],
			["350", 6],
			["351", 6],
			["352", 6],
			["353", 6],
			["354", 6],
			["355", 6],
			["356", 6],
			["357", 6],
			["360", 6],
			["361", 6],
			["362", 6],
			["363", 6],
			["364", 6],
			["365", 6],
			["366", 6],
			["367", 6],
			["368", 6],
			["369", 6],
			[
				"390",
				F.VARIABLE_LENGTH,
				15
			],
			[
				"391",
				F.VARIABLE_LENGTH,
				18
			],
			[
				"392",
				F.VARIABLE_LENGTH,
				15
			],
			[
				"393",
				F.VARIABLE_LENGTH,
				18
			],
			[
				"703",
				F.VARIABLE_LENGTH,
				30
			]
		], F.FOUR_DIGIT_DATA_LENGTH = [
			["7001", 13],
			[
				"7002",
				F.VARIABLE_LENGTH,
				30
			],
			["7003", 10],
			["8001", 14],
			[
				"8002",
				F.VARIABLE_LENGTH,
				20
			],
			[
				"8003",
				F.VARIABLE_LENGTH,
				30
			],
			[
				"8004",
				F.VARIABLE_LENGTH,
				30
			],
			["8005", 6],
			["8006", 18],
			[
				"8007",
				F.VARIABLE_LENGTH,
				30
			],
			[
				"8008",
				F.VARIABLE_LENGTH,
				12
			],
			["8018", 18],
			[
				"8020",
				F.VARIABLE_LENGTH,
				25
			],
			["8100", 6],
			["8101", 10],
			["8102", 2],
			[
				"8110",
				F.VARIABLE_LENGTH,
				70
			],
			[
				"8200",
				F.VARIABLE_LENGTH,
				70
			]
		];
		class oi {
			constructor(e) {
				this.buffer = new S(), this.information = e;
			}
			decodeAllCodes(e, t) {
				let n = t, r = null;
				do {
					let t = this.decodeGeneralPurposeField(n, r), i = F.parseFieldsInGeneralPurpose(t.getNewString());
					if (i != null && e.append(i), r = t.isRemaining() ? "" + t.getRemainingValue() : null, n === t.getNewPosition()) break;
					n = t.getNewPosition();
				} while (1);
				return e.toString();
			}
			isStillNumeric(e) {
				if (e + 7 > this.information.getSize()) return e + 4 <= this.information.getSize();
				for (let t = e; t < e + 3; ++t) if (this.information.get(t)) return !0;
				return this.information.get(e + 3);
			}
			decodeNumeric(e) {
				if (e + 7 > this.information.getSize()) {
					let t = this.extractNumericValueFromBitArray(e, 4);
					return t === 0 ? new ai(this.information.getSize(), ai.FNC1, ai.FNC1) : new ai(this.information.getSize(), t - 1, ai.FNC1);
				}
				let t = this.extractNumericValueFromBitArray(e, 7), n = (t - 8) / 11, r = (t - 8) % 11;
				return new ai(e + 7, n, r);
			}
			extractNumericValueFromBitArray(e, t) {
				return oi.extractNumericValueFromBitArray(this.information, e, t);
			}
			static extractNumericValueFromBitArray(e, t, n) {
				let r = 0;
				for (let i = 0; i < n; ++i) e.get(t + i) && (r |= 1 << n - i - 1);
				return r;
			}
			decodeGeneralPurposeField(e, t) {
				this.buffer.setLengthToZero(), t != null && this.buffer.append(t), this.current.setPosition(e);
				let n = this.parseBlocks();
				return n != null && n.isRemaining() ? new ii(this.current.getPosition(), this.buffer.toString(), n.getRemainingValue()) : new ii(this.current.getPosition(), this.buffer.toString());
			}
			parseBlocks() {
				let e, t;
				do {
					let n = this.current.getPosition();
					if (t = this.current.isAlpha() ? this.parseAlphaBlock() : this.current.isIsoIec646() ? this.parseIsoIec646Block() : this.parseNumericBlock(), e = t.isFinished(), n === this.current.getPosition() && !e) break;
				} while (!e);
				return t.getDecodedInformation();
			}
			parseNumericBlock() {
				for (; this.isStillNumeric(this.current.getPosition());) {
					let e = this.decodeNumeric(this.current.getPosition());
					if (this.current.setPosition(e.getNewPosition()), e.isFirstDigitFNC1()) {
						let t;
						return t = e.isSecondDigitFNC1() ? new ii(this.current.getPosition(), this.buffer.toString()) : new ii(this.current.getPosition(), this.buffer.toString(), e.getSecondDigit()), new ti(!0, t);
					}
					if (this.buffer.append(e.getFirstDigit()), e.isSecondDigitFNC1()) {
						let e = new ii(this.current.getPosition(), this.buffer.toString());
						return new ti(!0, e);
					}
					this.buffer.append(e.getSecondDigit());
				}
				return this.isNumericToAlphaNumericLatch(this.current.getPosition()) && (this.current.setAlpha(), this.current.incrementPosition(4)), new ti(!1);
			}
			parseIsoIec646Block() {
				for (; this.isStillIsoIec646(this.current.getPosition());) {
					let e = this.decodeIsoIec646(this.current.getPosition());
					if (this.current.setPosition(e.getNewPosition()), e.isFNC1()) {
						let e = new ii(this.current.getPosition(), this.buffer.toString());
						return new ti(!0, e);
					}
					this.buffer.append(e.getValue());
				}
				return this.isAlphaOr646ToNumericLatch(this.current.getPosition()) ? (this.current.incrementPosition(3), this.current.setNumeric()) : this.isAlphaTo646ToAlphaLatch(this.current.getPosition()) && (this.current.getPosition() + 5 < this.information.getSize() ? this.current.incrementPosition(5) : this.current.setPosition(this.information.getSize()), this.current.setAlpha()), new ti(!1);
			}
			parseAlphaBlock() {
				for (; this.isStillAlpha(this.current.getPosition());) {
					let e = this.decodeAlphanumeric(this.current.getPosition());
					if (this.current.setPosition(e.getNewPosition()), e.isFNC1()) {
						let e = new ii(this.current.getPosition(), this.buffer.toString());
						return new ti(!0, e);
					}
					this.buffer.append(e.getValue());
				}
				return this.isAlphaOr646ToNumericLatch(this.current.getPosition()) ? (this.current.incrementPosition(3), this.current.setNumeric()) : this.isAlphaTo646ToAlphaLatch(this.current.getPosition()) && (this.current.getPosition() + 5 < this.information.getSize() ? this.current.incrementPosition(5) : this.current.setPosition(this.information.getSize()), this.current.setIsoIec646()), new ti(!1);
			}
			isStillIsoIec646(e) {
				if (e + 5 > this.information.getSize()) return !1;
				let t = this.extractNumericValueFromBitArray(e, 5);
				if (t >= 5 && t < 16) return !0;
				if (e + 7 > this.information.getSize()) return !1;
				let n = this.extractNumericValueFromBitArray(e, 7);
				if (n >= 64 && n < 116) return !0;
				if (e + 8 > this.information.getSize()) return !1;
				let r = this.extractNumericValueFromBitArray(e, 8);
				return r >= 232 && r < 253;
			}
			decodeIsoIec646(e) {
				let t = this.extractNumericValueFromBitArray(e, 5);
				if (t === 15) return new ri(e + 5, ri.FNC1);
				if (t >= 5 && t < 15) return new ri(e + 5, "0" + (t - 5));
				let n = this.extractNumericValueFromBitArray(e, 7);
				if (n >= 64 && n < 90) return new ri(e + 7, "" + (n + 1));
				if (n >= 90 && n < 116) return new ri(e + 7, "" + (n + 7));
				let r = this.extractNumericValueFromBitArray(e, 8), i;
				switch (r) {
					case 232:
						i = "!";
						break;
					case 233:
						i = "\"";
						break;
					case 234:
						i = "%";
						break;
					case 235:
						i = "&";
						break;
					case 236:
						i = "'";
						break;
					case 237:
						i = "(";
						break;
					case 238:
						i = ")";
						break;
					case 239:
						i = "*";
						break;
					case 240:
						i = "+";
						break;
					case 241:
						i = ",";
						break;
					case 242:
						i = "-";
						break;
					case 243:
						i = ".";
						break;
					case 244:
						i = "/";
						break;
					case 245:
						i = ":";
						break;
					case 246:
						i = ";";
						break;
					case 247:
						i = "<";
						break;
					case 248:
						i = "=";
						break;
					case 249:
						i = ">";
						break;
					case 250:
						i = "?";
						break;
					case 251:
						i = "_";
						break;
					case 252:
						i = " ";
						break;
					default: throw new v();
				}
				return new ri(e + 8, i);
			}
			isStillAlpha(e) {
				if (e + 5 > this.information.getSize()) return !1;
				let t = this.extractNumericValueFromBitArray(e, 5);
				if (t >= 5 && t < 16) return !0;
				if (e + 6 > this.information.getSize()) return !1;
				let n = this.extractNumericValueFromBitArray(e, 6);
				return n >= 16 && n < 63;
			}
			decodeAlphanumeric(e) {
				let t = this.extractNumericValueFromBitArray(e, 5);
				if (t === 15) return new ri(e + 5, ri.FNC1);
				if (t >= 5 && t < 15) return new ri(e + 5, "0" + (t - 5));
				let n = this.extractNumericValueFromBitArray(e, 6), r;
				if (n >= 32 && n < 58) return new ri(e + 6, "" + (n + 33));
				switch (n) {
					case 58:
						r = "*";
						break;
					case 59:
						r = ",";
						break;
					case 60:
						r = "-";
						break;
					case 61:
						r = ".";
						break;
					case 62:
						r = "/";
						break;
					default: throw new st("Decoding invalid alphanumeric value: " + n);
				}
				return new ri(e + 6, r);
			}
			isAlphaTo646ToAlphaLatch(e) {
				if (e + 1 > this.information.getSize()) return !1;
				for (let t = 0; t < 5 && t + e < this.information.getSize(); ++t) if (t === 2) {
					if (!this.information.get(e + 2)) return !1;
				} else if (this.information.get(e + t)) return !1;
				return !0;
			}
			isAlphaOr646ToNumericLatch(e) {
				if (e + 3 > this.information.getSize()) return !1;
				for (let t = e; t < e + 3; ++t) if (this.information.get(t)) return !1;
				return !0;
			}
			isNumericToAlphaNumericLatch(e) {
				if (e + 1 > this.information.getSize()) return !1;
				for (let t = 0; t < 4 && t + e < this.information.getSize(); ++t) if (this.information.get(e + t)) return !1;
				return !0;
			}
		}
		class si {
			constructor(e) {
				this.information = e, this.generalDecoder = new oi(e);
			}
			getInformation() {
				return this.information;
			}
			getGeneralDecoder() {
				return this.generalDecoder;
			}
		}
		class ci extends si {
			constructor(e) {
				super(e);
			}
			encodeCompressedGtin(e, t) {
				e.append("(01)");
				let n = e.length();
				e.append("9"), this.encodeCompressedGtinWithoutAI(e, t, n);
			}
			encodeCompressedGtinWithoutAI(e, t, n) {
				for (let n = 0; n < 4; ++n) {
					let r = this.getGeneralDecoder().extractNumericValueFromBitArray(t + 10 * n, 10);
					r / 100 == 0 && e.append("0"), r / 10 == 0 && e.append("0"), e.append(r);
				}
				ci.appendCheckDigit(e, n);
			}
			static appendCheckDigit(e, t) {
				let n = 0;
				for (let r = 0; r < 13; r++) {
					let i = e.charAt(r + t).charCodeAt(0) - 48;
					n += r & 1 ? i : 3 * i;
				}
				(n = 10 - n % 10) == 10 && (n = 0), e.append(n);
			}
		}
		ci.GTIN_SIZE = 40;
		class li extends ci {
			constructor(e) {
				super(e);
			}
			parseInformation() {
				let e = new S();
				e.append("(01)");
				let t = e.length(), n = this.getGeneralDecoder().extractNumericValueFromBitArray(li.HEADER_SIZE, 4);
				return e.append(n), this.encodeCompressedGtinWithoutAI(e, li.HEADER_SIZE + 4, t), this.getGeneralDecoder().decodeAllCodes(e, li.HEADER_SIZE + 44);
			}
		}
		li.HEADER_SIZE = 4;
		class ui extends si {
			constructor(e) {
				super(e);
			}
			parseInformation() {
				let e = new S();
				return this.getGeneralDecoder().decodeAllCodes(e, ui.HEADER_SIZE);
			}
		}
		ui.HEADER_SIZE = 5;
		class di extends ci {
			constructor(e) {
				super(e);
			}
			encodeCompressedWeight(e, t, n) {
				let r = this.getGeneralDecoder().extractNumericValueFromBitArray(t, n);
				this.addWeightCode(e, r);
				let i = this.checkWeight(r), a = 1e5;
				for (let t = 0; t < 5; ++t) i / a === 0 && e.append("0"), a /= 10;
				e.append(i);
			}
		}
		class ea extends di {
			constructor(e) {
				super(e);
			}
			parseInformation() {
				if (this.getInformation().getSize() != ea.HEADER_SIZE + di.GTIN_SIZE + ea.WEIGHT_SIZE) throw new C();
				let e = new S();
				return this.encodeCompressedGtin(e, ea.HEADER_SIZE), this.encodeCompressedWeight(e, ea.HEADER_SIZE + di.GTIN_SIZE, ea.WEIGHT_SIZE), e.toString();
			}
		}
		ea.HEADER_SIZE = 5, ea.WEIGHT_SIZE = 15;
		class ta extends ea {
			constructor(e) {
				super(e);
			}
			addWeightCode(e, t) {
				e.append("(3103)");
			}
			checkWeight(e) {
				return e;
			}
		}
		class na extends ea {
			constructor(e) {
				super(e);
			}
			addWeightCode(e, t) {
				t < 1e4 ? e.append("(3202)") : e.append("(3203)");
			}
			checkWeight(e) {
				return e < 1e4 ? e : e - 1e4;
			}
		}
		class ra extends ci {
			constructor(e) {
				super(e);
			}
			parseInformation() {
				if (this.getInformation().getSize() < ra.HEADER_SIZE + ci.GTIN_SIZE) throw new C();
				let e = new S();
				this.encodeCompressedGtin(e, ra.HEADER_SIZE);
				let t = this.getGeneralDecoder().extractNumericValueFromBitArray(ra.HEADER_SIZE + ci.GTIN_SIZE, ra.LAST_DIGIT_SIZE);
				e.append("(392"), e.append(t), e.append(")");
				let n = this.getGeneralDecoder().decodeGeneralPurposeField(ra.HEADER_SIZE + ci.GTIN_SIZE + ra.LAST_DIGIT_SIZE, null);
				return e.append(n.getNewString()), e.toString();
			}
		}
		ra.HEADER_SIZE = 8, ra.LAST_DIGIT_SIZE = 2;
		class ia extends ci {
			constructor(e) {
				super(e);
			}
			parseInformation() {
				if (this.getInformation().getSize() < ia.HEADER_SIZE + ci.GTIN_SIZE) throw new C();
				let e = new S();
				this.encodeCompressedGtin(e, ia.HEADER_SIZE);
				let t = this.getGeneralDecoder().extractNumericValueFromBitArray(ia.HEADER_SIZE + ci.GTIN_SIZE, ia.LAST_DIGIT_SIZE);
				e.append("(393"), e.append(t), e.append(")");
				let n = this.getGeneralDecoder().extractNumericValueFromBitArray(ia.HEADER_SIZE + ci.GTIN_SIZE + ia.LAST_DIGIT_SIZE, ia.FIRST_THREE_DIGITS_SIZE);
				n / 100 == 0 && e.append("0"), n / 10 == 0 && e.append("0"), e.append(n);
				let r = this.getGeneralDecoder().decodeGeneralPurposeField(ia.HEADER_SIZE + ci.GTIN_SIZE + ia.LAST_DIGIT_SIZE + ia.FIRST_THREE_DIGITS_SIZE, null);
				return e.append(r.getNewString()), e.toString();
			}
		}
		ia.HEADER_SIZE = 8, ia.LAST_DIGIT_SIZE = 2, ia.FIRST_THREE_DIGITS_SIZE = 10;
		class aa extends di {
			constructor(e, t, n) {
				super(e), this.dateCode = n, this.firstAIdigits = t;
			}
			parseInformation() {
				if (this.getInformation().getSize() != aa.HEADER_SIZE + aa.GTIN_SIZE + aa.WEIGHT_SIZE + aa.DATE_SIZE) throw new C();
				let e = new S();
				return this.encodeCompressedGtin(e, aa.HEADER_SIZE), this.encodeCompressedWeight(e, aa.HEADER_SIZE + aa.GTIN_SIZE, aa.WEIGHT_SIZE), this.encodeCompressedDate(e, aa.HEADER_SIZE + aa.GTIN_SIZE + aa.WEIGHT_SIZE), e.toString();
			}
			encodeCompressedDate(e, t) {
				let n = this.getGeneralDecoder().extractNumericValueFromBitArray(t, aa.DATE_SIZE);
				if (n == 38400) return;
				e.append("("), e.append(this.dateCode), e.append(")");
				let r = n % 32;
				n /= 32;
				let i = n % 12 + 1;
				n /= 12;
				let a = n;
				a / 10 == 0 && e.append("0"), e.append(a), i / 10 == 0 && e.append("0"), e.append(i), r / 10 == 0 && e.append("0"), e.append(r);
			}
			addWeightCode(e, t) {
				e.append("("), e.append(this.firstAIdigits), e.append(t / 1e5), e.append(")");
			}
			checkWeight(e) {
				return e % 1e5;
			}
		}
		aa.HEADER_SIZE = 8, aa.WEIGHT_SIZE = 20, aa.DATE_SIZE = 16;
		function oa(e) {
			try {
				if (e.get(1)) return new li(e);
				if (!e.get(2)) return new ui(e);
				switch (oi.extractNumericValueFromBitArray(e, 1, 4)) {
					case 4: return new ta(e);
					case 5: return new na(e);
				}
				switch (oi.extractNumericValueFromBitArray(e, 1, 5)) {
					case 12: return new ra(e);
					case 13: return new ia(e);
				}
				switch (oi.extractNumericValueFromBitArray(e, 1, 7)) {
					case 56: return new aa(e, "310", "11");
					case 57: return new aa(e, "320", "11");
					case 58: return new aa(e, "310", "13");
					case 59: return new aa(e, "320", "13");
					case 60: return new aa(e, "310", "15");
					case 61: return new aa(e, "320", "15");
					case 62: return new aa(e, "310", "17");
					case 63: return new aa(e, "320", "17");
				}
			} catch (t) {
				throw console.log(t), new st("unknown decoder: " + e);
			}
		}
		class sa {
			constructor(e, t, n, r) {
				this.leftchar = e, this.rightchar = t, this.finderpattern = n, this.maybeLast = r;
			}
			mayBeLast() {
				return this.maybeLast;
			}
			getLeftChar() {
				return this.leftchar;
			}
			getRightChar() {
				return this.rightchar;
			}
			getFinderPattern() {
				return this.finderpattern;
			}
			mustBeLast() {
				return this.rightchar == null;
			}
			toString() {
				return "[ " + this.leftchar + ", " + this.rightchar + " : " + (this.finderpattern == null ? "null" : this.finderpattern.getValue()) + " ]";
			}
			static equals(e, t) {
				return e instanceof sa && sa.equalsOrNull(e.leftchar, t.leftchar) && sa.equalsOrNull(e.rightchar, t.rightchar) && sa.equalsOrNull(e.finderpattern, t.finderpattern);
			}
			static equalsOrNull(e, t) {
				return e === null ? t === null : sa.equals(e, t);
			}
			hashCode() {
				return this.leftchar.getValue() ^ this.rightchar.getValue() ^ this.finderpattern.getValue();
			}
		}
		class ca {
			constructor(e, t, n) {
				this.pairs = e, this.rowNumber = t, this.wasReversed = n;
			}
			getPairs() {
				return this.pairs;
			}
			getRowNumber() {
				return this.rowNumber;
			}
			isReversed() {
				return this.wasReversed;
			}
			isEquivalent(e) {
				return this.checkEqualitity(this, e);
			}
			toString() {
				return "{ " + this.pairs + " }";
			}
			equals(e, t) {
				return e instanceof ca && this.checkEqualitity(e, t) && e.wasReversed === t.wasReversed;
			}
			checkEqualitity(e, t) {
				if (!e || !t) return;
				let n;
				return e.forEach((e, r) => {
					t.forEach((t) => {
						e.getLeftChar().getValue() === t.getLeftChar().getValue() && e.getRightChar().getValue() === t.getRightChar().getValue() && e.getFinderPatter().getValue() === t.getFinderPatter().getValue() && (n = !0);
					});
				}), n;
			}
		}
		class I extends cr {
			constructor(e) {
				super(...arguments), this.pairs = Array(I.MAX_PAIRS), this.rows = [], this.startEnd = [2], this.verbose = e === !0;
			}
			decodeRow(e, t, n) {
				this.pairs.length = 0, this.startFromEven = !1;
				try {
					return I.constructResult(this.decodeRow2pairs(e, t));
				} catch (e) {
					this.verbose && console.log(e);
				}
				return this.pairs.length = 0, this.startFromEven = !0, I.constructResult(this.decodeRow2pairs(e, t));
			}
			reset() {
				this.pairs.length = 0, this.rows.length = 0;
			}
			decodeRow2pairs(e, t) {
				let n = !1, r;
				for (; !n;) try {
					this.pairs.push(this.retrieveNextPair(t, this.pairs, e));
				} catch (e) {
					if (e instanceof C) {
						if (!this.pairs.length) throw new C();
						n = !0;
					}
				}
				if (this.checkChecksum()) return this.pairs;
				if (r = !!this.rows.length, this.storeRow(e, !1), r) {
					let e = this.checkRowsBoolean(!1);
					if (e != null || (e = this.checkRowsBoolean(!0)) != null) return e;
				}
				throw new C();
			}
			checkRowsBoolean(e) {
				if (this.rows.length > 25) return this.rows.length = 0, null;
				this.pairs.length = 0, e && (this.rows = this.rows.reverse());
				let t = null;
				try {
					t = this.checkRows([], 0);
				} catch (e) {
					this.verbose && console.log(e);
				}
				return e && (this.rows = this.rows.reverse()), t;
			}
			checkRows(e, t) {
				for (let n = t; n < this.rows.length; n++) {
					let t = this.rows[n];
					this.pairs.length = 0;
					for (let t of e) this.pairs.push(t.getPairs());
					if (this.pairs.push(t.getPairs()), !I.isValidSequence(this.pairs)) continue;
					if (this.checkChecksum()) return this.pairs;
					let r = Array(e);
					r.push(t);
					try {
						return this.checkRows(r, n + 1);
					} catch (e) {
						this.verbose && console.log(e);
					}
				}
				throw new C();
			}
			static isValidSequence(e) {
				for (let t of I.FINDER_PATTERN_SEQUENCES) {
					if (e.length > t.length) continue;
					let n = !0;
					for (let r = 0; r < e.length; r++) if (e[r].getFinderPattern().getValue() != t[r]) {
						n = !1;
						break;
					}
					if (n) return !0;
				}
				return !1;
			}
			storeRow(e, t) {
				let n = 0, r = !1, i = !1;
				for (; n < this.rows.length;) {
					let t = this.rows[n];
					if (t.getRowNumber() > e) {
						i = t.isEquivalent(this.pairs);
						break;
					}
					r = t.isEquivalent(this.pairs), n++;
				}
				i || r || I.isPartialRow(this.pairs, this.rows) || (this.rows.push(n, new ca(this.pairs, e, t)), this.removePartialRows(this.pairs, this.rows));
			}
			removePartialRows(e, t) {
				for (let n of t) if (n.getPairs().length !== e.length) {
					for (let t of n.getPairs()) for (let n of e) if (sa.equals(t, n)) break;
				}
			}
			static isPartialRow(e, t) {
				for (let n of t) {
					let t = !0;
					for (let r of e) {
						let e = !1;
						for (let t of n.getPairs()) if (r.equals(t)) {
							e = !0;
							break;
						}
						if (!e) {
							t = !1;
							break;
						}
					}
					if (t) return !0;
				}
				return !1;
			}
			getRows() {
				return this.rows;
			}
			static constructResult(e) {
				let t = oa(ei.buildBitArray(e)).parseInformation(), n = e[0].getFinderPattern().getResultPoints(), r = e[e.length - 1].getFinderPattern().getResultPoints(), i = [
					n[0],
					n[1],
					r[0],
					r[1]
				];
				return new ue(t, null, null, i, T.RSS_EXPANDED, null);
			}
			checkChecksum() {
				let e = this.pairs.get(0), t = e.getLeftChar(), n = e.getRightChar();
				if (n == null) return !1;
				let r = n.getChecksumPortion(), i = 2;
				for (let e = 1; e < this.pairs.size(); ++e) {
					let t = this.pairs.get(e);
					r += t.getLeftChar().getChecksumPortion(), i++;
					let n = t.getRightChar();
					n != null && (r += n.getChecksumPortion(), i++);
				}
				return r %= 211, 211 * (i - 4) + r == t.getValue();
			}
			static getNextSecondBar(e, t) {
				let n;
				return e.get(t) ? (n = e.getNextUnset(t), n = e.getNextSet(n)) : (n = e.getNextSet(t), n = e.getNextUnset(n)), n;
			}
			retrieveNextPair(e, t, n) {
				let r = t.length % 2 == 0;
				this.startFromEven && (r = !r);
				let i, a = !0, o = -1;
				do
					this.findNextPair(e, t, o), (i = this.parseFoundFinderPattern(e, n, r)) == null ? o = I.getNextSecondBar(e, this.startEnd[0]) : a = !1;
				while (a);
				let s = this.decodeDataCharacter(e, i, r, !0), c;
				if (!this.isEmptyPair(t) && t[t.length - 1].mustBeLast()) throw new C();
				try {
					c = this.decodeDataCharacter(e, i, r, !1);
				} catch (e) {
					c = null, this.verbose && console.log(e);
				}
				return new sa(s, c, i, !0);
			}
			isEmptyPair(e) {
				return e.length === 0;
			}
			findNextPair(e, t, n) {
				let r = this.getDecodeFinderCounters();
				r[0] = 0, r[1] = 0, r[2] = 0, r[3] = 0;
				let i = e.getSize(), a;
				a = n >= 0 ? n : this.isEmptyPair(t) ? 0 : t[t.length - 1].getFinderPattern().getStartEnd()[1];
				let o = t.length % 2 != 0;
				this.startFromEven && (o = !o);
				let s = !1;
				for (; a < i && (s = !e.get(a));) a++;
				let c = 0, l = a;
				for (let t = a; t < i; t++) if (e.get(t) != s) r[c]++;
				else {
					if (c == 3) {
						if (o && I.reverseCounters(r), I.isFinderPattern(r)) {
							this.startEnd[0] = l, this.startEnd[1] = t;
							return;
						}
						o && I.reverseCounters(r), l += r[0] + r[1], r[0] = r[2], r[1] = r[3], r[2] = 0, r[3] = 0, c--;
					} else c++;
					r[c] = 1, s = !s;
				}
				throw new C();
			}
			static reverseCounters(e) {
				let t = e.length;
				for (let n = 0; n < t / 2; ++n) {
					let r = e[n];
					e[n] = e[t - n - 1], e[t - n - 1] = r;
				}
			}
			parseFoundFinderPattern(e, t, n) {
				let r, i, a;
				if (n) {
					let t = this.startEnd[0] - 1;
					for (; t >= 0 && !e.get(t);) t--;
					t++, r = this.startEnd[0] - t, i = t, a = this.startEnd[1];
				} else i = this.startEnd[0], a = e.getNextUnset(this.startEnd[1] + 1), r = a - this.startEnd[1];
				let o = this.getDecodeFinderCounters(), s;
				u.arraycopy(o, 0, o, 1, o.length - 1), o[0] = r;
				try {
					s = this.parseFinderValue(o, I.FINDER_PATTERNS);
				} catch {
					return null;
				}
				return new ur(s, [i, a], i, a, t);
			}
			decodeDataCharacter(e, t, n, r) {
				let i = this.getDataCharacterCounters();
				for (let e = 0; e < i.length; e++) i[e] = 0;
				if (r) I.recordPatternInReverse(e, t.getStartEnd()[0], i);
				else {
					I.recordPattern(e, t.getStartEnd()[1], i);
					for (let e = 0, t = i.length - 1; e < t; e++, t--) {
						let n = i[e];
						i[e] = i[t], i[t] = n;
					}
				}
				let a = O.sum(new Int32Array(i)) / 17, o = (t.getStartEnd()[1] - t.getStartEnd()[0]) / 15;
				if (Math.abs(a - o) / o > .3) throw new C();
				let s = this.getOddCounts(), c = this.getEvenCounts(), l = this.getOddRoundingErrors(), u = this.getEvenRoundingErrors();
				for (let e = 0; e < i.length; e++) {
					let t = +i[e] / a, n = t + .5;
					if (n < 1) {
						if (t < .3) throw new C();
						n = 1;
					} else if (n > 8) {
						if (t > 8.7) throw new C();
						n = 8;
					}
					let r = e / 2;
					e & 1 ? (c[r] = n, u[r] = t - n) : (s[r] = n, l[r] = t - n);
				}
				this.adjustOddEvenCounts(17);
				let d = 4 * t.getValue() + (n ? 0 : 2) + +!r - 1, f = 0, p = 0;
				for (let e = s.length - 1; e >= 0; e--) {
					if (I.isNotA1left(t, n, r)) {
						let t = I.WEIGHTS[d][2 * e];
						p += s[e] * t;
					}
					f += s[e];
				}
				let m = 0;
				for (let e = c.length - 1; e >= 0; e--) if (I.isNotA1left(t, n, r)) {
					let t = I.WEIGHTS[d][2 * e + 1];
					m += c[e] * t;
				}
				let h = p + m;
				if (f & 1 || f > 13 || f < 4) throw new C();
				let g = (13 - f) / 2, _ = I.SYMBOL_WIDEST[g], v = 9 - _, y = dr.getRSSvalue(s, _, !0), b = dr.getRSSvalue(c, v, !1), ee = I.EVEN_TOTAL_SUBSET[g], te = I.GSUM[g], x = y * ee + b + te;
				return new lr(x, h);
			}
			static isNotA1left(e, t, n) {
				return !(e.getValue() == 0 && t && n);
			}
			adjustOddEvenCounts(e) {
				let t = O.sum(new Int32Array(this.getOddCounts())), n = O.sum(new Int32Array(this.getEvenCounts())), r = !1, i = !1;
				t > 13 ? i = !0 : t < 4 && (r = !0);
				let a = !1, o = !1;
				n > 13 ? o = !0 : n < 4 && (a = !0);
				let s = t + n - e, c = (t & 1) == 1, l = !(n & 1);
				if (s == 1) {
					if (c) {
						if (l) throw new C();
						i = !0;
					} else {
						if (!l) throw new C();
						o = !0;
					}
				} else if (s == -1) {
					if (c) {
						if (l) throw new C();
						r = !0;
					} else {
						if (!l) throw new C();
						a = !0;
					}
				} else if (s == 0) {
					if (c) {
						if (!l) throw new C();
						t < n ? o = r = !0 : a = i = !0;
					} else if (l) throw new C();
				} else throw new C();
				if (r) {
					if (i) throw new C();
					I.increment(this.getOddCounts(), this.getOddRoundingErrors());
				}
				if (i && I.decrement(this.getOddCounts(), this.getOddRoundingErrors()), a) {
					if (o) throw new C();
					I.increment(this.getEvenCounts(), this.getOddRoundingErrors());
				}
				o && I.decrement(this.getEvenCounts(), this.getEvenRoundingErrors());
			}
		}
		I.SYMBOL_WIDEST = [
			7,
			5,
			4,
			3,
			1
		], I.EVEN_TOTAL_SUBSET = [
			4,
			20,
			52,
			104,
			204
		], I.GSUM = [
			0,
			348,
			1388,
			2948,
			3988
		], I.FINDER_PATTERNS = [
			Int32Array.from([
				1,
				8,
				4,
				1
			]),
			Int32Array.from([
				3,
				6,
				4,
				1
			]),
			Int32Array.from([
				3,
				4,
				6,
				1
			]),
			Int32Array.from([
				3,
				2,
				8,
				1
			]),
			Int32Array.from([
				2,
				6,
				5,
				1
			]),
			Int32Array.from([
				2,
				2,
				9,
				1
			])
		], I.WEIGHTS = [
			[
				1,
				3,
				9,
				27,
				81,
				32,
				96,
				77
			],
			[
				20,
				60,
				180,
				118,
				143,
				7,
				21,
				63
			],
			[
				189,
				145,
				13,
				39,
				117,
				140,
				209,
				205
			],
			[
				193,
				157,
				49,
				147,
				19,
				57,
				171,
				91
			],
			[
				62,
				186,
				136,
				197,
				169,
				85,
				44,
				132
			],
			[
				185,
				133,
				188,
				142,
				4,
				12,
				36,
				108
			],
			[
				113,
				128,
				173,
				97,
				80,
				29,
				87,
				50
			],
			[
				150,
				28,
				84,
				41,
				123,
				158,
				52,
				156
			],
			[
				46,
				138,
				203,
				187,
				139,
				206,
				196,
				166
			],
			[
				76,
				17,
				51,
				153,
				37,
				111,
				122,
				155
			],
			[
				43,
				129,
				176,
				106,
				107,
				110,
				119,
				146
			],
			[
				16,
				48,
				144,
				10,
				30,
				90,
				59,
				177
			],
			[
				109,
				116,
				137,
				200,
				178,
				112,
				125,
				164
			],
			[
				70,
				210,
				208,
				202,
				184,
				130,
				179,
				115
			],
			[
				134,
				191,
				151,
				31,
				93,
				68,
				204,
				190
			],
			[
				148,
				22,
				66,
				198,
				172,
				94,
				71,
				2
			],
			[
				6,
				18,
				54,
				162,
				64,
				192,
				154,
				40
			],
			[
				120,
				149,
				25,
				75,
				14,
				42,
				126,
				167
			],
			[
				79,
				26,
				78,
				23,
				69,
				207,
				199,
				175
			],
			[
				103,
				98,
				83,
				38,
				114,
				131,
				182,
				124
			],
			[
				161,
				61,
				183,
				127,
				170,
				88,
				53,
				159
			],
			[
				55,
				165,
				73,
				8,
				24,
				72,
				5,
				15
			],
			[
				45,
				135,
				194,
				160,
				58,
				174,
				100,
				89
			]
		], I.FINDER_PAT_A = 0, I.FINDER_PAT_B = 1, I.FINDER_PAT_C = 2, I.FINDER_PAT_D = 3, I.FINDER_PAT_E = 4, I.FINDER_PAT_F = 5, I.FINDER_PATTERN_SEQUENCES = [
			[I.FINDER_PAT_A, I.FINDER_PAT_A],
			[
				I.FINDER_PAT_A,
				I.FINDER_PAT_B,
				I.FINDER_PAT_B
			],
			[
				I.FINDER_PAT_A,
				I.FINDER_PAT_C,
				I.FINDER_PAT_B,
				I.FINDER_PAT_D
			],
			[
				I.FINDER_PAT_A,
				I.FINDER_PAT_E,
				I.FINDER_PAT_B,
				I.FINDER_PAT_D,
				I.FINDER_PAT_C
			],
			[
				I.FINDER_PAT_A,
				I.FINDER_PAT_E,
				I.FINDER_PAT_B,
				I.FINDER_PAT_D,
				I.FINDER_PAT_D,
				I.FINDER_PAT_F
			],
			[
				I.FINDER_PAT_A,
				I.FINDER_PAT_E,
				I.FINDER_PAT_B,
				I.FINDER_PAT_D,
				I.FINDER_PAT_E,
				I.FINDER_PAT_F,
				I.FINDER_PAT_F
			],
			[
				I.FINDER_PAT_A,
				I.FINDER_PAT_A,
				I.FINDER_PAT_B,
				I.FINDER_PAT_B,
				I.FINDER_PAT_C,
				I.FINDER_PAT_C,
				I.FINDER_PAT_D,
				I.FINDER_PAT_D
			],
			[
				I.FINDER_PAT_A,
				I.FINDER_PAT_A,
				I.FINDER_PAT_B,
				I.FINDER_PAT_B,
				I.FINDER_PAT_C,
				I.FINDER_PAT_C,
				I.FINDER_PAT_D,
				I.FINDER_PAT_E,
				I.FINDER_PAT_E
			],
			[
				I.FINDER_PAT_A,
				I.FINDER_PAT_A,
				I.FINDER_PAT_B,
				I.FINDER_PAT_B,
				I.FINDER_PAT_C,
				I.FINDER_PAT_C,
				I.FINDER_PAT_D,
				I.FINDER_PAT_E,
				I.FINDER_PAT_F,
				I.FINDER_PAT_F
			],
			[
				I.FINDER_PAT_A,
				I.FINDER_PAT_A,
				I.FINDER_PAT_B,
				I.FINDER_PAT_B,
				I.FINDER_PAT_C,
				I.FINDER_PAT_D,
				I.FINDER_PAT_D,
				I.FINDER_PAT_E,
				I.FINDER_PAT_E,
				I.FINDER_PAT_F,
				I.FINDER_PAT_F
			]
		], I.MAX_PAIRS = 11;
		class la extends lr {
			constructor(e, t, n) {
				super(e, t), this.count = 0, this.finderPattern = n;
			}
			getFinderPattern() {
				return this.finderPattern;
			}
			getCount() {
				return this.count;
			}
			incrementCount() {
				this.count++;
			}
		}
		class ua extends cr {
			constructor() {
				super(...arguments), this.possibleLeftPairs = [], this.possibleRightPairs = [];
			}
			decodeRow(e, t, n) {
				let r = this.decodePair(t, !1, e, n);
				ua.addOrTally(this.possibleLeftPairs, r), t.reverse();
				let i = this.decodePair(t, !0, e, n);
				ua.addOrTally(this.possibleRightPairs, i), t.reverse();
				for (let e of this.possibleLeftPairs) if (e.getCount() > 1) {
					for (let t of this.possibleRightPairs) if (t.getCount() > 1 && ua.checkChecksum(e, t)) return ua.constructResult(e, t);
				}
				throw new C();
			}
			static addOrTally(e, t) {
				if (t == null) return;
				let n = !1;
				for (let r of e) if (r.getValue() === t.getValue()) {
					r.incrementCount(), n = !0;
					break;
				}
				n || e.push(t);
			}
			reset() {
				this.possibleLeftPairs.length = 0, this.possibleRightPairs.length = 0;
			}
			static constructResult(e, t) {
				let n = 4537077 * e.getValue() + t.getValue(), r = new String(n).toString(), i = new S();
				for (let e = 13 - r.length; e > 0; e--) i.append("0");
				i.append(r);
				let a = 0;
				for (let e = 0; e < 13; e++) {
					let t = i.charAt(e).charCodeAt(0) - 48;
					a += e & 1 ? t : 3 * t;
				}
				(a = 10 - a % 10) == 10 && (a = 0), i.append(a.toString());
				let o = e.getFinderPattern().getResultPoints(), s = t.getFinderPattern().getResultPoints();
				return new ue(i.toString(), null, 0, [
					o[0],
					o[1],
					s[0],
					s[1]
				], T.RSS_14, (/* @__PURE__ */ new Date()).getTime());
			}
			static checkChecksum(e, t) {
				let n = (e.getChecksumPortion() + 16 * t.getChecksumPortion()) % 79, r = 9 * e.getFinderPattern().getValue() + t.getFinderPattern().getValue();
				return r > 72 && r--, r > 8 && r--, n === r;
			}
			decodePair(e, t, n, r) {
				try {
					let i = this.findFinderPattern(e, t), a = this.parseFoundFinderPattern(e, n, t, i), o = r == null ? null : r.get(_.NEED_RESULT_POINT_CALLBACK);
					if (o != null) {
						let r = (i[0] + i[1]) / 2;
						t && (r = e.getSize() - 1 - r), o.foundPossibleResultPoint(new k(r, n));
					}
					let s = this.decodeDataCharacter(e, a, !0), c = this.decodeDataCharacter(e, a, !1);
					return new la(1597 * s.getValue() + c.getValue(), s.getChecksumPortion() + 4 * c.getChecksumPortion(), a);
				} catch {
					return null;
				}
			}
			decodeDataCharacter(e, t, n) {
				let r = this.getDataCharacterCounters();
				for (let e = 0; e < r.length; e++) r[e] = 0;
				if (n) A.recordPatternInReverse(e, t.getStartEnd()[0], r);
				else {
					A.recordPattern(e, t.getStartEnd()[1] + 1, r);
					for (let e = 0, t = r.length - 1; e < t; e++, t--) {
						let n = r[e];
						r[e] = r[t], r[t] = n;
					}
				}
				let i = n ? 16 : 15, a = O.sum(new Int32Array(r)) / i, o = this.getOddCounts(), s = this.getEvenCounts(), c = this.getOddRoundingErrors(), l = this.getEvenRoundingErrors();
				for (let e = 0; e < r.length; e++) {
					let t = r[e] / a, n = Math.floor(t + .5);
					n < 1 ? n = 1 : n > 8 && (n = 8);
					let i = Math.floor(e / 2);
					e & 1 ? (s[i] = n, l[i] = t - n) : (o[i] = n, c[i] = t - n);
				}
				this.adjustOddEvenCounts(n, i);
				let u = 0, d = 0;
				for (let e = o.length - 1; e >= 0; e--) d *= 9, d += o[e], u += o[e];
				let f = 0, p = 0;
				for (let e = s.length - 1; e >= 0; e--) f *= 9, f += s[e], p += s[e];
				let m = d + 3 * f;
				if (n) {
					if (u & 1 || u > 12 || u < 4) throw new C();
					let e = (12 - u) / 2, t = ua.OUTSIDE_ODD_WIDEST[e], n = 9 - t, r = dr.getRSSvalue(o, t, !1), i = dr.getRSSvalue(s, n, !0), a = ua.OUTSIDE_EVEN_TOTAL_SUBSET[e], c = ua.OUTSIDE_GSUM[e];
					return new lr(r * a + i + c, m);
				}
				{
					if (p & 1 || p > 10 || p < 4) throw new C();
					let e = (10 - p) / 2, t = ua.INSIDE_ODD_WIDEST[e], n = 9 - t, r = dr.getRSSvalue(o, t, !0), i = dr.getRSSvalue(s, n, !1), a = ua.INSIDE_ODD_TOTAL_SUBSET[e], c = ua.INSIDE_GSUM[e];
					return new lr(i * a + r + c, m);
				}
			}
			findFinderPattern(e, t) {
				let n = this.getDecodeFinderCounters();
				n[0] = 0, n[1] = 0, n[2] = 0, n[3] = 0;
				let r = e.getSize(), i = !1, a = 0;
				for (; a < r && (i = !e.get(a), t !== i);) a++;
				let o = 0, s = a;
				for (let t = a; t < r; t++) if (e.get(t) !== i) n[o]++;
				else {
					if (o === 3) {
						if (cr.isFinderPattern(n)) return [s, t];
						s += n[0] + n[1], n[0] = n[2], n[1] = n[3], n[2] = 0, n[3] = 0, o--;
					} else o++;
					n[o] = 1, i = !i;
				}
				throw new C();
			}
			parseFoundFinderPattern(e, t, n, r) {
				let i = e.get(r[0]), a = r[0] - 1;
				for (; a >= 0 && i !== e.get(a);) a--;
				a++;
				let o = r[0] - a, s = this.getDecodeFinderCounters(), c = new Int32Array(s.length);
				u.arraycopy(s, 0, c, 1, s.length - 1), c[0] = o;
				let l = this.parseFinderValue(c, ua.FINDER_PATTERNS), d = a, f = r[1];
				return n && (d = e.getSize() - 1 - d, f = e.getSize() - 1 - f), new ur(l, [a, r[1]], d, f, t);
			}
			adjustOddEvenCounts(e, t) {
				let n = O.sum(new Int32Array(this.getOddCounts())), r = O.sum(new Int32Array(this.getEvenCounts())), i = !1, a = !1, o = !1, s = !1;
				e ? (n > 12 ? a = !0 : n < 4 && (i = !0), r > 12 ? s = !0 : r < 4 && (o = !0)) : (n > 11 ? a = !0 : n < 5 && (i = !0), r > 10 ? s = !0 : r < 4 && (o = !0));
				let c = n + r - t, l = (n & 1) == +!!e, u = (r & 1) == 1;
				if (c === 1) {
					if (l) {
						if (u) throw new C();
						a = !0;
					} else {
						if (!u) throw new C();
						s = !0;
					}
				} else if (c === -1) {
					if (l) {
						if (u) throw new C();
						i = !0;
					} else {
						if (!u) throw new C();
						o = !0;
					}
				} else if (c === 0) {
					if (l) {
						if (!u) throw new C();
						n < r ? s = i = !0 : o = a = !0;
					} else if (u) throw new C();
				} else throw new C();
				if (i) {
					if (a) throw new C();
					cr.increment(this.getOddCounts(), this.getOddRoundingErrors());
				}
				if (a && cr.decrement(this.getOddCounts(), this.getOddRoundingErrors()), o) {
					if (s) throw new C();
					cr.increment(this.getEvenCounts(), this.getOddRoundingErrors());
				}
				s && cr.decrement(this.getEvenCounts(), this.getEvenRoundingErrors());
			}
		}
		ua.OUTSIDE_EVEN_TOTAL_SUBSET = [
			1,
			10,
			34,
			70,
			126
		], ua.INSIDE_ODD_TOTAL_SUBSET = [
			4,
			20,
			48,
			81
		], ua.OUTSIDE_GSUM = [
			0,
			161,
			961,
			2015,
			2715
		], ua.INSIDE_GSUM = [
			0,
			336,
			1036,
			1516
		], ua.OUTSIDE_ODD_WIDEST = [
			8,
			6,
			4,
			3,
			1
		], ua.INSIDE_ODD_WIDEST = [
			2,
			4,
			6,
			8
		], ua.FINDER_PATTERNS = [
			Int32Array.from([
				3,
				8,
				2,
				1
			]),
			Int32Array.from([
				3,
				5,
				5,
				1
			]),
			Int32Array.from([
				3,
				3,
				7,
				1
			]),
			Int32Array.from([
				3,
				1,
				9,
				1
			]),
			Int32Array.from([
				2,
				7,
				4,
				1
			]),
			Int32Array.from([
				2,
				5,
				6,
				1
			]),
			Int32Array.from([
				2,
				3,
				8,
				1
			]),
			Int32Array.from([
				1,
				5,
				7,
				1
			]),
			Int32Array.from([
				1,
				3,
				9,
				1
			])
		];
		class da extends A {
			constructor(e, t) {
				super(), this.readers = [], this.verbose = t === !0;
				let n = e ? e.get(_.POSSIBLE_FORMATS) : null, r = e && e.get(_.ASSUME_CODE_39_CHECK_DIGIT) !== void 0;
				n ? ((n.includes(T.EAN_13) || n.includes(T.UPC_A) || n.includes(T.EAN_8) || n.includes(T.UPC_E)) && this.readers.push(new sr(e)), n.includes(T.CODE_39) && this.readers.push(new M(r)), n.includes(T.CODE_128) && this.readers.push(new j()), n.includes(T.ITF) && this.readers.push(new N()), n.includes(T.RSS_14) && this.readers.push(new ua()), n.includes(T.RSS_EXPANDED) && this.readers.push(new I(this.verbose))) : (this.readers.push(new sr(e)), this.readers.push(new M()), this.readers.push(new sr(e)), this.readers.push(new j()), this.readers.push(new N()), this.readers.push(new ua()), this.readers.push(new I(this.verbose)));
			}
			decodeRow(e, t, n) {
				for (let r = 0; r < this.readers.length; r++) try {
					return this.readers[r].decodeRow(e, t, n);
				} catch {}
				throw new C();
			}
			reset() {
				this.readers.forEach((e) => e.reset());
			}
		}
		class eo extends le {
			constructor(e = 500, t) {
				super(new da(t), e, t);
			}
		}
		class L {
			constructor(e, t, n) {
				this.ecCodewords = e, this.ecBlocks = [t], n && this.ecBlocks.push(n);
			}
			getECCodewords() {
				return this.ecCodewords;
			}
			getECBlocks() {
				return this.ecBlocks;
			}
		}
		class R {
			constructor(e, t) {
				this.count = e, this.dataCodewords = t;
			}
			getCount() {
				return this.count;
			}
			getDataCodewords() {
				return this.dataCodewords;
			}
		}
		class z {
			constructor(e, t, n, r, i, a) {
				this.versionNumber = e, this.symbolSizeRows = t, this.symbolSizeColumns = n, this.dataRegionSizeRows = r, this.dataRegionSizeColumns = i, this.ecBlocks = a;
				let o = 0, s = a.getECCodewords(), c = a.getECBlocks();
				for (let e of c) o += e.getCount() * (e.getDataCodewords() + s);
				this.totalCodewords = o;
			}
			getVersionNumber() {
				return this.versionNumber;
			}
			getSymbolSizeRows() {
				return this.symbolSizeRows;
			}
			getSymbolSizeColumns() {
				return this.symbolSizeColumns;
			}
			getDataRegionSizeRows() {
				return this.dataRegionSizeRows;
			}
			getDataRegionSizeColumns() {
				return this.dataRegionSizeColumns;
			}
			getTotalCodewords() {
				return this.totalCodewords;
			}
			getECBlocks() {
				return this.ecBlocks;
			}
			static getVersionForDimensions(e, t) {
				if (e & 1 || t & 1) throw new v();
				for (let n of z.VERSIONS) if (n.symbolSizeRows === e && n.symbolSizeColumns === t) return n;
				throw new v();
			}
			toString() {
				return "" + this.versionNumber;
			}
			static buildVersions() {
				return [
					new z(1, 10, 10, 8, 8, new L(5, new R(1, 3))),
					new z(2, 12, 12, 10, 10, new L(7, new R(1, 5))),
					new z(3, 14, 14, 12, 12, new L(10, new R(1, 8))),
					new z(4, 16, 16, 14, 14, new L(12, new R(1, 12))),
					new z(5, 18, 18, 16, 16, new L(14, new R(1, 18))),
					new z(6, 20, 20, 18, 18, new L(18, new R(1, 22))),
					new z(7, 22, 22, 20, 20, new L(20, new R(1, 30))),
					new z(8, 24, 24, 22, 22, new L(24, new R(1, 36))),
					new z(9, 26, 26, 24, 24, new L(28, new R(1, 44))),
					new z(10, 32, 32, 14, 14, new L(36, new R(1, 62))),
					new z(11, 36, 36, 16, 16, new L(42, new R(1, 86))),
					new z(12, 40, 40, 18, 18, new L(48, new R(1, 114))),
					new z(13, 44, 44, 20, 20, new L(56, new R(1, 144))),
					new z(14, 48, 48, 22, 22, new L(68, new R(1, 174))),
					new z(15, 52, 52, 24, 24, new L(42, new R(2, 102))),
					new z(16, 64, 64, 14, 14, new L(56, new R(2, 140))),
					new z(17, 72, 72, 16, 16, new L(36, new R(4, 92))),
					new z(18, 80, 80, 18, 18, new L(48, new R(4, 114))),
					new z(19, 88, 88, 20, 20, new L(56, new R(4, 144))),
					new z(20, 96, 96, 22, 22, new L(68, new R(4, 174))),
					new z(21, 104, 104, 24, 24, new L(56, new R(6, 136))),
					new z(22, 120, 120, 18, 18, new L(68, new R(6, 175))),
					new z(23, 132, 132, 20, 20, new L(62, new R(8, 163))),
					new z(24, 144, 144, 22, 22, new L(62, new R(8, 156), new R(2, 155))),
					new z(25, 8, 18, 6, 16, new L(7, new R(1, 5))),
					new z(26, 8, 32, 6, 14, new L(11, new R(1, 10))),
					new z(27, 12, 26, 10, 24, new L(14, new R(1, 16))),
					new z(28, 12, 36, 10, 16, new L(18, new R(1, 22))),
					new z(29, 16, 36, 14, 16, new L(24, new R(1, 32))),
					new z(30, 16, 48, 14, 22, new L(28, new R(1, 49)))
				];
			}
		}
		z.VERSIONS = z.buildVersions();
		class to {
			constructor(e) {
				let t = e.getHeight();
				if (t < 8 || t > 144 || t & 1) throw new v();
				this.version = to.readVersion(e), this.mappingBitMatrix = this.extractDataRegion(e), this.readMappingMatrix = new ne(this.mappingBitMatrix.getWidth(), this.mappingBitMatrix.getHeight());
			}
			getVersion() {
				return this.version;
			}
			static readVersion(e) {
				let t = e.getHeight(), n = e.getWidth();
				return z.getVersionForDimensions(t, n);
			}
			readCodewords() {
				let e = new Int8Array(this.version.getTotalCodewords()), t = 0, n = 4, r = 0, i = this.mappingBitMatrix.getHeight(), a = this.mappingBitMatrix.getWidth(), o = !1, s = !1, c = !1, l = !1;
				do
					if (n === i && r === 0 && !o) e[t++] = this.readCorner1(i, a) & 255, n -= 2, r += 2, o = !0;
					else if (n === i - 2 && r === 0 && a & 3 && !s) e[t++] = this.readCorner2(i, a) & 255, n -= 2, r += 2, s = !0;
					else if (n === i + 4 && r === 2 && !(a & 7) && !c) e[t++] = this.readCorner3(i, a) & 255, n -= 2, r += 2, c = !0;
					else if (n === i - 2 && r === 0 && (a & 7) == 4 && !l) e[t++] = this.readCorner4(i, a) & 255, n -= 2, r += 2, l = !0;
					else {
						do
							n < i && r >= 0 && !this.readMappingMatrix.get(r, n) && (e[t++] = this.readUtah(n, r, i, a) & 255), n -= 2, r += 2;
						while (n >= 0 && r < a);
						n += 1, r += 3;
						do
							n >= 0 && r < a && !this.readMappingMatrix.get(r, n) && (e[t++] = this.readUtah(n, r, i, a) & 255), n += 2, r -= 2;
						while (n < i && r >= 0);
						n += 3, r += 1;
					}
				while (n < i || r < a);
				if (t !== this.version.getTotalCodewords()) throw new v();
				return e;
			}
			readModule(e, t, n, r) {
				return e < 0 && (e += n, t += 4 - (n + 4 & 7)), t < 0 && (t += r, e += 4 - (r + 4 & 7)), this.readMappingMatrix.set(t, e), this.mappingBitMatrix.get(t, e);
			}
			readUtah(e, t, n, r) {
				let i = 0;
				return this.readModule(e - 2, t - 2, n, r) && (i |= 1), i <<= 1, this.readModule(e - 2, t - 1, n, r) && (i |= 1), i <<= 1, this.readModule(e - 1, t - 2, n, r) && (i |= 1), i <<= 1, this.readModule(e - 1, t - 1, n, r) && (i |= 1), i <<= 1, this.readModule(e - 1, t, n, r) && (i |= 1), i <<= 1, this.readModule(e, t - 2, n, r) && (i |= 1), i <<= 1, this.readModule(e, t - 1, n, r) && (i |= 1), i <<= 1, this.readModule(e, t, n, r) && (i |= 1), i;
			}
			readCorner1(e, t) {
				let n = 0;
				return this.readModule(e - 1, 0, e, t) && (n |= 1), n <<= 1, this.readModule(e - 1, 1, e, t) && (n |= 1), n <<= 1, this.readModule(e - 1, 2, e, t) && (n |= 1), n <<= 1, this.readModule(0, t - 2, e, t) && (n |= 1), n <<= 1, this.readModule(0, t - 1, e, t) && (n |= 1), n <<= 1, this.readModule(1, t - 1, e, t) && (n |= 1), n <<= 1, this.readModule(2, t - 1, e, t) && (n |= 1), n <<= 1, this.readModule(3, t - 1, e, t) && (n |= 1), n;
			}
			readCorner2(e, t) {
				let n = 0;
				return this.readModule(e - 3, 0, e, t) && (n |= 1), n <<= 1, this.readModule(e - 2, 0, e, t) && (n |= 1), n <<= 1, this.readModule(e - 1, 0, e, t) && (n |= 1), n <<= 1, this.readModule(0, t - 4, e, t) && (n |= 1), n <<= 1, this.readModule(0, t - 3, e, t) && (n |= 1), n <<= 1, this.readModule(0, t - 2, e, t) && (n |= 1), n <<= 1, this.readModule(0, t - 1, e, t) && (n |= 1), n <<= 1, this.readModule(1, t - 1, e, t) && (n |= 1), n;
			}
			readCorner3(e, t) {
				let n = 0;
				return this.readModule(e - 1, 0, e, t) && (n |= 1), n <<= 1, this.readModule(e - 1, t - 1, e, t) && (n |= 1), n <<= 1, this.readModule(0, t - 3, e, t) && (n |= 1), n <<= 1, this.readModule(0, t - 2, e, t) && (n |= 1), n <<= 1, this.readModule(0, t - 1, e, t) && (n |= 1), n <<= 1, this.readModule(1, t - 3, e, t) && (n |= 1), n <<= 1, this.readModule(1, t - 2, e, t) && (n |= 1), n <<= 1, this.readModule(1, t - 1, e, t) && (n |= 1), n;
			}
			readCorner4(e, t) {
				let n = 0;
				return this.readModule(e - 3, 0, e, t) && (n |= 1), n <<= 1, this.readModule(e - 2, 0, e, t) && (n |= 1), n <<= 1, this.readModule(e - 1, 0, e, t) && (n |= 1), n <<= 1, this.readModule(0, t - 2, e, t) && (n |= 1), n <<= 1, this.readModule(0, t - 1, e, t) && (n |= 1), n <<= 1, this.readModule(1, t - 1, e, t) && (n |= 1), n <<= 1, this.readModule(2, t - 1, e, t) && (n |= 1), n <<= 1, this.readModule(3, t - 1, e, t) && (n |= 1), n;
			}
			extractDataRegion(e) {
				let t = this.version.getSymbolSizeRows(), n = this.version.getSymbolSizeColumns();
				if (e.getHeight() !== t) throw new o("Dimension of bitMatrix must match the version size");
				let r = this.version.getDataRegionSizeRows(), i = this.version.getDataRegionSizeColumns(), a = t / r | 0, s = n / i | 0, c = a * r, l = s * i, u = new ne(l, c);
				for (let t = 0; t < a; ++t) {
					let n = t * r;
					for (let a = 0; a < s; ++a) {
						let o = a * i;
						for (let s = 0; s < r; ++s) {
							let c = t * (r + 2) + 1 + s, l = n + s;
							for (let t = 0; t < i; ++t) {
								let n = a * (i + 2) + 1 + t;
								if (e.get(n, c)) {
									let e = o + t;
									u.set(e, l);
								}
							}
						}
					}
				}
				return u;
			}
		}
		class no {
			constructor(e, t) {
				this.numDataCodewords = e, this.codewords = t;
			}
			static getDataBlocks(e, t) {
				let n = t.getECBlocks(), r = 0, i = n.getECBlocks();
				for (let e of i) r += e.getCount();
				let a = Array(r), s = 0;
				for (let e of i) for (let t = 0; t < e.getCount(); t++) {
					let t = e.getDataCodewords(), r = n.getECCodewords() + t;
					a[s++] = new no(t, new Uint8Array(r));
				}
				let c = a[0].codewords.length - n.getECCodewords(), l = c - 1, u = 0;
				for (let t = 0; t < l; t++) for (let n = 0; n < s; n++) a[n].codewords[t] = e[u++];
				let d = t.getVersionNumber() === 24, f = d ? 8 : s;
				for (let t = 0; t < f; t++) a[t].codewords[c - 1] = e[u++];
				let p = a[0].codewords.length;
				for (let t = c; t < p; t++) for (let n = 0; n < s; n++) {
					let r = d ? (n + 8) % s : n, i = d && r > 7 ? t - 1 : t;
					a[r].codewords[i] = e[u++];
				}
				if (u !== e.length) throw new o();
				return a;
			}
			getNumDataCodewords() {
				return this.numDataCodewords;
			}
			getCodewords() {
				return this.codewords;
			}
		}
		class ro {
			constructor(e) {
				this.bytes = e, this.byteOffset = 0, this.bitOffset = 0;
			}
			getBitOffset() {
				return this.bitOffset;
			}
			getByteOffset() {
				return this.byteOffset;
			}
			readBits(e) {
				if (e < 1 || e > 32 || e > this.available()) throw new o("" + e);
				let t = 0, n = this.bitOffset, r = this.byteOffset, i = this.bytes;
				if (n > 0) {
					let a = 8 - n, o = e < a ? e : a, s = a - o, c = 255 >> 8 - o << s;
					t = (i[r] & c) >> s, e -= o, (n += o) === 8 && (n = 0, r++);
				}
				if (e > 0) {
					for (; e >= 8;) t = t << 8 | i[r] & 255, r++, e -= 8;
					if (e > 0) {
						let a = 8 - e, o = 255 >> a << a;
						t = t << e | (i[r] & o) >> a, n += e;
					}
				}
				return this.bitOffset = n, this.byteOffset = r, t;
			}
			available() {
				return 8 * (this.bytes.length - this.byteOffset) - this.bitOffset;
			}
		}
		var io;
		{
			let e = io ||= {};
			e[e.PAD_ENCODE = 0] = "PAD_ENCODE", e[e.ASCII_ENCODE = 1] = "ASCII_ENCODE", e[e.C40_ENCODE = 2] = "C40_ENCODE", e[e.TEXT_ENCODE = 3] = "TEXT_ENCODE", e[e.ANSIX12_ENCODE = 4] = "ANSIX12_ENCODE", e[e.EDIFACT_ENCODE = 5] = "EDIFACT_ENCODE", e[e.BASE256_ENCODE = 6] = "BASE256_ENCODE";
		}
		class ao {
			static decode(e) {
				let t = new ro(e), n = new S(), r = new S(), i = [], a = io.ASCII_ENCODE;
				do
					if (a === io.ASCII_ENCODE) a = this.decodeAsciiSegment(t, n, r);
					else {
						switch (a) {
							case io.C40_ENCODE:
								this.decodeC40Segment(t, n);
								break;
							case io.TEXT_ENCODE:
								this.decodeTextSegment(t, n);
								break;
							case io.ANSIX12_ENCODE:
								this.decodeAnsiX12Segment(t, n);
								break;
							case io.EDIFACT_ENCODE:
								this.decodeEdifactSegment(t, n);
								break;
							case io.BASE256_ENCODE:
								this.decodeBase256Segment(t, n, i);
								break;
							default: throw new v();
						}
						a = io.ASCII_ENCODE;
					}
				while (a !== io.PAD_ENCODE && t.available() > 0);
				return r.length() > 0 && n.append(r.toString()), new nt(e, n.toString(), i.length === 0 ? null : i, null);
			}
			static decodeAsciiSegment(e, t, n) {
				let r = !1;
				do {
					let i = e.readBits(8);
					if (i === 0) throw new v();
					if (i <= 128) return r && (i += 128), t.append(String.fromCharCode(i - 1)), io.ASCII_ENCODE;
					if (i === 129) return io.PAD_ENCODE;
					if (i <= 229) {
						let e = i - 130;
						e < 10 && t.append("0"), t.append("" + e);
					} else switch (i) {
						case 230: return io.C40_ENCODE;
						case 231: return io.BASE256_ENCODE;
						case 232:
							t.append("");
							break;
						case 233:
						case 234: break;
						case 235:
							r = !0;
							break;
						case 236:
							t.append("[)>05"), n.insert(0, "");
							break;
						case 237:
							t.append("[)>06"), n.insert(0, "");
							break;
						case 238: return io.ANSIX12_ENCODE;
						case 239: return io.TEXT_ENCODE;
						case 240: return io.EDIFACT_ENCODE;
						case 241: break;
						default: if (i !== 254 || e.available() !== 0) throw new v();
					}
				} while (e.available() > 0);
				return io.ASCII_ENCODE;
			}
			static decodeC40Segment(e, t) {
				let n = !1, r = [], i = 0;
				do {
					if (e.available() === 8) return;
					let a = e.readBits(8);
					if (a === 254) return;
					this.parseTwoBytes(a, e.readBits(8), r);
					for (let e = 0; e < 3; e++) {
						let a = r[e];
						switch (i) {
							case 0:
								if (a < 3) i = a + 1;
								else if (a < this.C40_BASIC_SET_CHARS.length) {
									let e = this.C40_BASIC_SET_CHARS[a];
									n ? (t.append(String.fromCharCode(e.charCodeAt(0) + 128)), n = !1) : t.append(e);
								} else throw new v();
								break;
							case 1:
								n ? (t.append(String.fromCharCode(a + 128)), n = !1) : t.append(String.fromCharCode(a)), i = 0;
								break;
							case 2:
								if (a < this.C40_SHIFT2_SET_CHARS.length) {
									let e = this.C40_SHIFT2_SET_CHARS[a];
									n ? (t.append(String.fromCharCode(e.charCodeAt(0) + 128)), n = !1) : t.append(e);
								} else switch (a) {
									case 27:
										t.append("");
										break;
									case 30:
										n = !0;
										break;
									default: throw new v();
								}
								i = 0;
								break;
							case 3:
								n ? (t.append(String.fromCharCode(a + 224)), n = !1) : t.append(String.fromCharCode(a + 96)), i = 0;
								break;
							default: throw new v();
						}
					}
				} while (e.available() > 0);
			}
			static decodeTextSegment(e, t) {
				let n = !1, r = [], i = 0;
				do {
					if (e.available() === 8) return;
					let a = e.readBits(8);
					if (a === 254) return;
					this.parseTwoBytes(a, e.readBits(8), r);
					for (let e = 0; e < 3; e++) {
						let a = r[e];
						switch (i) {
							case 0:
								if (a < 3) i = a + 1;
								else if (a < this.TEXT_BASIC_SET_CHARS.length) {
									let e = this.TEXT_BASIC_SET_CHARS[a];
									n ? (t.append(String.fromCharCode(e.charCodeAt(0) + 128)), n = !1) : t.append(e);
								} else throw new v();
								break;
							case 1:
								n ? (t.append(String.fromCharCode(a + 128)), n = !1) : t.append(String.fromCharCode(a)), i = 0;
								break;
							case 2:
								if (a < this.TEXT_SHIFT2_SET_CHARS.length) {
									let e = this.TEXT_SHIFT2_SET_CHARS[a];
									n ? (t.append(String.fromCharCode(e.charCodeAt(0) + 128)), n = !1) : t.append(e);
								} else switch (a) {
									case 27:
										t.append("");
										break;
									case 30:
										n = !0;
										break;
									default: throw new v();
								}
								i = 0;
								break;
							case 3:
								if (a < this.TEXT_SHIFT3_SET_CHARS.length) {
									let e = this.TEXT_SHIFT3_SET_CHARS[a];
									n ? (t.append(String.fromCharCode(e.charCodeAt(0) + 128)), n = !1) : t.append(e), i = 0;
								} else throw new v();
								break;
							default: throw new v();
						}
					}
				} while (e.available() > 0);
			}
			static decodeAnsiX12Segment(e, t) {
				let n = [];
				do {
					if (e.available() === 8) return;
					let r = e.readBits(8);
					if (r === 254) return;
					this.parseTwoBytes(r, e.readBits(8), n);
					for (let e = 0; e < 3; e++) {
						let r = n[e];
						switch (r) {
							case 0:
								t.append("\r");
								break;
							case 1:
								t.append("*");
								break;
							case 2:
								t.append(">");
								break;
							case 3:
								t.append(" ");
								break;
							default: if (r < 14) t.append(String.fromCharCode(r + 44));
							else if (r < 40) t.append(String.fromCharCode(r + 51));
							else throw new v();
						}
					}
				} while (e.available() > 0);
			}
			static parseTwoBytes(e, t, n) {
				let r = (e << 8) + t - 1, i = Math.floor(r / 1600);
				n[0] = i, r -= i * 1600, i = Math.floor(r / 40), n[1] = i, n[2] = r - i * 40;
			}
			static decodeEdifactSegment(e, t) {
				do {
					if (e.available() <= 16) return;
					for (let n = 0; n < 4; n++) {
						let n = e.readBits(6);
						if (n === 31) {
							let t = 8 - e.getBitOffset();
							t !== 8 && e.readBits(t);
							return;
						}
						n & 32 || (n |= 64), t.append(String.fromCharCode(n));
					}
				} while (e.available() > 0);
			}
			static decodeBase256Segment(e, t, n) {
				let r = 1 + e.getByteOffset(), i = this.unrandomize255State(e.readBits(8), r++), a;
				if ((a = i === 0 ? e.available() / 8 | 0 : i < 250 ? i : 250 * (i - 249) + this.unrandomize255State(e.readBits(8), r++)) < 0) throw new v();
				let o = new Uint8Array(a);
				for (let t = 0; t < a; t++) {
					if (e.available() < 8) throw new v();
					o[t] = this.unrandomize255State(e.readBits(8), r++);
				}
				n.push(o);
				try {
					t.append(te.decode(o, x.ISO88591));
				} catch (e) {
					throw new st("Platform does not support required encoding: " + e.message);
				}
			}
			static unrandomize255State(e, t) {
				let n = e - (149 * t % 255 + 1);
				return n >= 0 ? n : n + 256;
			}
		}
		ao.C40_BASIC_SET_CHARS = /* @__PURE__ */ "*** 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""), ao.C40_SHIFT2_SET_CHARS = /* @__PURE__ */ "!\"#$%&'()*+,-./:;<=>?@[\\]^_".split(""), ao.TEXT_BASIC_SET_CHARS = /* @__PURE__ */ "*** 0123456789abcdefghijklmnopqrstuvwxyz".split(""), ao.TEXT_SHIFT2_SET_CHARS = ao.C40_SHIFT2_SET_CHARS, ao.TEXT_SHIFT3_SET_CHARS = /* @__PURE__ */ "`ABCDEFGHIJKLMNOPQRSTUVWXYZ{|}~".split("");
		class oo {
			constructor() {
				this.rsDecoder = new ct(E.DATA_MATRIX_FIELD_256);
			}
			decode(e) {
				let t = new to(e), n = t.getVersion(), r = t.readCodewords(), i = no.getDataBlocks(r, n), a = 0;
				for (let e of i) a += e.getNumDataCodewords();
				let o = new Uint8Array(a), s = i.length;
				for (let e = 0; e < s; e++) {
					let t = i[e], n = t.getCodewords(), r = t.getNumDataCodewords();
					this.correctErrors(n, r);
					for (let t = 0; t < r; t++) o[t * s + e] = n[t];
				}
				return ao.decode(o);
			}
			correctErrors(e, t) {
				let n = new Int32Array(e);
				try {
					this.rsDecoder.decode(n, e.length - t);
				} catch {
					throw new c();
				}
				for (let r = 0; r < t; r++) e[r] = n[r];
			}
		}
		class so {
			constructor(e) {
				this.image = e, this.rectangleDetector = new tn(this.image);
			}
			detect() {
				let e = this.rectangleDetector.detect(), t = this.detectSolid1(e);
				if (t = this.detectSolid2(t), t[3] = this.correctTopRight(t), !t[3]) throw new C();
				t = this.shiftToModuleCenter(t);
				let n = t[0], r = t[1], i = t[2], a = t[3], o = this.transitionsBetween(n, a) + 1, s = this.transitionsBetween(i, a) + 1;
				(o & 1) == 1 && (o += 1), (s & 1) == 1 && (s += 1), 4 * o < 7 * s && 4 * s < 7 * o && (o = s = Math.max(o, s));
				let c = so.sampleGrid(this.image, n, r, i, a, o, s);
				return new dt(c, [
					n,
					r,
					i,
					a
				]);
			}
			static shiftPoint(e, t, n) {
				let r = (t.getX() - e.getX()) / (n + 1), i = (t.getY() - e.getY()) / (n + 1);
				return new k(e.getX() + r, e.getY() + i);
			}
			static moveAway(e, t, n) {
				let r = e.getX(), i = e.getY();
				return r < t ? --r : r += 1, i < n ? --i : i += 1, new k(r, i);
			}
			detectSolid1(e) {
				let t = e[0], n = e[1], r = e[3], i = e[2], a = this.transitionsBetween(t, n), o = this.transitionsBetween(n, r), s = this.transitionsBetween(r, i), c = this.transitionsBetween(i, t), l = a, u = [
					i,
					t,
					n,
					r
				];
				return l > o && (l = o, u[0] = t, u[1] = n, u[2] = r, u[3] = i), l > s && (l = s, u[0] = n, u[1] = r, u[2] = i, u[3] = t), l > c && (u[0] = r, u[1] = i, u[2] = t, u[3] = n), u;
			}
			detectSolid2(e) {
				let t = e[0], n = e[1], r = e[2], i = e[3], a = this.transitionsBetween(t, i), o = so.shiftPoint(n, r, (a + 1) * 4), s = so.shiftPoint(r, n, (a + 1) * 4);
				return this.transitionsBetween(o, t) < this.transitionsBetween(s, i) ? (e[0] = t, e[1] = n, e[2] = r, e[3] = i) : (e[0] = n, e[1] = r, e[2] = i, e[3] = t), e;
			}
			correctTopRight(e) {
				let t = e[0], n = e[1], r = e[2], i = e[3], a = this.transitionsBetween(t, i), o = this.transitionsBetween(n, i), s = so.shiftPoint(t, n, (o + 1) * 4), c = so.shiftPoint(r, n, (a + 1) * 4);
				a = this.transitionsBetween(s, i), o = this.transitionsBetween(c, i);
				let l = new k(i.getX() + (r.getX() - n.getX()) / (a + 1), i.getY() + (r.getY() - n.getY()) / (a + 1)), u = new k(i.getX() + (t.getX() - n.getX()) / (o + 1), i.getY() + (t.getY() - n.getY()) / (o + 1));
				return this.isValid(l) ? !this.isValid(u) || this.transitionsBetween(s, l) + this.transitionsBetween(c, l) > this.transitionsBetween(s, u) + this.transitionsBetween(c, u) ? l : u : this.isValid(u) ? u : null;
			}
			shiftToModuleCenter(e) {
				let t = e[0], n = e[1], r = e[2], i = e[3], a = this.transitionsBetween(t, i) + 1, o = this.transitionsBetween(r, i) + 1, s = so.shiftPoint(t, n, o * 4), c = so.shiftPoint(r, n, a * 4);
				a = this.transitionsBetween(s, i) + 1, o = this.transitionsBetween(c, i) + 1, (a & 1) == 1 && (a += 1), (o & 1) == 1 && (o += 1);
				let l = (t.getX() + n.getX() + r.getX() + i.getX()) / 4, u = (t.getY() + n.getY() + r.getY() + i.getY()) / 4, d, f;
				return t = so.moveAway(t, l, u), n = so.moveAway(n, l, u), r = so.moveAway(r, l, u), i = so.moveAway(i, l, u), s = so.shiftPoint(t, n, o * 4), s = so.shiftPoint(s, i, a * 4), d = so.shiftPoint(n, t, o * 4), d = so.shiftPoint(d, r, a * 4), c = so.shiftPoint(r, i, o * 4), c = so.shiftPoint(c, n, a * 4), f = so.shiftPoint(i, r, o * 4), f = so.shiftPoint(f, t, a * 4), [
					s,
					d,
					c,
					f
				];
			}
			isValid(e) {
				return e.getX() >= 0 && e.getX() < this.image.getWidth() && e.getY() > 0 && e.getY() < this.image.getHeight();
			}
			static sampleGrid(e, t, n, r, i, a, o) {
				return on.getInstance().sampleGrid(e, a, o, .5, .5, a - .5, .5, a - .5, o - .5, .5, o - .5, t.getX(), t.getY(), i.getX(), i.getY(), r.getX(), r.getY(), n.getX(), n.getY());
			}
			transitionsBetween(e, t) {
				let n = Math.trunc(e.getX()), r = Math.trunc(e.getY()), i = Math.trunc(t.getX()), a = Math.trunc(t.getY()), o = Math.abs(a - r) > Math.abs(i - n);
				if (o) {
					let e = n;
					n = r, r = e, e = i, i = a, a = e;
				}
				let s = Math.abs(i - n), c = Math.abs(a - r), l = -s / 2, u = r < a ? 1 : -1, d = n < i ? 1 : -1, f = 0, p = this.image.get(o ? r : n, o ? n : r);
				for (let e = n, t = r; e !== i; e += d) {
					let n = this.image.get(o ? t : e, o ? e : t);
					if (n !== p && (f++, p = n), (l += c) > 0) {
						if (t === a) break;
						t += u, l -= s;
					}
				}
				return f;
			}
		}
		class co {
			constructor() {
				this.decoder = new oo();
			}
			decode(e, t = null) {
				let n, r;
				if (t != null && t.has(_.PURE_BARCODE)) {
					let t = co.extractPureBits(e.getBlackMatrix());
					n = this.decoder.decode(t), r = co.NO_POINTS;
				} else {
					let t = new so(e.getBlackMatrix()).detect();
					n = this.decoder.decode(t.getBits()), r = t.getPoints();
				}
				let i = n.getRawBytes(), a = new ue(n.getText(), i, 8 * i.length, r, T.DATA_MATRIX, u.currentTimeMillis()), o = n.getByteSegments();
				o != null && a.putMetadata(tt.BYTE_SEGMENTS, o);
				let s = n.getECLevel();
				return s != null && a.putMetadata(tt.ERROR_CORRECTION_LEVEL, s), a;
			}
			reset() {}
			static extractPureBits(e) {
				let t = e.getTopLeftOnBit(), n = e.getBottomRightOnBit();
				if (t == null || n == null) throw new C();
				let r = this.moduleSize(t, e), i = t[1], a = n[1], o = t[0], s = (n[0] - o + 1) / r, c = (a - i + 1) / r;
				if (s <= 0 || c <= 0) throw new C();
				let l = r / 2;
				i += l, o += l;
				let u = new ne(s, c);
				for (let t = 0; t < c; t++) {
					let n = i + t * r;
					for (let i = 0; i < s; i++) e.get(o + i * r, n) && u.set(i, t);
				}
				return u;
			}
			static moduleSize(e, t) {
				let n = t.getWidth(), r = e[0], i = e[1];
				for (; r < n && t.get(r, i);) r++;
				if (r === n) throw new C();
				let a = r - e[0];
				if (a === 0) throw new C();
				return a;
			}
		}
		co.NO_POINTS = [];
		class lo extends le {
			constructor(e = 500) {
				super(new co(), e);
			}
		}
		var uo;
		{
			let e = uo ||= {};
			e[e.L = 0] = "L", e[e.M = 1] = "M", e[e.Q = 2] = "Q", e[e.H = 3] = "H";
		}
		class B {
			constructor(e, t, n) {
				this.value = e, this.stringValue = t, this.bits = n, B.FOR_BITS.set(n, this), B.FOR_VALUE.set(e, this);
			}
			getValue() {
				return this.value;
			}
			getBits() {
				return this.bits;
			}
			static fromString(e) {
				switch (e) {
					case "L": return B.L;
					case "M": return B.M;
					case "Q": return B.Q;
					case "H": return B.H;
					default: throw new a(e + "not available");
				}
			}
			toString() {
				return this.stringValue;
			}
			equals(e) {
				return e instanceof B && this.value === e.value;
			}
			static forBits(e) {
				if (e < 0 || e >= B.FOR_BITS.size) throw new o();
				return B.FOR_BITS.get(e);
			}
		}
		B.FOR_BITS = /* @__PURE__ */ new Map(), B.FOR_VALUE = /* @__PURE__ */ new Map(), B.L = new B(uo.L, "L", 1), B.M = new B(uo.M, "M", 0), B.Q = new B(uo.Q, "Q", 3), B.H = new B(uo.H, "H", 2);
		class es {
			constructor(e) {
				this.errorCorrectionLevel = B.forBits(e >> 3 & 3), this.dataMask = e & 7;
			}
			static numBitsDiffering(e, t) {
				return m.bitCount(e ^ t);
			}
			static decodeFormatInformation(e, t) {
				let n = es.doDecodeFormatInformation(e, t);
				return n === null ? es.doDecodeFormatInformation(e ^ es.FORMAT_INFO_MASK_QR, t ^ es.FORMAT_INFO_MASK_QR) : n;
			}
			static doDecodeFormatInformation(e, t) {
				let n = 2 ** 53 - 1, r = 0;
				for (let i of es.FORMAT_INFO_DECODE_LOOKUP) {
					let a = i[0];
					if (a === e || a === t) return new es(i[1]);
					let o = es.numBitsDiffering(e, a);
					o < n && (r = i[1], n = o), e !== t && (o = es.numBitsDiffering(t, a)) < n && (r = i[1], n = o);
				}
				return n <= 3 ? new es(r) : null;
			}
			getErrorCorrectionLevel() {
				return this.errorCorrectionLevel;
			}
			getDataMask() {
				return this.dataMask;
			}
			hashCode() {
				return this.errorCorrectionLevel.getBits() << 3 | this.dataMask;
			}
			equals(e) {
				return e instanceof es && this.errorCorrectionLevel === e.errorCorrectionLevel && this.dataMask === e.dataMask;
			}
		}
		es.FORMAT_INFO_MASK_QR = 21522, es.FORMAT_INFO_DECODE_LOOKUP = [
			Int32Array.from([21522, 0]),
			Int32Array.from([20773, 1]),
			Int32Array.from([24188, 2]),
			Int32Array.from([23371, 3]),
			Int32Array.from([17913, 4]),
			Int32Array.from([16590, 5]),
			Int32Array.from([20375, 6]),
			Int32Array.from([19104, 7]),
			Int32Array.from([30660, 8]),
			Int32Array.from([29427, 9]),
			Int32Array.from([32170, 10]),
			Int32Array.from([30877, 11]),
			Int32Array.from([26159, 12]),
			Int32Array.from([25368, 13]),
			Int32Array.from([27713, 14]),
			Int32Array.from([26998, 15]),
			Int32Array.from([5769, 16]),
			Int32Array.from([5054, 17]),
			Int32Array.from([7399, 18]),
			Int32Array.from([6608, 19]),
			Int32Array.from([1890, 20]),
			Int32Array.from([597, 21]),
			Int32Array.from([3340, 22]),
			Int32Array.from([2107, 23]),
			Int32Array.from([13663, 24]),
			Int32Array.from([12392, 25]),
			Int32Array.from([16177, 26]),
			Int32Array.from([14854, 27]),
			Int32Array.from([9396, 28]),
			Int32Array.from([8579, 29]),
			Int32Array.from([11994, 30]),
			Int32Array.from([11245, 31])
		];
		class V {
			constructor(e, ...t) {
				this.ecCodewordsPerBlock = e, this.ecBlocks = t;
			}
			getECCodewordsPerBlock() {
				return this.ecCodewordsPerBlock;
			}
			getNumBlocks() {
				let e = 0, t = this.ecBlocks;
				for (let n of t) e += n.getCount();
				return e;
			}
			getTotalECCodewords() {
				return this.ecCodewordsPerBlock * this.getNumBlocks();
			}
			getECBlocks() {
				return this.ecBlocks;
			}
		}
		class H {
			constructor(e, t) {
				this.count = e, this.dataCodewords = t;
			}
			getCount() {
				return this.count;
			}
			getDataCodewords() {
				return this.dataCodewords;
			}
		}
		class U {
			constructor(e, t, ...n) {
				this.versionNumber = e, this.alignmentPatternCenters = t, this.ecBlocks = n;
				let r = 0, i = n[0].getECCodewordsPerBlock(), a = n[0].getECBlocks();
				for (let e of a) r += e.getCount() * (e.getDataCodewords() + i);
				this.totalCodewords = r;
			}
			getVersionNumber() {
				return this.versionNumber;
			}
			getAlignmentPatternCenters() {
				return this.alignmentPatternCenters;
			}
			getTotalCodewords() {
				return this.totalCodewords;
			}
			getDimensionForVersion() {
				return 17 + 4 * this.versionNumber;
			}
			getECBlocksForLevel(e) {
				return this.ecBlocks[e.getValue()];
			}
			static getProvisionalVersionForDimension(e) {
				if (e % 4 != 1) throw new v();
				try {
					return this.getVersionForNumber((e - 17) / 4);
				} catch {
					throw new v();
				}
			}
			static getVersionForNumber(e) {
				if (e < 1 || e > 40) throw new o();
				return U.VERSIONS[e - 1];
			}
			static decodeVersionInformation(e) {
				let t = 2 ** 53 - 1, n = 0;
				for (let r = 0; r < U.VERSION_DECODE_INFO.length; r++) {
					let i = U.VERSION_DECODE_INFO[r];
					if (i === e) return U.getVersionForNumber(r + 7);
					let a = es.numBitsDiffering(e, i);
					a < t && (n = r + 7, t = a);
				}
				return t <= 3 ? U.getVersionForNumber(n) : null;
			}
			buildFunctionPattern() {
				let e = this.getDimensionForVersion(), t = new ne(e);
				t.setRegion(0, 0, 9, 9), t.setRegion(e - 8, 0, 8, 9), t.setRegion(0, e - 8, 9, 8);
				let n = this.alignmentPatternCenters.length;
				for (let e = 0; e < n; e++) {
					let r = this.alignmentPatternCenters[e] - 2;
					for (let i = 0; i < n; i++) e === 0 && (i === 0 || i === n - 1) || e === n - 1 && i === 0 || t.setRegion(this.alignmentPatternCenters[i] - 2, r, 5, 5);
				}
				return t.setRegion(6, 9, 1, e - 17), t.setRegion(9, 6, e - 17, 1), this.versionNumber > 6 && (t.setRegion(e - 11, 0, 3, 6), t.setRegion(0, e - 11, 6, 3)), t;
			}
			toString() {
				return "" + this.versionNumber;
			}
		}
		U.VERSION_DECODE_INFO = Int32Array.from([
			31892,
			34236,
			39577,
			42195,
			48118,
			51042,
			55367,
			58893,
			63784,
			68472,
			70749,
			76311,
			79154,
			84390,
			87683,
			92361,
			96236,
			102084,
			102881,
			110507,
			110734,
			117786,
			119615,
			126325,
			127568,
			133589,
			136944,
			141498,
			145311,
			150283,
			152622,
			158308,
			161089,
			167017
		]), U.VERSIONS = [
			new U(1, /* @__PURE__ */ new Int32Array(), new V(7, new H(1, 19)), new V(10, new H(1, 16)), new V(13, new H(1, 13)), new V(17, new H(1, 9))),
			new U(2, Int32Array.from([6, 18]), new V(10, new H(1, 34)), new V(16, new H(1, 28)), new V(22, new H(1, 22)), new V(28, new H(1, 16))),
			new U(3, Int32Array.from([6, 22]), new V(15, new H(1, 55)), new V(26, new H(1, 44)), new V(18, new H(2, 17)), new V(22, new H(2, 13))),
			new U(4, Int32Array.from([6, 26]), new V(20, new H(1, 80)), new V(18, new H(2, 32)), new V(26, new H(2, 24)), new V(16, new H(4, 9))),
			new U(5, Int32Array.from([6, 30]), new V(26, new H(1, 108)), new V(24, new H(2, 43)), new V(18, new H(2, 15), new H(2, 16)), new V(22, new H(2, 11), new H(2, 12))),
			new U(6, Int32Array.from([6, 34]), new V(18, new H(2, 68)), new V(16, new H(4, 27)), new V(24, new H(4, 19)), new V(28, new H(4, 15))),
			new U(7, Int32Array.from([
				6,
				22,
				38
			]), new V(20, new H(2, 78)), new V(18, new H(4, 31)), new V(18, new H(2, 14), new H(4, 15)), new V(26, new H(4, 13), new H(1, 14))),
			new U(8, Int32Array.from([
				6,
				24,
				42
			]), new V(24, new H(2, 97)), new V(22, new H(2, 38), new H(2, 39)), new V(22, new H(4, 18), new H(2, 19)), new V(26, new H(4, 14), new H(2, 15))),
			new U(9, Int32Array.from([
				6,
				26,
				46
			]), new V(30, new H(2, 116)), new V(22, new H(3, 36), new H(2, 37)), new V(20, new H(4, 16), new H(4, 17)), new V(24, new H(4, 12), new H(4, 13))),
			new U(10, Int32Array.from([
				6,
				28,
				50
			]), new V(18, new H(2, 68), new H(2, 69)), new V(26, new H(4, 43), new H(1, 44)), new V(24, new H(6, 19), new H(2, 20)), new V(28, new H(6, 15), new H(2, 16))),
			new U(11, Int32Array.from([
				6,
				30,
				54
			]), new V(20, new H(4, 81)), new V(30, new H(1, 50), new H(4, 51)), new V(28, new H(4, 22), new H(4, 23)), new V(24, new H(3, 12), new H(8, 13))),
			new U(12, Int32Array.from([
				6,
				32,
				58
			]), new V(24, new H(2, 92), new H(2, 93)), new V(22, new H(6, 36), new H(2, 37)), new V(26, new H(4, 20), new H(6, 21)), new V(28, new H(7, 14), new H(4, 15))),
			new U(13, Int32Array.from([
				6,
				34,
				62
			]), new V(26, new H(4, 107)), new V(22, new H(8, 37), new H(1, 38)), new V(24, new H(8, 20), new H(4, 21)), new V(22, new H(12, 11), new H(4, 12))),
			new U(14, Int32Array.from([
				6,
				26,
				46,
				66
			]), new V(30, new H(3, 115), new H(1, 116)), new V(24, new H(4, 40), new H(5, 41)), new V(20, new H(11, 16), new H(5, 17)), new V(24, new H(11, 12), new H(5, 13))),
			new U(15, Int32Array.from([
				6,
				26,
				48,
				70
			]), new V(22, new H(5, 87), new H(1, 88)), new V(24, new H(5, 41), new H(5, 42)), new V(30, new H(5, 24), new H(7, 25)), new V(24, new H(11, 12), new H(7, 13))),
			new U(16, Int32Array.from([
				6,
				26,
				50,
				74
			]), new V(24, new H(5, 98), new H(1, 99)), new V(28, new H(7, 45), new H(3, 46)), new V(24, new H(15, 19), new H(2, 20)), new V(30, new H(3, 15), new H(13, 16))),
			new U(17, Int32Array.from([
				6,
				30,
				54,
				78
			]), new V(28, new H(1, 107), new H(5, 108)), new V(28, new H(10, 46), new H(1, 47)), new V(28, new H(1, 22), new H(15, 23)), new V(28, new H(2, 14), new H(17, 15))),
			new U(18, Int32Array.from([
				6,
				30,
				56,
				82
			]), new V(30, new H(5, 120), new H(1, 121)), new V(26, new H(9, 43), new H(4, 44)), new V(28, new H(17, 22), new H(1, 23)), new V(28, new H(2, 14), new H(19, 15))),
			new U(19, Int32Array.from([
				6,
				30,
				58,
				86
			]), new V(28, new H(3, 113), new H(4, 114)), new V(26, new H(3, 44), new H(11, 45)), new V(26, new H(17, 21), new H(4, 22)), new V(26, new H(9, 13), new H(16, 14))),
			new U(20, Int32Array.from([
				6,
				34,
				62,
				90
			]), new V(28, new H(3, 107), new H(5, 108)), new V(26, new H(3, 41), new H(13, 42)), new V(30, new H(15, 24), new H(5, 25)), new V(28, new H(15, 15), new H(10, 16))),
			new U(21, Int32Array.from([
				6,
				28,
				50,
				72,
				94
			]), new V(28, new H(4, 116), new H(4, 117)), new V(26, new H(17, 42)), new V(28, new H(17, 22), new H(6, 23)), new V(30, new H(19, 16), new H(6, 17))),
			new U(22, Int32Array.from([
				6,
				26,
				50,
				74,
				98
			]), new V(28, new H(2, 111), new H(7, 112)), new V(28, new H(17, 46)), new V(30, new H(7, 24), new H(16, 25)), new V(24, new H(34, 13))),
			new U(23, Int32Array.from([
				6,
				30,
				54,
				78,
				102
			]), new V(30, new H(4, 121), new H(5, 122)), new V(28, new H(4, 47), new H(14, 48)), new V(30, new H(11, 24), new H(14, 25)), new V(30, new H(16, 15), new H(14, 16))),
			new U(24, Int32Array.from([
				6,
				28,
				54,
				80,
				106
			]), new V(30, new H(6, 117), new H(4, 118)), new V(28, new H(6, 45), new H(14, 46)), new V(30, new H(11, 24), new H(16, 25)), new V(30, new H(30, 16), new H(2, 17))),
			new U(25, Int32Array.from([
				6,
				32,
				58,
				84,
				110
			]), new V(26, new H(8, 106), new H(4, 107)), new V(28, new H(8, 47), new H(13, 48)), new V(30, new H(7, 24), new H(22, 25)), new V(30, new H(22, 15), new H(13, 16))),
			new U(26, Int32Array.from([
				6,
				30,
				58,
				86,
				114
			]), new V(28, new H(10, 114), new H(2, 115)), new V(28, new H(19, 46), new H(4, 47)), new V(28, new H(28, 22), new H(6, 23)), new V(30, new H(33, 16), new H(4, 17))),
			new U(27, Int32Array.from([
				6,
				34,
				62,
				90,
				118
			]), new V(30, new H(8, 122), new H(4, 123)), new V(28, new H(22, 45), new H(3, 46)), new V(30, new H(8, 23), new H(26, 24)), new V(30, new H(12, 15), new H(28, 16))),
			new U(28, Int32Array.from([
				6,
				26,
				50,
				74,
				98,
				122
			]), new V(30, new H(3, 117), new H(10, 118)), new V(28, new H(3, 45), new H(23, 46)), new V(30, new H(4, 24), new H(31, 25)), new V(30, new H(11, 15), new H(31, 16))),
			new U(29, Int32Array.from([
				6,
				30,
				54,
				78,
				102,
				126
			]), new V(30, new H(7, 116), new H(7, 117)), new V(28, new H(21, 45), new H(7, 46)), new V(30, new H(1, 23), new H(37, 24)), new V(30, new H(19, 15), new H(26, 16))),
			new U(30, Int32Array.from([
				6,
				26,
				52,
				78,
				104,
				130
			]), new V(30, new H(5, 115), new H(10, 116)), new V(28, new H(19, 47), new H(10, 48)), new V(30, new H(15, 24), new H(25, 25)), new V(30, new H(23, 15), new H(25, 16))),
			new U(31, Int32Array.from([
				6,
				30,
				56,
				82,
				108,
				134
			]), new V(30, new H(13, 115), new H(3, 116)), new V(28, new H(2, 46), new H(29, 47)), new V(30, new H(42, 24), new H(1, 25)), new V(30, new H(23, 15), new H(28, 16))),
			new U(32, Int32Array.from([
				6,
				34,
				60,
				86,
				112,
				138
			]), new V(30, new H(17, 115)), new V(28, new H(10, 46), new H(23, 47)), new V(30, new H(10, 24), new H(35, 25)), new V(30, new H(19, 15), new H(35, 16))),
			new U(33, Int32Array.from([
				6,
				30,
				58,
				86,
				114,
				142
			]), new V(30, new H(17, 115), new H(1, 116)), new V(28, new H(14, 46), new H(21, 47)), new V(30, new H(29, 24), new H(19, 25)), new V(30, new H(11, 15), new H(46, 16))),
			new U(34, Int32Array.from([
				6,
				34,
				62,
				90,
				118,
				146
			]), new V(30, new H(13, 115), new H(6, 116)), new V(28, new H(14, 46), new H(23, 47)), new V(30, new H(44, 24), new H(7, 25)), new V(30, new H(59, 16), new H(1, 17))),
			new U(35, Int32Array.from([
				6,
				30,
				54,
				78,
				102,
				126,
				150
			]), new V(30, new H(12, 121), new H(7, 122)), new V(28, new H(12, 47), new H(26, 48)), new V(30, new H(39, 24), new H(14, 25)), new V(30, new H(22, 15), new H(41, 16))),
			new U(36, Int32Array.from([
				6,
				24,
				50,
				76,
				102,
				128,
				154
			]), new V(30, new H(6, 121), new H(14, 122)), new V(28, new H(6, 47), new H(34, 48)), new V(30, new H(46, 24), new H(10, 25)), new V(30, new H(2, 15), new H(64, 16))),
			new U(37, Int32Array.from([
				6,
				28,
				54,
				80,
				106,
				132,
				158
			]), new V(30, new H(17, 122), new H(4, 123)), new V(28, new H(29, 46), new H(14, 47)), new V(30, new H(49, 24), new H(10, 25)), new V(30, new H(24, 15), new H(46, 16))),
			new U(38, Int32Array.from([
				6,
				32,
				58,
				84,
				110,
				136,
				162
			]), new V(30, new H(4, 122), new H(18, 123)), new V(28, new H(13, 46), new H(32, 47)), new V(30, new H(48, 24), new H(14, 25)), new V(30, new H(42, 15), new H(32, 16))),
			new U(39, Int32Array.from([
				6,
				26,
				54,
				82,
				110,
				138,
				166
			]), new V(30, new H(20, 117), new H(4, 118)), new V(28, new H(40, 47), new H(7, 48)), new V(30, new H(43, 24), new H(22, 25)), new V(30, new H(10, 15), new H(67, 16))),
			new U(40, Int32Array.from([
				6,
				30,
				58,
				86,
				114,
				142,
				170
			]), new V(30, new H(19, 118), new H(6, 119)), new V(28, new H(18, 47), new H(31, 48)), new V(30, new H(34, 24), new H(34, 25)), new V(30, new H(20, 15), new H(61, 16)))
		];
		var ts;
		{
			let e = ts ||= {};
			e[e.DATA_MASK_000 = 0] = "DATA_MASK_000", e[e.DATA_MASK_001 = 1] = "DATA_MASK_001", e[e.DATA_MASK_010 = 2] = "DATA_MASK_010", e[e.DATA_MASK_011 = 3] = "DATA_MASK_011", e[e.DATA_MASK_100 = 4] = "DATA_MASK_100", e[e.DATA_MASK_101 = 5] = "DATA_MASK_101", e[e.DATA_MASK_110 = 6] = "DATA_MASK_110", e[e.DATA_MASK_111 = 7] = "DATA_MASK_111";
		}
		class ns {
			constructor(e, t) {
				this.value = e, this.isMasked = t;
			}
			unmaskBitMatrix(e, t) {
				for (let n = 0; n < t; n++) for (let r = 0; r < t; r++) this.isMasked(n, r) && e.flip(r, n);
			}
		}
		ns.values = /* @__PURE__ */ new Map([
			[ts.DATA_MASK_000, new ns(ts.DATA_MASK_000, (e, t) => !(e + t & 1))],
			[ts.DATA_MASK_001, new ns(ts.DATA_MASK_001, (e, t) => !(e & 1))],
			[ts.DATA_MASK_010, new ns(ts.DATA_MASK_010, (e, t) => t % 3 == 0)],
			[ts.DATA_MASK_011, new ns(ts.DATA_MASK_011, (e, t) => (e + t) % 3 == 0)],
			[ts.DATA_MASK_100, new ns(ts.DATA_MASK_100, (e, t) => !(Math.floor(e / 2) + Math.floor(t / 3) & 1))],
			[ts.DATA_MASK_101, new ns(ts.DATA_MASK_101, (e, t) => e * t % 6 == 0)],
			[ts.DATA_MASK_110, new ns(ts.DATA_MASK_110, (e, t) => e * t % 6 < 3)],
			[ts.DATA_MASK_111, new ns(ts.DATA_MASK_111, (e, t) => !(e + t + e * t % 3 & 1))]
		]);
		class rs {
			constructor(e) {
				let t = e.getHeight();
				if (t < 21 || (t & 3) != 1) throw new v();
				this.bitMatrix = e;
			}
			readFormatInformation() {
				if (this.parsedFormatInfo !== null && this.parsedFormatInfo !== void 0) return this.parsedFormatInfo;
				let e = 0;
				for (let t = 0; t < 6; t++) e = this.copyBit(t, 8, e);
				e = this.copyBit(7, 8, e), e = this.copyBit(8, 8, e), e = this.copyBit(8, 7, e);
				for (let t = 5; t >= 0; t--) e = this.copyBit(8, t, e);
				let t = this.bitMatrix.getHeight(), n = 0, r = t - 7;
				for (let e = t - 1; e >= r; e--) n = this.copyBit(8, e, n);
				for (let e = t - 8; e < t; e++) n = this.copyBit(e, 8, n);
				if (this.parsedFormatInfo = es.decodeFormatInformation(e, n), this.parsedFormatInfo !== null) return this.parsedFormatInfo;
				throw new v();
			}
			readVersion() {
				if (this.parsedVersion !== null && this.parsedVersion !== void 0) return this.parsedVersion;
				let e = this.bitMatrix.getHeight(), t = Math.floor((e - 17) / 4);
				if (t <= 6) return U.getVersionForNumber(t);
				let n = 0, r = e - 11;
				for (let t = 5; t >= 0; t--) for (let i = e - 9; i >= r; i--) n = this.copyBit(i, t, n);
				let i = U.decodeVersionInformation(n);
				if (i !== null && i.getDimensionForVersion() === e) return this.parsedVersion = i, i;
				n = 0;
				for (let t = 5; t >= 0; t--) for (let i = e - 9; i >= r; i--) n = this.copyBit(t, i, n);
				if ((i = U.decodeVersionInformation(n)) !== null && i.getDimensionForVersion() === e) return this.parsedVersion = i, i;
				throw new v();
			}
			copyBit(e, t, n) {
				return (this.isMirror ? this.bitMatrix.get(t, e) : this.bitMatrix.get(e, t)) ? n << 1 | 1 : n << 1;
			}
			readCodewords() {
				let e = this.readFormatInformation(), t = this.readVersion(), n = ns.values.get(e.getDataMask()), r = this.bitMatrix.getHeight();
				n.unmaskBitMatrix(this.bitMatrix, r);
				let i = t.buildFunctionPattern(), a = !0, o = new Uint8Array(t.getTotalCodewords()), s = 0, c = 0, l = 0;
				for (let e = r - 1; e > 0; e -= 2) {
					e === 6 && e--;
					for (let t = 0; t < r; t++) {
						let n = a ? r - 1 - t : t;
						for (let t = 0; t < 2; t++) i.get(e - t, n) || (l++, c <<= 1, this.bitMatrix.get(e - t, n) && (c |= 1), l === 8 && (o[s++] = c, c = l = 0));
					}
					a = !a;
				}
				if (s !== t.getTotalCodewords()) throw new v();
				return o;
			}
			remask() {
				if (this.parsedFormatInfo === null) return;
				let e = ns.values[this.parsedFormatInfo.getDataMask()], t = this.bitMatrix.getHeight();
				e.unmaskBitMatrix(this.bitMatrix, t);
			}
			setMirror(e) {
				this.parsedVersion = null, this.parsedFormatInfo = null, this.isMirror = e;
			}
			mirror() {
				let e = this.bitMatrix;
				for (let t = 0, n = e.getWidth(); t < n; t++) for (let n = t + 1, r = e.getHeight(); n < r; n++) e.get(t, n) !== e.get(n, t) && (e.flip(n, t), e.flip(t, n));
			}
		}
		class is {
			constructor(e, t) {
				this.numDataCodewords = e, this.codewords = t;
			}
			static getDataBlocks(e, t, n) {
				if (e.length !== t.getTotalCodewords()) throw new o();
				let r = t.getECBlocksForLevel(n), i = 0, a = r.getECBlocks();
				for (let e of a) i += e.getCount();
				let s = Array(i), c = 0;
				for (let e of a) for (let t = 0; t < e.getCount(); t++) {
					let t = e.getDataCodewords(), n = r.getECCodewordsPerBlock() + t;
					s[c++] = new is(t, new Uint8Array(n));
				}
				let l = s[0].codewords.length, u = s.length - 1;
				for (; u >= 0 && s[u].codewords.length !== l;) u--;
				u++;
				let d = l - r.getECCodewordsPerBlock(), f = 0;
				for (let t = 0; t < d; t++) for (let n = 0; n < c; n++) s[n].codewords[t] = e[f++];
				for (let t = u; t < c; t++) s[t].codewords[d] = e[f++];
				let p = s[0].codewords.length;
				for (let t = d; t < p; t++) for (let n = 0; n < c; n++) {
					let r = n < u ? t : t + 1;
					s[n].codewords[r] = e[f++];
				}
				return s;
			}
			getNumDataCodewords() {
				return this.numDataCodewords;
			}
			getCodewords() {
				return this.codewords;
			}
		}
		var as;
		{
			let e = as ||= {};
			e[e.TERMINATOR = 0] = "TERMINATOR", e[e.NUMERIC = 1] = "NUMERIC", e[e.ALPHANUMERIC = 2] = "ALPHANUMERIC", e[e.STRUCTURED_APPEND = 3] = "STRUCTURED_APPEND", e[e.BYTE = 4] = "BYTE", e[e.ECI = 5] = "ECI", e[e.KANJI = 6] = "KANJI", e[e.FNC1_FIRST_POSITION = 7] = "FNC1_FIRST_POSITION", e[e.FNC1_SECOND_POSITION = 8] = "FNC1_SECOND_POSITION", e[e.HANZI = 9] = "HANZI";
		}
		class W {
			constructor(e, t, n, r) {
				this.value = e, this.stringValue = t, this.characterCountBitsForVersions = n, this.bits = r, W.FOR_BITS.set(r, this), W.FOR_VALUE.set(e, this);
			}
			static forBits(e) {
				let t = W.FOR_BITS.get(e);
				if (t === void 0) throw new o();
				return t;
			}
			getCharacterCountBits(e) {
				let t = e.getVersionNumber(), n;
				return n = t <= 9 ? 0 : t <= 26 ? 1 : 2, this.characterCountBitsForVersions[n];
			}
			getValue() {
				return this.value;
			}
			getBits() {
				return this.bits;
			}
			equals(e) {
				return e instanceof W && this.value === e.value;
			}
			toString() {
				return this.stringValue;
			}
		}
		W.FOR_BITS = /* @__PURE__ */ new Map(), W.FOR_VALUE = /* @__PURE__ */ new Map(), W.TERMINATOR = new W(as.TERMINATOR, "TERMINATOR", Int32Array.from([
			0,
			0,
			0
		]), 0), W.NUMERIC = new W(as.NUMERIC, "NUMERIC", Int32Array.from([
			10,
			12,
			14
		]), 1), W.ALPHANUMERIC = new W(as.ALPHANUMERIC, "ALPHANUMERIC", Int32Array.from([
			9,
			11,
			13
		]), 2), W.STRUCTURED_APPEND = new W(as.STRUCTURED_APPEND, "STRUCTURED_APPEND", Int32Array.from([
			0,
			0,
			0
		]), 3), W.BYTE = new W(as.BYTE, "BYTE", Int32Array.from([
			8,
			16,
			16
		]), 4), W.ECI = new W(as.ECI, "ECI", Int32Array.from([
			0,
			0,
			0
		]), 7), W.KANJI = new W(as.KANJI, "KANJI", Int32Array.from([
			8,
			10,
			12
		]), 8), W.FNC1_FIRST_POSITION = new W(as.FNC1_FIRST_POSITION, "FNC1_FIRST_POSITION", Int32Array.from([
			0,
			0,
			0
		]), 5), W.FNC1_SECOND_POSITION = new W(as.FNC1_SECOND_POSITION, "FNC1_SECOND_POSITION", Int32Array.from([
			0,
			0,
			0
		]), 9), W.HANZI = new W(as.HANZI, "HANZI", Int32Array.from([
			8,
			10,
			12
		]), 13);
		class os {
			static decode(e, t, n, r) {
				let i = new ro(e), a = new S(), o = [], s = -1, c = -1;
				try {
					let e = null, n = !1, l;
					do {
						if (i.available() < 4) l = W.TERMINATOR;
						else {
							let e = i.readBits(4);
							l = W.forBits(e);
						}
						switch (l) {
							case W.TERMINATOR: break;
							case W.FNC1_FIRST_POSITION:
							case W.FNC1_SECOND_POSITION:
								n = !0;
								break;
							case W.STRUCTURED_APPEND:
								if (i.available() < 16) throw new v();
								s = i.readBits(8), c = i.readBits(8);
								break;
							case W.ECI:
								let u = os.parseECIValue(i);
								if ((e = b.getCharacterSetECIByValue(u)) === null) throw new v();
								break;
							case W.HANZI:
								let d = i.readBits(4), f = i.readBits(l.getCharacterCountBits(t));
								d === os.GB2312_SUBSET && os.decodeHanziSegment(i, a, f);
								break;
							default:
								let p = i.readBits(l.getCharacterCountBits(t));
								switch (l) {
									case W.NUMERIC:
										os.decodeNumericSegment(i, a, p);
										break;
									case W.ALPHANUMERIC:
										os.decodeAlphanumericSegment(i, a, p, n);
										break;
									case W.BYTE:
										os.decodeByteSegment(i, a, p, e, o, r);
										break;
									case W.KANJI:
										os.decodeKanjiSegment(i, a, p);
										break;
									default: throw new v();
								}
						}
					} while (l !== W.TERMINATOR);
				} catch {
					throw new v();
				}
				return new nt(e, a.toString(), o.length === 0 ? null : o, n === null ? null : n.toString(), s, c);
			}
			static decodeHanziSegment(e, t, n) {
				if (n * 13 > e.available()) throw new v();
				let r = new Uint8Array(2 * n), i = 0;
				for (; n > 0;) {
					let t = e.readBits(13), a = t / 96 << 8 | t % 96;
					a += a < 959 ? 41377 : 42657, r[i] = a >> 8 & 255, r[i + 1] = a & 255, i += 2, n--;
				}
				try {
					t.append(te.decode(r, x.GB2312));
				} catch (e) {
					throw new v(e);
				}
			}
			static decodeKanjiSegment(e, t, n) {
				if (n * 13 > e.available()) throw new v();
				let r = new Uint8Array(2 * n), i = 0;
				for (; n > 0;) {
					let t = e.readBits(13), a = t / 192 << 8 | t % 192;
					a += a < 7936 ? 33088 : 49472, r[i] = a >> 8, r[i + 1] = a, i += 2, n--;
				}
				try {
					t.append(te.decode(r, x.SHIFT_JIS));
				} catch (e) {
					throw new v(e);
				}
			}
			static decodeByteSegment(e, t, n, r, i, a) {
				if (8 * n > e.available()) throw new v();
				let o = new Uint8Array(n), s;
				for (let t = 0; t < n; t++) o[t] = e.readBits(8);
				s = r === null ? x.guessEncoding(o, a) : r.getName();
				try {
					t.append(te.decode(o, s));
				} catch (e) {
					throw new v(e);
				}
				i.push(o);
			}
			static toAlphaNumericChar(e) {
				if (e >= os.ALPHANUMERIC_CHARS.length) throw new v();
				return os.ALPHANUMERIC_CHARS[e];
			}
			static decodeAlphanumericSegment(e, t, n, r) {
				let i = t.length();
				for (; n > 1;) {
					if (e.available() < 11) throw new v();
					let r = e.readBits(11);
					t.append(os.toAlphaNumericChar(Math.floor(r / 45))), t.append(os.toAlphaNumericChar(r % 45)), n -= 2;
				}
				if (n === 1) {
					if (e.available() < 6) throw new v();
					t.append(os.toAlphaNumericChar(e.readBits(6)));
				}
				if (r) for (let e = i; e < t.length(); e++) t.charAt(e) === "%" && (e < t.length() - 1 && t.charAt(e + 1) === "%" ? t.deleteCharAt(e + 1) : t.setCharAt(e, ""));
			}
			static decodeNumericSegment(e, t, n) {
				for (; n >= 3;) {
					if (e.available() < 10) throw new v();
					let r = e.readBits(10);
					if (r >= 1e3) throw new v();
					t.append(os.toAlphaNumericChar(Math.floor(r / 100))), t.append(os.toAlphaNumericChar(Math.floor(r / 10) % 10)), t.append(os.toAlphaNumericChar(r % 10)), n -= 3;
				}
				if (n === 2) {
					if (e.available() < 7) throw new v();
					let n = e.readBits(7);
					if (n >= 100) throw new v();
					t.append(os.toAlphaNumericChar(Math.floor(n / 10))), t.append(os.toAlphaNumericChar(n % 10));
				} else if (n === 1) {
					if (e.available() < 4) throw new v();
					let n = e.readBits(4);
					if (n >= 10) throw new v();
					t.append(os.toAlphaNumericChar(n));
				}
			}
			static parseECIValue(e) {
				let t = e.readBits(8);
				if (!(t & 128)) return t & 127;
				if ((t & 192) == 128) {
					let n = e.readBits(8);
					return (t & 63) << 8 | n;
				}
				if ((t & 224) == 192) {
					let n = e.readBits(16);
					return (t & 31) << 16 | n;
				}
				throw new v();
			}
		}
		os.ALPHANUMERIC_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:", os.GB2312_SUBSET = 1;
		class ss {
			constructor(e) {
				this.mirrored = e;
			}
			isMirrored() {
				return this.mirrored;
			}
			applyMirroredCorrection(e) {
				if (!this.mirrored || e === null || e.length < 3) return;
				let t = e[0];
				e[0] = e[2], e[2] = t;
			}
		}
		class cs {
			constructor() {
				this.rsDecoder = new ct(E.QR_CODE_FIELD_256);
			}
			decodeBooleanArray(e, t) {
				return this.decodeBitMatrix(ne.parseFromBooleanArray(e), t);
			}
			decodeBitMatrix(e, t) {
				let n = new rs(e), r = null;
				try {
					return this.decodeBitMatrixParser(n, t);
				} catch (e) {
					r = e;
				}
				try {
					n.remask(), n.setMirror(!0), n.readVersion(), n.readFormatInformation(), n.mirror();
					let e = this.decodeBitMatrixParser(n, t);
					return e.setOther(new ss(!0)), e;
				} catch (e) {
					throw r === null ? e : r;
				}
			}
			decodeBitMatrixParser(e, t) {
				let n = e.readVersion(), r = e.readFormatInformation().getErrorCorrectionLevel(), i = e.readCodewords(), a = is.getDataBlocks(i, n, r), o = 0;
				for (let e of a) o += e.getNumDataCodewords();
				let s = new Uint8Array(o), c = 0;
				for (let e of a) {
					let t = e.getCodewords(), n = e.getNumDataCodewords();
					this.correctErrors(t, n);
					for (let e = 0; e < n; e++) s[c++] = t[e];
				}
				return os.decode(s, n, r, t);
			}
			correctErrors(e, t) {
				let n = new Int32Array(e);
				try {
					this.rsDecoder.decode(n, e.length - t);
				} catch {
					throw new c();
				}
				for (let r = 0; r < t; r++) e[r] = n[r];
			}
		}
		class ls extends k {
			constructor(e, t, n) {
				super(e, t), this.estimatedModuleSize = n;
			}
			aboutEquals(e, t, n) {
				if (Math.abs(t - this.getY()) <= e && Math.abs(n - this.getX()) <= e) {
					let t = Math.abs(e - this.estimatedModuleSize);
					return t <= 1 || t <= this.estimatedModuleSize;
				}
				return !1;
			}
			combineEstimate(e, t, n) {
				let r = (this.getX() + t) / 2, i = (this.getY() + e) / 2, a = (this.estimatedModuleSize + n) / 2;
				return new ls(r, i, a);
			}
		}
		class us {
			constructor(e, t, n, r, i, a, o) {
				this.image = e, this.startX = t, this.startY = n, this.width = r, this.height = i, this.moduleSize = a, this.resultPointCallback = o, this.possibleCenters = [], this.crossCheckStateCount = /* @__PURE__ */ new Int32Array(3);
			}
			find() {
				let e = this.startX, t = this.height, n = e + this.width, r = this.startY + t / 2, i = /* @__PURE__ */ new Int32Array(3), a = this.image;
				for (let o = 0; o < t; o++) {
					let t = r + (o & 1 ? -Math.floor((o + 1) / 2) : Math.floor((o + 1) / 2));
					i[0] = 0, i[1] = 0, i[2] = 0;
					let s = e;
					for (; s < n && !a.get(s, t);) s++;
					let c = 0;
					for (; s < n;) {
						if (a.get(s, t)) {
							if (c === 1) i[1]++;
							else if (c === 2) {
								if (this.foundPatternCross(i)) {
									let e = this.handlePossibleCenter(i, t, s);
									if (e !== null) return e;
								}
								i[0] = i[2], i[1] = 1, i[2] = 0, c = 1;
							} else i[++c]++;
						} else c === 1 && c++, i[c]++;
						s++;
					}
					if (this.foundPatternCross(i)) {
						let e = this.handlePossibleCenter(i, t, n);
						if (e !== null) return e;
					}
				}
				if (this.possibleCenters.length !== 0) return this.possibleCenters[0];
				throw new C();
			}
			static centerFromEnd(e, t) {
				return t - e[2] - e[1] / 2;
			}
			foundPatternCross(e) {
				let t = this.moduleSize, n = t / 2;
				for (let r = 0; r < 3; r++) if (Math.abs(t - e[r]) >= n) return !1;
				return !0;
			}
			crossCheckVertical(e, t, n, r) {
				let i = this.image, a = i.getHeight(), o = this.crossCheckStateCount;
				o[0] = 0, o[1] = 0, o[2] = 0;
				let s = e;
				for (; s >= 0 && i.get(t, s) && o[1] <= n;) o[1]++, s--;
				if (s < 0 || o[1] > n) return NaN;
				for (; s >= 0 && !i.get(t, s) && o[0] <= n;) o[0]++, s--;
				if (o[0] > n) return NaN;
				for (s = e + 1; s < a && i.get(t, s) && o[1] <= n;) o[1]++, s++;
				if (s === a || o[1] > n) return NaN;
				for (; s < a && !i.get(t, s) && o[2] <= n;) o[2]++, s++;
				if (o[2] > n) return NaN;
				let c = o[0] + o[1] + o[2];
				return 5 * Math.abs(c - r) >= 2 * r ? NaN : this.foundPatternCross(o) ? us.centerFromEnd(o, s) : NaN;
			}
			handlePossibleCenter(e, t, n) {
				let r = e[0] + e[1] + e[2], i = us.centerFromEnd(e, n), a = this.crossCheckVertical(t, i, 2 * e[1], r);
				if (!isNaN(a)) {
					let t = (e[0] + e[1] + e[2]) / 3;
					for (let e of this.possibleCenters) if (e.aboutEquals(t, a, i)) return e.combineEstimate(a, i, t);
					let n = new ls(i, a, t);
					this.possibleCenters.push(n), this.resultPointCallback !== null && this.resultPointCallback !== void 0 && this.resultPointCallback.foundPossibleResultPoint(n);
				}
				return null;
			}
		}
		class ds extends k {
			constructor(e, t, n, r) {
				super(e, t), this.estimatedModuleSize = n, this.count = r, r === void 0 && (this.count = 1);
			}
			getEstimatedModuleSize() {
				return this.estimatedModuleSize;
			}
			getCount() {
				return this.count;
			}
			aboutEquals(e, t, n) {
				if (Math.abs(t - this.getY()) <= e && Math.abs(n - this.getX()) <= e) {
					let t = Math.abs(e - this.estimatedModuleSize);
					return t <= 1 || t <= this.estimatedModuleSize;
				}
				return !1;
			}
			combineEstimate(e, t, n) {
				let r = this.count + 1, i = (this.count * this.getX() + t) / r, a = (this.count * this.getY() + e) / r, o = (this.count * this.estimatedModuleSize + n) / r;
				return new ds(i, a, o, r);
			}
		}
		class ec {
			constructor(e) {
				this.bottomLeft = e[0], this.topLeft = e[1], this.topRight = e[2];
			}
			getBottomLeft() {
				return this.bottomLeft;
			}
			getTopLeft() {
				return this.topLeft;
			}
			getTopRight() {
				return this.topRight;
			}
		}
		class tc {
			constructor(e, t) {
				this.image = e, this.resultPointCallback = t, this.possibleCenters = [], this.crossCheckStateCount = /* @__PURE__ */ new Int32Array(5), this.resultPointCallback = t;
			}
			getImage() {
				return this.image;
			}
			getPossibleCenters() {
				return this.possibleCenters;
			}
			find(e) {
				let t = e != null && e.get(_.TRY_HARDER) !== void 0, n = e != null && e.get(_.PURE_BARCODE) !== void 0, r = this.image, i = r.getHeight(), a = r.getWidth(), o = Math.floor(3 * i / (4 * tc.MAX_MODULES));
				(o < tc.MIN_SKIP || t) && (o = tc.MIN_SKIP);
				let s = !1, c = /* @__PURE__ */ new Int32Array(5);
				for (let e = o - 1; e < i && !s; e += o) {
					c[0] = 0, c[1] = 0, c[2] = 0, c[3] = 0, c[4] = 0;
					let t = 0;
					for (let i = 0; i < a; i++) if (r.get(i, e)) (t & 1) == 1 && t++, c[t]++;
					else if (t & 1) c[t]++;
					else if (t === 4) {
						if (tc.foundPatternCross(c)) {
							if (this.handlePossibleCenter(c, e, i, n) === !0) {
								if (o = 2, this.hasSkipped === !0) s = this.haveMultiplyConfirmedCenters();
								else {
									let t = this.findRowSkip();
									t > c[2] && (e += t - c[2] - o, i = a - 1);
								}
							} else {
								c[0] = c[2], c[1] = c[3], c[2] = c[4], c[3] = 1, c[4] = 0, t = 3;
								continue;
							}
							t = 0, c[0] = 0, c[1] = 0, c[2] = 0, c[3] = 0, c[4] = 0;
						} else c[0] = c[2], c[1] = c[3], c[2] = c[4], c[3] = 1, c[4] = 0, t = 3;
					} else c[++t]++;
					tc.foundPatternCross(c) && this.handlePossibleCenter(c, e, a, n) === !0 && (o = c[0], this.hasSkipped && (s = this.haveMultiplyConfirmedCenters()));
				}
				let l = this.selectBestPatterns();
				return k.orderBestPatterns(l), new ec(l);
			}
			static centerFromEnd(e, t) {
				return t - e[4] - e[3] - e[2] / 2;
			}
			static foundPatternCross(e) {
				let t = 0;
				for (let n = 0; n < 5; n++) {
					let r = e[n];
					if (r === 0) return !1;
					t += r;
				}
				if (t < 7) return !1;
				let n = t / 7, r = n / 2;
				return Math.abs(n - e[0]) < r && Math.abs(n - e[1]) < r && Math.abs(3 * n - e[2]) < 3 * r && Math.abs(n - e[3]) < r && Math.abs(n - e[4]) < r;
			}
			getCrossCheckStateCount() {
				let e = this.crossCheckStateCount;
				return e[0] = 0, e[1] = 0, e[2] = 0, e[3] = 0, e[4] = 0, e;
			}
			crossCheckDiagonal(e, t, n, r) {
				let i = this.getCrossCheckStateCount(), a = 0, o = this.image;
				for (; e >= a && t >= a && o.get(t - a, e - a);) i[2]++, a++;
				if (e < a || t < a) return !1;
				for (; e >= a && t >= a && !o.get(t - a, e - a) && i[1] <= n;) i[1]++, a++;
				if (e < a || t < a || i[1] > n) return !1;
				for (; e >= a && t >= a && o.get(t - a, e - a) && i[0] <= n;) i[0]++, a++;
				if (i[0] > n) return !1;
				let s = o.getHeight(), c = o.getWidth();
				for (a = 1; e + a < s && t + a < c && o.get(t + a, e + a);) i[2]++, a++;
				if (e + a >= s || t + a >= c) return !1;
				for (; e + a < s && t + a < c && !o.get(t + a, e + a) && i[3] < n;) i[3]++, a++;
				if (e + a >= s || t + a >= c || i[3] >= n) return !1;
				for (; e + a < s && t + a < c && o.get(t + a, e + a) && i[4] < n;) i[4]++, a++;
				if (i[4] >= n) return !1;
				let l = i[0] + i[1] + i[2] + i[3] + i[4];
				return Math.abs(l - r) < 2 * r && tc.foundPatternCross(i);
			}
			crossCheckVertical(e, t, n, r) {
				let i = this.image, a = i.getHeight(), o = this.getCrossCheckStateCount(), s = e;
				for (; s >= 0 && i.get(t, s);) o[2]++, s--;
				if (s < 0) return NaN;
				for (; s >= 0 && !i.get(t, s) && o[1] <= n;) o[1]++, s--;
				if (s < 0 || o[1] > n) return NaN;
				for (; s >= 0 && i.get(t, s) && o[0] <= n;) o[0]++, s--;
				if (o[0] > n) return NaN;
				for (s = e + 1; s < a && i.get(t, s);) o[2]++, s++;
				if (s === a) return NaN;
				for (; s < a && !i.get(t, s) && o[3] < n;) o[3]++, s++;
				if (s === a || o[3] >= n) return NaN;
				for (; s < a && i.get(t, s) && o[4] < n;) o[4]++, s++;
				if (o[4] >= n) return NaN;
				let c = o[0] + o[1] + o[2] + o[3] + o[4];
				return 5 * Math.abs(c - r) >= 2 * r ? NaN : tc.foundPatternCross(o) ? tc.centerFromEnd(o, s) : NaN;
			}
			crossCheckHorizontal(e, t, n, r) {
				let i = this.image, a = i.getWidth(), o = this.getCrossCheckStateCount(), s = e;
				for (; s >= 0 && i.get(s, t);) o[2]++, s--;
				if (s < 0) return NaN;
				for (; s >= 0 && !i.get(s, t) && o[1] <= n;) o[1]++, s--;
				if (s < 0 || o[1] > n) return NaN;
				for (; s >= 0 && i.get(s, t) && o[0] <= n;) o[0]++, s--;
				if (o[0] > n) return NaN;
				for (s = e + 1; s < a && i.get(s, t);) o[2]++, s++;
				if (s === a) return NaN;
				for (; s < a && !i.get(s, t) && o[3] < n;) o[3]++, s++;
				if (s === a || o[3] >= n) return NaN;
				for (; s < a && i.get(s, t) && o[4] < n;) o[4]++, s++;
				if (o[4] >= n) return NaN;
				let c = o[0] + o[1] + o[2] + o[3] + o[4];
				return 5 * Math.abs(c - r) >= r ? NaN : tc.foundPatternCross(o) ? tc.centerFromEnd(o, s) : NaN;
			}
			handlePossibleCenter(e, t, n, r) {
				let i = e[0] + e[1] + e[2] + e[3] + e[4], a = tc.centerFromEnd(e, n), o = this.crossCheckVertical(t, Math.floor(a), e[2], i);
				if (!isNaN(o) && (a = this.crossCheckHorizontal(Math.floor(a), Math.floor(o), e[2], i), !isNaN(a) && (!r || this.crossCheckDiagonal(Math.floor(o), Math.floor(a), e[2], i)))) {
					let e = i / 7, t = !1, n = this.possibleCenters;
					for (let r = 0, i = n.length; r < i; r++) {
						let i = n[r];
						if (i.aboutEquals(e, o, a)) {
							n[r] = i.combineEstimate(o, a, e), t = !0;
							break;
						}
					}
					if (!t) {
						let t = new ds(a, o, e);
						n.push(t), this.resultPointCallback !== null && this.resultPointCallback !== void 0 && this.resultPointCallback.foundPossibleResultPoint(t);
					}
					return !0;
				}
				return !1;
			}
			findRowSkip() {
				if (this.possibleCenters.length <= 1) return 0;
				let e = null;
				for (let t of this.possibleCenters) if (t.getCount() >= tc.CENTER_QUORUM) {
					if (e == null) e = t;
					else return this.hasSkipped = !0, Math.floor((Math.abs(e.getX() - t.getX()) - Math.abs(e.getY() - t.getY())) / 2);
				}
				return 0;
			}
			haveMultiplyConfirmedCenters() {
				let e = 0, t = 0, n = this.possibleCenters.length;
				for (let n of this.possibleCenters) n.getCount() >= tc.CENTER_QUORUM && (e++, t += n.getEstimatedModuleSize());
				if (e < 3) return !1;
				let r = t / n, i = 0;
				for (let e of this.possibleCenters) i += Math.abs(e.getEstimatedModuleSize() - r);
				return i <= .05 * t;
			}
			selectBestPatterns() {
				let e = this.possibleCenters.length;
				if (e < 3) throw new C();
				let t = this.possibleCenters, n;
				if (e > 3) {
					let r = 0, i = 0;
					for (let e of this.possibleCenters) {
						let t = e.getEstimatedModuleSize();
						r += t, i += t * t;
					}
					n = r / e;
					let a = Math.sqrt(i / e - n * n);
					t.sort((e, t) => {
						let r = Math.abs(t.getEstimatedModuleSize() - n), i = Math.abs(e.getEstimatedModuleSize() - n);
						return r < i ? -1 : +(r > i);
					});
					let o = Math.max(.2 * n, a);
					for (let e = 0; e < t.length && t.length > 3; e++) {
						let r = t[e];
						Math.abs(r.getEstimatedModuleSize() - n) > o && (t.splice(e, 1), e--);
					}
				}
				if (t.length > 3) {
					let e = 0;
					for (let n of t) e += n.getEstimatedModuleSize();
					n = e / t.length, t.sort((e, t) => {
						if (t.getCount() === e.getCount()) {
							let r = Math.abs(t.getEstimatedModuleSize() - n), i = Math.abs(e.getEstimatedModuleSize() - n);
							return r < i ? 1 : r > i ? -1 : 0;
						}
						return t.getCount() - e.getCount();
					}), t.splice(3);
				}
				return [
					t[0],
					t[1],
					t[2]
				];
			}
		}
		tc.CENTER_QUORUM = 2, tc.MIN_SKIP = 3, tc.MAX_MODULES = 57;
		class nc {
			constructor(e) {
				this.image = e;
			}
			getImage() {
				return this.image;
			}
			getResultPointCallback() {
				return this.resultPointCallback;
			}
			detect(e) {
				this.resultPointCallback = e == null ? null : e.get(_.NEED_RESULT_POINT_CALLBACK);
				let t = new tc(this.image, this.resultPointCallback).find(e);
				return this.processFinderPatternInfo(t);
			}
			processFinderPatternInfo(e) {
				let t = e.getTopLeft(), n = e.getTopRight(), r = e.getBottomLeft(), i = this.calculateModuleSize(t, n, r);
				if (i < 1) throw new C("No pattern found in proccess finder.");
				let a = nc.computeDimension(t, n, r, i), o = U.getProvisionalVersionForDimension(a), s = o.getDimensionForVersion() - 7, c = null;
				if (o.getAlignmentPatternCenters().length > 0) {
					let e = n.getX() - t.getX() + r.getX(), a = n.getY() - t.getY() + r.getY(), o = 1 - 3 / s, l = Math.floor(t.getX() + o * (e - t.getX())), u = Math.floor(t.getY() + o * (a - t.getY()));
					for (let e = 4; e <= 16; e <<= 1) try {
						c = this.findAlignmentInRegion(i, l, u, e);
						break;
					} catch (e) {
						if (!(e instanceof C)) throw e;
					}
				}
				let l = nc.createTransform(t, n, r, c, a), u = nc.sampleGrid(this.image, l, a), d;
				return d = c === null ? [
					r,
					t,
					n
				] : [
					r,
					t,
					n,
					c
				], new dt(u, d);
			}
			static createTransform(e, t, n, r, i) {
				let a = i - 3.5, o, s, c, l;
				return r === null ? (o = t.getX() - e.getX() + n.getX(), s = t.getY() - e.getY() + n.getY(), l = c = a) : (o = r.getX(), s = r.getY(), l = c = a - 3), rn.quadrilateralToQuadrilateral(3.5, 3.5, a, 3.5, c, l, 3.5, a, e.getX(), e.getY(), t.getX(), t.getY(), o, s, n.getX(), n.getY());
			}
			static sampleGrid(e, t, n) {
				return on.getInstance().sampleGridWithTransform(e, n, n, t);
			}
			static computeDimension(e, t, n, r) {
				let i = O.round(k.distance(e, t) / r), a = O.round(k.distance(e, n) / r), o = Math.floor((i + a) / 2) + 7;
				switch (o & 3) {
					case 0:
						o++;
						break;
					case 2:
						o--;
						break;
					case 3: throw new C("Dimensions could be not found.");
				}
				return o;
			}
			calculateModuleSize(e, t, n) {
				return (this.calculateModuleSizeOneWay(e, t) + this.calculateModuleSizeOneWay(e, n)) / 2;
			}
			calculateModuleSizeOneWay(e, t) {
				let n = this.sizeOfBlackWhiteBlackRunBothWays(Math.floor(e.getX()), Math.floor(e.getY()), Math.floor(t.getX()), Math.floor(t.getY())), r = this.sizeOfBlackWhiteBlackRunBothWays(Math.floor(t.getX()), Math.floor(t.getY()), Math.floor(e.getX()), Math.floor(e.getY()));
				return isNaN(n) ? r / 7 : isNaN(r) ? n / 7 : (n + r) / 14;
			}
			sizeOfBlackWhiteBlackRunBothWays(e, t, n, r) {
				let i = this.sizeOfBlackWhiteBlackRun(e, t, n, r), a = 1, o = e - (n - e);
				o < 0 ? (a = e / (e - o), o = 0) : o >= this.image.getWidth() && (a = (this.image.getWidth() - 1 - e) / (o - e), o = this.image.getWidth() - 1);
				let s = Math.floor(t - (r - t) * a);
				return a = 1, s < 0 ? (a = t / (t - s), s = 0) : s >= this.image.getHeight() && (a = (this.image.getHeight() - 1 - t) / (s - t), s = this.image.getHeight() - 1), o = Math.floor(e + (o - e) * a), (i += this.sizeOfBlackWhiteBlackRun(e, t, o, s)) - 1;
			}
			sizeOfBlackWhiteBlackRun(e, t, n, r) {
				let i = Math.abs(r - t) > Math.abs(n - e);
				if (i) {
					let i = e;
					e = t, t = i, i = n, n = r, r = i;
				}
				let a = Math.abs(n - e), o = Math.abs(r - t), s = -a / 2, c = e < n ? 1 : -1, l = t < r ? 1 : -1, u = 0, d = n + c;
				for (let n = e, f = t; n !== d; n += c) {
					let c = i ? f : n, d = i ? n : f;
					if (u === 1 === this.image.get(c, d)) {
						if (u === 2) return O.distance(n, f, e, t);
						u++;
					}
					if ((s += o) > 0) {
						if (f === r) break;
						f += l, s -= a;
					}
				}
				return u === 2 ? O.distance(n + c, r, e, t) : NaN;
			}
			findAlignmentInRegion(e, t, n, r) {
				let i = Math.floor(r * e), a = Math.max(0, t - i), o = Math.min(this.image.getWidth() - 1, t + i);
				if (o - a < e * 3) throw new C("Alignment top exceeds estimated module size.");
				let s = Math.max(0, n - i), c = Math.min(this.image.getHeight() - 1, n + i);
				if (c - s < e * 3) throw new C("Alignment bottom exceeds estimated module size.");
				return new us(this.image, a, s, o - a, c - s, e, this.resultPointCallback).find();
			}
		}
		class rc {
			constructor() {
				this.decoder = new cs();
			}
			getDecoder() {
				return this.decoder;
			}
			decode(e, t) {
				let n, r;
				if (t != null && t.get(_.PURE_BARCODE) !== void 0) {
					let i = rc.extractPureBits(e.getBlackMatrix());
					n = this.decoder.decodeBitMatrix(i, t), r = rc.NO_POINTS;
				} else {
					let i = new nc(e.getBlackMatrix()).detect(t);
					n = this.decoder.decodeBitMatrix(i.getBits(), t), r = i.getPoints();
				}
				n.getOther() instanceof ss && n.getOther().applyMirroredCorrection(r);
				let i = new ue(n.getText(), n.getRawBytes(), void 0, r, T.QR_CODE, void 0), a = n.getByteSegments();
				a !== null && i.putMetadata(tt.BYTE_SEGMENTS, a);
				let o = n.getECLevel();
				return o !== null && i.putMetadata(tt.ERROR_CORRECTION_LEVEL, o), n.hasStructuredAppend() && (i.putMetadata(tt.STRUCTURED_APPEND_SEQUENCE, n.getStructuredAppendSequenceNumber()), i.putMetadata(tt.STRUCTURED_APPEND_PARITY, n.getStructuredAppendParity())), i;
			}
			reset() {}
			static extractPureBits(e) {
				let t = e.getTopLeftOnBit(), n = e.getBottomRightOnBit();
				if (t === null || n === null) throw new C();
				let r = this.moduleSize(t, e), i = t[1], a = n[1], o = t[0], s = n[0];
				if (o >= s || i >= a || a - i !== s - o && (s = o + (a - i)) >= e.getWidth()) throw new C();
				let c = Math.round((s - o + 1) / r), l = Math.round((a - i + 1) / r);
				if (c <= 0 || l <= 0 || l !== c) throw new C();
				let u = Math.floor(r / 2);
				i += u, o += u;
				let d = o + Math.floor((c - 1) * r) - s;
				if (d > 0) {
					if (d > u) throw new C();
					o -= d;
				}
				let f = i + Math.floor((l - 1) * r) - a;
				if (f > 0) {
					if (f > u) throw new C();
					i -= f;
				}
				let p = new ne(c, l);
				for (let t = 0; t < l; t++) {
					let n = i + Math.floor(t * r);
					for (let i = 0; i < c; i++) e.get(o + Math.floor(i * r), n) && p.set(i, t);
				}
				return p;
			}
			static moduleSize(e, t) {
				let n = t.getHeight(), r = t.getWidth(), i = e[0], a = e[1], o = !0, s = 0;
				for (; i < r && a < n;) {
					if (o !== t.get(i, a)) {
						if (++s === 5) break;
						o = !o;
					}
					i++, a++;
				}
				if (i === r || a === n) throw new C();
				return (i - e[0]) / 7;
			}
		}
		rc.NO_POINTS = [];
		class G {
			PDF417Common() {}
			static getBitCountSum(e) {
				return O.sum(e);
			}
			static toIntArray(e) {
				if (e == null || !e.length) return G.EMPTY_INT_ARRAY;
				let t = new Int32Array(e.length), n = 0;
				for (let r of e) t[n++] = r;
				return t;
			}
			static getCodeword(e) {
				let t = p.binarySearch(G.SYMBOL_TABLE, e & 262143);
				return t < 0 ? -1 : (G.CODEWORD_TABLE[t] - 1) % G.NUMBER_OF_CODEWORDS;
			}
		}
		G.NUMBER_OF_CODEWORDS = 929, G.MAX_CODEWORDS_IN_BARCODE = G.NUMBER_OF_CODEWORDS - 1, G.MIN_ROWS_IN_BARCODE = 3, G.MAX_ROWS_IN_BARCODE = 90, G.MODULES_IN_CODEWORD = 17, G.MODULES_IN_STOP_PATTERN = 18, G.BARS_IN_MODULE = 8, G.EMPTY_INT_ARRAY = new Int32Array([]), G.SYMBOL_TABLE = Int32Array.from([
			66142,
			66170,
			66206,
			66236,
			66290,
			66292,
			66350,
			66382,
			66396,
			66454,
			66470,
			66476,
			66594,
			66600,
			66614,
			66626,
			66628,
			66632,
			66640,
			66654,
			66662,
			66668,
			66682,
			66690,
			66718,
			66720,
			66748,
			66758,
			66776,
			66798,
			66802,
			66804,
			66820,
			66824,
			66832,
			66846,
			66848,
			66876,
			66880,
			66936,
			66950,
			66956,
			66968,
			66992,
			67006,
			67022,
			67036,
			67042,
			67044,
			67048,
			67062,
			67118,
			67150,
			67164,
			67214,
			67228,
			67256,
			67294,
			67322,
			67350,
			67366,
			67372,
			67398,
			67404,
			67416,
			67438,
			67474,
			67476,
			67490,
			67492,
			67496,
			67510,
			67618,
			67624,
			67650,
			67656,
			67664,
			67678,
			67686,
			67692,
			67706,
			67714,
			67716,
			67728,
			67742,
			67744,
			67772,
			67782,
			67788,
			67800,
			67822,
			67826,
			67828,
			67842,
			67848,
			67870,
			67872,
			67900,
			67904,
			67960,
			67974,
			67992,
			68016,
			68030,
			68046,
			68060,
			68066,
			68068,
			68072,
			68086,
			68104,
			68112,
			68126,
			68128,
			68156,
			68160,
			68216,
			68336,
			68358,
			68364,
			68376,
			68400,
			68414,
			68448,
			68476,
			68494,
			68508,
			68536,
			68546,
			68548,
			68552,
			68560,
			68574,
			68582,
			68588,
			68654,
			68686,
			68700,
			68706,
			68708,
			68712,
			68726,
			68750,
			68764,
			68792,
			68802,
			68804,
			68808,
			68816,
			68830,
			68838,
			68844,
			68858,
			68878,
			68892,
			68920,
			68976,
			68990,
			68994,
			68996,
			69e3,
			69008,
			69022,
			69024,
			69052,
			69062,
			69068,
			69080,
			69102,
			69106,
			69108,
			69142,
			69158,
			69164,
			69190,
			69208,
			69230,
			69254,
			69260,
			69272,
			69296,
			69310,
			69326,
			69340,
			69386,
			69394,
			69396,
			69410,
			69416,
			69430,
			69442,
			69444,
			69448,
			69456,
			69470,
			69478,
			69484,
			69554,
			69556,
			69666,
			69672,
			69698,
			69704,
			69712,
			69726,
			69754,
			69762,
			69764,
			69776,
			69790,
			69792,
			69820,
			69830,
			69836,
			69848,
			69870,
			69874,
			69876,
			69890,
			69918,
			69920,
			69948,
			69952,
			70008,
			70022,
			70040,
			70064,
			70078,
			70094,
			70108,
			70114,
			70116,
			70120,
			70134,
			70152,
			70174,
			70176,
			70264,
			70384,
			70412,
			70448,
			70462,
			70496,
			70524,
			70542,
			70556,
			70584,
			70594,
			70600,
			70608,
			70622,
			70630,
			70636,
			70664,
			70672,
			70686,
			70688,
			70716,
			70720,
			70776,
			70896,
			71136,
			71180,
			71192,
			71216,
			71230,
			71264,
			71292,
			71360,
			71416,
			71452,
			71480,
			71536,
			71550,
			71554,
			71556,
			71560,
			71568,
			71582,
			71584,
			71612,
			71622,
			71628,
			71640,
			71662,
			71726,
			71732,
			71758,
			71772,
			71778,
			71780,
			71784,
			71798,
			71822,
			71836,
			71864,
			71874,
			71880,
			71888,
			71902,
			71910,
			71916,
			71930,
			71950,
			71964,
			71992,
			72048,
			72062,
			72066,
			72068,
			72080,
			72094,
			72096,
			72124,
			72134,
			72140,
			72152,
			72174,
			72178,
			72180,
			72206,
			72220,
			72248,
			72304,
			72318,
			72416,
			72444,
			72456,
			72464,
			72478,
			72480,
			72508,
			72512,
			72568,
			72588,
			72600,
			72624,
			72638,
			72654,
			72668,
			72674,
			72676,
			72680,
			72694,
			72726,
			72742,
			72748,
			72774,
			72780,
			72792,
			72814,
			72838,
			72856,
			72880,
			72894,
			72910,
			72924,
			72930,
			72932,
			72936,
			72950,
			72966,
			72972,
			72984,
			73008,
			73022,
			73056,
			73084,
			73102,
			73116,
			73144,
			73156,
			73160,
			73168,
			73182,
			73190,
			73196,
			73210,
			73226,
			73234,
			73236,
			73250,
			73252,
			73256,
			73270,
			73282,
			73284,
			73296,
			73310,
			73318,
			73324,
			73346,
			73348,
			73352,
			73360,
			73374,
			73376,
			73404,
			73414,
			73420,
			73432,
			73454,
			73498,
			73518,
			73522,
			73524,
			73550,
			73564,
			73570,
			73572,
			73576,
			73590,
			73800,
			73822,
			73858,
			73860,
			73872,
			73886,
			73888,
			73916,
			73944,
			73970,
			73972,
			73992,
			74014,
			74016,
			74044,
			74048,
			74104,
			74118,
			74136,
			74160,
			74174,
			74210,
			74212,
			74216,
			74230,
			74244,
			74256,
			74270,
			74272,
			74360,
			74480,
			74502,
			74508,
			74544,
			74558,
			74592,
			74620,
			74638,
			74652,
			74680,
			74690,
			74696,
			74704,
			74726,
			74732,
			74782,
			74784,
			74812,
			74992,
			75232,
			75288,
			75326,
			75360,
			75388,
			75456,
			75512,
			75576,
			75632,
			75646,
			75650,
			75652,
			75664,
			75678,
			75680,
			75708,
			75718,
			75724,
			75736,
			75758,
			75808,
			75836,
			75840,
			75896,
			76016,
			76256,
			76736,
			76824,
			76848,
			76862,
			76896,
			76924,
			76992,
			77048,
			77296,
			77340,
			77368,
			77424,
			77438,
			77536,
			77564,
			77572,
			77576,
			77584,
			77600,
			77628,
			77632,
			77688,
			77702,
			77708,
			77720,
			77744,
			77758,
			77774,
			77788,
			77870,
			77902,
			77916,
			77922,
			77928,
			77966,
			77980,
			78008,
			78018,
			78024,
			78032,
			78046,
			78060,
			78074,
			78094,
			78136,
			78192,
			78206,
			78210,
			78212,
			78224,
			78238,
			78240,
			78268,
			78278,
			78284,
			78296,
			78322,
			78324,
			78350,
			78364,
			78448,
			78462,
			78560,
			78588,
			78600,
			78622,
			78624,
			78652,
			78656,
			78712,
			78726,
			78744,
			78768,
			78782,
			78798,
			78812,
			78818,
			78820,
			78824,
			78838,
			78862,
			78876,
			78904,
			78960,
			78974,
			79072,
			79100,
			79296,
			79352,
			79368,
			79376,
			79390,
			79392,
			79420,
			79424,
			79480,
			79600,
			79628,
			79640,
			79664,
			79678,
			79712,
			79740,
			79772,
			79800,
			79810,
			79812,
			79816,
			79824,
			79838,
			79846,
			79852,
			79894,
			79910,
			79916,
			79942,
			79948,
			79960,
			79982,
			79988,
			80006,
			80024,
			80048,
			80062,
			80078,
			80092,
			80098,
			80100,
			80104,
			80134,
			80140,
			80176,
			80190,
			80224,
			80252,
			80270,
			80284,
			80312,
			80328,
			80336,
			80350,
			80358,
			80364,
			80378,
			80390,
			80396,
			80408,
			80432,
			80446,
			80480,
			80508,
			80576,
			80632,
			80654,
			80668,
			80696,
			80752,
			80766,
			80776,
			80784,
			80798,
			80800,
			80828,
			80844,
			80856,
			80878,
			80882,
			80884,
			80914,
			80916,
			80930,
			80932,
			80936,
			80950,
			80962,
			80968,
			80976,
			80990,
			80998,
			81004,
			81026,
			81028,
			81040,
			81054,
			81056,
			81084,
			81094,
			81100,
			81112,
			81134,
			81154,
			81156,
			81160,
			81168,
			81182,
			81184,
			81212,
			81216,
			81272,
			81286,
			81292,
			81304,
			81328,
			81342,
			81358,
			81372,
			81380,
			81384,
			81398,
			81434,
			81454,
			81458,
			81460,
			81486,
			81500,
			81506,
			81508,
			81512,
			81526,
			81550,
			81564,
			81592,
			81602,
			81604,
			81608,
			81616,
			81630,
			81638,
			81644,
			81702,
			81708,
			81722,
			81734,
			81740,
			81752,
			81774,
			81778,
			81780,
			82050,
			82078,
			82080,
			82108,
			82180,
			82184,
			82192,
			82206,
			82208,
			82236,
			82240,
			82296,
			82316,
			82328,
			82352,
			82366,
			82402,
			82404,
			82408,
			82440,
			82448,
			82462,
			82464,
			82492,
			82496,
			82552,
			82672,
			82694,
			82700,
			82712,
			82736,
			82750,
			82784,
			82812,
			82830,
			82882,
			82884,
			82888,
			82896,
			82918,
			82924,
			82952,
			82960,
			82974,
			82976,
			83004,
			83008,
			83064,
			83184,
			83424,
			83468,
			83480,
			83504,
			83518,
			83552,
			83580,
			83648,
			83704,
			83740,
			83768,
			83824,
			83838,
			83842,
			83844,
			83848,
			83856,
			83872,
			83900,
			83910,
			83916,
			83928,
			83950,
			83984,
			84e3,
			84028,
			84032,
			84088,
			84208,
			84448,
			84928,
			85040,
			85054,
			85088,
			85116,
			85184,
			85240,
			85488,
			85560,
			85616,
			85630,
			85728,
			85756,
			85764,
			85768,
			85776,
			85790,
			85792,
			85820,
			85824,
			85880,
			85894,
			85900,
			85912,
			85936,
			85966,
			85980,
			86048,
			86080,
			86136,
			86256,
			86496,
			86976,
			88160,
			88188,
			88256,
			88312,
			88560,
			89056,
			89200,
			89214,
			89312,
			89340,
			89536,
			89592,
			89608,
			89616,
			89632,
			89664,
			89720,
			89840,
			89868,
			89880,
			89904,
			89952,
			89980,
			89998,
			90012,
			90040,
			90190,
			90204,
			90254,
			90268,
			90296,
			90306,
			90308,
			90312,
			90334,
			90382,
			90396,
			90424,
			90480,
			90494,
			90500,
			90504,
			90512,
			90526,
			90528,
			90556,
			90566,
			90572,
			90584,
			90610,
			90612,
			90638,
			90652,
			90680,
			90736,
			90750,
			90848,
			90876,
			90884,
			90888,
			90896,
			90910,
			90912,
			90940,
			90944,
			91e3,
			91014,
			91020,
			91032,
			91056,
			91070,
			91086,
			91100,
			91106,
			91108,
			91112,
			91126,
			91150,
			91164,
			91192,
			91248,
			91262,
			91360,
			91388,
			91584,
			91640,
			91664,
			91678,
			91680,
			91708,
			91712,
			91768,
			91888,
			91928,
			91952,
			91966,
			92e3,
			92028,
			92046,
			92060,
			92088,
			92098,
			92100,
			92104,
			92112,
			92126,
			92134,
			92140,
			92188,
			92216,
			92272,
			92384,
			92412,
			92608,
			92664,
			93168,
			93200,
			93214,
			93216,
			93244,
			93248,
			93304,
			93424,
			93664,
			93720,
			93744,
			93758,
			93792,
			93820,
			93888,
			93944,
			93980,
			94008,
			94064,
			94078,
			94084,
			94088,
			94096,
			94110,
			94112,
			94140,
			94150,
			94156,
			94168,
			94246,
			94252,
			94278,
			94284,
			94296,
			94318,
			94342,
			94348,
			94360,
			94384,
			94398,
			94414,
			94428,
			94440,
			94470,
			94476,
			94488,
			94512,
			94526,
			94560,
			94588,
			94606,
			94620,
			94648,
			94658,
			94660,
			94664,
			94672,
			94686,
			94694,
			94700,
			94714,
			94726,
			94732,
			94744,
			94768,
			94782,
			94816,
			94844,
			94912,
			94968,
			94990,
			95004,
			95032,
			95088,
			95102,
			95112,
			95120,
			95134,
			95136,
			95164,
			95180,
			95192,
			95214,
			95218,
			95220,
			95244,
			95256,
			95280,
			95294,
			95328,
			95356,
			95424,
			95480,
			95728,
			95758,
			95772,
			95800,
			95856,
			95870,
			95968,
			95996,
			96008,
			96016,
			96030,
			96032,
			96060,
			96064,
			96120,
			96152,
			96176,
			96190,
			96220,
			96226,
			96228,
			96232,
			96290,
			96292,
			96296,
			96310,
			96322,
			96324,
			96328,
			96336,
			96350,
			96358,
			96364,
			96386,
			96388,
			96392,
			96400,
			96414,
			96416,
			96444,
			96454,
			96460,
			96472,
			96494,
			96498,
			96500,
			96514,
			96516,
			96520,
			96528,
			96542,
			96544,
			96572,
			96576,
			96632,
			96646,
			96652,
			96664,
			96688,
			96702,
			96718,
			96732,
			96738,
			96740,
			96744,
			96758,
			96772,
			96776,
			96784,
			96798,
			96800,
			96828,
			96832,
			96888,
			97008,
			97030,
			97036,
			97048,
			97072,
			97086,
			97120,
			97148,
			97166,
			97180,
			97208,
			97220,
			97224,
			97232,
			97246,
			97254,
			97260,
			97326,
			97330,
			97332,
			97358,
			97372,
			97378,
			97380,
			97384,
			97398,
			97422,
			97436,
			97464,
			97474,
			97476,
			97480,
			97488,
			97502,
			97510,
			97516,
			97550,
			97564,
			97592,
			97648,
			97666,
			97668,
			97672,
			97680,
			97694,
			97696,
			97724,
			97734,
			97740,
			97752,
			97774,
			97830,
			97836,
			97850,
			97862,
			97868,
			97880,
			97902,
			97906,
			97908,
			97926,
			97932,
			97944,
			97968,
			97998,
			98012,
			98018,
			98020,
			98024,
			98038,
			98618,
			98674,
			98676,
			98838,
			98854,
			98874,
			98892,
			98904,
			98926,
			98930,
			98932,
			98968,
			99006,
			99042,
			99044,
			99048,
			99062,
			99166,
			99194,
			99246,
			99286,
			99350,
			99366,
			99372,
			99386,
			99398,
			99416,
			99438,
			99442,
			99444,
			99462,
			99504,
			99518,
			99534,
			99548,
			99554,
			99556,
			99560,
			99574,
			99590,
			99596,
			99608,
			99632,
			99646,
			99680,
			99708,
			99726,
			99740,
			99768,
			99778,
			99780,
			99784,
			99792,
			99806,
			99814,
			99820,
			99834,
			99858,
			99860,
			99874,
			99880,
			99894,
			99906,
			99920,
			99934,
			99962,
			99970,
			99972,
			99976,
			99984,
			99998,
			1e5,
			100028,
			100038,
			100044,
			100056,
			100078,
			100082,
			100084,
			100142,
			100174,
			100188,
			100246,
			100262,
			100268,
			100306,
			100308,
			100390,
			100396,
			100410,
			100422,
			100428,
			100440,
			100462,
			100466,
			100468,
			100486,
			100504,
			100528,
			100542,
			100558,
			100572,
			100578,
			100580,
			100584,
			100598,
			100620,
			100656,
			100670,
			100704,
			100732,
			100750,
			100792,
			100802,
			100808,
			100816,
			100830,
			100838,
			100844,
			100858,
			100888,
			100912,
			100926,
			100960,
			100988,
			101056,
			101112,
			101148,
			101176,
			101232,
			101246,
			101250,
			101252,
			101256,
			101264,
			101278,
			101280,
			101308,
			101318,
			101324,
			101336,
			101358,
			101362,
			101364,
			101410,
			101412,
			101416,
			101430,
			101442,
			101448,
			101456,
			101470,
			101478,
			101498,
			101506,
			101508,
			101520,
			101534,
			101536,
			101564,
			101580,
			101618,
			101620,
			101636,
			101640,
			101648,
			101662,
			101664,
			101692,
			101696,
			101752,
			101766,
			101784,
			101838,
			101858,
			101860,
			101864,
			101934,
			101938,
			101940,
			101966,
			101980,
			101986,
			101988,
			101992,
			102030,
			102044,
			102072,
			102082,
			102084,
			102088,
			102096,
			102138,
			102166,
			102182,
			102188,
			102214,
			102220,
			102232,
			102254,
			102282,
			102290,
			102292,
			102306,
			102308,
			102312,
			102326,
			102444,
			102458,
			102470,
			102476,
			102488,
			102514,
			102516,
			102534,
			102552,
			102576,
			102590,
			102606,
			102620,
			102626,
			102632,
			102646,
			102662,
			102668,
			102704,
			102718,
			102752,
			102780,
			102798,
			102812,
			102840,
			102850,
			102856,
			102864,
			102878,
			102886,
			102892,
			102906,
			102936,
			102974,
			103008,
			103036,
			103104,
			103160,
			103224,
			103280,
			103294,
			103298,
			103300,
			103312,
			103326,
			103328,
			103356,
			103366,
			103372,
			103384,
			103406,
			103410,
			103412,
			103472,
			103486,
			103520,
			103548,
			103616,
			103672,
			103920,
			103992,
			104048,
			104062,
			104160,
			104188,
			104194,
			104196,
			104200,
			104208,
			104224,
			104252,
			104256,
			104312,
			104326,
			104332,
			104344,
			104368,
			104382,
			104398,
			104412,
			104418,
			104420,
			104424,
			104482,
			104484,
			104514,
			104520,
			104528,
			104542,
			104550,
			104570,
			104578,
			104580,
			104592,
			104606,
			104608,
			104636,
			104652,
			104690,
			104692,
			104706,
			104712,
			104734,
			104736,
			104764,
			104768,
			104824,
			104838,
			104856,
			104910,
			104930,
			104932,
			104936,
			104968,
			104976,
			104990,
			104992,
			105020,
			105024,
			105080,
			105200,
			105240,
			105278,
			105312,
			105372,
			105410,
			105412,
			105416,
			105424,
			105446,
			105518,
			105524,
			105550,
			105564,
			105570,
			105572,
			105576,
			105614,
			105628,
			105656,
			105666,
			105672,
			105680,
			105702,
			105722,
			105742,
			105756,
			105784,
			105840,
			105854,
			105858,
			105860,
			105864,
			105872,
			105888,
			105932,
			105970,
			105972,
			106006,
			106022,
			106028,
			106054,
			106060,
			106072,
			106100,
			106118,
			106124,
			106136,
			106160,
			106174,
			106190,
			106210,
			106212,
			106216,
			106250,
			106258,
			106260,
			106274,
			106276,
			106280,
			106306,
			106308,
			106312,
			106320,
			106334,
			106348,
			106394,
			106414,
			106418,
			106420,
			106566,
			106572,
			106610,
			106612,
			106630,
			106636,
			106648,
			106672,
			106686,
			106722,
			106724,
			106728,
			106742,
			106758,
			106764,
			106776,
			106800,
			106814,
			106848,
			106876,
			106894,
			106908,
			106936,
			106946,
			106948,
			106952,
			106960,
			106974,
			106982,
			106988,
			107032,
			107056,
			107070,
			107104,
			107132,
			107200,
			107256,
			107292,
			107320,
			107376,
			107390,
			107394,
			107396,
			107400,
			107408,
			107422,
			107424,
			107452,
			107462,
			107468,
			107480,
			107502,
			107506,
			107508,
			107544,
			107568,
			107582,
			107616,
			107644,
			107712,
			107768,
			108016,
			108060,
			108088,
			108144,
			108158,
			108256,
			108284,
			108290,
			108292,
			108296,
			108304,
			108318,
			108320,
			108348,
			108352,
			108408,
			108422,
			108428,
			108440,
			108464,
			108478,
			108494,
			108508,
			108514,
			108516,
			108520,
			108592,
			108640,
			108668,
			108736,
			108792,
			109040,
			109536,
			109680,
			109694,
			109792,
			109820,
			110016,
			110072,
			110084,
			110088,
			110096,
			110112,
			110140,
			110144,
			110200,
			110320,
			110342,
			110348,
			110360,
			110384,
			110398,
			110432,
			110460,
			110478,
			110492,
			110520,
			110532,
			110536,
			110544,
			110558,
			110658,
			110686,
			110714,
			110722,
			110724,
			110728,
			110736,
			110750,
			110752,
			110780,
			110796,
			110834,
			110836,
			110850,
			110852,
			110856,
			110864,
			110878,
			110880,
			110908,
			110912,
			110968,
			110982,
			111e3,
			111054,
			111074,
			111076,
			111080,
			111108,
			111112,
			111120,
			111134,
			111136,
			111164,
			111168,
			111224,
			111344,
			111372,
			111422,
			111456,
			111516,
			111554,
			111556,
			111560,
			111568,
			111590,
			111632,
			111646,
			111648,
			111676,
			111680,
			111736,
			111856,
			112096,
			112152,
			112224,
			112252,
			112320,
			112440,
			112514,
			112516,
			112520,
			112528,
			112542,
			112544,
			112588,
			112686,
			112718,
			112732,
			112782,
			112796,
			112824,
			112834,
			112836,
			112840,
			112848,
			112870,
			112890,
			112910,
			112924,
			112952,
			113008,
			113022,
			113026,
			113028,
			113032,
			113040,
			113054,
			113056,
			113100,
			113138,
			113140,
			113166,
			113180,
			113208,
			113264,
			113278,
			113376,
			113404,
			113416,
			113424,
			113440,
			113468,
			113472,
			113560,
			113614,
			113634,
			113636,
			113640,
			113686,
			113702,
			113708,
			113734,
			113740,
			113752,
			113778,
			113780,
			113798,
			113804,
			113816,
			113840,
			113854,
			113870,
			113890,
			113892,
			113896,
			113926,
			113932,
			113944,
			113968,
			113982,
			114016,
			114044,
			114076,
			114114,
			114116,
			114120,
			114128,
			114150,
			114170,
			114194,
			114196,
			114210,
			114212,
			114216,
			114242,
			114244,
			114248,
			114256,
			114270,
			114278,
			114306,
			114308,
			114312,
			114320,
			114334,
			114336,
			114364,
			114380,
			114420,
			114458,
			114478,
			114482,
			114484,
			114510,
			114524,
			114530,
			114532,
			114536,
			114842,
			114866,
			114868,
			114970,
			114994,
			114996,
			115042,
			115044,
			115048,
			115062,
			115130,
			115226,
			115250,
			115252,
			115278,
			115292,
			115298,
			115300,
			115304,
			115318,
			115342,
			115394,
			115396,
			115400,
			115408,
			115422,
			115430,
			115436,
			115450,
			115478,
			115494,
			115514,
			115526,
			115532,
			115570,
			115572,
			115738,
			115758,
			115762,
			115764,
			115790,
			115804,
			115810,
			115812,
			115816,
			115830,
			115854,
			115868,
			115896,
			115906,
			115912,
			115920,
			115934,
			115942,
			115948,
			115962,
			115996,
			116024,
			116080,
			116094,
			116098,
			116100,
			116104,
			116112,
			116126,
			116128,
			116156,
			116166,
			116172,
			116184,
			116206,
			116210,
			116212,
			116246,
			116262,
			116268,
			116282,
			116294,
			116300,
			116312,
			116334,
			116338,
			116340,
			116358,
			116364,
			116376,
			116400,
			116414,
			116430,
			116444,
			116450,
			116452,
			116456,
			116498,
			116500,
			116514,
			116520,
			116534,
			116546,
			116548,
			116552,
			116560,
			116574,
			116582,
			116588,
			116602,
			116654,
			116694,
			116714,
			116762,
			116782,
			116786,
			116788,
			116814,
			116828,
			116834,
			116836,
			116840,
			116854,
			116878,
			116892,
			116920,
			116930,
			116936,
			116944,
			116958,
			116966,
			116972,
			116986,
			117006,
			117048,
			117104,
			117118,
			117122,
			117124,
			117136,
			117150,
			117152,
			117180,
			117190,
			117196,
			117208,
			117230,
			117234,
			117236,
			117304,
			117360,
			117374,
			117472,
			117500,
			117506,
			117508,
			117512,
			117520,
			117536,
			117564,
			117568,
			117624,
			117638,
			117644,
			117656,
			117680,
			117694,
			117710,
			117724,
			117730,
			117732,
			117736,
			117750,
			117782,
			117798,
			117804,
			117818,
			117830,
			117848,
			117874,
			117876,
			117894,
			117936,
			117950,
			117966,
			117986,
			117988,
			117992,
			118022,
			118028,
			118040,
			118064,
			118078,
			118112,
			118140,
			118172,
			118210,
			118212,
			118216,
			118224,
			118238,
			118246,
			118266,
			118306,
			118312,
			118338,
			118352,
			118366,
			118374,
			118394,
			118402,
			118404,
			118408,
			118416,
			118430,
			118432,
			118460,
			118476,
			118514,
			118516,
			118574,
			118578,
			118580,
			118606,
			118620,
			118626,
			118628,
			118632,
			118678,
			118694,
			118700,
			118730,
			118738,
			118740,
			118830,
			118834,
			118836,
			118862,
			118876,
			118882,
			118884,
			118888,
			118902,
			118926,
			118940,
			118968,
			118978,
			118980,
			118984,
			118992,
			119006,
			119014,
			119020,
			119034,
			119068,
			119096,
			119152,
			119166,
			119170,
			119172,
			119176,
			119184,
			119198,
			119200,
			119228,
			119238,
			119244,
			119256,
			119278,
			119282,
			119284,
			119324,
			119352,
			119408,
			119422,
			119520,
			119548,
			119554,
			119556,
			119560,
			119568,
			119582,
			119584,
			119612,
			119616,
			119672,
			119686,
			119692,
			119704,
			119728,
			119742,
			119758,
			119772,
			119778,
			119780,
			119784,
			119798,
			119920,
			119934,
			120032,
			120060,
			120256,
			120312,
			120324,
			120328,
			120336,
			120352,
			120384,
			120440,
			120560,
			120582,
			120588,
			120600,
			120624,
			120638,
			120672,
			120700,
			120718,
			120732,
			120760,
			120770,
			120772,
			120776,
			120784,
			120798,
			120806,
			120812,
			120870,
			120876,
			120890,
			120902,
			120908,
			120920,
			120946,
			120948,
			120966,
			120972,
			120984,
			121008,
			121022,
			121038,
			121058,
			121060,
			121064,
			121078,
			121100,
			121112,
			121136,
			121150,
			121184,
			121212,
			121244,
			121282,
			121284,
			121288,
			121296,
			121318,
			121338,
			121356,
			121368,
			121392,
			121406,
			121440,
			121468,
			121536,
			121592,
			121656,
			121730,
			121732,
			121736,
			121744,
			121758,
			121760,
			121804,
			121842,
			121844,
			121890,
			121922,
			121924,
			121928,
			121936,
			121950,
			121958,
			121978,
			121986,
			121988,
			121992,
			122e3,
			122014,
			122016,
			122044,
			122060,
			122098,
			122100,
			122116,
			122120,
			122128,
			122142,
			122144,
			122172,
			122176,
			122232,
			122246,
			122264,
			122318,
			122338,
			122340,
			122344,
			122414,
			122418,
			122420,
			122446,
			122460,
			122466,
			122468,
			122472,
			122510,
			122524,
			122552,
			122562,
			122564,
			122568,
			122576,
			122598,
			122618,
			122646,
			122662,
			122668,
			122694,
			122700,
			122712,
			122738,
			122740,
			122762,
			122770,
			122772,
			122786,
			122788,
			122792,
			123018,
			123026,
			123028,
			123042,
			123044,
			123048,
			123062,
			123098,
			123146,
			123154,
			123156,
			123170,
			123172,
			123176,
			123190,
			123202,
			123204,
			123208,
			123216,
			123238,
			123244,
			123258,
			123290,
			123314,
			123316,
			123402,
			123410,
			123412,
			123426,
			123428,
			123432,
			123446,
			123458,
			123464,
			123472,
			123486,
			123494,
			123500,
			123514,
			123522,
			123524,
			123528,
			123536,
			123552,
			123580,
			123590,
			123596,
			123608,
			123630,
			123634,
			123636,
			123674,
			123698,
			123700,
			123740,
			123746,
			123748,
			123752,
			123834,
			123914,
			123922,
			123924,
			123938,
			123944,
			123958,
			123970,
			123976,
			123984,
			123998,
			124006,
			124012,
			124026,
			124034,
			124036,
			124048,
			124062,
			124064,
			124092,
			124102,
			124108,
			124120,
			124142,
			124146,
			124148,
			124162,
			124164,
			124168,
			124176,
			124190,
			124192,
			124220,
			124224,
			124280,
			124294,
			124300,
			124312,
			124336,
			124350,
			124366,
			124380,
			124386,
			124388,
			124392,
			124406,
			124442,
			124462,
			124466,
			124468,
			124494,
			124508,
			124514,
			124520,
			124558,
			124572,
			124600,
			124610,
			124612,
			124616,
			124624,
			124646,
			124666,
			124694,
			124710,
			124716,
			124730,
			124742,
			124748,
			124760,
			124786,
			124788,
			124818,
			124820,
			124834,
			124836,
			124840,
			124854,
			124946,
			124948,
			124962,
			124964,
			124968,
			124982,
			124994,
			124996,
			125e3,
			125008,
			125022,
			125030,
			125036,
			125050,
			125058,
			125060,
			125064,
			125072,
			125086,
			125088,
			125116,
			125126,
			125132,
			125144,
			125166,
			125170,
			125172,
			125186,
			125188,
			125192,
			125200,
			125216,
			125244,
			125248,
			125304,
			125318,
			125324,
			125336,
			125360,
			125374,
			125390,
			125404,
			125410,
			125412,
			125416,
			125430,
			125444,
			125448,
			125456,
			125472,
			125504,
			125560,
			125680,
			125702,
			125708,
			125720,
			125744,
			125758,
			125792,
			125820,
			125838,
			125852,
			125880,
			125890,
			125892,
			125896,
			125904,
			125918,
			125926,
			125932,
			125978,
			125998,
			126002,
			126004,
			126030,
			126044,
			126050,
			126052,
			126056,
			126094,
			126108,
			126136,
			126146,
			126148,
			126152,
			126160,
			126182,
			126202,
			126222,
			126236,
			126264,
			126320,
			126334,
			126338,
			126340,
			126344,
			126352,
			126366,
			126368,
			126412,
			126450,
			126452,
			126486,
			126502,
			126508,
			126522,
			126534,
			126540,
			126552,
			126574,
			126578,
			126580,
			126598,
			126604,
			126616,
			126640,
			126654,
			126670,
			126684,
			126690,
			126692,
			126696,
			126738,
			126754,
			126756,
			126760,
			126774,
			126786,
			126788,
			126792,
			126800,
			126814,
			126822,
			126828,
			126842,
			126894,
			126898,
			126900,
			126934,
			127126,
			127142,
			127148,
			127162,
			127178,
			127186,
			127188,
			127254,
			127270,
			127276,
			127290,
			127302,
			127308,
			127320,
			127342,
			127346,
			127348,
			127370,
			127378,
			127380,
			127394,
			127396,
			127400,
			127450,
			127510,
			127526,
			127532,
			127546,
			127558,
			127576,
			127598,
			127602,
			127604,
			127622,
			127628,
			127640,
			127664,
			127678,
			127694,
			127708,
			127714,
			127716,
			127720,
			127734,
			127754,
			127762,
			127764,
			127778,
			127784,
			127810,
			127812,
			127816,
			127824,
			127838,
			127846,
			127866,
			127898,
			127918,
			127922,
			127924,
			128022,
			128038,
			128044,
			128058,
			128070,
			128076,
			128088,
			128110,
			128114,
			128116,
			128134,
			128140,
			128152,
			128176,
			128190,
			128206,
			128220,
			128226,
			128228,
			128232,
			128246,
			128262,
			128268,
			128280,
			128304,
			128318,
			128352,
			128380,
			128398,
			128412,
			128440,
			128450,
			128452,
			128456,
			128464,
			128478,
			128486,
			128492,
			128506,
			128522,
			128530,
			128532,
			128546,
			128548,
			128552,
			128566,
			128578,
			128580,
			128584,
			128592,
			128606,
			128614,
			128634,
			128642,
			128644,
			128648,
			128656,
			128670,
			128672,
			128700,
			128716,
			128754,
			128756,
			128794,
			128814,
			128818,
			128820,
			128846,
			128860,
			128866,
			128868,
			128872,
			128886,
			128918,
			128934,
			128940,
			128954,
			128978,
			128980,
			129178,
			129198,
			129202,
			129204,
			129238,
			129258,
			129306,
			129326,
			129330,
			129332,
			129358,
			129372,
			129378,
			129380,
			129384,
			129398,
			129430,
			129446,
			129452,
			129466,
			129482,
			129490,
			129492,
			129562,
			129582,
			129586,
			129588,
			129614,
			129628,
			129634,
			129636,
			129640,
			129654,
			129678,
			129692,
			129720,
			129730,
			129732,
			129736,
			129744,
			129758,
			129766,
			129772,
			129814,
			129830,
			129836,
			129850,
			129862,
			129868,
			129880,
			129902,
			129906,
			129908,
			129930,
			129938,
			129940,
			129954,
			129956,
			129960,
			129974,
			130010
		]), G.CODEWORD_TABLE = Int32Array.from([
			2627,
			1819,
			2622,
			2621,
			1813,
			1812,
			2729,
			2724,
			2723,
			2779,
			2774,
			2773,
			902,
			896,
			908,
			868,
			865,
			861,
			859,
			2511,
			873,
			871,
			1780,
			835,
			2493,
			825,
			2491,
			842,
			837,
			844,
			1764,
			1762,
			811,
			810,
			809,
			2483,
			807,
			2482,
			806,
			2480,
			815,
			814,
			813,
			812,
			2484,
			817,
			816,
			1745,
			1744,
			1742,
			1746,
			2655,
			2637,
			2635,
			2626,
			2625,
			2623,
			2628,
			1820,
			2752,
			2739,
			2737,
			2728,
			2727,
			2725,
			2730,
			2785,
			2783,
			2778,
			2777,
			2775,
			2780,
			787,
			781,
			747,
			739,
			736,
			2413,
			754,
			752,
			1719,
			692,
			689,
			681,
			2371,
			678,
			2369,
			700,
			697,
			694,
			703,
			1688,
			1686,
			642,
			638,
			2343,
			631,
			2341,
			627,
			2338,
			651,
			646,
			643,
			2345,
			654,
			652,
			1652,
			1650,
			1647,
			1654,
			601,
			599,
			2322,
			596,
			2321,
			594,
			2319,
			2317,
			611,
			610,
			608,
			606,
			2324,
			603,
			2323,
			615,
			614,
			612,
			1617,
			1616,
			1614,
			1612,
			616,
			1619,
			1618,
			2575,
			2538,
			2536,
			905,
			901,
			898,
			909,
			2509,
			2507,
			2504,
			870,
			867,
			864,
			860,
			2512,
			875,
			872,
			1781,
			2490,
			2489,
			2487,
			2485,
			1748,
			836,
			834,
			832,
			830,
			2494,
			827,
			2492,
			843,
			841,
			839,
			845,
			1765,
			1763,
			2701,
			2676,
			2674,
			2653,
			2648,
			2656,
			2634,
			2633,
			2631,
			2629,
			1821,
			2638,
			2636,
			2770,
			2763,
			2761,
			2750,
			2745,
			2753,
			2736,
			2735,
			2733,
			2731,
			1848,
			2740,
			2738,
			2786,
			2784,
			591,
			588,
			576,
			569,
			566,
			2296,
			1590,
			537,
			534,
			526,
			2276,
			522,
			2274,
			545,
			542,
			539,
			548,
			1572,
			1570,
			481,
			2245,
			466,
			2242,
			462,
			2239,
			492,
			485,
			482,
			2249,
			496,
			494,
			1534,
			1531,
			1528,
			1538,
			413,
			2196,
			406,
			2191,
			2188,
			425,
			419,
			2202,
			415,
			2199,
			432,
			430,
			427,
			1472,
			1467,
			1464,
			433,
			1476,
			1474,
			368,
			367,
			2160,
			365,
			2159,
			362,
			2157,
			2155,
			2152,
			378,
			377,
			375,
			2166,
			372,
			2165,
			369,
			2162,
			383,
			381,
			379,
			2168,
			1419,
			1418,
			1416,
			1414,
			385,
			1411,
			384,
			1423,
			1422,
			1420,
			1424,
			2461,
			802,
			2441,
			2439,
			790,
			786,
			783,
			794,
			2409,
			2406,
			2403,
			750,
			742,
			738,
			2414,
			756,
			753,
			1720,
			2367,
			2365,
			2362,
			2359,
			1663,
			693,
			691,
			684,
			2373,
			680,
			2370,
			702,
			699,
			696,
			704,
			1690,
			1687,
			2337,
			2336,
			2334,
			2332,
			1624,
			2329,
			1622,
			640,
			637,
			2344,
			634,
			2342,
			630,
			2340,
			650,
			648,
			645,
			2346,
			655,
			653,
			1653,
			1651,
			1649,
			1655,
			2612,
			2597,
			2595,
			2571,
			2568,
			2565,
			2576,
			2534,
			2529,
			2526,
			1787,
			2540,
			2537,
			907,
			904,
			900,
			910,
			2503,
			2502,
			2500,
			2498,
			1768,
			2495,
			1767,
			2510,
			2508,
			2506,
			869,
			866,
			863,
			2513,
			876,
			874,
			1782,
			2720,
			2713,
			2711,
			2697,
			2694,
			2691,
			2702,
			2672,
			2670,
			2664,
			1828,
			2678,
			2675,
			2647,
			2646,
			2644,
			2642,
			1823,
			2639,
			1822,
			2654,
			2652,
			2650,
			2657,
			2771,
			1855,
			2765,
			2762,
			1850,
			1849,
			2751,
			2749,
			2747,
			2754,
			353,
			2148,
			344,
			342,
			336,
			2142,
			332,
			2140,
			345,
			1375,
			1373,
			306,
			2130,
			299,
			2128,
			295,
			2125,
			319,
			314,
			311,
			2132,
			1354,
			1352,
			1349,
			1356,
			262,
			257,
			2101,
			253,
			2096,
			2093,
			274,
			273,
			267,
			2107,
			263,
			2104,
			280,
			278,
			275,
			1316,
			1311,
			1308,
			1320,
			1318,
			2052,
			202,
			2050,
			2044,
			2040,
			219,
			2063,
			212,
			2060,
			208,
			2055,
			224,
			221,
			2066,
			1260,
			1258,
			1252,
			231,
			1248,
			229,
			1266,
			1264,
			1261,
			1268,
			155,
			1998,
			153,
			1996,
			1994,
			1991,
			1988,
			165,
			164,
			2007,
			162,
			2006,
			159,
			2003,
			2e3,
			172,
			171,
			169,
			2012,
			166,
			2010,
			1186,
			1184,
			1182,
			1179,
			175,
			1176,
			173,
			1192,
			1191,
			1189,
			1187,
			176,
			1194,
			1193,
			2313,
			2307,
			2305,
			592,
			589,
			2294,
			2292,
			2289,
			578,
			572,
			568,
			2297,
			580,
			1591,
			2272,
			2267,
			2264,
			1547,
			538,
			536,
			529,
			2278,
			525,
			2275,
			547,
			544,
			541,
			1574,
			1571,
			2237,
			2235,
			2229,
			1493,
			2225,
			1489,
			478,
			2247,
			470,
			2244,
			465,
			2241,
			493,
			488,
			484,
			2250,
			498,
			495,
			1536,
			1533,
			1530,
			1539,
			2187,
			2186,
			2184,
			2182,
			1432,
			2179,
			1430,
			2176,
			1427,
			414,
			412,
			2197,
			409,
			2195,
			405,
			2193,
			2190,
			426,
			424,
			421,
			2203,
			418,
			2201,
			431,
			429,
			1473,
			1471,
			1469,
			1466,
			434,
			1477,
			1475,
			2478,
			2472,
			2470,
			2459,
			2457,
			2454,
			2462,
			803,
			2437,
			2432,
			2429,
			1726,
			2443,
			2440,
			792,
			789,
			785,
			2401,
			2399,
			2393,
			1702,
			2389,
			1699,
			2411,
			2408,
			2405,
			745,
			741,
			2415,
			758,
			755,
			1721,
			2358,
			2357,
			2355,
			2353,
			1661,
			2350,
			1660,
			2347,
			1657,
			2368,
			2366,
			2364,
			2361,
			1666,
			690,
			687,
			2374,
			683,
			2372,
			701,
			698,
			705,
			1691,
			1689,
			2619,
			2617,
			2610,
			2608,
			2605,
			2613,
			2593,
			2588,
			2585,
			1803,
			2599,
			2596,
			2563,
			2561,
			2555,
			1797,
			2551,
			1795,
			2573,
			2570,
			2567,
			2577,
			2525,
			2524,
			2522,
			2520,
			1786,
			2517,
			1785,
			2514,
			1783,
			2535,
			2533,
			2531,
			2528,
			1788,
			2541,
			2539,
			906,
			903,
			911,
			2721,
			1844,
			2715,
			2712,
			1838,
			1836,
			2699,
			2696,
			2693,
			2703,
			1827,
			1826,
			1824,
			2673,
			2671,
			2669,
			2666,
			1829,
			2679,
			2677,
			1858,
			1857,
			2772,
			1854,
			1853,
			1851,
			1856,
			2766,
			2764,
			143,
			1987,
			139,
			1986,
			135,
			133,
			131,
			1984,
			128,
			1983,
			125,
			1981,
			138,
			137,
			136,
			1985,
			1133,
			1132,
			1130,
			112,
			110,
			1974,
			107,
			1973,
			104,
			1971,
			1969,
			122,
			121,
			119,
			117,
			1977,
			114,
			1976,
			124,
			1115,
			1114,
			1112,
			1110,
			1117,
			1116,
			84,
			83,
			1953,
			81,
			1952,
			78,
			1950,
			1948,
			1945,
			94,
			93,
			91,
			1959,
			88,
			1958,
			85,
			1955,
			99,
			97,
			95,
			1961,
			1086,
			1085,
			1083,
			1081,
			1078,
			100,
			1090,
			1089,
			1087,
			1091,
			49,
			47,
			1917,
			44,
			1915,
			1913,
			1910,
			1907,
			59,
			1926,
			56,
			1925,
			53,
			1922,
			1919,
			66,
			64,
			1931,
			61,
			1929,
			1042,
			1040,
			1038,
			71,
			1035,
			70,
			1032,
			68,
			1048,
			1047,
			1045,
			1043,
			1050,
			1049,
			12,
			10,
			1869,
			1867,
			1864,
			1861,
			21,
			1880,
			19,
			1877,
			1874,
			1871,
			28,
			1888,
			25,
			1886,
			22,
			1883,
			982,
			980,
			977,
			974,
			32,
			30,
			991,
			989,
			987,
			984,
			34,
			995,
			994,
			992,
			2151,
			2150,
			2147,
			2146,
			2144,
			356,
			355,
			354,
			2149,
			2139,
			2138,
			2136,
			2134,
			1359,
			343,
			341,
			338,
			2143,
			335,
			2141,
			348,
			347,
			346,
			1376,
			1374,
			2124,
			2123,
			2121,
			2119,
			1326,
			2116,
			1324,
			310,
			308,
			305,
			2131,
			302,
			2129,
			298,
			2127,
			320,
			318,
			316,
			313,
			2133,
			322,
			321,
			1355,
			1353,
			1351,
			1357,
			2092,
			2091,
			2089,
			2087,
			1276,
			2084,
			1274,
			2081,
			1271,
			259,
			2102,
			256,
			2100,
			252,
			2098,
			2095,
			272,
			269,
			2108,
			266,
			2106,
			281,
			279,
			277,
			1317,
			1315,
			1313,
			1310,
			282,
			1321,
			1319,
			2039,
			2037,
			2035,
			2032,
			1203,
			2029,
			1200,
			1197,
			207,
			2053,
			205,
			2051,
			201,
			2049,
			2046,
			2043,
			220,
			218,
			2064,
			215,
			2062,
			211,
			2059,
			228,
			226,
			223,
			2069,
			1259,
			1257,
			1254,
			232,
			1251,
			230,
			1267,
			1265,
			1263,
			2316,
			2315,
			2312,
			2311,
			2309,
			2314,
			2304,
			2303,
			2301,
			2299,
			1593,
			2308,
			2306,
			590,
			2288,
			2287,
			2285,
			2283,
			1578,
			2280,
			1577,
			2295,
			2293,
			2291,
			579,
			577,
			574,
			571,
			2298,
			582,
			581,
			1592,
			2263,
			2262,
			2260,
			2258,
			1545,
			2255,
			1544,
			2252,
			1541,
			2273,
			2271,
			2269,
			2266,
			1550,
			535,
			532,
			2279,
			528,
			2277,
			546,
			543,
			549,
			1575,
			1573,
			2224,
			2222,
			2220,
			1486,
			2217,
			1485,
			2214,
			1482,
			1479,
			2238,
			2236,
			2234,
			2231,
			1496,
			2228,
			1492,
			480,
			477,
			2248,
			473,
			2246,
			469,
			2243,
			490,
			487,
			2251,
			497,
			1537,
			1535,
			1532,
			2477,
			2476,
			2474,
			2479,
			2469,
			2468,
			2466,
			2464,
			1730,
			2473,
			2471,
			2453,
			2452,
			2450,
			2448,
			1729,
			2445,
			1728,
			2460,
			2458,
			2456,
			2463,
			805,
			804,
			2428,
			2427,
			2425,
			2423,
			1725,
			2420,
			1724,
			2417,
			1722,
			2438,
			2436,
			2434,
			2431,
			1727,
			2444,
			2442,
			793,
			791,
			788,
			795,
			2388,
			2386,
			2384,
			1697,
			2381,
			1696,
			2378,
			1694,
			1692,
			2402,
			2400,
			2398,
			2395,
			1703,
			2392,
			1701,
			2412,
			2410,
			2407,
			751,
			748,
			744,
			2416,
			759,
			757,
			1807,
			2620,
			2618,
			1806,
			1805,
			2611,
			2609,
			2607,
			2614,
			1802,
			1801,
			1799,
			2594,
			2592,
			2590,
			2587,
			1804,
			2600,
			2598,
			1794,
			1793,
			1791,
			1789,
			2564,
			2562,
			2560,
			2557,
			1798,
			2554,
			1796,
			2574,
			2572,
			2569,
			2578,
			1847,
			1846,
			2722,
			1843,
			1842,
			1840,
			1845,
			2716,
			2714,
			1835,
			1834,
			1832,
			1830,
			1839,
			1837,
			2700,
			2698,
			2695,
			2704,
			1817,
			1811,
			1810,
			897,
			862,
			1777,
			829,
			826,
			838,
			1760,
			1758,
			808,
			2481,
			1741,
			1740,
			1738,
			1743,
			2624,
			1818,
			2726,
			2776,
			782,
			740,
			737,
			1715,
			686,
			679,
			695,
			1682,
			1680,
			639,
			628,
			2339,
			647,
			644,
			1645,
			1643,
			1640,
			1648,
			602,
			600,
			597,
			595,
			2320,
			593,
			2318,
			609,
			607,
			604,
			1611,
			1610,
			1608,
			1606,
			613,
			1615,
			1613,
			2328,
			926,
			924,
			892,
			886,
			899,
			857,
			850,
			2505,
			1778,
			824,
			823,
			821,
			819,
			2488,
			818,
			2486,
			833,
			831,
			828,
			840,
			1761,
			1759,
			2649,
			2632,
			2630,
			2746,
			2734,
			2732,
			2782,
			2781,
			570,
			567,
			1587,
			531,
			527,
			523,
			540,
			1566,
			1564,
			476,
			467,
			463,
			2240,
			486,
			483,
			1524,
			1521,
			1518,
			1529,
			411,
			403,
			2192,
			399,
			2189,
			423,
			416,
			1462,
			1457,
			1454,
			428,
			1468,
			1465,
			2210,
			366,
			363,
			2158,
			360,
			2156,
			357,
			2153,
			376,
			373,
			370,
			2163,
			1410,
			1409,
			1407,
			1405,
			382,
			1402,
			380,
			1417,
			1415,
			1412,
			1421,
			2175,
			2174,
			777,
			774,
			771,
			784,
			732,
			725,
			722,
			2404,
			743,
			1716,
			676,
			674,
			668,
			2363,
			665,
			2360,
			685,
			1684,
			1681,
			626,
			624,
			622,
			2335,
			620,
			2333,
			617,
			2330,
			641,
			635,
			649,
			1646,
			1644,
			1642,
			2566,
			928,
			925,
			2530,
			2527,
			894,
			891,
			888,
			2501,
			2499,
			2496,
			858,
			856,
			854,
			851,
			1779,
			2692,
			2668,
			2665,
			2645,
			2643,
			2640,
			2651,
			2768,
			2759,
			2757,
			2744,
			2743,
			2741,
			2748,
			352,
			1382,
			340,
			337,
			333,
			1371,
			1369,
			307,
			300,
			296,
			2126,
			315,
			312,
			1347,
			1342,
			1350,
			261,
			258,
			250,
			2097,
			246,
			2094,
			271,
			268,
			264,
			1306,
			1301,
			1298,
			276,
			1312,
			1309,
			2115,
			203,
			2048,
			195,
			2045,
			191,
			2041,
			213,
			209,
			2056,
			1246,
			1244,
			1238,
			225,
			1234,
			222,
			1256,
			1253,
			1249,
			1262,
			2080,
			2079,
			154,
			1997,
			150,
			1995,
			147,
			1992,
			1989,
			163,
			160,
			2004,
			156,
			2001,
			1175,
			1174,
			1172,
			1170,
			1167,
			170,
			1164,
			167,
			1185,
			1183,
			1180,
			1177,
			174,
			1190,
			1188,
			2025,
			2024,
			2022,
			587,
			586,
			564,
			559,
			556,
			2290,
			573,
			1588,
			520,
			518,
			512,
			2268,
			508,
			2265,
			530,
			1568,
			1565,
			461,
			457,
			2233,
			450,
			2230,
			446,
			2226,
			479,
			471,
			489,
			1526,
			1523,
			1520,
			397,
			395,
			2185,
			392,
			2183,
			389,
			2180,
			2177,
			410,
			2194,
			402,
			422,
			1463,
			1461,
			1459,
			1456,
			1470,
			2455,
			799,
			2433,
			2430,
			779,
			776,
			773,
			2397,
			2394,
			2390,
			734,
			728,
			724,
			746,
			1717,
			2356,
			2354,
			2351,
			2348,
			1658,
			677,
			675,
			673,
			670,
			667,
			688,
			1685,
			1683,
			2606,
			2589,
			2586,
			2559,
			2556,
			2552,
			927,
			2523,
			2521,
			2518,
			2515,
			1784,
			2532,
			895,
			893,
			890,
			2718,
			2709,
			2707,
			2689,
			2687,
			2684,
			2663,
			2662,
			2660,
			2658,
			1825,
			2667,
			2769,
			1852,
			2760,
			2758,
			142,
			141,
			1139,
			1138,
			134,
			132,
			129,
			126,
			1982,
			1129,
			1128,
			1126,
			1131,
			113,
			111,
			108,
			105,
			1972,
			101,
			1970,
			120,
			118,
			115,
			1109,
			1108,
			1106,
			1104,
			123,
			1113,
			1111,
			82,
			79,
			1951,
			75,
			1949,
			72,
			1946,
			92,
			89,
			86,
			1956,
			1077,
			1076,
			1074,
			1072,
			98,
			1069,
			96,
			1084,
			1082,
			1079,
			1088,
			1968,
			1967,
			48,
			45,
			1916,
			42,
			1914,
			39,
			1911,
			1908,
			60,
			57,
			54,
			1923,
			50,
			1920,
			1031,
			1030,
			1028,
			1026,
			67,
			1023,
			65,
			1020,
			62,
			1041,
			1039,
			1036,
			1033,
			69,
			1046,
			1044,
			1944,
			1943,
			1941,
			11,
			9,
			1868,
			7,
			1865,
			1862,
			1859,
			20,
			1878,
			16,
			1875,
			13,
			1872,
			970,
			968,
			966,
			963,
			29,
			960,
			26,
			23,
			983,
			981,
			978,
			975,
			33,
			971,
			31,
			990,
			988,
			985,
			1906,
			1904,
			1902,
			993,
			351,
			2145,
			1383,
			331,
			330,
			328,
			326,
			2137,
			323,
			2135,
			339,
			1372,
			1370,
			294,
			293,
			291,
			289,
			2122,
			286,
			2120,
			283,
			2117,
			309,
			303,
			317,
			1348,
			1346,
			1344,
			245,
			244,
			242,
			2090,
			239,
			2088,
			236,
			2085,
			2082,
			260,
			2099,
			249,
			270,
			1307,
			1305,
			1303,
			1300,
			1314,
			189,
			2038,
			186,
			2036,
			183,
			2033,
			2030,
			2026,
			206,
			198,
			2047,
			194,
			216,
			1247,
			1245,
			1243,
			1240,
			227,
			1237,
			1255,
			2310,
			2302,
			2300,
			2286,
			2284,
			2281,
			565,
			563,
			561,
			558,
			575,
			1589,
			2261,
			2259,
			2256,
			2253,
			1542,
			521,
			519,
			517,
			514,
			2270,
			511,
			533,
			1569,
			1567,
			2223,
			2221,
			2218,
			2215,
			1483,
			2211,
			1480,
			459,
			456,
			453,
			2232,
			449,
			474,
			491,
			1527,
			1525,
			1522,
			2475,
			2467,
			2465,
			2451,
			2449,
			2446,
			801,
			800,
			2426,
			2424,
			2421,
			2418,
			1723,
			2435,
			780,
			778,
			775,
			2387,
			2385,
			2382,
			2379,
			1695,
			2375,
			1693,
			2396,
			735,
			733,
			730,
			727,
			749,
			1718,
			2616,
			2615,
			2604,
			2603,
			2601,
			2584,
			2583,
			2581,
			2579,
			1800,
			2591,
			2550,
			2549,
			2547,
			2545,
			1792,
			2542,
			1790,
			2558,
			929,
			2719,
			1841,
			2710,
			2708,
			1833,
			1831,
			2690,
			2688,
			2686,
			1815,
			1809,
			1808,
			1774,
			1756,
			1754,
			1737,
			1736,
			1734,
			1739,
			1816,
			1711,
			1676,
			1674,
			633,
			629,
			1638,
			1636,
			1633,
			1641,
			598,
			1605,
			1604,
			1602,
			1600,
			605,
			1609,
			1607,
			2327,
			887,
			853,
			1775,
			822,
			820,
			1757,
			1755,
			1584,
			524,
			1560,
			1558,
			468,
			464,
			1514,
			1511,
			1508,
			1519,
			408,
			404,
			400,
			1452,
			1447,
			1444,
			417,
			1458,
			1455,
			2208,
			364,
			361,
			358,
			2154,
			1401,
			1400,
			1398,
			1396,
			374,
			1393,
			371,
			1408,
			1406,
			1403,
			1413,
			2173,
			2172,
			772,
			726,
			723,
			1712,
			672,
			669,
			666,
			682,
			1678,
			1675,
			625,
			623,
			621,
			618,
			2331,
			636,
			632,
			1639,
			1637,
			1635,
			920,
			918,
			884,
			880,
			889,
			849,
			848,
			847,
			846,
			2497,
			855,
			852,
			1776,
			2641,
			2742,
			2787,
			1380,
			334,
			1367,
			1365,
			301,
			297,
			1340,
			1338,
			1335,
			1343,
			255,
			251,
			247,
			1296,
			1291,
			1288,
			265,
			1302,
			1299,
			2113,
			204,
			196,
			192,
			2042,
			1232,
			1230,
			1224,
			214,
			1220,
			210,
			1242,
			1239,
			1235,
			1250,
			2077,
			2075,
			151,
			148,
			1993,
			144,
			1990,
			1163,
			1162,
			1160,
			1158,
			1155,
			161,
			1152,
			157,
			1173,
			1171,
			1168,
			1165,
			168,
			1181,
			1178,
			2021,
			2020,
			2018,
			2023,
			585,
			560,
			557,
			1585,
			516,
			509,
			1562,
			1559,
			458,
			447,
			2227,
			472,
			1516,
			1513,
			1510,
			398,
			396,
			393,
			390,
			2181,
			386,
			2178,
			407,
			1453,
			1451,
			1449,
			1446,
			420,
			1460,
			2209,
			769,
			764,
			720,
			712,
			2391,
			729,
			1713,
			664,
			663,
			661,
			659,
			2352,
			656,
			2349,
			671,
			1679,
			1677,
			2553,
			922,
			919,
			2519,
			2516,
			885,
			883,
			881,
			2685,
			2661,
			2659,
			2767,
			2756,
			2755,
			140,
			1137,
			1136,
			130,
			127,
			1125,
			1124,
			1122,
			1127,
			109,
			106,
			102,
			1103,
			1102,
			1100,
			1098,
			116,
			1107,
			1105,
			1980,
			80,
			76,
			73,
			1947,
			1068,
			1067,
			1065,
			1063,
			90,
			1060,
			87,
			1075,
			1073,
			1070,
			1080,
			1966,
			1965,
			46,
			43,
			40,
			1912,
			36,
			1909,
			1019,
			1018,
			1016,
			1014,
			58,
			1011,
			55,
			1008,
			51,
			1029,
			1027,
			1024,
			1021,
			63,
			1037,
			1034,
			1940,
			1939,
			1937,
			1942,
			8,
			1866,
			4,
			1863,
			1,
			1860,
			956,
			954,
			952,
			949,
			946,
			17,
			14,
			969,
			967,
			964,
			961,
			27,
			957,
			24,
			979,
			976,
			972,
			1901,
			1900,
			1898,
			1896,
			986,
			1905,
			1903,
			350,
			349,
			1381,
			329,
			327,
			324,
			1368,
			1366,
			292,
			290,
			287,
			284,
			2118,
			304,
			1341,
			1339,
			1337,
			1345,
			243,
			240,
			237,
			2086,
			233,
			2083,
			254,
			1297,
			1295,
			1293,
			1290,
			1304,
			2114,
			190,
			187,
			184,
			2034,
			180,
			2031,
			177,
			2027,
			199,
			1233,
			1231,
			1229,
			1226,
			217,
			1223,
			1241,
			2078,
			2076,
			584,
			555,
			554,
			552,
			550,
			2282,
			562,
			1586,
			507,
			506,
			504,
			502,
			2257,
			499,
			2254,
			515,
			1563,
			1561,
			445,
			443,
			441,
			2219,
			438,
			2216,
			435,
			2212,
			460,
			454,
			475,
			1517,
			1515,
			1512,
			2447,
			798,
			797,
			2422,
			2419,
			770,
			768,
			766,
			2383,
			2380,
			2376,
			721,
			719,
			717,
			714,
			731,
			1714,
			2602,
			2582,
			2580,
			2548,
			2546,
			2543,
			923,
			921,
			2717,
			2706,
			2705,
			2683,
			2682,
			2680,
			1771,
			1752,
			1750,
			1733,
			1732,
			1731,
			1735,
			1814,
			1707,
			1670,
			1668,
			1631,
			1629,
			1626,
			1634,
			1599,
			1598,
			1596,
			1594,
			1603,
			1601,
			2326,
			1772,
			1753,
			1751,
			1581,
			1554,
			1552,
			1504,
			1501,
			1498,
			1509,
			1442,
			1437,
			1434,
			401,
			1448,
			1445,
			2206,
			1392,
			1391,
			1389,
			1387,
			1384,
			359,
			1399,
			1397,
			1394,
			1404,
			2171,
			2170,
			1708,
			1672,
			1669,
			619,
			1632,
			1630,
			1628,
			1773,
			1378,
			1363,
			1361,
			1333,
			1328,
			1336,
			1286,
			1281,
			1278,
			248,
			1292,
			1289,
			2111,
			1218,
			1216,
			1210,
			197,
			1206,
			193,
			1228,
			1225,
			1221,
			1236,
			2073,
			2071,
			1151,
			1150,
			1148,
			1146,
			152,
			1143,
			149,
			1140,
			145,
			1161,
			1159,
			1156,
			1153,
			158,
			1169,
			1166,
			2017,
			2016,
			2014,
			2019,
			1582,
			510,
			1556,
			1553,
			452,
			448,
			1506,
			1500,
			394,
			391,
			387,
			1443,
			1441,
			1439,
			1436,
			1450,
			2207,
			765,
			716,
			713,
			1709,
			662,
			660,
			657,
			1673,
			1671,
			916,
			914,
			879,
			878,
			877,
			882,
			1135,
			1134,
			1121,
			1120,
			1118,
			1123,
			1097,
			1096,
			1094,
			1092,
			103,
			1101,
			1099,
			1979,
			1059,
			1058,
			1056,
			1054,
			77,
			1051,
			74,
			1066,
			1064,
			1061,
			1071,
			1964,
			1963,
			1007,
			1006,
			1004,
			1002,
			999,
			41,
			996,
			37,
			1017,
			1015,
			1012,
			1009,
			52,
			1025,
			1022,
			1936,
			1935,
			1933,
			1938,
			942,
			940,
			938,
			935,
			932,
			5,
			2,
			955,
			953,
			950,
			947,
			18,
			943,
			15,
			965,
			962,
			958,
			1895,
			1894,
			1892,
			1890,
			973,
			1899,
			1897,
			1379,
			325,
			1364,
			1362,
			288,
			285,
			1334,
			1332,
			1330,
			241,
			238,
			234,
			1287,
			1285,
			1283,
			1280,
			1294,
			2112,
			188,
			185,
			181,
			178,
			2028,
			1219,
			1217,
			1215,
			1212,
			200,
			1209,
			1227,
			2074,
			2072,
			583,
			553,
			551,
			1583,
			505,
			503,
			500,
			513,
			1557,
			1555,
			444,
			442,
			439,
			436,
			2213,
			455,
			451,
			1507,
			1505,
			1502,
			796,
			763,
			762,
			760,
			767,
			711,
			710,
			708,
			706,
			2377,
			718,
			715,
			1710,
			2544,
			917,
			915,
			2681,
			1627,
			1597,
			1595,
			2325,
			1769,
			1749,
			1747,
			1499,
			1438,
			1435,
			2204,
			1390,
			1388,
			1385,
			1395,
			2169,
			2167,
			1704,
			1665,
			1662,
			1625,
			1623,
			1620,
			1770,
			1329,
			1282,
			1279,
			2109,
			1214,
			1207,
			1222,
			2068,
			2065,
			1149,
			1147,
			1144,
			1141,
			146,
			1157,
			1154,
			2013,
			2011,
			2008,
			2015,
			1579,
			1549,
			1546,
			1495,
			1487,
			1433,
			1431,
			1428,
			1425,
			388,
			1440,
			2205,
			1705,
			658,
			1667,
			1664,
			1119,
			1095,
			1093,
			1978,
			1057,
			1055,
			1052,
			1062,
			1962,
			1960,
			1005,
			1003,
			1e3,
			997,
			38,
			1013,
			1010,
			1932,
			1930,
			1927,
			1934,
			941,
			939,
			936,
			933,
			6,
			930,
			3,
			951,
			948,
			944,
			1889,
			1887,
			1884,
			1881,
			959,
			1893,
			1891,
			35,
			1377,
			1360,
			1358,
			1327,
			1325,
			1322,
			1331,
			1277,
			1275,
			1272,
			1269,
			235,
			1284,
			2110,
			1205,
			1204,
			1201,
			1198,
			182,
			1195,
			179,
			1213,
			2070,
			2067,
			1580,
			501,
			1551,
			1548,
			440,
			437,
			1497,
			1494,
			1490,
			1503,
			761,
			709,
			707,
			1706,
			913,
			912,
			2198,
			1386,
			2164,
			2161,
			1621,
			1766,
			2103,
			1208,
			2058,
			2054,
			1145,
			1142,
			2005,
			2002,
			1999,
			2009,
			1488,
			1429,
			1426,
			2200,
			1698,
			1659,
			1656,
			1975,
			1053,
			1957,
			1954,
			1001,
			998,
			1924,
			1921,
			1918,
			1928,
			937,
			934,
			931,
			1879,
			1876,
			1873,
			1870,
			945,
			1885,
			1882,
			1323,
			1273,
			1270,
			2105,
			1202,
			1199,
			1196,
			1211,
			2061,
			2057,
			1576,
			1543,
			1540,
			1484,
			1481,
			1478,
			1491,
			1700
		]);
		class ic {
			constructor(e, t) {
				this.bits = e, this.points = t;
			}
			getBits() {
				return this.bits;
			}
			getPoints() {
				return this.points;
			}
		}
		class K {
			static detectMultiple(e, t, n) {
				let r = e.getBlackMatrix(), i = K.detect(n, r);
				return i.length || ((r = r.clone()).rotate180(), i = K.detect(n, r)), new ic(r, i);
			}
			static detect(e, t) {
				let n = [], r = 0, i = 0, a = !1;
				for (; r < t.getHeight();) {
					let o = K.findVertices(t, r, i);
					if (o[0] == null && o[3] == null) {
						if (!a) break;
						a = !1, i = 0;
						for (let e of n) e[1] != null && (r = Math.trunc(Math.max(r, e[1].getY()))), e[3] != null && (r = Math.max(r, Math.trunc(e[3].getY())));
						r += K.ROW_STEP;
					} else {
						if (a = !0, n.push(o), !e) break;
						o[2] == null ? (i = Math.trunc(o[4].getX()), r = Math.trunc(o[4].getY())) : (i = Math.trunc(o[2].getX()), r = Math.trunc(o[2].getY()));
					}
				}
				return n;
			}
			static findVertices(e, t, n) {
				let r = e.getHeight(), i = e.getWidth(), a = Array(8);
				return K.copyToResult(a, K.findRowsWithPattern(e, r, i, t, n, K.START_PATTERN), K.INDEXES_START_PATTERN), a[4] != null && (n = Math.trunc(a[4].getX()), t = Math.trunc(a[4].getY())), K.copyToResult(a, K.findRowsWithPattern(e, r, i, t, n, K.STOP_PATTERN), K.INDEXES_STOP_PATTERN), a;
			}
			static copyToResult(e, t, n) {
				for (let r = 0; r < n.length; r++) e[n[r]] = t[r];
			}
			static findRowsWithPattern(e, t, n, r, i, a) {
				let o = [
					,
					,
					,
					,
				], s = !1, c = new Int32Array(a.length);
				for (; r < t; r += K.ROW_STEP) {
					let t = K.findGuardPattern(e, i, r, n, !1, a, c);
					if (t != null) {
						for (; r > 0;) {
							let o = K.findGuardPattern(e, i, --r, n, !1, a, c);
							if (o != null) t = o;
							else {
								r++;
								break;
							}
						}
						o[0] = new k(t[0], r), o[1] = new k(t[1], r), s = !0;
						break;
					}
				}
				let l = r + 1;
				if (s) {
					let r = 0, i = Int32Array.from([Math.trunc(o[0].getX()), Math.trunc(o[1].getX())]);
					for (; l < t; l++) {
						let t = K.findGuardPattern(e, i[0], l, n, !1, a, c);
						if (t != null && Math.abs(i[0] - t[0]) < K.MAX_PATTERN_DRIFT && Math.abs(i[1] - t[1]) < K.MAX_PATTERN_DRIFT) i = t, r = 0;
						else if (r > K.SKIPPED_ROW_COUNT_MAX) break;
						else r++;
					}
					l -= r + 1, o[2] = new k(i[0], l), o[3] = new k(i[1], l);
				}
				return l - r < K.BARCODE_MIN_HEIGHT && p.fill(o, null), o;
			}
			static findGuardPattern(e, t, n, r, i, a, o) {
				p.fillWithin(o, 0, o.length, 0);
				let s = t, c = 0;
				for (; e.get(s, n) && s > 0 && c++ < K.MAX_PIXEL_DRIFT;) s--;
				let l = s, d = 0, f = a.length;
				for (let t = i; l < r; l++) if (e.get(l, n) !== t) o[d]++;
				else {
					if (d === f - 1) {
						if (K.patternMatchVariance(o, a, K.MAX_INDIVIDUAL_VARIANCE) < K.MAX_AVG_VARIANCE) return new Int32Array([s, l]);
						s += o[0] + o[1], u.arraycopy(o, 2, o, 0, d - 1), o[d - 1] = 0, o[d] = 0, d--;
					} else d++;
					o[d] = 1, t = !t;
				}
				return d === f - 1 && K.patternMatchVariance(o, a, K.MAX_INDIVIDUAL_VARIANCE) < K.MAX_AVG_VARIANCE ? new Int32Array([s, l - 1]) : null;
			}
			static patternMatchVariance(e, t, n) {
				let r = e.length, i = 0, a = 0;
				for (let n = 0; n < r; n++) i += e[n], a += t[n];
				if (i < a) return 1e400;
				let o = i / a;
				n *= o;
				let s = 0;
				for (let i = 0; i < r; i++) {
					let r = e[i], a = t[i] * o, c = r > a ? r - a : a - r;
					if (c > n) return 1e400;
					s += c;
				}
				return s / i;
			}
		}
		K.INDEXES_START_PATTERN = Int32Array.from([
			0,
			4,
			1,
			5
		]), K.INDEXES_STOP_PATTERN = Int32Array.from([
			6,
			2,
			7,
			3
		]), K.MAX_AVG_VARIANCE = .42, K.MAX_INDIVIDUAL_VARIANCE = .8, K.START_PATTERN = Int32Array.from([
			8,
			1,
			1,
			1,
			1,
			1,
			1,
			3
		]), K.STOP_PATTERN = Int32Array.from([
			7,
			1,
			1,
			3,
			1,
			1,
			1,
			2,
			1
		]), K.MAX_PIXEL_DRIFT = 3, K.MAX_PATTERN_DRIFT = 5, K.SKIPPED_ROW_COUNT_MAX = 25, K.ROW_STEP = 5, K.BARCODE_MIN_HEIGHT = 10;
		class ac {
			constructor(e, t) {
				if (t.length === 0) throw new o();
				this.field = e;
				let n = t.length;
				if (n > 1 && t[0] === 0) {
					let e = 1;
					for (; e < n && t[e] === 0;) e++;
					e === n ? this.coefficients = new Int32Array([0]) : (this.coefficients = new Int32Array(n - e), u.arraycopy(t, e, this.coefficients, 0, this.coefficients.length));
				} else this.coefficients = t;
			}
			getCoefficients() {
				return this.coefficients;
			}
			getDegree() {
				return this.coefficients.length - 1;
			}
			isZero() {
				return this.coefficients[0] === 0;
			}
			getCoefficient(e) {
				return this.coefficients[this.coefficients.length - 1 - e];
			}
			evaluateAt(e) {
				if (e === 0) return this.getCoefficient(0);
				if (e === 1) {
					let e = 0;
					for (let t of this.coefficients) e = this.field.add(e, t);
					return e;
				}
				let t = this.coefficients[0], n = this.coefficients.length;
				for (let r = 1; r < n; r++) t = this.field.add(this.field.multiply(e, t), this.coefficients[r]);
				return t;
			}
			add(e) {
				if (!this.field.equals(e.field)) throw new o("ModulusPolys do not have same ModulusGF field");
				if (this.isZero()) return e;
				if (e.isZero()) return this;
				let t = this.coefficients, n = e.coefficients;
				if (t.length > n.length) {
					let e = t;
					t = n, n = e;
				}
				let r = new Int32Array(n.length), i = n.length - t.length;
				u.arraycopy(n, 0, r, 0, i);
				for (let e = i; e < n.length; e++) r[e] = this.field.add(t[e - i], n[e]);
				return new ac(this.field, r);
			}
			subtract(e) {
				if (!this.field.equals(e.field)) throw new o("ModulusPolys do not have same ModulusGF field");
				return e.isZero() ? this : this.add(e.negative());
			}
			multiply(e) {
				return e instanceof ac ? this.multiplyOther(e) : this.multiplyScalar(e);
			}
			multiplyOther(e) {
				if (!this.field.equals(e.field)) throw new o("ModulusPolys do not have same ModulusGF field");
				if (this.isZero() || e.isZero()) return new ac(this.field, new Int32Array([0]));
				let t = this.coefficients, n = t.length, r = e.coefficients, i = r.length, a = new Int32Array(n + i - 1);
				for (let e = 0; e < n; e++) {
					let n = t[e];
					for (let t = 0; t < i; t++) a[e + t] = this.field.add(a[e + t], this.field.multiply(n, r[t]));
				}
				return new ac(this.field, a);
			}
			negative() {
				let e = this.coefficients.length, t = new Int32Array(e);
				for (let n = 0; n < e; n++) t[n] = this.field.subtract(0, this.coefficients[n]);
				return new ac(this.field, t);
			}
			multiplyScalar(e) {
				if (e === 0) return new ac(this.field, new Int32Array([0]));
				if (e === 1) return this;
				let t = this.coefficients.length, n = new Int32Array(t);
				for (let r = 0; r < t; r++) n[r] = this.field.multiply(this.coefficients[r], e);
				return new ac(this.field, n);
			}
			multiplyByMonomial(e, t) {
				if (e < 0) throw new o();
				if (t === 0) return new ac(this.field, new Int32Array([0]));
				let n = this.coefficients.length, r = new Int32Array(n + e);
				for (let e = 0; e < n; e++) r[e] = this.field.multiply(this.coefficients[e], t);
				return new ac(this.field, r);
			}
			toString() {
				let e = new S();
				for (let t = this.getDegree(); t >= 0; t--) {
					let n = this.getCoefficient(t);
					n !== 0 && (n < 0 ? (e.append(" - "), n = -n) : e.length() > 0 && e.append(" + "), (t === 0 || n !== 1) && e.append(n), t !== 0 && (t === 1 ? e.append("x") : (e.append("x^"), e.append(t))));
				}
				return e.toString();
			}
		}
		class oc {
			add(e, t) {
				return (e + t) % this.modulus;
			}
			subtract(e, t) {
				return (this.modulus + e - t) % this.modulus;
			}
			exp(e) {
				return this.expTable[e];
			}
			log(e) {
				if (e === 0) throw new o();
				return this.logTable[e];
			}
			inverse(e) {
				if (e === 0) throw new at();
				return this.expTable[this.modulus - this.logTable[e] - 1];
			}
			multiply(e, t) {
				return e === 0 || t === 0 ? 0 : this.expTable[(this.logTable[e] + this.logTable[t]) % (this.modulus - 1)];
			}
			getSize() {
				return this.modulus;
			}
			equals(e) {
				return e === this;
			}
		}
		class sc extends oc {
			constructor(e, t) {
				super(), this.modulus = e, this.expTable = new Int32Array(e), this.logTable = new Int32Array(e);
				let n = 1;
				for (let r = 0; r < e; r++) this.expTable[r] = n, n = n * t % e;
				for (let t = 0; t < e - 1; t++) this.logTable[this.expTable[t]] = t;
				this.zero = new ac(this, new Int32Array([0])), this.one = new ac(this, new Int32Array([1]));
			}
			getZero() {
				return this.zero;
			}
			getOne() {
				return this.one;
			}
			buildMonomial(e, t) {
				if (e < 0) throw new o();
				if (t === 0) return this.zero;
				let n = new Int32Array(e + 1);
				return n[0] = t, new ac(this, n);
			}
		}
		sc.PDF417_GF = new sc(G.NUMBER_OF_CODEWORDS, 3);
		class cc {
			constructor() {
				this.field = sc.PDF417_GF;
			}
			decode(e, t, n) {
				let r = new ac(this.field, e), i = new Int32Array(t), a = !1;
				for (let e = t; e > 0; e--) {
					let n = r.evaluateAt(this.field.exp(e));
					i[t - e] = n, n !== 0 && (a = !0);
				}
				if (!a) return 0;
				let o = this.field.getOne();
				if (n != null) for (let t of n) {
					let n = this.field.exp(e.length - 1 - t), r = new ac(this.field, new Int32Array([this.field.subtract(0, n), 1]));
					o = o.multiply(r);
				}
				let s = new ac(this.field, i), l = this.runEuclideanAlgorithm(this.field.buildMonomial(t, 1), s, t), u = l[0], d = l[1], f = this.findErrorLocations(u), p = this.findErrorMagnitudes(d, u, f);
				for (let t = 0; t < f.length; t++) {
					let n = e.length - 1 - this.field.log(f[t]);
					if (n < 0) throw c.getChecksumInstance();
					e[n] = this.field.subtract(e[n], p[t]);
				}
				return f.length;
			}
			runEuclideanAlgorithm(e, t, n) {
				if (e.getDegree() < t.getDegree()) {
					let n = e;
					e = t, t = n;
				}
				let r = e, i = t, a = this.field.getZero(), o = this.field.getOne();
				for (; i.getDegree() >= Math.round(n / 2);) {
					let e = r, t = a;
					if (r = i, a = o, r.isZero()) throw c.getChecksumInstance();
					i = e;
					let n = this.field.getZero(), s = r.getCoefficient(r.getDegree()), l = this.field.inverse(s);
					for (; i.getDegree() >= r.getDegree() && !i.isZero();) {
						let e = i.getDegree() - r.getDegree(), t = this.field.multiply(i.getCoefficient(i.getDegree()), l);
						n = n.add(this.field.buildMonomial(e, t)), i = i.subtract(r.multiplyByMonomial(e, t));
					}
					o = n.multiply(a).subtract(t).negative();
				}
				let s = o.getCoefficient(0);
				if (s === 0) throw c.getChecksumInstance();
				let l = this.field.inverse(s);
				return [o.multiply(l), i.multiply(l)];
			}
			findErrorLocations(e) {
				let t = e.getDegree(), n = new Int32Array(t), r = 0;
				for (let i = 1; i < this.field.getSize() && r < t; i++) e.evaluateAt(i) === 0 && (n[r] = this.field.inverse(i), r++);
				if (r !== t) throw c.getChecksumInstance();
				return n;
			}
			findErrorMagnitudes(e, t, n) {
				let r = t.getDegree(), i = new Int32Array(r);
				for (let e = 1; e <= r; e++) i[r - e] = this.field.multiply(e, t.getCoefficient(e));
				let a = new ac(this.field, i), o = n.length, s = new Int32Array(o);
				for (let t = 0; t < o; t++) {
					let r = this.field.inverse(n[t]), i = this.field.subtract(0, e.evaluateAt(r)), o = this.field.inverse(a.evaluateAt(r));
					s[t] = this.field.multiply(i, o);
				}
				return s;
			}
		}
		class lc {
			constructor(e, t, n, r, i) {
				e instanceof lc ? this.constructor_2(e) : this.constructor_1(e, t, n, r, i);
			}
			constructor_1(e, t, n, r, i) {
				let a = t == null || n == null, o = r == null || i == null;
				if (a && o) throw new C();
				a ? (t = new k(0, r.getY()), n = new k(0, i.getY())) : o && (r = new k(e.getWidth() - 1, t.getY()), i = new k(e.getWidth() - 1, n.getY())), this.image = e, this.topLeft = t, this.bottomLeft = n, this.topRight = r, this.bottomRight = i, this.minX = Math.trunc(Math.min(t.getX(), n.getX())), this.maxX = Math.trunc(Math.max(r.getX(), i.getX())), this.minY = Math.trunc(Math.min(t.getY(), r.getY())), this.maxY = Math.trunc(Math.max(n.getY(), i.getY()));
			}
			constructor_2(e) {
				this.image = e.image, this.topLeft = e.getTopLeft(), this.bottomLeft = e.getBottomLeft(), this.topRight = e.getTopRight(), this.bottomRight = e.getBottomRight(), this.minX = e.getMinX(), this.maxX = e.getMaxX(), this.minY = e.getMinY(), this.maxY = e.getMaxY();
			}
			static merge(e, t) {
				return e == null ? t : t == null ? e : new lc(e.image, e.topLeft, e.bottomLeft, t.topRight, t.bottomRight);
			}
			addMissingRows(e, t, n) {
				let r = this.topLeft, i = this.bottomLeft, a = this.topRight, o = this.bottomRight;
				if (e > 0) {
					let t = n ? this.topLeft : this.topRight, i = Math.trunc(t.getY() - e);
					i < 0 && (i = 0);
					let o = new k(t.getX(), i);
					n ? r = o : a = o;
				}
				if (t > 0) {
					let e = n ? this.bottomLeft : this.bottomRight, r = Math.trunc(e.getY() + t);
					r >= this.image.getHeight() && (r = this.image.getHeight() - 1);
					let a = new k(e.getX(), r);
					n ? i = a : o = a;
				}
				return new lc(this.image, r, i, a, o);
			}
			getMinX() {
				return this.minX;
			}
			getMaxX() {
				return this.maxX;
			}
			getMinY() {
				return this.minY;
			}
			getMaxY() {
				return this.maxY;
			}
			getTopLeft() {
				return this.topLeft;
			}
			getTopRight() {
				return this.topRight;
			}
			getBottomLeft() {
				return this.bottomLeft;
			}
			getBottomRight() {
				return this.bottomRight;
			}
		}
		class uc {
			constructor(e, t, n, r) {
				this.columnCount = e, this.errorCorrectionLevel = r, this.rowCountUpperPart = t, this.rowCountLowerPart = n, this.rowCount = t + n;
			}
			getColumnCount() {
				return this.columnCount;
			}
			getErrorCorrectionLevel() {
				return this.errorCorrectionLevel;
			}
			getRowCount() {
				return this.rowCount;
			}
			getRowCountUpperPart() {
				return this.rowCountUpperPart;
			}
			getRowCountLowerPart() {
				return this.rowCountLowerPart;
			}
		}
		class dc {
			constructor() {
				this.buffer = "";
			}
			static form(e, t) {
				let n = -1;
				return e.replace(/%(-)?(0?[0-9]+)?([.][0-9]+)?([#][0-9]+)?([scfpexd%])/g, function(e, r, i, a, o, s) {
					if (e === "%%") return "%";
					if (t[++n] === void 0) return;
					e = a ? parseInt(a.substr(1)) : void 0;
					let c = o ? parseInt(o.substr(1)) : void 0, l;
					switch (s) {
						case "s":
							l = t[n];
							break;
						case "c":
							l = t[n][0];
							break;
						case "f":
							l = parseFloat(t[n]).toFixed(e);
							break;
						case "p":
							l = parseFloat(t[n]).toPrecision(e);
							break;
						case "e":
							l = parseFloat(t[n]).toExponential(e);
							break;
						case "x":
							l = parseInt(t[n]).toString(c || 16);
							break;
						case "d": l = parseFloat(parseInt(t[n], c || 10).toPrecision(e)).toFixed(0);
					}
					l = typeof l == "object" ? JSON.stringify(l) : (+l).toString(c);
					let u = parseInt(i), d = i && i[0] + "" == "0" ? "0" : " ";
					for (; l.length < u;) l = r === void 0 ? d + l : l + d;
					return l;
				});
			}
			format(e, ...t) {
				this.buffer += dc.form(e, t);
			}
			toString() {
				return this.buffer;
			}
		}
		class el {
			constructor(e) {
				this.boundingBox = new lc(e), this.codewords = Array(e.getMaxY() - e.getMinY() + 1);
			}
			getCodewordNearby(e) {
				let t = this.getCodeword(e);
				if (t != null) return t;
				for (let n = 1; n < el.MAX_NEARBY_DISTANCE; n++) {
					let r = this.imageRowToCodewordIndex(e) - n;
					if (r >= 0 && (t = this.codewords[r]) != null || (r = this.imageRowToCodewordIndex(e) + n) < this.codewords.length && (t = this.codewords[r]) != null) return t;
				}
				return null;
			}
			imageRowToCodewordIndex(e) {
				return e - this.boundingBox.getMinY();
			}
			setCodeword(e, t) {
				this.codewords[this.imageRowToCodewordIndex(e)] = t;
			}
			getCodeword(e) {
				return this.codewords[this.imageRowToCodewordIndex(e)];
			}
			getBoundingBox() {
				return this.boundingBox;
			}
			getCodewords() {
				return this.codewords;
			}
			toString() {
				let e = new dc(), t = 0;
				for (let n of this.codewords) n == null ? e.format("%3d:    |   %n", t++) : e.format("%3d: %3d|%3d%n", t++, n.getRowNumber(), n.getValue());
				return e.toString();
			}
		}
		el.MAX_NEARBY_DISTANCE = 5;
		class tl {
			constructor() {
				this.values = /* @__PURE__ */ new Map();
			}
			setValue(e) {
				e = Math.trunc(e);
				let t = this.values.get(e);
				t ??= 0, t++, this.values.set(e, t);
			}
			getValue() {
				let e = -1, t = [];
				for (let [n, r] of this.values.entries()) {
					let i = {
						getKey: () => n,
						getValue: () => r
					};
					i.getValue() > e ? (e = i.getValue(), (t = []).push(i.getKey())) : i.getValue() === e && t.push(i.getKey());
				}
				return G.toIntArray(t);
			}
			getConfidence(e) {
				return this.values.get(e);
			}
		}
		class nl extends el {
			constructor(e, t) {
				super(e), this._isLeft = t;
			}
			setRowNumbers() {
				for (let e of this.getCodewords()) e?.setRowNumberAsRowIndicatorColumn();
			}
			adjustCompleteIndicatorColumnRowNumbers(e) {
				let t = this.getCodewords();
				this.setRowNumbers(), this.removeIncorrectCodewords(t, e);
				let n = this.getBoundingBox(), r = this._isLeft ? n.getTopLeft() : n.getTopRight(), i = this._isLeft ? n.getBottomLeft() : n.getBottomRight(), a = this.imageRowToCodewordIndex(Math.trunc(r.getY())), o = this.imageRowToCodewordIndex(Math.trunc(i.getY())), s = -1, c = 1, l = 0;
				for (let n = a; n < o; n++) {
					if (t[n] == null) continue;
					let r = t[n], i = r.getRowNumber() - s;
					if (i === 0) l++;
					else if (i === 1) c = Math.max(c, l), l = 1, s = r.getRowNumber();
					else if (i < 0 || r.getRowNumber() >= e.getRowCount() || i > n) t[n] = null;
					else {
						let e;
						e = c > 2 ? (c - 2) * i : i;
						let a = e >= n;
						for (let r = 1; r <= e && !a; r++) a = t[n - r] != null;
						a ? t[n] = null : (s = r.getRowNumber(), l = 1);
					}
				}
			}
			getRowHeights() {
				let e = this.getBarcodeMetadata();
				if (e == null) return null;
				this.adjustIncompleteIndicatorColumnRowNumbers(e);
				let t = new Int32Array(e.getRowCount());
				for (let e of this.getCodewords()) if (e != null) {
					let n = e.getRowNumber();
					if (n >= t.length) continue;
					t[n]++;
				}
				return t;
			}
			adjustIncompleteIndicatorColumnRowNumbers(e) {
				let t = this.getBoundingBox(), n = this._isLeft ? t.getTopLeft() : t.getTopRight(), r = this._isLeft ? t.getBottomLeft() : t.getBottomRight(), i = this.imageRowToCodewordIndex(Math.trunc(n.getY())), a = this.imageRowToCodewordIndex(Math.trunc(r.getY())), o = this.getCodewords(), s = -1;
				for (let t = i; t < a; t++) {
					if (o[t] == null) continue;
					let n = o[t];
					n.setRowNumberAsRowIndicatorColumn();
					let r = n.getRowNumber() - s;
					r === 0 || (r === 1 ? s = n.getRowNumber() : n.getRowNumber() >= e.getRowCount() ? o[t] = null : s = n.getRowNumber());
				}
			}
			getBarcodeMetadata() {
				let e = this.getCodewords(), t = new tl(), n = new tl(), r = new tl(), i = new tl();
				for (let a of e) {
					if (a == null) continue;
					a.setRowNumberAsRowIndicatorColumn();
					let e = a.getValue() % 30, o = a.getRowNumber();
					switch (this._isLeft || (o += 2), o % 3) {
						case 0:
							n.setValue(e * 3 + 1);
							break;
						case 1:
							i.setValue(e / 3), r.setValue(e % 3);
							break;
						case 2: t.setValue(e + 1);
					}
				}
				if (t.getValue().length === 0 || n.getValue().length === 0 || r.getValue().length === 0 || i.getValue().length === 0 || t.getValue()[0] < 1 || n.getValue()[0] + r.getValue()[0] < G.MIN_ROWS_IN_BARCODE || n.getValue()[0] + r.getValue()[0] > G.MAX_ROWS_IN_BARCODE) return null;
				let a = new uc(t.getValue()[0], n.getValue()[0], r.getValue()[0], i.getValue()[0]);
				return this.removeIncorrectCodewords(e, a), a;
			}
			removeIncorrectCodewords(e, t) {
				for (let n = 0; n < e.length; n++) {
					let r = e[n];
					if (e[n] == null) continue;
					let i = r.getValue() % 30, a = r.getRowNumber();
					if (a > t.getRowCount()) e[n] = null;
					else switch (this._isLeft || (a += 2), a % 3) {
						case 0:
							i * 3 + 1 !== t.getRowCountUpperPart() && (e[n] = null);
							break;
						case 1:
							(Math.trunc(i / 3) !== t.getErrorCorrectionLevel() || i % 3 !== t.getRowCountLowerPart()) && (e[n] = null);
							break;
						case 2: i + 1 !== t.getColumnCount() && (e[n] = null);
					}
				}
			}
			isLeft() {
				return this._isLeft;
			}
			toString() {
				return "IsLeft: " + this._isLeft + "\n" + super.toString();
			}
		}
		class rl {
			constructor(e, t) {
				this.ADJUST_ROW_NUMBER_SKIP = 2, this.barcodeMetadata = e, this.barcodeColumnCount = e.getColumnCount(), this.boundingBox = t, this.detectionResultColumns = Array(this.barcodeColumnCount + 2);
			}
			getDetectionResultColumns() {
				this.adjustIndicatorColumnRowNumbers(this.detectionResultColumns[0]), this.adjustIndicatorColumnRowNumbers(this.detectionResultColumns[this.barcodeColumnCount + 1]);
				let e = G.MAX_CODEWORDS_IN_BARCODE, t;
				do
					t = e, e = this.adjustRowNumbersAndGetCount();
				while (e > 0 && e < t);
				return this.detectionResultColumns;
			}
			adjustIndicatorColumnRowNumbers(e) {
				e?.adjustCompleteIndicatorColumnRowNumbers(this.barcodeMetadata);
			}
			adjustRowNumbersAndGetCount() {
				let e = this.adjustRowNumbersByRow();
				if (e === 0) return 0;
				for (let e = 1; e < this.barcodeColumnCount + 1; e++) {
					let t = this.detectionResultColumns[e].getCodewords();
					for (let n = 0; n < t.length; n++) t[n] != null && (t[n].hasValidRowNumber() || this.adjustRowNumbers(e, n, t));
				}
				return e;
			}
			adjustRowNumbersByRow() {
				return this.adjustRowNumbersFromBothRI(), this.adjustRowNumbersFromLRI() + this.adjustRowNumbersFromRRI();
			}
			adjustRowNumbersFromBothRI() {
				if (this.detectionResultColumns[0] == null || this.detectionResultColumns[this.barcodeColumnCount + 1] == null) return;
				let e = this.detectionResultColumns[0].getCodewords(), t = this.detectionResultColumns[this.barcodeColumnCount + 1].getCodewords();
				for (let n = 0; n < e.length; n++) if (e[n] != null && t[n] != null && e[n].getRowNumber() === t[n].getRowNumber()) for (let t = 1; t <= this.barcodeColumnCount; t++) {
					let r = this.detectionResultColumns[t].getCodewords()[n];
					r != null && (r.setRowNumber(e[n].getRowNumber()), r.hasValidRowNumber() || (this.detectionResultColumns[t].getCodewords()[n] = null));
				}
			}
			adjustRowNumbersFromRRI() {
				if (this.detectionResultColumns[this.barcodeColumnCount + 1] == null) return 0;
				let e = 0, t = this.detectionResultColumns[this.barcodeColumnCount + 1].getCodewords();
				for (let n = 0; n < t.length; n++) {
					if (t[n] == null) continue;
					let r = t[n].getRowNumber(), i = 0;
					for (let t = this.barcodeColumnCount + 1; t > 0 && i < this.ADJUST_ROW_NUMBER_SKIP; t--) {
						let a = this.detectionResultColumns[t].getCodewords()[n];
						a != null && (i = rl.adjustRowNumberIfValid(r, i, a), a.hasValidRowNumber() || e++);
					}
				}
				return e;
			}
			adjustRowNumbersFromLRI() {
				if (this.detectionResultColumns[0] == null) return 0;
				let e = 0, t = this.detectionResultColumns[0].getCodewords();
				for (let n = 0; n < t.length; n++) {
					if (t[n] == null) continue;
					let r = t[n].getRowNumber(), i = 0;
					for (let t = 1; t < this.barcodeColumnCount + 1 && i < this.ADJUST_ROW_NUMBER_SKIP; t++) {
						let a = this.detectionResultColumns[t].getCodewords()[n];
						a != null && (i = rl.adjustRowNumberIfValid(r, i, a), a.hasValidRowNumber() || e++);
					}
				}
				return e;
			}
			static adjustRowNumberIfValid(e, t, n) {
				return n == null || n.hasValidRowNumber() || (n.isValidRowNumber(e) ? (n.setRowNumber(e), t = 0) : ++t), t;
			}
			adjustRowNumbers(e, t, n) {
				if (!this.detectionResultColumns[e - 1]) return;
				let r = n[t], i = this.detectionResultColumns[e - 1].getCodewords(), a = i;
				this.detectionResultColumns[e + 1] != null && (a = this.detectionResultColumns[e + 1].getCodewords());
				let o = Array(14);
				o[2] = i[t], o[3] = a[t], t > 0 && (o[0] = n[t - 1], o[4] = i[t - 1], o[5] = a[t - 1]), t > 1 && (o[8] = n[t - 2], o[10] = i[t - 2], o[11] = a[t - 2]), t < n.length - 1 && (o[1] = n[t + 1], o[6] = i[t + 1], o[7] = a[t + 1]), t < n.length - 2 && (o[9] = n[t + 2], o[12] = i[t + 2], o[13] = a[t + 2]);
				for (let e of o) if (rl.adjustRowNumber(r, e)) return;
			}
			static adjustRowNumber(e, t) {
				return t == null ? !1 : t.hasValidRowNumber() && t.getBucket() === e.getBucket() ? (e.setRowNumber(t.getRowNumber()), !0) : !1;
			}
			getBarcodeColumnCount() {
				return this.barcodeColumnCount;
			}
			getBarcodeRowCount() {
				return this.barcodeMetadata.getRowCount();
			}
			getBarcodeECLevel() {
				return this.barcodeMetadata.getErrorCorrectionLevel();
			}
			setBoundingBox(e) {
				this.boundingBox = e;
			}
			getBoundingBox() {
				return this.boundingBox;
			}
			setDetectionResultColumn(e, t) {
				this.detectionResultColumns[e] = t;
			}
			getDetectionResultColumn(e) {
				return this.detectionResultColumns[e];
			}
			toString() {
				let e = this.detectionResultColumns[0];
				e ??= this.detectionResultColumns[this.barcodeColumnCount + 1];
				let t = new dc();
				for (let n = 0; n < e.getCodewords().length; n++) {
					t.format("CW %3d:", n);
					for (let e = 0; e < this.barcodeColumnCount + 2; e++) {
						if (this.detectionResultColumns[e] == null) {
							t.format("    |   ");
							continue;
						}
						let r = this.detectionResultColumns[e].getCodewords()[n];
						r == null ? t.format("    |   ") : t.format(" %3d|%3d", r.getRowNumber(), r.getValue());
					}
					t.format("%n");
				}
				return t.toString();
			}
		}
		class il {
			constructor(e, t, n, r) {
				this.rowNumber = il.BARCODE_ROW_UNKNOWN, this.startX = Math.trunc(e), this.endX = Math.trunc(t), this.bucket = Math.trunc(n), this.value = Math.trunc(r);
			}
			hasValidRowNumber() {
				return this.isValidRowNumber(this.rowNumber);
			}
			isValidRowNumber(e) {
				return e !== il.BARCODE_ROW_UNKNOWN && this.bucket === e % 3 * 3;
			}
			setRowNumberAsRowIndicatorColumn() {
				this.rowNumber = Math.trunc(Math.trunc(this.value / 30) * 3 + Math.trunc(this.bucket / 3));
			}
			getWidth() {
				return this.endX - this.startX;
			}
			getStartX() {
				return this.startX;
			}
			getEndX() {
				return this.endX;
			}
			getBucket() {
				return this.bucket;
			}
			getValue() {
				return this.value;
			}
			getRowNumber() {
				return this.rowNumber;
			}
			setRowNumber(e) {
				this.rowNumber = e;
			}
			toString() {
				return this.rowNumber + "|" + this.value;
			}
		}
		il.BARCODE_ROW_UNKNOWN = -1;
		class al {
			static initialize() {
				for (let e = 0; e < G.SYMBOL_TABLE.length; e++) {
					let t = G.SYMBOL_TABLE[e], n = t & 1;
					for (let r = 0; r < G.BARS_IN_MODULE; r++) {
						let i = 0;
						for (; (t & 1) === n;) i += 1, t >>= 1;
						n = t & 1, al.RATIOS_TABLE[e] || (al.RATIOS_TABLE[e] = Array(G.BARS_IN_MODULE)), al.RATIOS_TABLE[e][G.BARS_IN_MODULE - r - 1] = Math.fround(i / G.MODULES_IN_CODEWORD);
					}
				}
				this.bSymbolTableReady = !0;
			}
			static getDecodedValue(e) {
				let t = al.getDecodedCodewordValue(al.sampleBitCounts(e));
				return t === -1 ? al.getClosestDecodedValue(e) : t;
			}
			static sampleBitCounts(e) {
				let t = O.sum(e), n = new Int32Array(G.BARS_IN_MODULE), r = 0, i = 0;
				for (let a = 0; a < G.MODULES_IN_CODEWORD; a++) {
					let o = t / (2 * G.MODULES_IN_CODEWORD) + a * t / G.MODULES_IN_CODEWORD;
					i + e[r] <= o && (i += e[r], r++), n[r]++;
				}
				return n;
			}
			static getDecodedCodewordValue(e) {
				let t = al.getBitValue(e);
				return G.getCodeword(t) === -1 ? -1 : t;
			}
			static getBitValue(e) {
				let t = 0;
				for (let n = 0; n < e.length; n++) for (let r = 0; r < e[n]; r++) t = t << 1 | n % 2 == 0;
				return Math.trunc(t);
			}
			static getClosestDecodedValue(e) {
				let t = O.sum(e), n = Array(G.BARS_IN_MODULE);
				if (t > 1) for (let r = 0; r < n.length; r++) n[r] = Math.fround(e[r] / t);
				let r = ut.MAX_VALUE, i = -1;
				this.bSymbolTableReady || al.initialize();
				for (let e = 0; e < al.RATIOS_TABLE.length; e++) {
					let t = 0, a = al.RATIOS_TABLE[e];
					for (let e = 0; e < G.BARS_IN_MODULE; e++) {
						let i = Math.fround(a[e] - n[e]);
						if ((t += Math.fround(i * i)) >= r) break;
					}
					t < r && (r = t, i = G.SYMBOL_TABLE[e]);
				}
				return i;
			}
		}
		al.bSymbolTableReady = !1, al.RATIOS_TABLE = Array(G.SYMBOL_TABLE.length).map((e) => e = Array(G.BARS_IN_MODULE));
		class ol {
			constructor() {
				this.segmentCount = -1, this.fileSize = -1, this.timestamp = -1, this.checksum = -1;
			}
			getSegmentIndex() {
				return this.segmentIndex;
			}
			setSegmentIndex(e) {
				this.segmentIndex = e;
			}
			getFileId() {
				return this.fileId;
			}
			setFileId(e) {
				this.fileId = e;
			}
			getOptionalData() {
				return this.optionalData;
			}
			setOptionalData(e) {
				this.optionalData = e;
			}
			isLastSegment() {
				return this.lastSegment;
			}
			setLastSegment(e) {
				this.lastSegment = e;
			}
			getSegmentCount() {
				return this.segmentCount;
			}
			setSegmentCount(e) {
				this.segmentCount = e;
			}
			getSender() {
				return this.sender || null;
			}
			setSender(e) {
				this.sender = e;
			}
			getAddressee() {
				return this.addressee || null;
			}
			setAddressee(e) {
				this.addressee = e;
			}
			getFileName() {
				return this.fileName;
			}
			setFileName(e) {
				this.fileName = e;
			}
			getFileSize() {
				return this.fileSize;
			}
			setFileSize(e) {
				this.fileSize = e;
			}
			getChecksum() {
				return this.checksum;
			}
			setChecksum(e) {
				this.checksum = e;
			}
			getTimestamp() {
				return this.timestamp;
			}
			setTimestamp(e) {
				this.timestamp = e;
			}
		}
		class sl {
			static parseLong(e, t = void 0) {
				return parseInt(e, t);
			}
		}
		class cl extends i {}
		cl.kind = "NullPointerException";
		class ll {
			writeBytes(e) {
				this.writeBytesOffset(e, 0, e.length);
			}
			writeBytesOffset(e, t, n) {
				if (e == null) throw new cl();
				if (t < 0 || t > e.length || n < 0 || t + n > e.length || t + n < 0) throw new d();
				if (n !== 0) for (let r = 0; r < n; r++) this.write(e[t + r]);
			}
			flush() {}
			close() {}
		}
		class ul extends i {}
		class dl extends ll {
			constructor(e = 32) {
				if (super(), this.count = 0, e < 0) throw new o("Negative initial size: " + e);
				this.buf = new Uint8Array(e);
			}
			ensureCapacity(e) {
				e - this.buf.length > 0 && this.grow(e);
			}
			grow(e) {
				let t = this.buf.length << 1;
				if (t - e < 0 && (t = e), t < 0) {
					if (e < 0) throw new ul();
					t = m.MAX_VALUE;
				}
				this.buf = p.copyOfUint8Array(this.buf, t);
			}
			write(e) {
				this.ensureCapacity(this.count + 1), this.buf[this.count] = e, this.count += 1;
			}
			writeBytesOffset(e, t, n) {
				if (t < 0 || t > e.length || n < 0 || t + n - e.length > 0) throw new d();
				this.ensureCapacity(this.count + n), u.arraycopy(e, t, this.buf, this.count, n), this.count += n;
			}
			writeTo(e) {
				e.writeBytesOffset(this.buf, 0, this.count);
			}
			reset() {
				this.count = 0;
			}
			toByteArray() {
				return p.copyOfUint8Array(this.buf, this.count);
			}
			size() {
				return this.count;
			}
			toString(e) {
				return e ? typeof e == "string" ? this.toString_string(e) : this.toString_number(e) : this.toString_void();
			}
			toString_void() {
				return new String(this.buf).toString();
			}
			toString_string(e) {
				return new String(this.buf).toString();
			}
			toString_number(e) {
				return new String(this.buf).toString();
			}
			close() {}
		}
		var q;
		{
			let e = q ||= {};
			e[e.ALPHA = 0] = "ALPHA", e[e.LOWER = 1] = "LOWER", e[e.MIXED = 2] = "MIXED", e[e.PUNCT = 3] = "PUNCT", e[e.ALPHA_SHIFT = 4] = "ALPHA_SHIFT", e[e.PUNCT_SHIFT = 5] = "PUNCT_SHIFT";
		}
		function eu() {
			if (typeof window < "u") return window.BigInt || null;
			if (typeof global < "u") return global.BigInt || null;
			if (typeof self < "u") return self.BigInt || null;
			throw Error("Can't search globals for BigInt!");
		}
		let tu;
		function nu(e) {
			if (tu === void 0 && (tu = eu()), tu === null) throw Error("BigInt is not supported!");
			return tu(e);
		}
		class J {
			static decode(e, t) {
				let n = new S(""), r = b.ISO8859_1;
				n.enableDecoding(r);
				let i = 1, a = e[i++], o = new ol();
				for (; i < e[0];) {
					switch (a) {
						case J.TEXT_COMPACTION_MODE_LATCH:
							i = J.textCompaction(e, i, n);
							break;
						case J.BYTE_COMPACTION_MODE_LATCH:
						case J.BYTE_COMPACTION_MODE_LATCH_6:
							i = J.byteCompaction(a, e, r, i, n);
							break;
						case J.MODE_SHIFT_TO_BYTE_COMPACTION_MODE:
							n.append(e[i++]);
							break;
						case J.NUMERIC_COMPACTION_MODE_LATCH:
							i = J.numericCompaction(e, i, n);
							break;
						case J.ECI_CHARSET:
							b.getCharacterSetECIByValue(e[i++]);
							break;
						case J.ECI_GENERAL_PURPOSE:
							i += 2;
							break;
						case J.ECI_USER_DEFINED:
							i++;
							break;
						case J.BEGIN_MACRO_PDF417_CONTROL_BLOCK:
							i = J.decodeMacroBlock(e, i, o);
							break;
						case J.BEGIN_MACRO_PDF417_OPTIONAL_FIELD:
						case J.MACRO_PDF417_TERMINATOR: throw new v();
						default: i--, i = J.textCompaction(e, i, n);
					}
					if (i < e.length) a = e[i++];
					else throw v.getFormatInstance();
				}
				if (n.length() === 0) throw v.getFormatInstance();
				let s = new nt(null, n.toString(), null, t);
				return s.setOther(o), s;
			}
			static decodeMacroBlock(e, t, n) {
				if (t + J.NUMBER_OF_SEQUENCE_CODEWORDS > e[0]) throw v.getFormatInstance();
				let r = new Int32Array(J.NUMBER_OF_SEQUENCE_CODEWORDS);
				for (let n = 0; n < J.NUMBER_OF_SEQUENCE_CODEWORDS; n++, t++) r[n] = e[t];
				n.setSegmentIndex(m.parseInt(J.decodeBase900toBase10(r, J.NUMBER_OF_SEQUENCE_CODEWORDS)));
				let i = new S();
				t = J.textCompaction(e, t, i), n.setFileId(i.toString());
				let a = -1;
				for (e[t] === J.BEGIN_MACRO_PDF417_OPTIONAL_FIELD && (a = t + 1); t < e[0];) switch (e[t]) {
					case J.BEGIN_MACRO_PDF417_OPTIONAL_FIELD:
						switch (t++, e[t]) {
							case J.MACRO_PDF417_OPTIONAL_FIELD_FILE_NAME:
								let r = new S();
								t = J.textCompaction(e, t + 1, r), n.setFileName(r.toString());
								break;
							case J.MACRO_PDF417_OPTIONAL_FIELD_SENDER:
								let i = new S();
								t = J.textCompaction(e, t + 1, i), n.setSender(i.toString());
								break;
							case J.MACRO_PDF417_OPTIONAL_FIELD_ADDRESSEE:
								let a = new S();
								t = J.textCompaction(e, t + 1, a), n.setAddressee(a.toString());
								break;
							case J.MACRO_PDF417_OPTIONAL_FIELD_SEGMENT_COUNT:
								let o = new S();
								t = J.numericCompaction(e, t + 1, o), n.setSegmentCount(m.parseInt(o.toString()));
								break;
							case J.MACRO_PDF417_OPTIONAL_FIELD_TIME_STAMP:
								let s = new S();
								t = J.numericCompaction(e, t + 1, s), n.setTimestamp(sl.parseLong(s.toString()));
								break;
							case J.MACRO_PDF417_OPTIONAL_FIELD_CHECKSUM:
								let c = new S();
								t = J.numericCompaction(e, t + 1, c), n.setChecksum(m.parseInt(c.toString()));
								break;
							case J.MACRO_PDF417_OPTIONAL_FIELD_FILE_SIZE:
								let l = new S();
								t = J.numericCompaction(e, t + 1, l), n.setFileSize(sl.parseLong(l.toString()));
								break;
							default: throw v.getFormatInstance();
						}
						break;
					case J.MACRO_PDF417_TERMINATOR:
						t++, n.setLastSegment(!0);
						break;
					default: throw v.getFormatInstance();
				}
				if (a !== -1) {
					let r = t - a;
					n.isLastSegment() && r--, n.setOptionalData(p.copyOfRange(e, a, a + r));
				}
				return t;
			}
			static textCompaction(e, t, n) {
				let r = new Int32Array((e[0] - t) * 2), i = new Int32Array((e[0] - t) * 2), a = 0, o = !1;
				for (; t < e[0] && !o;) {
					let n = e[t++];
					if (n < J.TEXT_COMPACTION_MODE_LATCH) r[a] = n / 30, r[a + 1] = n % 30, a += 2;
					else switch (n) {
						case J.TEXT_COMPACTION_MODE_LATCH:
							r[a++] = J.TEXT_COMPACTION_MODE_LATCH;
							break;
						case J.BYTE_COMPACTION_MODE_LATCH:
						case J.BYTE_COMPACTION_MODE_LATCH_6:
						case J.NUMERIC_COMPACTION_MODE_LATCH:
						case J.BEGIN_MACRO_PDF417_CONTROL_BLOCK:
						case J.BEGIN_MACRO_PDF417_OPTIONAL_FIELD:
						case J.MACRO_PDF417_TERMINATOR:
							t--, o = !0;
							break;
						case J.MODE_SHIFT_TO_BYTE_COMPACTION_MODE: r[a] = J.MODE_SHIFT_TO_BYTE_COMPACTION_MODE, n = e[t++], i[a] = n, a++;
					}
				}
				return J.decodeTextCompaction(r, i, a, n), t;
			}
			static decodeTextCompaction(e, t, n, r) {
				let i = q.ALPHA, a = q.ALPHA, o = 0;
				for (; o < n;) {
					let n = e[o], s = "";
					switch (i) {
						case q.ALPHA:
							if (n < 26) s = String.fromCharCode(65 + n);
							else switch (n) {
								case 26:
									s = " ";
									break;
								case J.LL:
									i = q.LOWER;
									break;
								case J.ML:
									i = q.MIXED;
									break;
								case J.PS:
									a = i, i = q.PUNCT_SHIFT;
									break;
								case J.MODE_SHIFT_TO_BYTE_COMPACTION_MODE:
									r.append(t[o]);
									break;
								case J.TEXT_COMPACTION_MODE_LATCH: i = q.ALPHA;
							}
							break;
						case q.LOWER:
							if (n < 26) s = String.fromCharCode(97 + n);
							else switch (n) {
								case 26:
									s = " ";
									break;
								case J.AS:
									a = i, i = q.ALPHA_SHIFT;
									break;
								case J.ML:
									i = q.MIXED;
									break;
								case J.PS:
									a = i, i = q.PUNCT_SHIFT;
									break;
								case J.MODE_SHIFT_TO_BYTE_COMPACTION_MODE:
									r.append(t[o]);
									break;
								case J.TEXT_COMPACTION_MODE_LATCH: i = q.ALPHA;
							}
							break;
						case q.MIXED:
							if (n < J.PL) s = J.MIXED_CHARS[n];
							else switch (n) {
								case J.PL:
									i = q.PUNCT;
									break;
								case 26:
									s = " ";
									break;
								case J.LL:
									i = q.LOWER;
									break;
								case J.AL:
									i = q.ALPHA;
									break;
								case J.PS:
									a = i, i = q.PUNCT_SHIFT;
									break;
								case J.MODE_SHIFT_TO_BYTE_COMPACTION_MODE:
									r.append(t[o]);
									break;
								case J.TEXT_COMPACTION_MODE_LATCH: i = q.ALPHA;
							}
							break;
						case q.PUNCT:
							if (n < J.PAL) s = J.PUNCT_CHARS[n];
							else switch (n) {
								case J.PAL:
									i = q.ALPHA;
									break;
								case J.MODE_SHIFT_TO_BYTE_COMPACTION_MODE:
									r.append(t[o]);
									break;
								case J.TEXT_COMPACTION_MODE_LATCH: i = q.ALPHA;
							}
							break;
						case q.ALPHA_SHIFT:
							if (i = a, n < 26) s = String.fromCharCode(65 + n);
							else switch (n) {
								case 26:
									s = " ";
									break;
								case J.TEXT_COMPACTION_MODE_LATCH: i = q.ALPHA;
							}
							break;
						case q.PUNCT_SHIFT: if (i = a, n < J.PAL) s = J.PUNCT_CHARS[n];
						else switch (n) {
							case J.PAL:
								i = q.ALPHA;
								break;
							case J.MODE_SHIFT_TO_BYTE_COMPACTION_MODE:
								r.append(t[o]);
								break;
							case J.TEXT_COMPACTION_MODE_LATCH: i = q.ALPHA;
						}
					}
					s !== "" && r.append(s), o++;
				}
			}
			static byteCompaction(e, t, n, r, i) {
				let a = new dl(), o = 0, s = 0, c = !1;
				switch (e) {
					case J.BYTE_COMPACTION_MODE_LATCH:
						let e = /* @__PURE__ */ new Int32Array(6), n = t[r++];
						for (; r < t[0] && !c;) switch (e[o++] = n, s = 900 * s + n, n = t[r++]) {
							case J.TEXT_COMPACTION_MODE_LATCH:
							case J.BYTE_COMPACTION_MODE_LATCH:
							case J.NUMERIC_COMPACTION_MODE_LATCH:
							case J.BYTE_COMPACTION_MODE_LATCH_6:
							case J.BEGIN_MACRO_PDF417_CONTROL_BLOCK:
							case J.BEGIN_MACRO_PDF417_OPTIONAL_FIELD:
							case J.MACRO_PDF417_TERMINATOR:
								r--, c = !0;
								break;
							default: if (o % 5 == 0 && o > 0) {
								for (let e = 0; e < 6; ++e) a.write(Number(nu(s) >> nu(8 * (5 - e))));
								o = s = 0;
							}
						}
						r === t[0] && n < J.TEXT_COMPACTION_MODE_LATCH && (e[o++] = n);
						for (let t = 0; t < o; t++) a.write(e[t]);
						break;
					case J.BYTE_COMPACTION_MODE_LATCH_6: for (; r < t[0] && !c;) {
						let e = t[r++];
						if (e < J.TEXT_COMPACTION_MODE_LATCH) o++, s = 900 * s + e;
						else switch (e) {
							case J.TEXT_COMPACTION_MODE_LATCH:
							case J.BYTE_COMPACTION_MODE_LATCH:
							case J.NUMERIC_COMPACTION_MODE_LATCH:
							case J.BYTE_COMPACTION_MODE_LATCH_6:
							case J.BEGIN_MACRO_PDF417_CONTROL_BLOCK:
							case J.BEGIN_MACRO_PDF417_OPTIONAL_FIELD:
							case J.MACRO_PDF417_TERMINATOR: r--, c = !0;
						}
						if (o % 5 == 0 && o > 0) {
							for (let e = 0; e < 6; ++e) a.write(Number(nu(s) >> nu(8 * (5 - e))));
							o = s = 0;
						}
					}
				}
				return i.append(te.decode(a.toByteArray(), n)), r;
			}
			static numericCompaction(e, t, n) {
				let r = 0, i = !1, a = new Int32Array(J.MAX_NUMERIC_CODEWORDS);
				for (; t < e[0] && !i;) {
					let o = e[t++];
					if (t === e[0] && (i = !0), o < J.TEXT_COMPACTION_MODE_LATCH) a[r] = o, r++;
					else switch (o) {
						case J.TEXT_COMPACTION_MODE_LATCH:
						case J.BYTE_COMPACTION_MODE_LATCH:
						case J.BYTE_COMPACTION_MODE_LATCH_6:
						case J.BEGIN_MACRO_PDF417_CONTROL_BLOCK:
						case J.BEGIN_MACRO_PDF417_OPTIONAL_FIELD:
						case J.MACRO_PDF417_TERMINATOR: t--, i = !0;
					}
					(r % J.MAX_NUMERIC_CODEWORDS === 0 || o === J.NUMERIC_COMPACTION_MODE_LATCH || i) && r > 0 && (n.append(J.decodeBase900toBase10(a, r)), r = 0);
				}
				return t;
			}
			static decodeBase900toBase10(e, t) {
				let n = nu(0);
				for (let r = 0; r < t; r++) n += J.EXP900[t - r - 1] * nu(e[r]);
				let r = n.toString();
				if (r.charAt(0) !== "1") throw new v();
				return r.substring(1);
			}
		}
		J.TEXT_COMPACTION_MODE_LATCH = 900, J.BYTE_COMPACTION_MODE_LATCH = 901, J.NUMERIC_COMPACTION_MODE_LATCH = 902, J.BYTE_COMPACTION_MODE_LATCH_6 = 924, J.ECI_USER_DEFINED = 925, J.ECI_GENERAL_PURPOSE = 926, J.ECI_CHARSET = 927, J.BEGIN_MACRO_PDF417_CONTROL_BLOCK = 928, J.BEGIN_MACRO_PDF417_OPTIONAL_FIELD = 923, J.MACRO_PDF417_TERMINATOR = 922, J.MODE_SHIFT_TO_BYTE_COMPACTION_MODE = 913, J.MAX_NUMERIC_CODEWORDS = 15, J.MACRO_PDF417_OPTIONAL_FIELD_FILE_NAME = 0, J.MACRO_PDF417_OPTIONAL_FIELD_SEGMENT_COUNT = 1, J.MACRO_PDF417_OPTIONAL_FIELD_TIME_STAMP = 2, J.MACRO_PDF417_OPTIONAL_FIELD_SENDER = 3, J.MACRO_PDF417_OPTIONAL_FIELD_ADDRESSEE = 4, J.MACRO_PDF417_OPTIONAL_FIELD_FILE_SIZE = 5, J.MACRO_PDF417_OPTIONAL_FIELD_CHECKSUM = 6, J.PL = 25, J.LL = 27, J.AS = 27, J.ML = 28, J.AL = 28, J.PS = 29, J.PAL = 29, J.PUNCT_CHARS = ";<>@[\\]_`~!\r	,:\n-.$/\"|*()?{}'", J.MIXED_CHARS = "0123456789&\r	,:#-.$/+%*=^", J.EXP900 = eu() ? function() {
			let e = [];
			e[0] = nu(1);
			let t = nu(900);
			e[1] = t;
			for (let n = 2; n < 16; n++) e[n] = e[n - 1] * t;
			return e;
		}() : [], J.NUMBER_OF_SEQUENCE_CODEWORDS = 2;
		class Y {
			constructor() {}
			static decode(e, t, n, r, i, a, o) {
				let s = new lc(e, t, n, r, i), c = null, l = null, u;
				for (let n = !0;; n = !1) {
					if (t != null && (c = Y.getRowIndicatorColumn(e, s, t, !0, a, o)), r != null && (l = Y.getRowIndicatorColumn(e, s, r, !1, a, o)), (u = Y.merge(c, l)) == null) throw C.getNotFoundInstance();
					let i = u.getBoundingBox();
					if (n && i != null && (i.getMinY() < s.getMinY() || i.getMaxY() > s.getMaxY())) s = i;
					else break;
				}
				u.setBoundingBox(s);
				let d = u.getBarcodeColumnCount() + 1;
				u.setDetectionResultColumn(0, c), u.setDetectionResultColumn(d, l);
				let f = c != null;
				for (let t = 1; t <= d; t++) {
					let n = f ? t : d - t, r;
					if (u.getDetectionResultColumn(n) !== void 0) continue;
					r = n === 0 || n === d ? new nl(s, n === 0) : new el(s), u.setDetectionResultColumn(n, r);
					let i = -1, c = i;
					for (let t = s.getMinY(); t <= s.getMaxY(); t++) {
						if ((i = Y.getStartColumn(u, n, t, f)) < 0 || i > s.getMaxX()) {
							if (c === -1) continue;
							i = c;
						}
						let l = Y.detectCodeword(e, s.getMinX(), s.getMaxX(), f, i, t, a, o);
						l != null && (r.setCodeword(t, l), c = i, a = Math.min(a, l.getWidth()), o = Math.max(o, l.getWidth()));
					}
				}
				return Y.createDecoderResult(u);
			}
			static merge(e, t) {
				if (e == null && t == null) return null;
				let n = Y.getBarcodeMetadata(e, t);
				if (n == null) return null;
				let r = lc.merge(Y.adjustBoundingBox(e), Y.adjustBoundingBox(t));
				return new rl(n, r);
			}
			static adjustBoundingBox(e) {
				if (e == null) return null;
				let t = e.getRowHeights();
				if (t == null) return null;
				let n = Y.getMax(t), r = 0;
				for (let e of t) if (r += n - e, e > 0) break;
				let i = e.getCodewords();
				for (let e = 0; r > 0 && i[e] == null; e++) r--;
				let a = 0;
				for (let e = t.length - 1; e >= 0 && (a += n - t[e], !(t[e] > 0)); e--);
				for (let e = i.length - 1; a > 0 && i[e] == null; e--) a--;
				return e.getBoundingBox().addMissingRows(r, a, e.isLeft());
			}
			static getMax(e) {
				let t = -1;
				for (let n of e) t = Math.max(t, n);
				return t;
			}
			static getBarcodeMetadata(e, t) {
				let n, r;
				return e == null || (n = e.getBarcodeMetadata()) == null ? t == null ? null : t.getBarcodeMetadata() : t == null || (r = t.getBarcodeMetadata()) == null ? n : n.getColumnCount() !== r.getColumnCount() && n.getErrorCorrectionLevel() !== r.getErrorCorrectionLevel() && n.getRowCount() !== r.getRowCount() ? null : n;
			}
			static getRowIndicatorColumn(e, t, n, r, i, a) {
				let o = new nl(t, r);
				for (let s = 0; s < 2; s++) {
					let c = s === 0 ? 1 : -1, l = Math.trunc(Math.trunc(n.getX()));
					for (let s = Math.trunc(Math.trunc(n.getY())); s <= t.getMaxY() && s >= t.getMinY(); s += c) {
						let t = Y.detectCodeword(e, 0, e.getWidth(), r, l, s, i, a);
						t != null && (o.setCodeword(s, t), l = r ? t.getStartX() : t.getEndX());
					}
				}
				return o;
			}
			static adjustCodewordCount(e, t) {
				let n = t[0][1], r = n.getValue(), i = e.getBarcodeColumnCount() * e.getBarcodeRowCount() - Y.getNumberOfECCodeWords(e.getBarcodeECLevel());
				if (r.length === 0) {
					if (i < 1 || i > G.MAX_CODEWORDS_IN_BARCODE) throw C.getNotFoundInstance();
					n.setValue(i);
				} else r[0] !== i && n.setValue(i);
			}
			static createDecoderResult(e) {
				let t = Y.createBarcodeMatrix(e);
				Y.adjustCodewordCount(e, t);
				let n = [], r = new Int32Array(e.getBarcodeRowCount() * e.getBarcodeColumnCount()), i = [], a = [];
				for (let o = 0; o < e.getBarcodeRowCount(); o++) for (let s = 0; s < e.getBarcodeColumnCount(); s++) {
					let c = t[o][s + 1].getValue(), l = o * e.getBarcodeColumnCount() + s;
					c.length === 0 ? n.push(l) : c.length === 1 ? r[l] = c[0] : (a.push(l), i.push(c));
				}
				let o = Array(i.length);
				for (let e = 0; e < o.length; e++) o[e] = i[e];
				return Y.createDecoderResultFromAmbiguousValues(e.getBarcodeECLevel(), r, G.toIntArray(n), G.toIntArray(a), o);
			}
			static createDecoderResultFromAmbiguousValues(e, t, n, r, i) {
				let a = new Int32Array(r.length), o = 100;
				for (; o-- > 0;) {
					for (let e = 0; e < a.length; e++) t[r[e]] = i[e][a[e]];
					try {
						return Y.decodeCodewords(t, e, n);
					} catch (e) {
						if (!(e instanceof c)) throw e;
					}
					if (a.length === 0) throw c.getChecksumInstance();
					for (let e = 0; e < a.length; e++) if (a[e] < i[e].length - 1) {
						a[e]++;
						break;
					} else if (a[e] = 0, e === a.length - 1) throw c.getChecksumInstance();
				}
				throw c.getChecksumInstance();
			}
			static createBarcodeMatrix(e) {
				let t = Array.from({ length: e.getBarcodeRowCount() }, () => Array(e.getBarcodeColumnCount() + 2));
				for (let e = 0; e < t.length; e++) for (let n = 0; n < t[e].length; n++) t[e][n] = new tl();
				let n = 0;
				for (let r of e.getDetectionResultColumns()) {
					if (r != null) {
						for (let e of r.getCodewords()) if (e != null) {
							let r = e.getRowNumber();
							if (r >= 0) {
								if (r >= t.length) continue;
								t[r][n].setValue(e.getValue());
							}
						}
					}
					n++;
				}
				return t;
			}
			static isValidBarcodeColumn(e, t) {
				return t >= 0 && t <= e.getBarcodeColumnCount() + 1;
			}
			static getStartColumn(e, t, n, r) {
				let i = r ? 1 : -1, a = null;
				if (Y.isValidBarcodeColumn(e, t - i) && (a = e.getDetectionResultColumn(t - i).getCodeword(n)), a != null) return r ? a.getEndX() : a.getStartX();
				if ((a = e.getDetectionResultColumn(t).getCodewordNearby(n)) != null) return r ? a.getStartX() : a.getEndX();
				if (Y.isValidBarcodeColumn(e, t - i) && (a = e.getDetectionResultColumn(t - i).getCodewordNearby(n)), a != null) return r ? a.getEndX() : a.getStartX();
				let o = 0;
				for (; Y.isValidBarcodeColumn(e, t - i);) {
					t -= i;
					for (let n of e.getDetectionResultColumn(t).getCodewords()) if (n != null) return (r ? n.getEndX() : n.getStartX()) + i * o * (n.getEndX() - n.getStartX());
					o++;
				}
				return r ? e.getBoundingBox().getMinX() : e.getBoundingBox().getMaxX();
			}
			static detectCodeword(e, t, n, r, i, a, o, s) {
				i = Y.adjustCodewordStartColumn(e, t, n, r, i, a);
				let c = Y.getModuleBitCount(e, t, n, r, i, a);
				if (c == null) return null;
				let l, u = O.sum(c);
				if (r) l = i + u;
				else {
					for (let e = 0; e < c.length / 2; e++) {
						let t = c[e];
						c[e] = c[c.length - 1 - e], c[c.length - 1 - e] = t;
					}
					l = i, i = l - u;
				}
				if (!Y.checkCodewordSkew(u, o, s)) return null;
				let d = al.getDecodedValue(c), f = G.getCodeword(d);
				return f === -1 ? null : new il(i, l, Y.getCodewordBucketNumber(d), f);
			}
			static getModuleBitCount(e, t, n, r, i, a) {
				let o = i, s = /* @__PURE__ */ new Int32Array(8), c = 0, l = r ? 1 : -1, u = r;
				for (; (r ? o < n : o >= t) && c < s.length;) e.get(o, a) === u ? (s[c]++, o += l) : (c++, u = !u);
				return c === s.length || o === (r ? n : t) && c === s.length - 1 ? s : null;
			}
			static getNumberOfECCodeWords(e) {
				return 2 << e;
			}
			static adjustCodewordStartColumn(e, t, n, r, i, a) {
				let o = i, s = r ? -1 : 1;
				for (let c = 0; c < 2; c++) {
					for (; (r ? o >= t : o < n) && r === e.get(o, a);) {
						if (Math.abs(i - o) > Y.CODEWORD_SKEW_SIZE) return i;
						o += s;
					}
					s = -s, r = !r;
				}
				return o;
			}
			static checkCodewordSkew(e, t, n) {
				return t - Y.CODEWORD_SKEW_SIZE <= e && e <= n + Y.CODEWORD_SKEW_SIZE;
			}
			static decodeCodewords(e, t, n) {
				if (e.length === 0) throw v.getFormatInstance();
				let r = 1 << t + 1, i = Y.correctErrors(e, n, r);
				Y.verifyCodewordCount(e, r);
				let a = J.decode(e, "" + t);
				return a.setErrorsCorrected(i), a.setErasures(n.length), a;
			}
			static correctErrors(e, t, n) {
				if (t != null && t.length > n / 2 + Y.MAX_ERRORS || n < 0 || n > Y.MAX_EC_CODEWORDS) throw c.getChecksumInstance();
				return Y.errorCorrection.decode(e, n, t);
			}
			static verifyCodewordCount(e, t) {
				if (e.length < 4) throw v.getFormatInstance();
				let n = e[0];
				if (n > e.length) throw v.getFormatInstance();
				if (n === 0) {
					if (t < e.length) e[0] = e.length - t;
					else throw v.getFormatInstance();
				}
			}
			static getBitCountForCodeword(e) {
				let t = /* @__PURE__ */ new Int32Array(8), n = 0, r = t.length - 1;
				for (; !((e & 1) !== n && (n = e & 1, --r < 0));) t[r]++, e >>= 1;
				return t;
			}
			static getCodewordBucketNumber(e) {
				return e instanceof Int32Array ? this.getCodewordBucketNumber_Int32Array(e) : this.getCodewordBucketNumber_number(e);
			}
			static getCodewordBucketNumber_number(e) {
				return Y.getCodewordBucketNumber(Y.getBitCountForCodeword(e));
			}
			static getCodewordBucketNumber_Int32Array(e) {
				return (e[0] - e[2] + e[4] - e[6] + 9) % 9;
			}
			static toString(e) {
				let t = new dc();
				for (let n = 0; n < e.length; n++) {
					t.format("Row %2d: ", n);
					for (let r = 0; r < e[n].length; r++) {
						let i = e[n][r];
						i.getValue().length === 0 ? t.format("        ", null) : t.format("%4d(%2d)", i.getValue()[0], i.getConfidence(i.getValue()[0]));
					}
					t.format("%n");
				}
				return t.toString();
			}
		}
		Y.CODEWORD_SKEW_SIZE = 2, Y.MAX_ERRORS = 3, Y.MAX_EC_CODEWORDS = 512, Y.errorCorrection = new cc();
		class ru {
			decode(e, t = null) {
				let n = ru.decode(e, t, !1);
				if (n == null || n.length === 0 || n[0] == null) throw C.getNotFoundInstance();
				return n[0];
			}
			decodeMultiple(e, t = null) {
				try {
					return ru.decode(e, t, !0);
				} catch (e) {
					throw e instanceof v || e instanceof c ? C.getNotFoundInstance() : e;
				}
			}
			static decode(e, t, n) {
				let r = [], i = K.detectMultiple(e, t, n);
				for (let e of i.getPoints()) {
					let t = Y.decode(i.getBits(), e[4], e[5], e[6], e[7], ru.getMinCodewordWidth(e), ru.getMaxCodewordWidth(e)), n = new ue(t.getText(), t.getRawBytes(), void 0, e, T.PDF_417);
					n.putMetadata(tt.ERROR_CORRECTION_LEVEL, t.getECLevel());
					let a = t.getOther();
					a != null && n.putMetadata(tt.PDF417_EXTRA_METADATA, a), r.push(n);
				}
				return r.map((e) => e);
			}
			static getMaxWidth(e, t) {
				return e == null || t == null ? 0 : Math.trunc(Math.abs(e.getX() - t.getX()));
			}
			static getMinWidth(e, t) {
				return e == null || t == null ? m.MAX_VALUE : Math.trunc(Math.abs(e.getX() - t.getX()));
			}
			static getMaxCodewordWidth(e) {
				return Math.floor(Math.max(Math.max(ru.getMaxWidth(e[0], e[4]), ru.getMaxWidth(e[6], e[2]) * G.MODULES_IN_CODEWORD / G.MODULES_IN_STOP_PATTERN), Math.max(ru.getMaxWidth(e[1], e[5]), ru.getMaxWidth(e[7], e[3]) * G.MODULES_IN_CODEWORD / G.MODULES_IN_STOP_PATTERN)));
			}
			static getMinCodewordWidth(e) {
				return Math.floor(Math.min(Math.min(ru.getMinWidth(e[0], e[4]), ru.getMinWidth(e[6], e[2]) * G.MODULES_IN_CODEWORD / G.MODULES_IN_STOP_PATTERN), Math.min(ru.getMinWidth(e[1], e[5]), ru.getMinWidth(e[7], e[3]) * G.MODULES_IN_CODEWORD / G.MODULES_IN_STOP_PATTERN)));
			}
			reset() {}
		}
		class iu extends i {}
		iu.kind = "ReaderException";
		class au {
			constructor(e, t) {
				this.verbose = e === !0, t && this.setHints(t);
			}
			decode(e, t) {
				return t && this.setHints(t), this.decodeInternal(e);
			}
			decodeWithState(e) {
				return (this.readers === null || this.readers === void 0) && this.setHints(null), this.decodeInternal(e);
			}
			setHints(e) {
				this.hints = e;
				let n = !t(e) && e.get(_.TRY_HARDER) === !0, r = t(e) ? null : e.get(_.POSSIBLE_FORMATS), i = [];
				if (!t(r)) {
					let t = r.some((e) => e === T.UPC_A || e === T.UPC_E || e === T.EAN_13 || e === T.EAN_8 || e === T.CODABAR || e === T.CODE_39 || e === T.CODE_93 || e === T.CODE_128 || e === T.ITF || e === T.RSS_14 || e === T.RSS_EXPANDED);
					t && !n && i.push(new da(e, this.verbose)), r.includes(T.QR_CODE) && i.push(new rc()), r.includes(T.DATA_MATRIX) && i.push(new co()), r.includes(T.AZTEC) && i.push(new ln()), r.includes(T.PDF_417) && i.push(new ru()), t && n && i.push(new da(e, this.verbose));
				}
				i.length === 0 && (n || i.push(new da(e, this.verbose)), i.push(new rc()), i.push(new co()), i.push(new ln()), i.push(new ru()), n && i.push(new da(e, this.verbose))), this.readers = i;
			}
			reset() {
				if (this.readers !== null) for (let e of this.readers) e.reset();
			}
			decodeInternal(e) {
				if (this.readers === null) throw new iu("No readers where selected, nothing can be read.");
				for (let t of this.readers) try {
					return t.decode(e, this.hints);
				} catch (e) {
					e instanceof iu;
				}
				throw new C("No MultiFormat Readers were able to detect the code.");
			}
		}
		class ou extends le {
			constructor(e = null, t = 500) {
				let n = new au();
				n.setHints(e), super(n, t);
			}
			decodeBitmap(e) {
				return this.reader.decodeWithState(e);
			}
		}
		class su extends le {
			constructor(e = 500) {
				super(new ru(), e);
			}
		}
		class cu extends le {
			constructor(e = 500) {
				super(new rc(), e);
			}
		}
		var lu;
		{
			let e = lu ||= {};
			e[e.ERROR_CORRECTION = 0] = "ERROR_CORRECTION", e[e.CHARACTER_SET = 1] = "CHARACTER_SET", e[e.DATA_MATRIX_SHAPE = 2] = "DATA_MATRIX_SHAPE", e[e.MIN_SIZE = 3] = "MIN_SIZE", e[e.MAX_SIZE = 4] = "MAX_SIZE", e[e.MARGIN = 5] = "MARGIN", e[e.PDF417_COMPACT = 6] = "PDF417_COMPACT", e[e.PDF417_COMPACTION = 7] = "PDF417_COMPACTION", e[e.PDF417_DIMENSIONS = 8] = "PDF417_DIMENSIONS", e[e.AZTEC_LAYERS = 9] = "AZTEC_LAYERS", e[e.QR_VERSION = 10] = "QR_VERSION";
		}
		var uu = lu;
		class du {
			constructor(e) {
				this.field = e, this.cachedGenerators = [], this.cachedGenerators.push(new it(e, Int32Array.from([1])));
			}
			buildGenerator(e) {
				let t = this.cachedGenerators;
				if (e >= t.length) {
					let n = t[t.length - 1], r = this.field;
					for (let i = t.length; i <= e; i++) {
						let e = n.multiply(new it(r, Int32Array.from([1, r.exp(i - 1 + r.getGeneratorBase())])));
						t.push(e), n = e;
					}
				}
				return t[e];
			}
			encode(e, t) {
				if (t === 0) throw new o("No error correction bytes");
				let n = e.length - t;
				if (n <= 0) throw new o("No data bytes provided");
				let r = this.buildGenerator(t), i = new Int32Array(n);
				u.arraycopy(e, 0, i, 0, n);
				let a = new it(this.field, i);
				a = a.multiplyByMonomial(t, 1);
				let s = a.divide(r)[1].getCoefficients(), c = t - s.length;
				for (let t = 0; t < c; t++) e[n + t] = 0;
				u.arraycopy(s, 0, e, n + c, s.length);
			}
		}
		class ed {
			constructor() {}
			static applyMaskPenaltyRule1(e) {
				return ed.applyMaskPenaltyRule1Internal(e, !0) + ed.applyMaskPenaltyRule1Internal(e, !1);
			}
			static applyMaskPenaltyRule2(e) {
				let t = 0, n = e.getArray(), r = e.getWidth(), i = e.getHeight();
				for (let e = 0; e < i - 1; e++) {
					let i = n[e];
					for (let a = 0; a < r - 1; a++) {
						let r = i[a];
						r === i[a + 1] && r === n[e + 1][a] && r === n[e + 1][a + 1] && t++;
					}
				}
				return ed.N2 * t;
			}
			static applyMaskPenaltyRule3(e) {
				let t = 0, n = e.getArray(), r = e.getWidth(), i = e.getHeight();
				for (let e = 0; e < i; e++) for (let a = 0; a < r; a++) {
					let o = n[e];
					a + 6 < r && o[a] === 1 && o[a + 1] === 0 && o[a + 2] === 1 && o[a + 3] === 1 && o[a + 4] === 1 && o[a + 5] === 0 && o[a + 6] === 1 && (ed.isWhiteHorizontal(o, a - 4, a) || ed.isWhiteHorizontal(o, a + 7, a + 11)) && t++, e + 6 < i && n[e][a] === 1 && n[e + 1][a] === 0 && n[e + 2][a] === 1 && n[e + 3][a] === 1 && n[e + 4][a] === 1 && n[e + 5][a] === 0 && n[e + 6][a] === 1 && (ed.isWhiteVertical(n, a, e - 4, e) || ed.isWhiteVertical(n, a, e + 7, e + 11)) && t++;
				}
				return t * ed.N3;
			}
			static isWhiteHorizontal(e, t, n) {
				t = Math.max(t, 0), n = Math.min(n, e.length);
				for (let r = t; r < n; r++) if (e[r] === 1) return !1;
				return !0;
			}
			static isWhiteVertical(e, t, n, r) {
				n = Math.max(n, 0), r = Math.min(r, e.length);
				for (let i = n; i < r; i++) if (e[i][t] === 1) return !1;
				return !0;
			}
			static applyMaskPenaltyRule4(e) {
				let t = 0, n = e.getArray(), r = e.getWidth(), i = e.getHeight();
				for (let e = 0; e < i; e++) {
					let i = n[e];
					for (let e = 0; e < r; e++) i[e] === 1 && t++;
				}
				let a = e.getHeight() * e.getWidth();
				return Math.floor(Math.abs(t * 2 - a) * 10 / a) * ed.N4;
			}
			static getDataMaskBit(e, t, n) {
				let r, i;
				switch (e) {
					case 0:
						r = n + t & 1;
						break;
					case 1:
						r = n & 1;
						break;
					case 2:
						r = t % 3;
						break;
					case 3:
						r = (n + t) % 3;
						break;
					case 4:
						r = Math.floor(n / 2) + Math.floor(t / 3) & 1;
						break;
					case 5:
						i = n * t, r = (i & 1) + i % 3;
						break;
					case 6:
						i = n * t, r = (i & 1) + i % 3 & 1;
						break;
					case 7:
						i = n * t, r = i % 3 + (n + t & 1) & 1;
						break;
					default: throw new o("Invalid mask pattern: " + e);
				}
				return r === 0;
			}
			static applyMaskPenaltyRule1Internal(e, t) {
				let n = 0, r = t ? e.getHeight() : e.getWidth(), i = t ? e.getWidth() : e.getHeight(), a = e.getArray();
				for (let e = 0; e < r; e++) {
					let r = 0, o = -1;
					for (let s = 0; s < i; s++) {
						let i = t ? a[e][s] : a[s][e];
						i === o ? r++ : (r >= 5 && (n += ed.N1 + (r - 5)), r = 1, o = i);
					}
					r >= 5 && (n += ed.N1 + (r - 5));
				}
				return n;
			}
		}
		ed.N1 = 3, ed.N2 = 3, ed.N3 = 40, ed.N4 = 10;
		class td {
			constructor(e, t) {
				this.width = e, this.height = t;
				let n = Array(t);
				for (let r = 0; r !== t; r++) n[r] = new Uint8Array(e);
				this.bytes = n;
			}
			getHeight() {
				return this.height;
			}
			getWidth() {
				return this.width;
			}
			get(e, t) {
				return this.bytes[t][e];
			}
			getArray() {
				return this.bytes;
			}
			setNumber(e, t, n) {
				this.bytes[t][e] = n;
			}
			setBoolean(e, t, n) {
				this.bytes[t][e] = +!!n;
			}
			clear(e) {
				for (let t of this.bytes) p.fill(t, e);
			}
			equals(e) {
				if (!(e instanceof td) || this.width !== e.width || this.height !== e.height) return !1;
				for (let t = 0, n = this.height; t < n; ++t) {
					let n = this.bytes[t], r = e.bytes[t];
					for (let e = 0, t = this.width; e < t; ++e) if (n[e] !== r[e]) return !1;
				}
				return !0;
			}
			toString() {
				let e = new S();
				for (let t = 0, n = this.height; t < n; ++t) {
					let n = this.bytes[t];
					for (let t = 0, r = this.width; t < r; ++t) switch (n[t]) {
						case 0:
							e.append(" 0");
							break;
						case 1:
							e.append(" 1");
							break;
						default: e.append("  ");
					}
					e.append("\n");
				}
				return e.toString();
			}
		}
		class nd {
			constructor() {
				this.maskPattern = -1;
			}
			getMode() {
				return this.mode;
			}
			getECLevel() {
				return this.ecLevel;
			}
			getVersion() {
				return this.version;
			}
			getMaskPattern() {
				return this.maskPattern;
			}
			getMatrix() {
				return this.matrix;
			}
			toString() {
				let e = new S();
				return e.append("<<\n"), e.append(" mode: "), e.append(this.mode ? this.mode.toString() : "null"), e.append("\n ecLevel: "), e.append(this.ecLevel ? this.ecLevel.toString() : "null"), e.append("\n version: "), e.append(this.version ? this.version.toString() : "null"), e.append("\n maskPattern: "), e.append(this.maskPattern.toString()), this.matrix ? (e.append("\n matrix:\n"), e.append(this.matrix.toString())) : e.append("\n matrix: null\n"), e.append(">>\n"), e.toString();
			}
			setMode(e) {
				this.mode = e;
			}
			setECLevel(e) {
				this.ecLevel = e;
			}
			setVersion(e) {
				this.version = e;
			}
			setMaskPattern(e) {
				this.maskPattern = e;
			}
			setMatrix(e) {
				this.matrix = e;
			}
			static isValidMaskPattern(e) {
				return e >= 0 && e < nd.NUM_MASK_PATTERNS;
			}
		}
		nd.NUM_MASK_PATTERNS = 8;
		class X extends i {}
		X.kind = "WriterException";
		class Z {
			constructor() {}
			static clearMatrix(e) {
				e.clear(255);
			}
			static buildMatrix(e, t, n, r, i) {
				Z.clearMatrix(i), Z.embedBasicPatterns(n, i), Z.embedTypeInfo(t, r, i), Z.maybeEmbedVersionInfo(n, i), Z.embedDataBits(e, r, i);
			}
			static embedBasicPatterns(e, t) {
				Z.embedPositionDetectionPatternsAndSeparators(t), Z.embedDarkDotAtLeftBottomCorner(t), Z.maybeEmbedPositionAdjustmentPatterns(e, t), Z.embedTimingPatterns(t);
			}
			static embedTypeInfo(e, t, n) {
				let r = new h();
				Z.makeTypeInfoBits(e, t, r);
				for (let e = 0, t = r.getSize(); e < t; ++e) {
					let t = r.get(r.getSize() - 1 - e), i = Z.TYPE_INFO_COORDINATES[e], a = i[0], o = i[1];
					if (n.setBoolean(a, o, t), e < 8) {
						let r = n.getWidth() - e - 1;
						n.setBoolean(r, 8, t);
					} else {
						let r = n.getHeight() - 7 + (e - 8);
						n.setBoolean(8, r, t);
					}
				}
			}
			static maybeEmbedVersionInfo(e, t) {
				if (e.getVersionNumber() < 7) return;
				let n = new h();
				Z.makeVersionInfoBits(e, n);
				let r = 17;
				for (let e = 0; e < 6; ++e) for (let i = 0; i < 3; ++i) {
					let a = n.get(r);
					r--, t.setBoolean(e, t.getHeight() - 11 + i, a), t.setBoolean(t.getHeight() - 11 + i, e, a);
				}
			}
			static embedDataBits(e, t, n) {
				let r = 0, i = -1, a = n.getWidth() - 1, o = n.getHeight() - 1;
				for (; a > 0;) {
					for (a === 6 && --a; o >= 0 && o < n.getHeight();) {
						for (let i = 0; i < 2; ++i) {
							let s = a - i, c;
							Z.isEmpty(n.get(s, o)) && (r < e.getSize() ? (c = e.get(r), ++r) : c = !1, t !== 255 && ed.getDataMaskBit(t, s, o) && (c = !c), n.setBoolean(s, o, c));
						}
						o += i;
					}
					i = -i, o += i, a -= 2;
				}
				if (r !== e.getSize()) throw new X("Not all bits consumed: " + r + "/" + e.getSize());
			}
			static findMSBSet(e) {
				return 32 - m.numberOfLeadingZeros(e);
			}
			static calculateBCHCode(e, t) {
				if (t === 0) throw new o("0 polynomial");
				let n = Z.findMSBSet(t);
				for (e <<= n - 1; Z.findMSBSet(e) >= n;) e ^= t << Z.findMSBSet(e) - n;
				return e;
			}
			static makeTypeInfoBits(e, t, n) {
				if (!nd.isValidMaskPattern(t)) throw new X("Invalid mask pattern");
				let r = e.getBits() << 3 | t;
				n.appendBits(r, 5);
				let i = Z.calculateBCHCode(r, Z.TYPE_INFO_POLY);
				n.appendBits(i, 10);
				let a = new h();
				if (a.appendBits(Z.TYPE_INFO_MASK_PATTERN, 15), n.xor(a), n.getSize() !== 15) throw new X("should not happen but we got: " + n.getSize());
			}
			static makeVersionInfoBits(e, t) {
				t.appendBits(e.getVersionNumber(), 6);
				let n = Z.calculateBCHCode(e.getVersionNumber(), Z.VERSION_INFO_POLY);
				if (t.appendBits(n, 12), t.getSize() !== 18) throw new X("should not happen but we got: " + t.getSize());
			}
			static isEmpty(e) {
				return e === 255;
			}
			static embedTimingPatterns(e) {
				for (let t = 8; t < e.getWidth() - 8; ++t) {
					let n = (t + 1) % 2;
					Z.isEmpty(e.get(t, 6)) && e.setNumber(t, 6, n), Z.isEmpty(e.get(6, t)) && e.setNumber(6, t, n);
				}
			}
			static embedDarkDotAtLeftBottomCorner(e) {
				if (e.get(8, e.getHeight() - 8) === 0) throw new X();
				e.setNumber(8, e.getHeight() - 8, 1);
			}
			static embedHorizontalSeparationPattern(e, t, n) {
				for (let r = 0; r < 8; ++r) {
					if (!Z.isEmpty(n.get(e + r, t))) throw new X();
					n.setNumber(e + r, t, 0);
				}
			}
			static embedVerticalSeparationPattern(e, t, n) {
				for (let r = 0; r < 7; ++r) {
					if (!Z.isEmpty(n.get(e, t + r))) throw new X();
					n.setNumber(e, t + r, 0);
				}
			}
			static embedPositionAdjustmentPattern(e, t, n) {
				for (let r = 0; r < 5; ++r) {
					let i = Z.POSITION_ADJUSTMENT_PATTERN[r];
					for (let a = 0; a < 5; ++a) n.setNumber(e + a, t + r, i[a]);
				}
			}
			static embedPositionDetectionPattern(e, t, n) {
				for (let r = 0; r < 7; ++r) {
					let i = Z.POSITION_DETECTION_PATTERN[r];
					for (let a = 0; a < 7; ++a) n.setNumber(e + a, t + r, i[a]);
				}
			}
			static embedPositionDetectionPatternsAndSeparators(e) {
				let t = Z.POSITION_DETECTION_PATTERN[0].length;
				Z.embedPositionDetectionPattern(0, 0, e), Z.embedPositionDetectionPattern(e.getWidth() - t, 0, e), Z.embedPositionDetectionPattern(0, e.getWidth() - t, e), Z.embedHorizontalSeparationPattern(0, 7, e), Z.embedHorizontalSeparationPattern(e.getWidth() - 8, 7, e), Z.embedHorizontalSeparationPattern(0, e.getWidth() - 8, e), Z.embedVerticalSeparationPattern(7, 0, e), Z.embedVerticalSeparationPattern(e.getHeight() - 7 - 1, 0, e), Z.embedVerticalSeparationPattern(7, e.getHeight() - 7, e);
			}
			static maybeEmbedPositionAdjustmentPatterns(e, t) {
				if (e.getVersionNumber() < 2) return;
				let n = e.getVersionNumber() - 1, r = Z.POSITION_ADJUSTMENT_PATTERN_COORDINATE_TABLE[n];
				for (let e = 0, n = r.length; e !== n; e++) {
					let i = r[e];
					if (i >= 0) for (let e = 0; e !== n; e++) {
						let n = r[e];
						n >= 0 && Z.isEmpty(t.get(n, i)) && Z.embedPositionAdjustmentPattern(n - 2, i - 2, t);
					}
				}
			}
		}
		Z.POSITION_DETECTION_PATTERN = Array.from([
			Int32Array.from([
				1,
				1,
				1,
				1,
				1,
				1,
				1
			]),
			Int32Array.from([
				1,
				0,
				0,
				0,
				0,
				0,
				1
			]),
			Int32Array.from([
				1,
				0,
				1,
				1,
				1,
				0,
				1
			]),
			Int32Array.from([
				1,
				0,
				1,
				1,
				1,
				0,
				1
			]),
			Int32Array.from([
				1,
				0,
				1,
				1,
				1,
				0,
				1
			]),
			Int32Array.from([
				1,
				0,
				0,
				0,
				0,
				0,
				1
			]),
			Int32Array.from([
				1,
				1,
				1,
				1,
				1,
				1,
				1
			])
		]), Z.POSITION_ADJUSTMENT_PATTERN = Array.from([
			Int32Array.from([
				1,
				1,
				1,
				1,
				1
			]),
			Int32Array.from([
				1,
				0,
				0,
				0,
				1
			]),
			Int32Array.from([
				1,
				0,
				1,
				0,
				1
			]),
			Int32Array.from([
				1,
				0,
				0,
				0,
				1
			]),
			Int32Array.from([
				1,
				1,
				1,
				1,
				1
			])
		]), Z.POSITION_ADJUSTMENT_PATTERN_COORDINATE_TABLE = Array.from([
			Int32Array.from([
				-1,
				-1,
				-1,
				-1,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				18,
				-1,
				-1,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				22,
				-1,
				-1,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				26,
				-1,
				-1,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				30,
				-1,
				-1,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				34,
				-1,
				-1,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				22,
				38,
				-1,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				24,
				42,
				-1,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				26,
				46,
				-1,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				28,
				50,
				-1,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				30,
				54,
				-1,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				32,
				58,
				-1,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				34,
				62,
				-1,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				26,
				46,
				66,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				26,
				48,
				70,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				26,
				50,
				74,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				30,
				54,
				78,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				30,
				56,
				82,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				30,
				58,
				86,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				34,
				62,
				90,
				-1,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				28,
				50,
				72,
				94,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				26,
				50,
				74,
				98,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				30,
				54,
				78,
				102,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				28,
				54,
				80,
				106,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				32,
				58,
				84,
				110,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				30,
				58,
				86,
				114,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				34,
				62,
				90,
				118,
				-1,
				-1
			]),
			Int32Array.from([
				6,
				26,
				50,
				74,
				98,
				122,
				-1
			]),
			Int32Array.from([
				6,
				30,
				54,
				78,
				102,
				126,
				-1
			]),
			Int32Array.from([
				6,
				26,
				52,
				78,
				104,
				130,
				-1
			]),
			Int32Array.from([
				6,
				30,
				56,
				82,
				108,
				134,
				-1
			]),
			Int32Array.from([
				6,
				34,
				60,
				86,
				112,
				138,
				-1
			]),
			Int32Array.from([
				6,
				30,
				58,
				86,
				114,
				142,
				-1
			]),
			Int32Array.from([
				6,
				34,
				62,
				90,
				118,
				146,
				-1
			]),
			Int32Array.from([
				6,
				30,
				54,
				78,
				102,
				126,
				150
			]),
			Int32Array.from([
				6,
				24,
				50,
				76,
				102,
				128,
				154
			]),
			Int32Array.from([
				6,
				28,
				54,
				80,
				106,
				132,
				158
			]),
			Int32Array.from([
				6,
				32,
				58,
				84,
				110,
				136,
				162
			]),
			Int32Array.from([
				6,
				26,
				54,
				82,
				110,
				138,
				166
			]),
			Int32Array.from([
				6,
				30,
				58,
				86,
				114,
				142,
				170
			])
		]), Z.TYPE_INFO_COORDINATES = Array.from([
			Int32Array.from([8, 0]),
			Int32Array.from([8, 1]),
			Int32Array.from([8, 2]),
			Int32Array.from([8, 3]),
			Int32Array.from([8, 4]),
			Int32Array.from([8, 5]),
			Int32Array.from([8, 7]),
			Int32Array.from([8, 8]),
			Int32Array.from([7, 8]),
			Int32Array.from([5, 8]),
			Int32Array.from([4, 8]),
			Int32Array.from([3, 8]),
			Int32Array.from([2, 8]),
			Int32Array.from([1, 8]),
			Int32Array.from([0, 8])
		]), Z.VERSION_INFO_POLY = 7973, Z.TYPE_INFO_POLY = 1335, Z.TYPE_INFO_MASK_PATTERN = 21522;
		class rd {
			constructor(e, t) {
				this.dataBytes = e, this.errorCorrectionBytes = t;
			}
			getDataBytes() {
				return this.dataBytes;
			}
			getErrorCorrectionBytes() {
				return this.errorCorrectionBytes;
			}
		}
		class Q {
			constructor() {}
			static calculateMaskPenalty(e) {
				return ed.applyMaskPenaltyRule1(e) + ed.applyMaskPenaltyRule2(e) + ed.applyMaskPenaltyRule3(e) + ed.applyMaskPenaltyRule4(e);
			}
			static encode(e, t, n = null) {
				let r = Q.DEFAULT_BYTE_MODE_ENCODING, i = n !== null && n.get(uu.CHARACTER_SET) !== void 0;
				i && (r = n.get(uu.CHARACTER_SET).toString());
				let a = this.chooseMode(e, r), o = new h();
				if (a === W.BYTE && (i || Q.DEFAULT_BYTE_MODE_ENCODING !== r)) {
					let e = b.getCharacterSetECIByName(r);
					e !== void 0 && this.appendECI(e, o);
				}
				this.appendModeInfo(a, o);
				let s = new h(), c;
				if (this.appendBytes(e, a, s, r), n !== null && n.get(uu.QR_VERSION) !== void 0) {
					let e = Number.parseInt(n.get(uu.QR_VERSION).toString(), 10);
					c = U.getVersionForNumber(e);
					let r = this.calculateBitsNeeded(a, o, s, c);
					if (!this.willFit(r, c, t)) throw new X("Data too big for requested version");
				} else c = this.recommendVersion(t, a, o, s);
				let l = new h();
				l.appendBitArray(o);
				let u = a === W.BYTE ? s.getSizeInBytes() : e.length;
				this.appendLengthInfo(u, c, a, l), l.appendBitArray(s);
				let d = c.getECBlocksForLevel(t), f = c.getTotalCodewords() - d.getTotalECCodewords();
				this.terminateBits(f, l);
				let p = this.interleaveWithECBytes(l, c.getTotalCodewords(), f, d.getNumBlocks()), m = new nd();
				m.setECLevel(t), m.setMode(a), m.setVersion(c);
				let g = c.getDimensionForVersion(), _ = new td(g, g), v = this.chooseMaskPattern(p, t, c, _);
				return m.setMaskPattern(v), Z.buildMatrix(p, t, c, v, _), m.setMatrix(_), m;
			}
			static recommendVersion(e, t, n, r) {
				let i = this.calculateBitsNeeded(t, n, r, U.getVersionForNumber(1)), a = this.chooseVersion(i, e), o = this.calculateBitsNeeded(t, n, r, a);
				return this.chooseVersion(o, e);
			}
			static calculateBitsNeeded(e, t, n, r) {
				return t.getSize() + e.getCharacterCountBits(r) + n.getSize();
			}
			static getAlphanumericCode(e) {
				return e < Q.ALPHANUMERIC_TABLE.length ? Q.ALPHANUMERIC_TABLE[e] : -1;
			}
			static chooseMode(e, t = null) {
				if (b.SJIS.getName() === t && this.isOnlyDoubleByteKanji(e)) return W.KANJI;
				let n = !1, r = !1;
				for (let t = 0, i = e.length; t < i; ++t) {
					let i = e.charAt(t);
					if (Q.isDigit(i)) n = !0;
					else if (this.getAlphanumericCode(i.charCodeAt(0)) !== -1) r = !0;
					else return W.BYTE;
				}
				return r ? W.ALPHANUMERIC : n ? W.NUMERIC : W.BYTE;
			}
			static isOnlyDoubleByteKanji(e) {
				let t;
				try {
					t = te.encode(e, b.SJIS);
				} catch {
					return !1;
				}
				let n = t.length;
				if (n % 2 != 0) return !1;
				for (let e = 0; e < n; e += 2) {
					let n = t[e] & 255;
					if ((n < 129 || n > 159) && (n < 224 || n > 235)) return !1;
				}
				return !0;
			}
			static chooseMaskPattern(e, t, n, r) {
				let i = 2 ** 53 - 1, a = -1;
				for (let o = 0; o < nd.NUM_MASK_PATTERNS; o++) {
					Z.buildMatrix(e, t, n, o, r);
					let s = this.calculateMaskPenalty(r);
					s < i && (i = s, a = o);
				}
				return a;
			}
			static chooseVersion(e, t) {
				for (let n = 1; n <= 40; n++) {
					let r = U.getVersionForNumber(n);
					if (Q.willFit(e, r, t)) return r;
				}
				throw new X("Data too big");
			}
			static willFit(e, t, n) {
				return t.getTotalCodewords() - t.getECBlocksForLevel(n).getTotalECCodewords() >= (e + 7) / 8;
			}
			static terminateBits(e, t) {
				let n = e * 8;
				if (t.getSize() > n) throw new X("data bits cannot fit in the QR Code" + t.getSize() + " > " + n);
				for (let e = 0; e < 4 && t.getSize() < n; ++e) t.appendBit(!1);
				let r = t.getSize() & 7;
				if (r > 0) for (let e = r; e < 8; e++) t.appendBit(!1);
				let i = e - t.getSizeInBytes();
				for (let e = 0; e < i; ++e) t.appendBits(e & 1 ? 17 : 236, 8);
				if (t.getSize() !== n) throw new X("Bits size does not equal capacity");
			}
			static getNumDataBytesAndNumECBytesForBlockID(e, t, n, r, i, a) {
				if (r >= n) throw new X("Block ID too large");
				let o = e % n, s = n - o, c = Math.floor(e / n), l = c + 1, u = Math.floor(t / n), d = u + 1, f = c - u, p = l - d;
				if (f !== p) throw new X("EC bytes mismatch");
				if (n !== s + o) throw new X("RS blocks mismatch");
				if (e !== (u + f) * s + (d + p) * o) throw new X("Total bytes mismatch");
				r < s ? (i[0] = u, a[0] = f) : (i[0] = d, a[0] = p);
			}
			static interleaveWithECBytes(e, t, n, r) {
				if (e.getSizeInBytes() !== n) throw new X("Number of bits and data bytes does not match");
				let i = 0, a = 0, o = 0, s = [];
				for (let c = 0; c < r; ++c) {
					let l = /* @__PURE__ */ new Int32Array(1), u = /* @__PURE__ */ new Int32Array(1);
					Q.getNumDataBytesAndNumECBytesForBlockID(t, n, r, c, l, u);
					let d = l[0], f = new Uint8Array(d);
					e.toBytes(8 * i, f, 0, d);
					let p = Q.generateECBytes(f, u[0]);
					s.push(new rd(f, p)), a = Math.max(a, d), o = Math.max(o, p.length), i += l[0];
				}
				if (n !== i) throw new X("Data bytes does not match offset");
				let c = new h();
				for (let e = 0; e < a; ++e) for (let t of s) {
					let n = t.getDataBytes();
					e < n.length && c.appendBits(n[e], 8);
				}
				for (let e = 0; e < o; ++e) for (let t of s) {
					let n = t.getErrorCorrectionBytes();
					e < n.length && c.appendBits(n[e], 8);
				}
				if (t !== c.getSizeInBytes()) throw new X("Interleaving error: " + t + " and " + c.getSizeInBytes() + " differ.");
				return c;
			}
			static generateECBytes(e, t) {
				let n = e.length, r = new Int32Array(n + t);
				for (let t = 0; t < n; t++) r[t] = e[t] & 255;
				new du(E.QR_CODE_FIELD_256).encode(r, t);
				let i = new Uint8Array(t);
				for (let e = 0; e < t; e++) i[e] = r[n + e];
				return i;
			}
			static appendModeInfo(e, t) {
				t.appendBits(e.getBits(), 4);
			}
			static appendLengthInfo(e, t, n, r) {
				let i = n.getCharacterCountBits(t);
				if (e >= 1 << i) throw new X(e + " is bigger than " + ((1 << i) - 1));
				r.appendBits(e, i);
			}
			static appendBytes(e, t, n, r) {
				switch (t) {
					case W.NUMERIC:
						Q.appendNumericBytes(e, n);
						break;
					case W.ALPHANUMERIC:
						Q.appendAlphanumericBytes(e, n);
						break;
					case W.BYTE:
						Q.append8BitBytes(e, n, r);
						break;
					case W.KANJI:
						Q.appendKanjiBytes(e, n);
						break;
					default: throw new X("Invalid mode: " + t);
				}
			}
			static getDigit(e) {
				return e.charCodeAt(0) - 48;
			}
			static isDigit(e) {
				let t = Q.getDigit(e);
				return t >= 0 && t <= 9;
			}
			static appendNumericBytes(e, t) {
				let n = e.length, r = 0;
				for (; r < n;) {
					let i = Q.getDigit(e.charAt(r));
					if (r + 2 < n) {
						let n = Q.getDigit(e.charAt(r + 1)), a = Q.getDigit(e.charAt(r + 2));
						t.appendBits(i * 100 + n * 10 + a, 10), r += 3;
					} else if (r + 1 < n) {
						let n = Q.getDigit(e.charAt(r + 1));
						t.appendBits(i * 10 + n, 7), r += 2;
					} else t.appendBits(i, 4), r++;
				}
			}
			static appendAlphanumericBytes(e, t) {
				let n = e.length, r = 0;
				for (; r < n;) {
					let i = Q.getAlphanumericCode(e.charCodeAt(r));
					if (i === -1) throw new X();
					if (r + 1 < n) {
						let n = Q.getAlphanumericCode(e.charCodeAt(r + 1));
						if (n === -1) throw new X();
						t.appendBits(i * 45 + n, 11), r += 2;
					} else t.appendBits(i, 6), r++;
				}
			}
			static append8BitBytes(e, t, n) {
				let r;
				try {
					r = te.encode(e, n);
				} catch (e) {
					throw new X(e);
				}
				for (let e = 0, n = r.length; e !== n; e++) {
					let n = r[e];
					t.appendBits(n, 8);
				}
			}
			static appendKanjiBytes(e, t) {
				let n;
				try {
					n = te.encode(e, b.SJIS);
				} catch (e) {
					throw new X(e);
				}
				let r = n.length;
				for (let e = 0; e < r; e += 2) {
					let r = n[e] & 255, i = n[e + 1] & 255, a = r << 8 | i, o = -1;
					if (a >= 33088 && a <= 40956 ? o = a - 33088 : a >= 57408 && a <= 60351 && (o = a - 49472), o === -1) throw new X("Invalid byte sequence");
					let s = (o >> 8) * 192 + (o & 255);
					t.appendBits(s, 13);
				}
			}
			static appendECI(e, t) {
				t.appendBits(W.ECI.getBits(), 4), t.appendBits(e.getValue(), 8);
			}
		}
		Q.ALPHANUMERIC_TABLE = Int32Array.from([
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			36,
			-1,
			-1,
			-1,
			37,
			38,
			-1,
			-1,
			-1,
			-1,
			39,
			40,
			-1,
			41,
			42,
			43,
			0,
			1,
			2,
			3,
			4,
			5,
			6,
			7,
			8,
			9,
			44,
			-1,
			-1,
			-1,
			-1,
			-1,
			-1,
			10,
			11,
			12,
			13,
			14,
			15,
			16,
			17,
			18,
			19,
			20,
			21,
			22,
			23,
			24,
			25,
			26,
			27,
			28,
			29,
			30,
			31,
			32,
			33,
			34,
			35,
			-1,
			-1,
			-1,
			-1,
			-1
		]), Q.DEFAULT_BYTE_MODE_ENCODING = b.UTF8.getName();
		class id {
			write(e, t, n, r = null) {
				if (e.length === 0) throw new o("Found empty contents");
				if (t < 0 || n < 0) throw new o("Requested dimensions are too small: " + t + "x" + n);
				let i = B.L, a = id.QUIET_ZONE_SIZE;
				r !== null && (r.get(uu.ERROR_CORRECTION) !== void 0 && (i = B.fromString(r.get(uu.ERROR_CORRECTION).toString())), r.get(uu.MARGIN) !== void 0 && (a = Number.parseInt(r.get(uu.MARGIN).toString(), 10)));
				let s = Q.encode(e, i, r);
				return this.renderResult(s, t, n, a);
			}
			writeToDom(e, t, n, r, i = null) {
				typeof e == "string" && (e = document.querySelector(e));
				let a = this.write(t, n, r, i);
				e && e.appendChild(a);
			}
			renderResult(e, t, n, r) {
				let i = e.getMatrix();
				if (i === null) throw new st();
				let a = i.getWidth(), o = i.getHeight(), s = a + r * 2, c = o + r * 2, l = Math.max(t, s), u = Math.max(n, c), d = Math.min(Math.floor(l / s), Math.floor(u / c)), f = Math.floor((l - a * d) / 2), p = Math.floor((u - o * d) / 2), m = this.createSVGElement(l, u);
				for (let e = 0, t = p; e < o; e++, t += d) for (let n = 0, r = f; n < a; n++, r += d) if (i.get(n, e) === 1) {
					let e = this.createSvgRectElement(r, t, d, d);
					m.appendChild(e);
				}
				return m;
			}
			createSVGElement(e, t) {
				let n = document.createElementNS(id.SVG_NS, "svg");
				return n.setAttributeNS(null, "height", e.toString()), n.setAttributeNS(null, "width", t.toString()), n;
			}
			createSvgRectElement(e, t, n, r) {
				let i = document.createElementNS(id.SVG_NS, "rect");
				return i.setAttributeNS(null, "x", e.toString()), i.setAttributeNS(null, "y", t.toString()), i.setAttributeNS(null, "height", n.toString()), i.setAttributeNS(null, "width", r.toString()), i.setAttributeNS(null, "fill", "#000000"), i;
			}
		}
		id.QUIET_ZONE_SIZE = 4, id.SVG_NS = "http://www.w3.org/2000/svg";
		class ad {
			encode(e, t, n, r, i) {
				if (e.length === 0) throw new o("Found empty contents");
				if (t !== T.QR_CODE) throw new o("Can only encode QR_CODE, but got " + t);
				if (n < 0 || r < 0) throw new o(`Requested dimensions are too small: ${n}x${r}`);
				let a = B.L, s = ad.QUIET_ZONE_SIZE;
				i !== null && (i.get(uu.ERROR_CORRECTION) !== void 0 && (a = B.fromString(i.get(uu.ERROR_CORRECTION).toString())), i.get(uu.MARGIN) !== void 0 && (s = Number.parseInt(i.get(uu.MARGIN).toString(), 10)));
				let c = Q.encode(e, a, i);
				return ad.renderResult(c, n, r, s);
			}
			static renderResult(e, t, n, r) {
				let i = e.getMatrix();
				if (i === null) throw new st();
				let a = i.getWidth(), o = i.getHeight(), s = a + r * 2, c = o + r * 2, l = Math.max(t, s), u = Math.max(n, c), d = Math.min(Math.floor(l / s), Math.floor(u / c)), f = Math.floor((l - a * d) / 2), p = Math.floor((u - o * d) / 2), m = new ne(l, u);
				for (let e = 0, t = p; e < o; e++, t += d) for (let n = 0, r = f; n < a; n++, r += d) i.get(n, e) === 1 && m.setRegion(r, t, d, d);
				return m;
			}
		}
		ad.QUIET_ZONE_SIZE = 4;
		class od {
			encode(e, t, n, r, i) {
				let a;
				if (t === T.QR_CODE) a = new ad();
				else throw new o("No encoder available for format " + t);
				return a.encode(e, t, n, r, i);
			}
		}
		class sd extends ie {
			constructor(e, t, n, r, i, a, s, c) {
				if (super(a, s), this.yuvData = e, this.dataWidth = t, this.dataHeight = n, this.left = r, this.top = i, r + a > t || i + s > n) throw new o("Crop rectangle does not fit within image data.");
				c && this.reverseHorizontal(a, s);
			}
			getRow(e, t) {
				if (e < 0 || e >= this.getHeight()) throw new o("Requested row is outside the image: " + e);
				let n = this.getWidth();
				(t == null || t.length < n) && (t = new Uint8ClampedArray(n));
				let r = (e + this.top) * this.dataWidth + this.left;
				return u.arraycopy(this.yuvData, r, t, 0, n), t;
			}
			getMatrix() {
				let e = this.getWidth(), t = this.getHeight();
				if (e === this.dataWidth && t === this.dataHeight) return this.yuvData;
				let n = e * t, r = new Uint8ClampedArray(n), i = this.top * this.dataWidth + this.left;
				if (e === this.dataWidth) return u.arraycopy(this.yuvData, i, r, 0, n), r;
				for (let n = 0; n < t; n++) {
					let t = n * e;
					u.arraycopy(this.yuvData, i, r, t, e), i += this.dataWidth;
				}
				return r;
			}
			isCropSupported() {
				return !0;
			}
			crop(e, t, n, r) {
				return new sd(this.yuvData, this.dataWidth, this.dataHeight, this.left + e, this.top + t, n, r, !1);
			}
			renderThumbnail() {
				let e = this.getWidth() / sd.THUMBNAIL_SCALE_FACTOR, t = this.getHeight() / sd.THUMBNAIL_SCALE_FACTOR, n = new Int32Array(e * t), r = this.yuvData, i = this.top * this.dataWidth + this.left;
				for (let a = 0; a < t; a++) {
					let t = a * e;
					for (let a = 0; a < e; a++) {
						let e = r[i + a * sd.THUMBNAIL_SCALE_FACTOR] & 255;
						n[t + a] = 0xff000000 | e * 65793;
					}
					i += this.dataWidth * sd.THUMBNAIL_SCALE_FACTOR;
				}
				return n;
			}
			getThumbnailWidth() {
				return this.getWidth() / sd.THUMBNAIL_SCALE_FACTOR;
			}
			getThumbnailHeight() {
				return this.getHeight() / sd.THUMBNAIL_SCALE_FACTOR;
			}
			reverseHorizontal(e, t) {
				let n = this.yuvData;
				for (let r = 0, i = this.top * this.dataWidth + this.left; r < t; r++, i += this.dataWidth) {
					let t = i + e / 2;
					for (let r = i, a = i + e - 1; r < t; r++, a--) {
						let e = n[r];
						n[r] = n[a], n[a] = e;
					}
				}
			}
			invert() {
				return new ae(this);
			}
		}
		sd.THUMBNAIL_SCALE_FACTOR = 2;
		class cd extends ie {
			constructor(e, t, n, r, i, a, s) {
				if (super(t, n), this.dataWidth = r, this.dataHeight = i, this.left = a, this.top = s, e.BYTES_PER_ELEMENT === 4) {
					let r = t * n, i = new Uint8ClampedArray(r);
					for (let t = 0; t < r; t++) {
						let n = e[t], r = n >> 16 & 255, a = n >> 7 & 510, o = n & 255;
						i[t] = (r + a + o) / 4 & 255;
					}
					this.luminances = i;
				} else this.luminances = e;
				if (r === void 0 && (this.dataWidth = t), i === void 0 && (this.dataHeight = n), a === void 0 && (this.left = 0), s === void 0 && (this.top = 0), this.left + t > this.dataWidth || this.top + n > this.dataHeight) throw new o("Crop rectangle does not fit within image data.");
			}
			getRow(e, t) {
				if (e < 0 || e >= this.getHeight()) throw new o("Requested row is outside the image: " + e);
				let n = this.getWidth();
				(t == null || t.length < n) && (t = new Uint8ClampedArray(n));
				let r = (e + this.top) * this.dataWidth + this.left;
				return u.arraycopy(this.luminances, r, t, 0, n), t;
			}
			getMatrix() {
				let e = this.getWidth(), t = this.getHeight();
				if (e === this.dataWidth && t === this.dataHeight) return this.luminances;
				let n = e * t, r = new Uint8ClampedArray(n), i = this.top * this.dataWidth + this.left;
				if (e === this.dataWidth) return u.arraycopy(this.luminances, i, r, 0, n), r;
				for (let n = 0; n < t; n++) {
					let t = n * e;
					u.arraycopy(this.luminances, i, r, t, e), i += this.dataWidth;
				}
				return r;
			}
			isCropSupported() {
				return !0;
			}
			crop(e, t, n, r) {
				return new cd(this.luminances, n, r, this.dataWidth, this.dataHeight, this.left + e, this.top + t);
			}
			invert() {
				return new ae(this);
			}
		}
		class ld extends b {
			static forName(e) {
				return this.getCharacterSetECIByName(e);
			}
		}
		class ud {}
		ud.ISO_8859_1 = b.ISO8859_1;
		class dd {
			isCompact() {
				return this.compact;
			}
			setCompact(e) {
				this.compact = e;
			}
			getSize() {
				return this.size;
			}
			setSize(e) {
				this.size = e;
			}
			getLayers() {
				return this.layers;
			}
			setLayers(e) {
				this.layers = e;
			}
			getCodeWords() {
				return this.codeWords;
			}
			setCodeWords(e) {
				this.codeWords = e;
			}
			getMatrix() {
				return this.matrix;
			}
			setMatrix(e) {
				this.matrix = e;
			}
		}
		class ef {
			static singletonList(e) {
				return [e];
			}
			static min(e, t) {
				return e.sort(t)[0];
			}
		}
		class tf {
			constructor(e) {
				this.previous = e;
			}
			getPrevious() {
				return this.previous;
			}
		}
		class nf extends tf {
			constructor(e, t, n) {
				super(e), this.value = t, this.bitCount = n;
			}
			appendTo(e, t) {
				e.appendBits(this.value, this.bitCount);
			}
			add(e, t) {
				return new nf(this, e, t);
			}
			addBinaryShift(e, t) {
				return console.warn("addBinaryShift on SimpleToken, this simply returns a copy of this token"), new nf(this, e, t);
			}
			toString() {
				let e = this.value & (1 << this.bitCount) - 1;
				return e |= 1 << this.bitCount, "<" + m.toBinaryString(e | 1 << this.bitCount).substring(1) + ">";
			}
		}
		class rf extends nf {
			constructor(e, t, n) {
				super(e, 0, 0), this.binaryShiftStart = t, this.binaryShiftByteCount = n;
			}
			appendTo(e, t) {
				for (let n = 0; n < this.binaryShiftByteCount; n++) (n === 0 || n === 31 && this.binaryShiftByteCount <= 62) && (e.appendBits(31, 5), this.binaryShiftByteCount > 62 ? e.appendBits(this.binaryShiftByteCount - 31, 16) : n === 0 ? e.appendBits(Math.min(this.binaryShiftByteCount, 31), 5) : e.appendBits(this.binaryShiftByteCount - 31, 5)), e.appendBits(t[this.binaryShiftStart + n], 8);
			}
			addBinaryShift(e, t) {
				return new rf(this, e, t);
			}
			toString() {
				return "<" + this.binaryShiftStart + "::" + (this.binaryShiftStart + this.binaryShiftByteCount - 1) + ">";
			}
		}
		function af(e, t, n) {
			return new nf(e, t, n);
		}
		let of = [
			"UPPER",
			"LOWER",
			"DIGIT",
			"MIXED",
			"PUNCT"
		], sf = new nf(null, 0, 0), cf = [
			Int32Array.from([
				0,
				327708,
				327710,
				327709,
				656318
			]),
			Int32Array.from([
				590318,
				0,
				327710,
				327709,
				656318
			]),
			Int32Array.from([
				262158,
				590300,
				0,
				590301,
				932798
			]),
			Int32Array.from([
				327709,
				327708,
				656318,
				0,
				327710
			]),
			Int32Array.from([
				327711,
				656380,
				656382,
				656381,
				0
			])
		], lf = function(e) {
			for (let t of e) p.fill(t, -1);
			return e[0][4] = 0, e[1][4] = 0, e[1][0] = 28, e[3][4] = 0, e[2][4] = 0, e[2][0] = 15, e;
		}(p.createInt32Array(6, 6));
		class uf {
			constructor(e, t, n, r) {
				this.token = e, this.mode = t, this.binaryShiftByteCount = n, this.bitCount = r;
			}
			getMode() {
				return this.mode;
			}
			getToken() {
				return this.token;
			}
			getBinaryShiftByteCount() {
				return this.binaryShiftByteCount;
			}
			getBitCount() {
				return this.bitCount;
			}
			latchAndAppend(e, t) {
				let n = this.bitCount, r = this.token;
				if (e !== this.mode) {
					let t = cf[this.mode][e];
					r = af(r, t & 65535, t >> 16), n += t >> 16;
				}
				let i = e === 2 ? 4 : 5;
				return r = af(r, t, i), new uf(r, e, 0, n + i);
			}
			shiftAndAppend(e, t) {
				let n = this.token, r = this.mode === 2 ? 4 : 5;
				return n = af(n, lf[this.mode][e], r), n = af(n, t, 5), new uf(n, this.mode, 0, this.bitCount + r + 5);
			}
			addBinaryShiftChar(e) {
				let t = this.token, n = this.mode, r = this.bitCount;
				if (this.mode === 4 || this.mode === 2) {
					let e = cf[n][0];
					t = af(t, e & 65535, e >> 16), r += e >> 16, n = 0;
				}
				let i = this.binaryShiftByteCount === 0 || this.binaryShiftByteCount === 31 ? 18 : this.binaryShiftByteCount === 62 ? 9 : 8, a = new uf(t, n, this.binaryShiftByteCount + 1, r + i);
				return a.binaryShiftByteCount === 2078 && (a = a.endBinaryShift(e + 1)), a;
			}
			endBinaryShift(e) {
				if (this.binaryShiftByteCount === 0) return this;
				let t = this.token;
				return t = function(e, t, n) {
					return new rf(e, t, n);
				}(t, e - this.binaryShiftByteCount, this.binaryShiftByteCount), new uf(t, this.mode, 0, this.bitCount);
			}
			isBetterThanOrEqualTo(e) {
				let t = this.bitCount + (cf[this.mode][e.mode] >> 16);
				return this.binaryShiftByteCount < e.binaryShiftByteCount ? t += uf.calculateBinaryShiftCost(e) - uf.calculateBinaryShiftCost(this) : this.binaryShiftByteCount > e.binaryShiftByteCount && e.binaryShiftByteCount > 0 && (t += 10), t <= e.bitCount;
			}
			toBitArray(e) {
				let t = [];
				for (let n = this.endBinaryShift(e.length).token; n !== null; n = n.getPrevious()) t.unshift(n);
				let n = new h();
				for (let r of t) r.appendTo(n, e);
				return n;
			}
			toString() {
				return x.format("%s bits=%d bytes=%d", of[this.mode], this.bitCount, this.binaryShiftByteCount);
			}
			static calculateBinaryShiftCost(e) {
				return e.binaryShiftByteCount > 62 ? 21 : e.binaryShiftByteCount > 31 ? 20 : e.binaryShiftByteCount > 0 ? 10 : 0;
			}
		}
		uf.INITIAL_STATE = new uf(sf, 0, 0, 0);
		let df = function(e) {
			let t = x.getCharCode(" "), n = x.getCharCode("."), r = x.getCharCode(",");
			e[0][t] = 1;
			let i = x.getCharCode("Z"), a = x.getCharCode("A");
			for (let t = a; t <= i; t++) e[0][t] = t - a + 2;
			e[1][t] = 1;
			let o = x.getCharCode("z"), s = x.getCharCode("a");
			for (let t = s; t <= o; t++) e[1][t] = t - s + 2;
			e[2][t] = 1;
			let c = x.getCharCode("9"), l = x.getCharCode("0");
			for (let t = l; t <= c; t++) e[2][t] = t - l + 2;
			e[2][r] = 12, e[2][n] = 13;
			let u = /* @__PURE__ */ "\0 \x07\b	\n\v\f\r\x1B@\\^_`|~".split("");
			for (let t = 0; t < u.length; t++) e[3][x.getCharCode(u[t])] = t;
			let d = /* @__PURE__ */ "\0\r\0\0\0\0!'#$%&'()*+,-./:;<=>?[]{}".split("");
			for (let t = 0; t < d.length; t++) x.getCharCode(d[t]) > 0 && (e[4][x.getCharCode(d[t])] = t);
			return e;
		}(p.createInt32Array(5, 256));
		class ep {
			constructor(e) {
				this.text = e;
			}
			encode() {
				let e = x.getCharCode(" "), t = x.getCharCode("\n"), n = ef.singletonList(uf.INITIAL_STATE);
				for (let r = 0; r < this.text.length; r++) {
					let i, a = r + 1 < this.text.length ? this.text[r + 1] : 0;
					switch (this.text[r]) {
						case x.getCharCode("\r"):
							i = a === t ? 2 : 0;
							break;
						case x.getCharCode("."):
							i = a === e ? 3 : 0;
							break;
						case x.getCharCode(","):
							i = a === e ? 4 : 0;
							break;
						case x.getCharCode(":"):
							i = a === e ? 5 : 0;
							break;
						default: i = 0;
					}
					i > 0 ? (n = ep.updateStateListForPair(n, r, i), r++) : n = this.updateStateListForChar(n, r);
				}
				return ef.min(n, (e, t) => e.getBitCount() - t.getBitCount()).toBitArray(this.text);
			}
			updateStateListForChar(e, t) {
				let n = [];
				for (let r of e) this.updateStateForChar(r, t, n);
				return ep.simplifyStates(n);
			}
			updateStateForChar(e, t, n) {
				let r = this.text[t] & 255, i = df[e.getMode()][r] > 0, a = null;
				for (let o = 0; o <= 4; o++) {
					let s = df[o][r];
					if (s > 0) {
						if (a ??= e.endBinaryShift(t), !i || o === e.getMode() || o === 2) {
							let e = a.latchAndAppend(o, s);
							n.push(e);
						}
						if (!i && lf[e.getMode()][o] >= 0) {
							let e = a.shiftAndAppend(o, s);
							n.push(e);
						}
					}
				}
				if (e.getBinaryShiftByteCount() > 0 || df[e.getMode()][r] === 0) {
					let r = e.addBinaryShiftChar(t);
					n.push(r);
				}
			}
			static updateStateListForPair(e, t, n) {
				let r = [];
				for (let i of e) this.updateStateForPair(i, t, n, r);
				return this.simplifyStates(r);
			}
			static updateStateForPair(e, t, n, r) {
				let i = e.endBinaryShift(t);
				if (r.push(i.latchAndAppend(4, n)), e.getMode() !== 4 && r.push(i.shiftAndAppend(4, n)), n === 3 || n === 4) {
					let e = i.latchAndAppend(2, 16 - n).latchAndAppend(2, 1);
					r.push(e);
				}
				if (e.getBinaryShiftByteCount() > 0) {
					let n = e.addBinaryShiftChar(t).addBinaryShiftChar(t + 1);
					r.push(n);
				}
			}
			static simplifyStates(e) {
				let t = [];
				for (let n of e) {
					let e = !0;
					for (let r of t) {
						if (r.isBetterThanOrEqualTo(n)) {
							e = !1;
							break;
						}
						n.isBetterThanOrEqualTo(r) && (t = t.filter((e) => e !== r));
					}
					e && t.push(n);
				}
				return t;
			}
		}
		class $ {
			constructor() {}
			static encodeBytes(e) {
				return $.encode(e, $.DEFAULT_EC_PERCENT, $.DEFAULT_AZTEC_LAYERS);
			}
			static encode(e, t, n) {
				let r = new ep(e).encode(), i = m.truncDivision(r.getSize() * t, 100) + 11, a = r.getSize() + i, s, c, l, u, d;
				if (n !== $.DEFAULT_AZTEC_LAYERS) {
					if (s = n < 0, (c = Math.abs(n)) > (s ? $.MAX_NB_BITS_COMPACT : $.MAX_NB_BITS)) throw new o(x.format("Illegal value %s for layers", n));
					l = $.totalBitsInLayer(c, s), u = $.WORD_SIZE[c];
					let e = l - l % u;
					if ((d = $.stuffBits(r, u)).getSize() + i > e || s && d.getSize() > u * 64) throw new o("Data to large for user specified layer");
				} else {
					u = 0, d = null;
					for (let e = 0;; e++) {
						if (e > $.MAX_NB_BITS) throw new o("Data too large for an Aztec code");
						if (s = e <= 3, c = s ? e + 1 : e, l = $.totalBitsInLayer(c, s), a > l) continue;
						(d == null || u !== $.WORD_SIZE[c]) && (u = $.WORD_SIZE[c], d = $.stuffBits(r, u));
						let t = l - l % u;
						if (!(s && d.getSize() > u * 64) && d.getSize() + i <= t) break;
					}
				}
				let f = $.generateCheckWords(d, l, u), p = d.getSize() / u, h = $.generateModeMessage(s, c, p), g = (s ? 11 : 14) + c * 4, _ = new Int32Array(g), v;
				if (s) {
					v = g;
					for (let e = 0; e < _.length; e++) _[e] = e;
				} else {
					v = g + 1 + 2 * m.truncDivision(m.truncDivision(g, 2) - 1, 15);
					let e = m.truncDivision(g, 2), t = m.truncDivision(v, 2);
					for (let n = 0; n < e; n++) {
						let r = n + m.truncDivision(n, 15);
						_[e - n - 1] = t - r - 1, _[e + n] = t + r + 1;
					}
				}
				let y = new ne(v);
				for (let e = 0, t = 0; e < c; e++) {
					let n = (c - e) * 4 + (s ? 9 : 12);
					for (let r = 0; r < n; r++) {
						let i = r * 2;
						for (let a = 0; a < 2; a++) f.get(t + i + a) && y.set(_[e * 2 + a], _[e * 2 + r]), f.get(t + n * 2 + i + a) && y.set(_[e * 2 + r], _[g - 1 - e * 2 - a]), f.get(t + n * 4 + i + a) && y.set(_[g - 1 - e * 2 - a], _[g - 1 - e * 2 - r]), f.get(t + n * 6 + i + a) && y.set(_[g - 1 - e * 2 - r], _[e * 2 + a]);
					}
					t += n * 8;
				}
				if ($.drawModeMessage(y, s, v, h), s) $.drawBullsEye(y, m.truncDivision(v, 2), 5);
				else {
					$.drawBullsEye(y, m.truncDivision(v, 2), 7);
					for (let e = 0, t = 0; e < m.truncDivision(g, 2) - 1; e += 15, t += 16) for (let e = m.truncDivision(v, 2) & 1; e < v; e += 2) y.set(m.truncDivision(v, 2) - t, e), y.set(m.truncDivision(v, 2) + t, e), y.set(e, m.truncDivision(v, 2) - t), y.set(e, m.truncDivision(v, 2) + t);
				}
				let b = new dd();
				return b.setCompact(s), b.setSize(v), b.setLayers(c), b.setCodeWords(p), b.setMatrix(y), b;
			}
			static drawBullsEye(e, t, n) {
				for (let r = 0; r < n; r += 2) for (let n = t - r; n <= t + r; n++) e.set(n, t - r), e.set(n, t + r), e.set(t - r, n), e.set(t + r, n);
				e.set(t - n, t - n), e.set(t - n + 1, t - n), e.set(t - n, t - n + 1), e.set(t + n, t - n), e.set(t + n, t - n + 1), e.set(t + n, t + n - 1);
			}
			static generateModeMessage(e, t, n) {
				let r = new h();
				return e ? (r.appendBits(t - 1, 2), r.appendBits(n - 1, 6), r = $.generateCheckWords(r, 28, 4)) : (r.appendBits(t - 1, 5), r.appendBits(n - 1, 11), r = $.generateCheckWords(r, 40, 4)), r;
			}
			static drawModeMessage(e, t, n, r) {
				let i = m.truncDivision(n, 2);
				if (t) for (let t = 0; t < 7; t++) {
					let n = i - 3 + t;
					r.get(t) && e.set(n, i - 5), r.get(t + 7) && e.set(i + 5, n), r.get(20 - t) && e.set(n, i + 5), r.get(27 - t) && e.set(i - 5, n);
				}
				else for (let t = 0; t < 10; t++) {
					let n = i - 5 + t + m.truncDivision(t, 5);
					r.get(t) && e.set(n, i - 7), r.get(t + 10) && e.set(i + 7, n), r.get(29 - t) && e.set(n, i + 7), r.get(39 - t) && e.set(i - 7, n);
				}
			}
			static generateCheckWords(e, t, n) {
				let r = e.getSize() / n, i = new du($.getGF(n)), a = m.truncDivision(t, n), o = $.bitsToWords(e, n, a);
				i.encode(o, a - r);
				let s = t % n, c = new h();
				c.appendBits(0, s);
				for (let e of Array.from(o)) c.appendBits(e, n);
				return c;
			}
			static bitsToWords(e, t, n) {
				let r = new Int32Array(n), i, a;
				for (i = 0, a = e.getSize() / t; i < a; i++) {
					let n = 0;
					for (let r = 0; r < t; r++) n |= e.get(i * t + r) ? 1 << t - r - 1 : 0;
					r[i] = n;
				}
				return r;
			}
			static getGF(e) {
				switch (e) {
					case 4: return E.AZTEC_PARAM;
					case 6: return E.AZTEC_DATA_6;
					case 8: return E.AZTEC_DATA_8;
					case 10: return E.AZTEC_DATA_10;
					case 12: return E.AZTEC_DATA_12;
					default: throw new o("Unsupported word size " + e);
				}
			}
			static stuffBits(e, t) {
				let n = new h(), r = e.getSize(), i = (1 << t) - 2;
				for (let a = 0; a < r; a += t) {
					let o = 0;
					for (let n = 0; n < t; n++) (a + n >= r || e.get(a + n)) && (o |= 1 << t - 1 - n);
					(o & i) === i ? (n.appendBits(o & i, t), a--) : (o & i) === 0 ? (n.appendBits(o | 1, t), a--) : n.appendBits(o, t);
				}
				return n;
			}
			static totalBitsInLayer(e, t) {
				return ((t ? 88 : 112) + 16 * e) * e;
			}
		}
		$.DEFAULT_EC_PERCENT = 33, $.DEFAULT_AZTEC_LAYERS = 0, $.MAX_NB_BITS = 32, $.MAX_NB_BITS_COMPACT = 4, $.WORD_SIZE = Int32Array.from([
			4,
			6,
			6,
			8,
			8,
			8,
			8,
			8,
			8,
			10,
			10,
			10,
			10,
			10,
			10,
			10,
			10,
			10,
			10,
			10,
			10,
			10,
			10,
			12,
			12,
			12,
			12,
			12,
			12,
			12,
			12,
			12,
			12
		]);
		class tp {
			encode(e, t, n, r) {
				return this.encodeWithHints(e, t, n, r, null);
			}
			encodeWithHints(e, t, n, r, i) {
				let a = ud.ISO_8859_1, o = $.DEFAULT_EC_PERCENT, s = $.DEFAULT_AZTEC_LAYERS;
				return i != null && (i.has(uu.CHARACTER_SET) && (a = ld.forName(i.get(uu.CHARACTER_SET).toString())), i.has(uu.ERROR_CORRECTION) && (o = m.parseInt(i.get(uu.ERROR_CORRECTION).toString())), i.has(uu.AZTEC_LAYERS) && (s = m.parseInt(i.get(uu.AZTEC_LAYERS).toString()))), tp.encodeLayers(e, t, n, r, a, o, s);
			}
			static encodeLayers(e, t, n, r, i, a, s) {
				if (t !== T.AZTEC) throw new o("Can only encode AZTEC, but got " + t);
				let c = $.encode(x.getBytes(e, i), a, s);
				return tp.renderResult(c, n, r);
			}
			static renderResult(e, t, n) {
				let r = e.getMatrix();
				if (r == null) throw new st();
				let i = r.getWidth(), a = r.getHeight(), o = Math.max(t, i), s = Math.max(n, a), c = Math.min(o / i, s / a), l = (o - i * c) / 2, u = (s - a * c) / 2, d = new ne(o, s);
				for (let e = 0, t = u; e < a; e++, t += c) for (let n = 0, a = l; n < i; n++, a += c) r.get(n, e) && d.setRegion(a, t, c, c);
				return d;
			}
		}
		e.AbstractExpandedDecoder = si, e.ArgumentException = a, e.ArithmeticException = at, e.AztecCode = dd, e.AztecCodeReader = ln, e.AztecCodeWriter = tp, e.AztecDecoder = D, e.AztecDetector = cn, e.AztecDetectorResult = en, e.AztecEncoder = $, e.AztecHighLevelEncoder = ep, e.AztecPoint = sn, e.BarcodeFormat = T, e.Binarizer = l, e.BinaryBitmap = s, e.BitArray = h, e.BitMatrix = ne, e.BitSource = ro, e.BrowserAztecCodeReader = un, e.BrowserBarcodeReader = eo, e.BrowserCodeReader = le, e.BrowserDatamatrixCodeReader = lo, e.BrowserMultiFormatReader = ou, e.BrowserPDF417Reader = su, e.BrowserQRCodeReader = cu, e.BrowserQRCodeSvgWriter = id, e.CharacterSetECI = b, e.ChecksumException = c, e.Code128Reader = j, e.Code39Reader = M, e.DataMatrixDecodedBitStreamParser = ao, e.DataMatrixReader = co, e.DecodeHintType = _, e.DecoderResult = nt, e.DefaultGridSampler = an, e.DetectorResult = dt, e.EAN13Reader = rr, e.EncodeHintType = uu, e.Exception = i, e.FormatException = v, e.GenericGF = E, e.GenericGFPoly = it, e.GlobalHistogramBinarizer = re, e.GridSampler = nn, e.GridSamplerInstance = on, e.HTMLCanvasElementLuminanceSource = oe, e.HybridBinarizer = w, e.ITFReader = N, e.IllegalArgumentException = o, e.IllegalStateException = st, e.InvertedLuminanceSource = ae, e.LuminanceSource = ie, e.MathUtils = O, e.MultiFormatOneDReader = da, e.MultiFormatReader = au, e.MultiFormatWriter = od, e.NotFoundException = C, e.OneDReader = A, e.PDF417DecodedBitStreamParser = J, e.PDF417DecoderErrorCorrection = cc, e.PDF417Reader = ru, e.PDF417ResultMetadata = ol, e.PerspectiveTransform = rn, e.PlanarYUVLuminanceSource = sd, e.QRCodeByteMatrix = td, e.QRCodeDataMask = ns, e.QRCodeDecodedBitStreamParser = os, e.QRCodeDecoderErrorCorrectionLevel = B, e.QRCodeDecoderFormatInformation = es, e.QRCodeEncoder = Q, e.QRCodeEncoderQRCode = nd, e.QRCodeMaskUtil = ed, e.QRCodeMatrixUtil = Z, e.QRCodeMode = W, e.QRCodeReader = rc, e.QRCodeVersion = U, e.QRCodeWriter = ad, e.RGBLuminanceSource = cd, e.RSS14Reader = ua, e.RSSExpandedReader = I, e.ReaderException = iu, e.ReedSolomonDecoder = ct, e.ReedSolomonEncoder = du, e.ReedSolomonException = ot, e.Result = ue, e.ResultMetadataType = tt, e.ResultPoint = k, e.StringUtils = x, e.UnsupportedOperationException = ee, e.VideoInputDevice = se, e.WhiteRectangleDetector = tn, e.WriterException = X, e.ZXingArrays = p, e.ZXingCharset = ld, e.ZXingInteger = m, e.ZXingStandardCharsets = ud, e.ZXingStringBuilder = S, e.ZXingStringEncoding = te, e.ZXingSystem = u, e.createAbstractExpandedDecoder = oa, Object.defineProperty(e, "__esModule", { value: !0 });
	}));
})))()), S = function() {
	function e(e, t, n) {
		if (this.formatMap = /* @__PURE__ */ new Map([
			[s.QR_CODE, x.BarcodeFormat.QR_CODE],
			[s.AZTEC, x.BarcodeFormat.AZTEC],
			[s.CODABAR, x.BarcodeFormat.CODABAR],
			[s.CODE_39, x.BarcodeFormat.CODE_39],
			[s.CODE_93, x.BarcodeFormat.CODE_93],
			[s.CODE_128, x.BarcodeFormat.CODE_128],
			[s.DATA_MATRIX, x.BarcodeFormat.DATA_MATRIX],
			[s.MAXICODE, x.BarcodeFormat.MAXICODE],
			[s.ITF, x.BarcodeFormat.ITF],
			[s.EAN_13, x.BarcodeFormat.EAN_13],
			[s.EAN_8, x.BarcodeFormat.EAN_8],
			[s.PDF_417, x.BarcodeFormat.PDF_417],
			[s.RSS_14, x.BarcodeFormat.RSS_14],
			[s.RSS_EXPANDED, x.BarcodeFormat.RSS_EXPANDED],
			[s.UPC_A, x.BarcodeFormat.UPC_A],
			[s.UPC_E, x.BarcodeFormat.UPC_E],
			[s.UPC_EAN_EXTENSION, x.BarcodeFormat.UPC_EAN_EXTENSION]
		]), this.reverseFormatMap = this.createReverseFormatMap(), !x) throw "Use html5qrcode.min.js without edit, ZXing not found.";
		this.verbose = t, this.logger = n;
		var r = this.createZXingFormats(e), i = /* @__PURE__ */ new Map();
		i.set(x.DecodeHintType.POSSIBLE_FORMATS, r), i.set(x.DecodeHintType.TRY_HARDER, !1), this.hints = i;
	}
	return e.prototype.decodeAsync = function(e) {
		var t = this;
		return new Promise(function(n, r) {
			try {
				n(t.decode(e));
			} catch (e) {
				r(e);
			}
		});
	}, e.prototype.decode = function(e) {
		var t = new x.MultiFormatReader(this.verbose, this.hints), n = new x.HTMLCanvasElementLuminanceSource(e), r = new x.BinaryBitmap(new x.HybridBinarizer(n)), i = t.decode(r);
		return {
			text: i.text,
			format: p.create(this.toHtml5QrcodeSupportedFormats(i.format)),
			debugData: this.createDebugData()
		};
	}, e.prototype.createReverseFormatMap = function() {
		var e = /* @__PURE__ */ new Map();
		return this.formatMap.forEach(function(t, n, r) {
			e.set(t, n);
		}), e;
	}, e.prototype.toHtml5QrcodeSupportedFormats = function(e) {
		if (!this.reverseFormatMap.has(e)) throw `reverseFormatMap doesn't have ${e}`;
		return this.reverseFormatMap.get(e);
	}, e.prototype.createZXingFormats = function(e) {
		for (var t = [], n = 0, r = e; n < r.length; n++) {
			var i = r[n];
			this.formatMap.has(i) ? t.push(this.formatMap.get(i)) : this.logger.logError(`${i} is not supported byZXingHtml5QrcodeShim`);
		}
		return t;
	}, e.prototype.createDebugData = function() {
		return { decoderName: "zxing-js" };
	}, e;
}(), ne = function(e, t) {
	var n = {
		label: 0,
		sent: function() {
			if (a[0] & 1) throw a[1];
			return a[1];
		},
		trys: [],
		ops: []
	}, r, i, a, o = {
		next: s(0),
		throw: s(1),
		return: s(2)
	};
	return typeof Symbol == "function" && (o[Symbol.iterator] = function() {
		return this;
	}), o;
	function s(s) {
		return function(c) {
			return function(s) {
				if (r) throw TypeError("Generator is already executing.");
				for (; o && (o = 0, s[0] && (n = 0)), n;) try {
					if (r = 1, i && (a = s[0] & 2 ? i.return : s[0] ? i.throw || ((a = i.return) && a.call(i), 0) : i.next) && !(a = a.call(i, s[1])).done) return a;
					switch (i = 0, a && (s = [s[0] & 2, a.value]), s[0]) {
						case 0:
						case 1:
							a = s;
							break;
						case 4: return n.label++, {
							value: s[1],
							done: !1
						};
						case 5:
							n.label++, i = s[1], s = [0];
							continue;
						case 7:
							s = n.ops.pop(), n.trys.pop();
							continue;
						default:
							if (a = n.trys, !(a = a.length > 0 && a[a.length - 1]) && (s[0] === 6 || s[0] === 2)) {
								n = 0;
								continue;
							}
							if (s[0] === 3 && (!a || s[1] > a[0] && s[1] < a[3])) {
								n.label = s[1];
								break;
							}
							if (s[0] === 6 && n.label < a[1]) {
								n.label = a[1], a = s;
								break;
							}
							if (a && n.label < a[2]) {
								n.label = a[2], n.ops.push(s);
								break;
							}
							a[2] && n.ops.pop(), n.trys.pop();
							continue;
					}
					s = t.call(e, n);
				} catch (e) {
					s = [6, e], i = 0;
				} finally {
					r = a = 0;
				}
				if (s[0] & 5) throw s[1];
				return {
					value: s[0] ? s[1] : void 0,
					done: !0
				};
			}([s, c]);
		};
	}
}, C = function() {
	function e(t, n, r) {
		if (this.formatMap = /* @__PURE__ */ new Map([
			[s.QR_CODE, "qr_code"],
			[s.AZTEC, "aztec"],
			[s.CODABAR, "codabar"],
			[s.CODE_39, "code_39"],
			[s.CODE_93, "code_93"],
			[s.CODE_128, "code_128"],
			[s.DATA_MATRIX, "data_matrix"],
			[s.ITF, "itf"],
			[s.EAN_13, "ean_13"],
			[s.EAN_8, "ean_8"],
			[s.PDF_417, "pdf417"],
			[s.UPC_A, "upc_a"],
			[s.UPC_E, "upc_e"]
		]), this.reverseFormatMap = this.createReverseFormatMap(), !e.isSupported()) throw "Use html5qrcode.min.js without edit, Use BarcodeDetectorDelegate only if it isSupported();";
		this.verbose = n, this.logger = r;
		var i = this.createBarcodeDetectorFormats(t);
		if (this.detector = new BarcodeDetector(i), !this.detector) throw "BarcodeDetector detector not supported";
	}
	return e.isSupported = function() {
		return "BarcodeDetector" in window && new BarcodeDetector({ formats: ["qr_code"] }) !== void 0;
	}, e.prototype.decodeAsync = function(e) {
		return function(e, t, n, r) {
			return new (n ||= Promise)(function(t, i) {
				function a(e) {
					try {
						s(r.next(e));
					} catch (e) {
						i(e);
					}
				}
				function o(e) {
					try {
						s(r.throw(e));
					} catch (e) {
						i(e);
					}
				}
				function s(e) {
					e.done ? t(e.value) : function(e) {
						return e instanceof n ? e : new n(function(t) {
							t(e);
						});
					}(e.value).then(a, o);
				}
				s((r = r.apply(e, [])).next());
			});
		}(this, void 0, void 0, function() {
			var t, n;
			return ne(this, function(r) {
				switch (r.label) {
					case 0: return [4, this.detector.detect(e)];
					case 1:
						if (!(t = r.sent()) || t.length === 0) throw "No barcode or QR code detected.";
						return n = this.selectLargestBarcode(t), [2, {
							text: n.rawValue,
							format: p.create(this.toHtml5QrcodeSupportedFormats(n.format)),
							debugData: this.createDebugData()
						}];
				}
			});
		});
	}, e.prototype.selectLargestBarcode = function(e) {
		for (var t = null, n = 0, r = 0, i = e; r < i.length; r++) {
			var a = i[r], o = a.boundingBox.width * a.boundingBox.height;
			o > n && (n = o, t = a);
		}
		if (!t) throw "No largest barcode found";
		return t;
	}, e.prototype.createBarcodeDetectorFormats = function(e) {
		for (var t = [], n = 0, r = e; n < r.length; n++) {
			var i = r[n];
			this.formatMap.has(i) ? t.push(this.formatMap.get(i)) : this.logger.warn(`${i} is not supported byBarcodeDetectorDelegate`);
		}
		return { formats: t };
	}, e.prototype.toHtml5QrcodeSupportedFormats = function(e) {
		if (!this.reverseFormatMap.has(e)) throw `reverseFormatMap doesn't have ${e}`;
		return this.reverseFormatMap.get(e);
	}, e.prototype.createReverseFormatMap = function() {
		var e = /* @__PURE__ */ new Map();
		return this.formatMap.forEach(function(t, n, r) {
			e.set(t, n);
		}), e;
	}, e.prototype.createDebugData = function() {
		return { decoderName: "BarcodeDetector" };
	}, e;
}(), 
// node_modules/html5-qrcode/esm/code-decoder.js
re = function(e, t, n, r) {
	return new (n ||= Promise)(function(i, a) {
		function o(e) {
			try {
				c(r.next(e));
			} catch (e) {
				a(e);
			}
		}
		function s(e) {
			try {
				c(r.throw(e));
			} catch (e) {
				a(e);
			}
		}
		function c(e) {
			e.done ? i(e.value) : function(e) {
				return e instanceof n ? e : new n(function(t) {
					t(e);
				});
			}(e.value).then(o, s);
		}
		c((r = r.apply(e, t || [])).next());
	});
}, w = function(e, t) {
	var n = {
		label: 0,
		sent: function() {
			if (a[0] & 1) throw a[1];
			return a[1];
		},
		trys: [],
		ops: []
	}, r, i, a, o = {
		next: s(0),
		throw: s(1),
		return: s(2)
	};
	return typeof Symbol == "function" && (o[Symbol.iterator] = function() {
		return this;
	}), o;
	function s(s) {
		return function(c) {
			return function(s) {
				if (r) throw TypeError("Generator is already executing.");
				for (; o && (o = 0, s[0] && (n = 0)), n;) try {
					if (r = 1, i && (a = s[0] & 2 ? i.return : s[0] ? i.throw || ((a = i.return) && a.call(i), 0) : i.next) && !(a = a.call(i, s[1])).done) return a;
					switch (i = 0, a && (s = [s[0] & 2, a.value]), s[0]) {
						case 0:
						case 1:
							a = s;
							break;
						case 4: return n.label++, {
							value: s[1],
							done: !1
						};
						case 5:
							n.label++, i = s[1], s = [0];
							continue;
						case 7:
							s = n.ops.pop(), n.trys.pop();
							continue;
						default:
							if (a = n.trys, !(a = a.length > 0 && a[a.length - 1]) && (s[0] === 6 || s[0] === 2)) {
								n = 0;
								continue;
							}
							if (s[0] === 3 && (!a || s[1] > a[0] && s[1] < a[3])) {
								n.label = s[1];
								break;
							}
							if (s[0] === 6 && n.label < a[1]) {
								n.label = a[1], a = s;
								break;
							}
							if (a && n.label < a[2]) {
								n.label = a[2], n.ops.push(s);
								break;
							}
							a[2] && n.ops.pop(), n.trys.pop();
							continue;
					}
					s = t.call(e, n);
				} catch (e) {
					s = [6, e], i = 0;
				} finally {
					r = a = 0;
				}
				if (s[0] & 5) throw s[1];
				return {
					value: s[0] ? s[1] : void 0,
					done: !0
				};
			}([s, c]);
		};
	}
}, ie = function() {
	function e(e, t, n, r) {
		this.EXECUTIONS_TO_REPORT_PERFORMANCE = 100, this.executions = 0, this.executionResults = [], this.wasPrimaryDecoderUsedInLastDecode = !1, this.verbose = n, t && C.isSupported() ? (this.primaryDecoder = new C(e, n, r), this.secondaryDecoder = new S(e, n, r)) : this.primaryDecoder = new S(e, n, r);
	}
	return e.prototype.decodeAsync = function(e) {
		return re(this, void 0, void 0, function() {
			var t;
			return w(this, function(n) {
				switch (n.label) {
					case 0: t = performance.now(), n.label = 1;
					case 1: return n.trys.push([
						1,
						,
						3,
						4
					]), [4, this.getDecoder().decodeAsync(e)];
					case 2: return [2, n.sent()];
					case 3: return this.possiblyLogPerformance(t), [7];
					case 4: return [2];
				}
			});
		});
	}, e.prototype.decodeRobustlyAsync = function(e) {
		return re(this, void 0, void 0, function() {
			var t, n;
			return w(this, function(r) {
				switch (r.label) {
					case 0: t = performance.now(), r.label = 1;
					case 1: return r.trys.push([
						1,
						3,
						4,
						5
					]), [4, this.primaryDecoder.decodeAsync(e)];
					case 2: return [2, r.sent()];
					case 3:
						if (n = r.sent(), this.secondaryDecoder) return [2, this.secondaryDecoder.decodeAsync(e)];
						throw n;
					case 4: return this.possiblyLogPerformance(t), [7];
					case 5: return [2];
				}
			});
		});
	}, e.prototype.getDecoder = function() {
		return this.secondaryDecoder ? this.wasPrimaryDecoderUsedInLastDecode === !1 ? (this.wasPrimaryDecoderUsedInLastDecode = !0, this.primaryDecoder) : (this.wasPrimaryDecoderUsedInLastDecode = !1, this.secondaryDecoder) : this.primaryDecoder;
	}, e.prototype.possiblyLogPerformance = function(e) {
		if (this.verbose) {
			var t = performance.now() - e;
			this.executionResults.push(t), this.executions++, this.possiblyFlushPerformanceReport();
		}
	}, e.prototype.possiblyFlushPerformanceReport = function() {
		if (!(this.executions < this.EXECUTIONS_TO_REPORT_PERFORMANCE)) {
			for (var e = 0, t = 0, n = this.executionResults; t < n.length; t++) {
				var r = n[t];
				e += r;
			}
			var i = e / this.executionResults.length;
			console.log(`${i} ms for ${this.executionResults.length} last runs.`), this.executions = 0, this.executionResults = [];
		}
	}, e;
}(), 
// node_modules/html5-qrcode/esm/camera/core-impl.js
ae = (function() {
	var e = function(t, n) {
		return e = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(e, t) {
			e.__proto__ = t;
		} || function(e, t) {
			for (var n in t) Object.prototype.hasOwnProperty.call(t, n) && (e[n] = t[n]);
		}, e(t, n);
	};
	return function(t, n) {
		if (typeof n != "function" && n !== null) throw TypeError("Class extends value " + String(n) + " is not a constructor or null");
		function r() {
			this.constructor = t;
		}
		e(t, n), t.prototype = n === null ? Object.create(n) : (r.prototype = n.prototype, new r());
	};
})(), oe = function(e, t, n, r) {
	return new (n ||= Promise)(function(i, a) {
		function o(e) {
			try {
				c(r.next(e));
			} catch (e) {
				a(e);
			}
		}
		function s(e) {
			try {
				c(r.throw(e));
			} catch (e) {
				a(e);
			}
		}
		function c(e) {
			e.done ? i(e.value) : function(e) {
				return e instanceof n ? e : new n(function(t) {
					t(e);
				});
			}(e.value).then(o, s);
		}
		c((r = r.apply(e, t || [])).next());
	});
}, se = function(e, t) {
	var n = {
		label: 0,
		sent: function() {
			if (a[0] & 1) throw a[1];
			return a[1];
		},
		trys: [],
		ops: []
	}, r, i, a, o = {
		next: s(0),
		throw: s(1),
		return: s(2)
	};
	return typeof Symbol == "function" && (o[Symbol.iterator] = function() {
		return this;
	}), o;
	function s(s) {
		return function(c) {
			return function(s) {
				if (r) throw TypeError("Generator is already executing.");
				for (; o && (o = 0, s[0] && (n = 0)), n;) try {
					if (r = 1, i && (a = s[0] & 2 ? i.return : s[0] ? i.throw || ((a = i.return) && a.call(i), 0) : i.next) && !(a = a.call(i, s[1])).done) return a;
					switch (i = 0, a && (s = [s[0] & 2, a.value]), s[0]) {
						case 0:
						case 1:
							a = s;
							break;
						case 4: return n.label++, {
							value: s[1],
							done: !1
						};
						case 5:
							n.label++, i = s[1], s = [0];
							continue;
						case 7:
							s = n.ops.pop(), n.trys.pop();
							continue;
						default:
							if (a = n.trys, !(a = a.length > 0 && a[a.length - 1]) && (s[0] === 6 || s[0] === 2)) {
								n = 0;
								continue;
							}
							if (s[0] === 3 && (!a || s[1] > a[0] && s[1] < a[3])) {
								n.label = s[1];
								break;
							}
							if (s[0] === 6 && n.label < a[1]) {
								n.label = a[1], a = s;
								break;
							}
							if (a && n.label < a[2]) {
								n.label = a[2], n.ops.push(s);
								break;
							}
							a[2] && n.ops.pop(), n.trys.pop();
							continue;
					}
					s = t.call(e, n);
				} catch (e) {
					s = [6, e], i = 0;
				} finally {
					r = a = 0;
				}
				if (s[0] & 5) throw s[1];
				return {
					value: s[0] ? s[1] : void 0,
					done: !0
				};
			}([s, c]);
		};
	}
}, e = function() {
	function e(e, t) {
		this.name = e, this.track = t;
	}
	return e.prototype.isSupported = function() {
		return this.track.getCapabilities ? this.name in this.track.getCapabilities() : !1;
	}, e.prototype.apply = function(e) {
		var t = {};
		t[this.name] = e;
		var n = { advanced: [t] };
		return this.track.applyConstraints(n);
	}, e.prototype.value = function() {
		var e = this.track.getSettings();
		return this.name in e ? e[this.name] : null;
	}, e;
}(), le = function(e) {
	ae(t, e);
	function t(t) {
		return e.call(this, "zoom", t) || this;
	}
	return t;
}(function(e) {
	function t(t, n) {
		return e.call(this, t, n) || this;
	}
	return ae(t, e), t.prototype.min = function() {
		return this.getCapabilities().min;
	}, t.prototype.max = function() {
		return this.getCapabilities().max;
	}, t.prototype.step = function() {
		return this.getCapabilities().step;
	}, t.prototype.apply = function(e) {
		var t = {};
		t[this.name] = e;
		var n = { advanced: [t] };
		return this.track.applyConstraints(n);
	}, t.prototype.getCapabilities = function() {
		this.failIfNotSupported();
		var e = this.track.getCapabilities()[this.name];
		return {
			min: e.min,
			max: e.max,
			step: e.step
		};
	}, t.prototype.failIfNotSupported = function() {
		if (!this.isSupported()) throw Error(`${this.name} capability not supported`);
	}, t;
}(e)), ue = function(e) {
	ae(t, e);
	function t(t) {
		return e.call(this, "torch", t) || this;
	}
	return t;
}(e), de = function() {
	function e(e) {
		this.track = e;
	}
	return e.prototype.zoomFeature = function() {
		return new le(this.track);
	}, e.prototype.torchFeature = function() {
		return new ue(this.track);
	}, e;
}(), T = function() {
	function e(e, t, n) {
		this.isClosed = !1, this.parentElement = e, this.mediaStream = t, this.callbacks = n, this.surface = this.createVideoElement(this.parentElement.clientWidth), e.append(this.surface);
	}
	return e.prototype.createVideoElement = function(e) {
		var t = document.createElement("video");
		return t.style.width = `${e}px`, t.style.display = "block", t.muted = !0, t.setAttribute("muted", "true"), t.playsInline = !0, t;
	}, e.prototype.setupSurface = function() {
		var e = this;
		this.surface.onabort = function() {
			throw "RenderedCameraImpl video surface onabort() called";
		}, this.surface.onerror = function() {
			throw "RenderedCameraImpl video surface onerror() called";
		};
		var t = function() {
			var n = e.surface.clientWidth, r = e.surface.clientHeight;
			e.callbacks.onRenderSurfaceReady(n, r), e.surface.removeEventListener("playing", t);
		};
		this.surface.addEventListener("playing", t), this.surface.srcObject = this.mediaStream, this.surface.play();
	}, e.create = function(t, n, r, i) {
		return oe(this, void 0, void 0, function() {
			var a, o;
			return se(this, function(s) {
				switch (s.label) {
					case 0: return a = new e(t, n, i), r.aspectRatio ? (o = { aspectRatio: r.aspectRatio }, [4, a.getFirstTrackOrFail().applyConstraints(o)]) : [3, 2];
					case 1: s.sent(), s.label = 2;
					case 2: return a.setupSurface(), [2, a];
				}
			});
		});
	}, e.prototype.failIfClosed = function() {
		if (this.isClosed) throw "The RenderedCamera has already been closed.";
	}, e.prototype.getFirstTrackOrFail = function() {
		if (this.failIfClosed(), this.mediaStream.getVideoTracks().length === 0) throw "No video tracks found";
		return this.mediaStream.getVideoTracks()[0];
	}, e.prototype.pause = function() {
		this.failIfClosed(), this.surface.pause();
	}, e.prototype.resume = function(e) {
		this.failIfClosed();
		var t = this, n = function() {
			setTimeout(e, 200), t.surface.removeEventListener("playing", n);
		};
		this.surface.addEventListener("playing", n), this.surface.play();
	}, e.prototype.isPaused = function() {
		return this.failIfClosed(), this.surface.paused;
	}, e.prototype.getSurface = function() {
		return this.failIfClosed(), this.surface;
	}, e.prototype.getRunningTrackCapabilities = function() {
		return this.getFirstTrackOrFail().getCapabilities();
	}, e.prototype.getRunningTrackSettings = function() {
		return this.getFirstTrackOrFail().getSettings();
	}, e.prototype.applyVideoConstraints = function(e) {
		return oe(this, void 0, void 0, function() {
			return se(this, function(t) {
				if ("aspectRatio" in e) throw "Changing 'aspectRatio' in run-time is not yet supported.";
				return [2, this.getFirstTrackOrFail().applyConstraints(e)];
			});
		});
	}, e.prototype.close = function() {
		if (this.isClosed) return Promise.resolve();
		var e = this;
		return new Promise(function(t, n) {
			var r = e.mediaStream.getVideoTracks().length, i = 0;
			e.mediaStream.getVideoTracks().forEach(function(n) {
				e.mediaStream.removeTrack(n), n.stop(), ++i >= r && (e.isClosed = !0, e.parentElement && e.surface && e.surface.parentNode === e.parentElement && e.parentElement.removeChild(e.surface), t());
			});
		});
	}, e.prototype.getCapabilities = function() {
		return new de(this.getFirstTrackOrFail());
	}, e;
}(), et = function() {
	function e(e) {
		this.mediaStream = e;
	}
	return e.prototype.render = function(e, t, n) {
		return oe(this, void 0, void 0, function() {
			return se(this, function(r) {
				return [2, T.create(e, this.mediaStream, t, n)];
			});
		});
	}, e.create = function(t) {
		return oe(this, void 0, void 0, function() {
			var n, r;
			return se(this, function(i) {
				switch (i.label) {
					case 0:
						if (!navigator.mediaDevices) throw "navigator.mediaDevices not supported";
						return n = {
							audio: !1,
							video: t
						}, [4, navigator.mediaDevices.getUserMedia(n)];
					case 1: return r = i.sent(), [2, new e(r)];
				}
			});
		});
	}, e;
}(), 
// node_modules/html5-qrcode/esm/camera/factories.js
tt = function(e, t, n, r) {
	return new (n ||= Promise)(function(i, a) {
		function o(e) {
			try {
				c(r.next(e));
			} catch (e) {
				a(e);
			}
		}
		function s(e) {
			try {
				c(r.throw(e));
			} catch (e) {
				a(e);
			}
		}
		function c(e) {
			e.done ? i(e.value) : function(e) {
				return e instanceof n ? e : new n(function(t) {
					t(e);
				});
			}(e.value).then(o, s);
		}
		c((r = r.apply(e, t || [])).next());
	});
}, nt = function(e, t) {
	var n = {
		label: 0,
		sent: function() {
			if (a[0] & 1) throw a[1];
			return a[1];
		},
		trys: [],
		ops: []
	}, r, i, a, o = {
		next: s(0),
		throw: s(1),
		return: s(2)
	};
	return typeof Symbol == "function" && (o[Symbol.iterator] = function() {
		return this;
	}), o;
	function s(s) {
		return function(c) {
			return function(s) {
				if (r) throw TypeError("Generator is already executing.");
				for (; o && (o = 0, s[0] && (n = 0)), n;) try {
					if (r = 1, i && (a = s[0] & 2 ? i.return : s[0] ? i.throw || ((a = i.return) && a.call(i), 0) : i.next) && !(a = a.call(i, s[1])).done) return a;
					switch (i = 0, a && (s = [s[0] & 2, a.value]), s[0]) {
						case 0:
						case 1:
							a = s;
							break;
						case 4: return n.label++, {
							value: s[1],
							done: !1
						};
						case 5:
							n.label++, i = s[1], s = [0];
							continue;
						case 7:
							s = n.ops.pop(), n.trys.pop();
							continue;
						default:
							if (a = n.trys, !(a = a.length > 0 && a[a.length - 1]) && (s[0] === 6 || s[0] === 2)) {
								n = 0;
								continue;
							}
							if (s[0] === 3 && (!a || s[1] > a[0] && s[1] < a[3])) {
								n.label = s[1];
								break;
							}
							if (s[0] === 6 && n.label < a[1]) {
								n.label = a[1], a = s;
								break;
							}
							if (a && n.label < a[2]) {
								n.label = a[2], n.ops.push(s);
								break;
							}
							a[2] && n.ops.pop(), n.trys.pop();
							continue;
					}
					s = t.call(e, n);
				} catch (e) {
					s = [6, e], i = 0;
				} finally {
					r = a = 0;
				}
				if (s[0] & 5) throw s[1];
				return {
					value: s[0] ? s[1] : void 0,
					done: !0
				};
			}([s, c]);
		};
	}
}, rt = function() {
	function e() {}
	return e.failIfNotSupported = function() {
		return tt(this, void 0, void 0, function() {
			return nt(this, function(t) {
				if (!navigator.mediaDevices) throw "navigator.mediaDevices not supported";
				return [2, new e()];
			});
		});
	}, e.prototype.create = function(e) {
		return tt(this, void 0, void 0, function() {
			return nt(this, function(t) {
				return [2, et.create(e)];
			});
		});
	}, e;
}(), it = function(e, t) {
	var n = {
		label: 0,
		sent: function() {
			if (a[0] & 1) throw a[1];
			return a[1];
		},
		trys: [],
		ops: []
	}, r, i, a, o = {
		next: s(0),
		throw: s(1),
		return: s(2)
	};
	return typeof Symbol == "function" && (o[Symbol.iterator] = function() {
		return this;
	}), o;
	function s(s) {
		return function(c) {
			return function(s) {
				if (r) throw TypeError("Generator is already executing.");
				for (; o && (o = 0, s[0] && (n = 0)), n;) try {
					if (r = 1, i && (a = s[0] & 2 ? i.return : s[0] ? i.throw || ((a = i.return) && a.call(i), 0) : i.next) && !(a = a.call(i, s[1])).done) return a;
					switch (i = 0, a && (s = [s[0] & 2, a.value]), s[0]) {
						case 0:
						case 1:
							a = s;
							break;
						case 4: return n.label++, {
							value: s[1],
							done: !1
						};
						case 5:
							n.label++, i = s[1], s = [0];
							continue;
						case 7:
							s = n.ops.pop(), n.trys.pop();
							continue;
						default:
							if (a = n.trys, !(a = a.length > 0 && a[a.length - 1]) && (s[0] === 6 || s[0] === 2)) {
								n = 0;
								continue;
							}
							if (s[0] === 3 && (!a || s[1] > a[0] && s[1] < a[3])) {
								n.label = s[1];
								break;
							}
							if (s[0] === 6 && n.label < a[1]) {
								n.label = a[1], a = s;
								break;
							}
							if (a && n.label < a[2]) {
								n.label = a[2], n.ops.push(s);
								break;
							}
							a[2] && n.ops.pop(), n.trys.pop();
							continue;
					}
					s = t.call(e, n);
				} catch (e) {
					s = [6, e], i = 0;
				} finally {
					r = a = 0;
				}
				if (s[0] & 5) throw s[1];
				return {
					value: s[0] ? s[1] : void 0,
					done: !0
				};
			}([s, c]);
		};
	}
}, at = function() {
	function e() {}
	return e.retrieve = function() {
		return navigator.mediaDevices ? e.getCamerasFromMediaDevices() : MediaStreamTrack && MediaStreamTrack.getSources ? e.getCamerasFromMediaStreamTrack() : e.rejectWithError();
	}, e.rejectWithError = function() {
		var t = y.unableToQuerySupportedDevices();
		return e.isHttpsOrLocalhost() || (t = y.insecureContextCameraQueryError()), Promise.reject(t);
	}, e.isHttpsOrLocalhost = function() {
		if (location.protocol === "https:") return !0;
		var e = location.host.split(":")[0];
		return e === "127.0.0.1" || e === "localhost";
	}, e.getCamerasFromMediaDevices = function() {
		return function(e, t, n, r) {
			return new (n ||= Promise)(function(t, i) {
				function a(e) {
					try {
						s(r.next(e));
					} catch (e) {
						i(e);
					}
				}
				function o(e) {
					try {
						s(r.throw(e));
					} catch (e) {
						i(e);
					}
				}
				function s(e) {
					e.done ? t(e.value) : function(e) {
						return e instanceof n ? e : new n(function(t) {
							t(e);
						});
					}(e.value).then(a, o);
				}
				s((r = r.apply(e, [])).next());
			});
		}(this, void 0, void 0, function() {
			var e, t, n, r, i, a, o;
			return it(this, function(s) {
				switch (s.label) {
					case 0: return e = function(e) {
						for (var t = e.getVideoTracks(), n = 0, r = t; n < r.length; n++) {
							var i = r[n];
							i.enabled = !1, i.stop(), e.removeTrack(i);
						}
					}, [4, navigator.mediaDevices.getUserMedia({
						audio: !1,
						video: !0
					})];
					case 1: return t = s.sent(), [4, navigator.mediaDevices.enumerateDevices()];
					case 2:
						for (n = s.sent(), r = [], i = 0, a = n; i < a.length; i++) (o = a[i]).kind === "videoinput" && r.push({
							id: o.deviceId,
							label: o.label
						});
						return e(t), [2, r];
				}
			});
		});
	}, e.getCamerasFromMediaStreamTrack = function() {
		return new Promise(function(e, t) {
			MediaStreamTrack.getSources(function(t) {
				for (var n = [], r = 0, i = t; r < i.length; r++) {
					var a = i[r];
					a.kind === "video" && n.push({
						id: a.id,
						label: a.label
					});
				}
				e(n);
			});
		});
	}, e;
}(), 
// node_modules/html5-qrcode/esm/state-manager.js
E;
{
	let e = E ||= {};
	e[e.UNKNOWN = 0] = "UNKNOWN", e[e.NOT_STARTED = 1] = "NOT_STARTED", e[e.SCANNING = 2] = "SCANNING", e[e.PAUSED = 3] = "PAUSED";
}
var ot = function() {
	function e() {
		this.state = E.NOT_STARTED, this.onGoingTransactionNewState = E.UNKNOWN;
	}
	return e.prototype.directTransition = function(e) {
		this.failIfTransitionOngoing(), this.validateTransition(e), this.state = e;
	}, e.prototype.startTransition = function(e) {
		return this.failIfTransitionOngoing(), this.validateTransition(e), this.onGoingTransactionNewState = e, this;
	}, e.prototype.execute = function() {
		if (this.onGoingTransactionNewState === E.UNKNOWN) throw "Transaction is already cancelled, cannot execute().";
		var e = this.onGoingTransactionNewState;
		this.onGoingTransactionNewState = E.UNKNOWN, this.directTransition(e);
	}, e.prototype.cancel = function() {
		if (this.onGoingTransactionNewState === E.UNKNOWN) throw "Transaction is already cancelled, cannot cancel().";
		this.onGoingTransactionNewState = E.UNKNOWN;
	}, e.prototype.getState = function() {
		return this.state;
	}, e.prototype.failIfTransitionOngoing = function() {
		if (this.onGoingTransactionNewState !== E.UNKNOWN) throw "Cannot transition to a new state, already under transition";
	}, e.prototype.validateTransition = function(e) {
		switch (this.state) {
			case E.UNKNOWN: throw "Transition from unknown is not allowed";
			case E.NOT_STARTED: this.failIfNewStateIs(e, [E.PAUSED]);
			case E.SCANNING:
			case E.PAUSED:
		}
	}, e.prototype.failIfNewStateIs = function(e, t) {
		for (var n = 0, r = t; n < r.length; n++) if (e === r[n]) throw `Cannot transition from ${this.state} to ${e}`;
	}, e;
}(), st = function() {
	function e(e) {
		this.stateManager = e;
	}
	return e.prototype.startTransition = function(e) {
		return this.stateManager.startTransition(e);
	}, e.prototype.directTransition = function(e) {
		this.stateManager.directTransition(e);
	}, e.prototype.getState = function() {
		return this.stateManager.getState();
	}, e.prototype.canScanFile = function() {
		return this.stateManager.getState() === E.NOT_STARTED;
	}, e.prototype.isScanning = function() {
		return this.stateManager.getState() !== E.NOT_STARTED;
	}, e.prototype.isStrictlyScanning = function() {
		return this.stateManager.getState() === E.SCANNING;
	}, e.prototype.isPaused = function() {
		return this.stateManager.getState() === E.PAUSED;
	}, e;
}(), ct = function() {
	function e() {}
	return e.create = function() {
		return new st(new ot());
	}, e;
}(), 
// node_modules/html5-qrcode/esm/html5-qrcode.js
lt = (function() {
	var e = function(t, n) {
		return e = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(e, t) {
			e.__proto__ = t;
		} || function(e, t) {
			for (var n in t) Object.prototype.hasOwnProperty.call(t, n) && (e[n] = t[n]);
		}, e(t, n);
	};
	return function(t, n) {
		if (typeof n != "function" && n !== null) throw TypeError("Class extends value " + String(n) + " is not a constructor or null");
		function r() {
			this.constructor = t;
		}
		e(t, n), t.prototype = n === null ? Object.create(n) : (r.prototype = n.prototype, new r());
	};
})(), D = function(e) {
	function t() {
		return e !== null && e.apply(this, arguments) || this;
	}
	return lt(t, e), t.DEFAULT_WIDTH = 300, t.DEFAULT_WIDTH_OFFSET = 2, t.FILE_SCAN_MIN_HEIGHT = 300, t.FILE_SCAN_HIDDEN_CANVAS_PADDING = 100, t.MIN_QR_BOX_SIZE = 50, t.SHADED_LEFT = 1, t.SHADED_RIGHT = 2, t.SHADED_TOP = 3, t.SHADED_BOTTOM = 4, t.SHADED_REGION_ELEMENT_ID = "qr-shaded-region", t.VERBOSE = !1, t.BORDER_SHADER_DEFAULT_COLOR = "#ffffff", t.BORDER_SHADER_MATCH_COLOR = "rgb(90, 193, 56)", t;
}(f), O = function() {
	function e(e, t) {
		this.logger = t, this.fps = D.SCAN_DEFAULT_FPS, e ? (e.fps && (this.fps = e.fps), this.disableFlip = e.disableFlip === !0, this.qrbox = e.qrbox, this.aspectRatio = e.aspectRatio, this.videoConstraints = e.videoConstraints) : this.disableFlip = D.DEFAULT_DISABLE_FLIP;
	}
	return e.prototype.isMediaStreamConstraintsValid = function() {
		return this.videoConstraints ? te.isMediaStreamConstraintsValid(this.videoConstraints, this.logger) : (this.logger.logError("Empty videoConstraints", !0), !1);
	}, e.prototype.isShadedBoxEnabled = function() {
		return !v(this.qrbox);
	}, e.create = function(t, n) {
		return new e(t, n);
	}, e;
}(), ut = function() {
	function e(e, t) {
		if (this.element = null, this.canvasElement = null, this.scannerPausedUiElement = null, this.hasBorderShaders = null, this.borderShaders = null, this.qrMatch = null, this.renderedCamera = null, this.qrRegion = null, this.context = null, this.lastScanImageFile = null, this.isScanning = !1, !document.getElementById(e)) throw `HTML Element with id=${e} not found`;
		this.elementId = e, this.verbose = !1;
		var n;
		typeof t == "boolean" ? this.verbose = t === !0 : t && (n = t, this.verbose = n.verbose === !0, n.experimentalFeatures), this.logger = new _(this.verbose), this.qrcode = new ie(this.getSupportedFormats(t), this.getUseBarCodeDetectorIfSupported(n), this.verbose, this.logger), this.foreverScanTimeout, this.shouldScan = !0, this.stateManagerProxy = ct.create();
	}
	return e.prototype.start = function(e, t, n, r) {
		var i = this;
		if (!e) throw "cameraIdOrConfig is required";
		if (!n || typeof n != "function") throw "qrCodeSuccessCallback is required and should be a function.";
		var a = r || (this.verbose ? this.logger.log : function() {}), o = O.create(t, this.logger);
		this.clearElement();
		var s = !1;
		o.videoConstraints && (o.isMediaStreamConstraintsValid() ? s = !0 : this.logger.logError("'videoConstraints' is not valid 'MediaStreamConstraints, it will be ignored.'", !0));
		var c = s, l = document.getElementById(this.elementId);
		l.clientWidth ? l.clientWidth : D.DEFAULT_WIDTH, l.style.position = "relative", this.shouldScan = !0, this.element = l;
		var u = this, d = this.stateManagerProxy.startTransition(E.SCANNING);
		return new Promise(function(t, r) {
			var s = c ? o.videoConstraints : u.createVideoConstraints(e);
			if (!s) d.cancel(), r("videoConstraints should be defined");
			else {
				var l = {};
				(!c || o.aspectRatio) && (l.aspectRatio = o.aspectRatio);
				var f = { onRenderSurfaceReady: function(e, t) {
					u.setupUi(e, t, o), u.isScanning = !0, u.foreverScan(o, n, a);
				} };
				rt.failIfNotSupported().then(function(e) {
					e.create(s).then(function(e) {
						return e.render(i.element, l, f).then(function(e) {
							u.renderedCamera = e, d.execute(), t(null);
						}).catch(function(e) {
							d.cancel(), r(e);
						});
					}).catch(function(e) {
						d.cancel(), r(y.errorGettingUserMedia(e));
					});
				}).catch(function(e) {
					d.cancel(), r(y.cameraStreamingNotSupported());
				});
			}
		});
	}, e.prototype.pause = function(e) {
		if (!this.stateManagerProxy.isStrictlyScanning()) throw "Cannot pause, scanner is not scanning.";
		this.stateManagerProxy.directTransition(E.PAUSED), this.showPausedState(), (v(e) || e !== !0) && (e = !1), e && this.renderedCamera && this.renderedCamera.pause();
	}, e.prototype.resume = function() {
		if (!this.stateManagerProxy.isPaused()) throw "Cannot result, scanner is not paused.";
		if (!this.renderedCamera) throw "renderedCamera doesn't exist while trying resume()";
		var e = this, t = function() {
			e.stateManagerProxy.directTransition(E.SCANNING), e.hidePausedState();
		};
		this.renderedCamera.isPaused() ? this.renderedCamera.resume(function() {
			t();
		}) : t();
	}, e.prototype.getState = function() {
		return this.stateManagerProxy.getState();
	}, e.prototype.stop = function() {
		var e = this;
		if (!this.stateManagerProxy.isScanning()) throw "Cannot stop, scanner is not running or paused.";
		var t = this.stateManagerProxy.startTransition(E.NOT_STARTED);
		this.shouldScan = !1, this.foreverScanTimeout && clearTimeout(this.foreverScanTimeout);
		var n = function() {
			if (e.element) {
				var t = document.getElementById(D.SHADED_REGION_ELEMENT_ID);
				t && e.element && t.parentNode === e.element && e.element.removeChild(t);
			}
		}, r = this;
		return this.renderedCamera.close().then(function() {
			return r.renderedCamera = null, r.element && r.canvasElement && r.canvasElement.parentNode === r.element && r.element.removeChild(r.canvasElement), r.canvasElement = null, n(), r.qrRegion &&= null, r.context &&= null, t.execute(), r.hidePausedState(), r.isScanning = !1, Promise.resolve();
		});
	}, e.prototype.scanFile = function(e, t) {
		return this.scanFileV2(e, t).then(function(e) {
			return e.decodedText;
		});
	}, e.prototype.scanFileV2 = function(e, t) {
		var n = this;
		if (!e || !(e instanceof File)) throw "imageFile argument is mandatory and should be instance of File. Use 'event.target.files[0]'.";
		if (v(t) && (t = !0), !this.stateManagerProxy.canScanFile()) throw "Cannot start file scan - ongoing camera scan";
		return new Promise(function(r, i) {
			n.possiblyCloseLastScanImageFile(), n.clearElement(), n.lastScanImageFile = URL.createObjectURL(e);
			var a = new Image();
			a.onload = function() {
				var e = a.width, o = a.height, s = document.getElementById(n.elementId), c = s.clientWidth ? s.clientWidth : D.DEFAULT_WIDTH, l = Math.max(s.clientHeight ? s.clientHeight : o, D.FILE_SCAN_MIN_HEIGHT), u = n.computeCanvasDrawConfig(e, o, c, l);
				if (t) {
					var d = n.createCanvasElement(c, l, "qr-canvas-visible");
					d.style.display = "inline-block", s.appendChild(d);
					var f = d.getContext("2d");
					if (!f) throw "Unable to get 2d context from canvas";
					f.canvas.width = c, f.canvas.height = l, f.drawImage(a, 0, 0, e, o, u.x, u.y, u.width, u.height);
				}
				var p = D.FILE_SCAN_HIDDEN_CANVAS_PADDING, h = Math.max(a.width, u.width), g = Math.max(a.height, u.height), _ = h + 2 * p, v = g + 2 * p, y = n.createCanvasElement(_, v);
				s.appendChild(y);
				var b = y.getContext("2d");
				if (!b) throw "Unable to get 2d context from canvas";
				b.canvas.width = _, b.canvas.height = v, b.drawImage(a, 0, 0, e, o, p, p, h, g);
				try {
					n.qrcode.decodeRobustlyAsync(y).then(function(e) {
						r(m.createFromQrcodeResult(e));
					}).catch(i);
				} catch (e) {
					i(`QR code parse error, error = ${e}`);
				}
			}, a.onerror = function() {
				i("Error loading image file. The file may be corrupted or in an unsupported format.");
			}, a.onabort = function() {
				return i("Image loading was aborted.");
			}, a.onstalled = function() {
				return i("Image loading stalled.");
			}, a.onsuspend = function() {
				return i("Image loading was suspended.");
			}, a.src = URL.createObjectURL(e);
		});
	}, e.prototype.clear = function() {
		this.clearElement();
	}, e.getCameras = function() {
		return at.retrieve();
	}, e.prototype.getRunningTrackCapabilities = function() {
		return this.getRenderedCameraOrFail().getRunningTrackCapabilities();
	}, e.prototype.getRunningTrackSettings = function() {
		return this.getRenderedCameraOrFail().getRunningTrackSettings();
	}, e.prototype.getRunningTrackCameraCapabilities = function() {
		return this.getRenderedCameraOrFail().getCapabilities();
	}, e.prototype.applyVideoConstraints = function(e) {
		if (!e) throw "videoConstaints is required argument.";
		if (!te.isMediaStreamConstraintsValid(e, this.logger)) throw "invalid videoConstaints passed, check logs for more details";
		return this.getRenderedCameraOrFail().applyVideoConstraints(e);
	}, e.prototype.getRenderedCameraOrFail = function() {
		if (this.renderedCamera == null) throw "Scanning is not in running state, call this API only when QR code scanning using camera is in running state.";
		return this.renderedCamera;
	}, e.prototype.getSupportedFormats = function(e) {
		var t = [
			s.QR_CODE,
			s.AZTEC,
			s.CODABAR,
			s.CODE_39,
			s.CODE_93,
			s.CODE_128,
			s.DATA_MATRIX,
			s.MAXICODE,
			s.ITF,
			s.EAN_13,
			s.EAN_8,
			s.PDF_417,
			s.RSS_14,
			s.RSS_EXPANDED,
			s.UPC_A,
			s.UPC_E,
			s.UPC_EAN_EXTENSION
		];
		if (!e || typeof e == "boolean" || !e.formatsToSupport) return t;
		if (!Array.isArray(e.formatsToSupport)) throw "configOrVerbosityFlag.formatsToSupport should be undefined or an array.";
		if (e.formatsToSupport.length === 0) throw "Atleast 1 formatsToSupport is needed.";
		for (var n = [], r = 0, i = e.formatsToSupport; r < i.length; r++) {
			var a = i[r];
			u(a) ? n.push(a) : this.logger.warn(`Invalid format: ${a} passed in config, ignoring.`);
		}
		if (n.length === 0) throw "None of formatsToSupport match supported values.";
		return n;
	}, e.prototype.getUseBarCodeDetectorIfSupported = function(e) {
		if (v(e)) return !0;
		if (!v(e.useBarCodeDetectorIfSupported)) return e.useBarCodeDetectorIfSupported !== !1;
		if (v(e.experimentalFeatures)) return !0;
		var t = e.experimentalFeatures;
		return v(t.useBarCodeDetectorIfSupported) ? !0 : t.useBarCodeDetectorIfSupported !== !1;
	}, e.prototype.validateQrboxSize = function(e, t, n) {
		var r = this, i = n.qrbox;
		this.validateQrboxConfig(i);
		var a = this.toQrdimensions(e, t, i), o = function(e) {
			if (e < D.MIN_QR_BOX_SIZE) throw `minimum size of 'config.qrbox' dimension value is ${D.MIN_QR_BOX_SIZE}px.`;
		};
		o(a.width), o(a.height), a.width = function(t) {
			return t > e && (r.logger.warn("`qrbox.width` or `qrbox` is larger than the width of the root element. The width will be truncated to the width of root element."), t = e), t;
		}(a.width);
	}, e.prototype.validateQrboxConfig = function(e) {
		if (typeof e != "number" && typeof e != "function" && (e.width === void 0 || e.height === void 0)) throw "Invalid instance of QrDimensions passed for 'config.qrbox'. Both 'width' and 'height' should be set.";
	}, e.prototype.toQrdimensions = function(e, t, n) {
		if (typeof n == "number") return {
			width: n,
			height: n
		};
		if (typeof n == "function") try {
			return n(e, t);
		} catch (e) {
			throw Error("qrbox config was passed as a function but it failed with unknown error" + e);
		}
		return n;
	}, e.prototype.setupUi = function(e, t, n) {
		n.isShadedBoxEnabled() && this.validateQrboxSize(e, t, n);
		var r = v(n.qrbox) ? {
			width: e,
			height: t
		} : n.qrbox;
		this.validateQrboxConfig(r);
		var i = this.toQrdimensions(e, t, r);
		i.height > t && this.logger.warn("[Html5Qrcode] config.qrbox has height that isgreater than the height of the video stream. Shading will be ignored");
		var a = n.isShadedBoxEnabled() && i.height <= t, o = a ? this.getShadedRegionBounds(e, t, i) : {
			x: 0,
			y: 0,
			width: e,
			height: t
		}, s = this.createCanvasElement(o.width, o.height), c = s.getContext("2d", { willReadFrequently: !0 });
		c.canvas.width = o.width, c.canvas.height = o.height, this.element.append(s), a && this.possiblyInsertShadingElement(this.element, e, t, i), this.createScannerPausedUiElement(this.element), this.qrRegion = o, this.context = c, this.canvasElement = s;
	}, e.prototype.createScannerPausedUiElement = function(e) {
		var t = document.createElement("div");
		t.innerText = y.scannerPaused(), t.style.display = "none", t.style.position = "absolute", t.style.top = "0px", t.style.zIndex = "1", t.style.background = "rgba(9, 9, 9, 0.46)", t.style.color = "#FFECEC", t.style.textAlign = "center", t.style.width = "100%", e.appendChild(t), this.scannerPausedUiElement = t;
	}, e.prototype.scanContext = function(e, t) {
		var n = this;
		return this.stateManagerProxy.isPaused() ? Promise.resolve(!1) : this.qrcode.decodeAsync(this.canvasElement).then(function(t) {
			return e(t.text, m.createFromQrcodeResult(t)), n.possiblyUpdateShaders(!0), !0;
		}).catch(function(e) {
			n.possiblyUpdateShaders(!1);
			var r = y.codeParseError(e);
			return t(r, g.createFrom(r)), !1;
		});
	}, e.prototype.foreverScan = function(e, t, n) {
		var r = this;
		if (this.shouldScan && this.renderedCamera) {
			var i = this.renderedCamera.getSurface(), a = i.videoWidth / i.clientWidth, o = i.videoHeight / i.clientHeight;
			if (!this.qrRegion) throw "qrRegion undefined when localMediaStream is ready.";
			var s = this.qrRegion.width * a, c = this.qrRegion.height * o, l = this.qrRegion.x * a, u = this.qrRegion.y * o;
			this.context.drawImage(i, l, u, s, c, 0, 0, this.qrRegion.width, this.qrRegion.height);
			var d = function() {
				r.foreverScanTimeout = setTimeout(function() {
					r.foreverScan(e, t, n);
				}, r.getTimeoutFps(e.fps));
			};
			this.scanContext(t, n).then(function(i) {
				!i && e.disableFlip !== !0 && r.context ? (r.context.save(), r.context.translate(r.context.canvas.width, 0), r.context.scale(-1, 1), r.context.drawImage(r.context.canvas, 0, 0), r.context.restore(), r.scanContext(t, n).finally(function() {
					d();
				})) : d();
			}).catch(function(e) {
				r.logger.logError("Error happend while scanning context", e), d();
			});
		}
	}, e.prototype.createVideoConstraints = function(e) {
		if (typeof e == "string") return { deviceId: { exact: e } };
		if (typeof e == "object") {
			var t = "facingMode", n = "deviceId", r = {
				user: !0,
				environment: !0
			}, i = "exact", a = function(e) {
				if (e in r) return !0;
				throw `config has invalid 'facingMode' value = '${e}'`;
			}, o = Object.keys(e);
			if (o.length !== 1) throw `'cameraIdOrConfig' object should have exactly 1 key, if passed as an object, found ${o.length} keys`;
			var s = Object.keys(e)[0];
			if (s !== t && s !== n) throw `Only '${t}' and '${n}'  are supported for 'cameraIdOrConfig'`;
			if (s === t) {
				var c = e.facingMode;
				if (typeof c == "string") {
					if (a(c)) return { facingMode: c };
				} else if (typeof c == "object") {
					if (i in c) {
						if (a(c[`${i}`])) return { facingMode: { exact: c[`${i}`] } };
					} else throw `'facingMode' should be string or object with ${i} as key.`;
				} else throw `Invalid type of 'facingMode' = ${typeof c}`;
			} else {
				var l = e.deviceId;
				if (typeof l == "string") return { deviceId: l };
				if (typeof l == "object") {
					if (i in l) return { deviceId: { exact: l[`${i}`] } };
					throw `'deviceId' should be string or object with ${i} as key.`;
				}
				throw `Invalid type of 'deviceId' = ${typeof l}`;
			}
		}
		throw `Invalid type of 'cameraIdOrConfig' = ${typeof e}`;
	}, e.prototype.computeCanvasDrawConfig = function(e, t, n, r) {
		if (e <= n && t <= r) return {
			x: (n - e) / 2,
			y: (r - t) / 2,
			width: e,
			height: t
		};
		var i = e, a = t;
		return e > n && (t = n / e * t, e = n), t > r && (e = r / t * e, t = r), this.logger.log(`Image downsampled from ${i}X${a} to ${e}X${t}.`), this.computeCanvasDrawConfig(e, t, n, r);
	}, e.prototype.clearElement = function() {
		if (this.stateManagerProxy.isScanning()) throw "Cannot clear while scan is ongoing, close it first.";
		var e = document.getElementById(this.elementId);
		e && (e.innerHTML = "");
	}, e.prototype.possiblyUpdateShaders = function(e) {
		this.qrMatch !== e && (this.hasBorderShaders && this.borderShaders && this.borderShaders.length && this.borderShaders.forEach(function(t) {
			t.style.backgroundColor = e ? D.BORDER_SHADER_MATCH_COLOR : D.BORDER_SHADER_DEFAULT_COLOR;
		}), this.qrMatch = e);
	}, e.prototype.possiblyCloseLastScanImageFile = function() {
		this.lastScanImageFile &&= (URL.revokeObjectURL(this.lastScanImageFile), null);
	}, e.prototype.createCanvasElement = function(e, t, n) {
		var r = document.createElement("canvas");
		return r.style.width = `${e}px`, r.style.height = `${t}px`, r.style.display = "none", r.id = v(n) ? "qr-canvas" : n, r;
	}, e.prototype.getShadedRegionBounds = function(e, t, n) {
		if (n.width > e || n.height > t) throw "'config.qrbox' dimensions should not be greater than the dimensions of the root HTML element.";
		return {
			x: (e - n.width) / 2,
			y: (t - n.height) / 2,
			width: n.width,
			height: n.height
		};
	}, e.prototype.possiblyInsertShadingElement = function(e, t, n, r) {
		if (!(t - r.width < 1 || n - r.height < 1)) {
			var i = document.createElement("div");
			i.style.position = "absolute";
			var a = (t - r.width) / 2, o = (n - r.height) / 2;
			if (i.style.borderLeft = `${a}px solid rgba(0, 0, 0, 0.48)`, i.style.borderRight = `${a}px solid rgba(0, 0, 0, 0.48)`, i.style.borderTop = `${o}px solid rgba(0, 0, 0, 0.48)`, i.style.borderBottom = `${o}px solid rgba(0, 0, 0, 0.48)`, i.style.boxSizing = "border-box", i.style.top = "0px", i.style.bottom = "0px", i.style.left = "0px", i.style.right = "0px", i.id = `${D.SHADED_REGION_ELEMENT_ID}`, t - r.width < 11 || n - r.height < 11) this.hasBorderShaders = !1;
			else {
				var s = 5, c = 40;
				this.insertShaderBorders(i, c, s, -s, null, 0, !0), this.insertShaderBorders(i, c, s, -s, null, 0, !1), this.insertShaderBorders(i, c, s, null, -s, 0, !0), this.insertShaderBorders(i, c, s, null, -s, 0, !1), this.insertShaderBorders(i, s, c + s, -s, null, -s, !0), this.insertShaderBorders(i, s, c + s, null, -s, -s, !0), this.insertShaderBorders(i, s, c + s, -s, null, -s, !1), this.insertShaderBorders(i, s, c + s, null, -s, -s, !1), this.hasBorderShaders = !0;
			}
			e.append(i);
		}
	}, e.prototype.insertShaderBorders = function(e, t, n, r, i, a, o) {
		var s = document.createElement("div");
		s.style.position = "absolute", s.style.backgroundColor = D.BORDER_SHADER_DEFAULT_COLOR, s.style.width = `${t}px`, s.style.height = `${n}px`, r !== null && (s.style.top = `${r}px`), i !== null && (s.style.bottom = `${i}px`), o ? s.style.left = `${a}px` : s.style.right = `${a}px`, this.borderShaders ||= [], this.borderShaders.push(s), e.appendChild(s);
	}, e.prototype.showPausedState = function() {
		if (!this.scannerPausedUiElement) throw "[internal error] scanner paused UI element not found";
		this.scannerPausedUiElement.style.display = "block";
	}, e.prototype.hidePausedState = function() {
		if (!this.scannerPausedUiElement) throw "[internal error] scanner paused UI element not found";
		this.scannerPausedUiElement.style.display = "none";
	}, e.prototype.getTimeoutFps = function(e) {
		return 1e3 / e;
	}, e;
}(), 
// node_modules/html5-qrcode/esm/image-assets.js
t = "data:image/svg+xml;base64,", dt = t + "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzNzEuNjQzIDM3MS42NDMiIHN0eWxlPSJlbmFibGUtYmFja2dyb3VuZDpuZXcgMCAwIDM3MS42NDMgMzcxLjY0MyIgeG1sOnNwYWNlPSJwcmVzZXJ2ZSI+PHBhdGggZD0iTTEwNS4wODQgMzguMjcxaDE2My43Njh2MjBIMTA1LjA4NHoiLz48cGF0aCBkPSJNMzExLjU5NiAxOTAuMTg5Yy03LjQ0MS05LjM0Ny0xOC40MDMtMTYuMjA2LTMyLjc0My0yMC41MjJWMzBjMC0xNi41NDItMTMuNDU4LTMwLTMwLTMwSDEyNS4wODRjLTE2LjU0MiAwLTMwIDEzLjQ1OC0zMCAzMHYxMjAuMTQzaC04LjI5NmMtMTYuNTQyIDAtMzAgMTMuNDU4LTMwIDMwdjEuMzMzYTI5LjgwNCAyOS44MDQgMCAwIDAgNC42MDMgMTUuOTM5Yy03LjM0IDUuNDc0LTEyLjEwMyAxNC4yMjEtMTIuMTAzIDI0LjA2MXYxLjMzM2MwIDkuODQgNC43NjMgMTguNTg3IDEyLjEwMyAyNC4wNjJhMjkuODEgMjkuODEgMCAwIDAtNC42MDMgMTUuOTM4djEuMzMzYzAgMTYuNTQyIDEzLjQ1OCAzMCAzMCAzMGg4LjMyNGMuNDI3IDExLjYzMSA3LjUwMyAyMS41ODcgMTcuNTM0IDI2LjE3Ny45MzEgMTAuNTAzIDQuMDg0IDMwLjE4NyAxNC43NjggNDUuNTM3YTkuOTg4IDkuOTg4IDAgMCAwIDguMjE2IDQuMjg4IDkuOTU4IDkuOTU4IDAgMCAwIDUuNzA0LTEuNzkzYzQuNTMzLTMuMTU1IDUuNjUtOS4zODggMi40OTUtMTMuOTIxLTYuNzk4LTkuNzY3LTkuNjAyLTIyLjYwOC0xMC43Ni0zMS40aDgyLjY4NWMuMjcyLjQxNC41NDUuODE4LjgxNSAxLjIxIDMuMTQyIDQuNTQxIDkuMzcyIDUuNjc5IDEzLjkxMyAyLjUzNCA0LjU0Mi0zLjE0MiA1LjY3Ny05LjM3MSAyLjUzNS0xMy45MTMtMTEuOTE5LTE3LjIyOS04Ljc4Ny0zNS44ODQgOS41ODEtNTcuMDEyIDMuMDY3LTIuNjUyIDEyLjMwNy0xMS43MzIgMTEuMjE3LTI0LjAzMy0uODI4LTkuMzQzLTcuMTA5LTE3LjE5NC0xOC42NjktMjMuMzM3YTkuODU3IDkuODU3IDAgMCAwLTEuMDYxLS40ODZjLS40NjYtLjE4Mi0xMS40MDMtNC41NzktOS43NDEtMTUuNzA2IDEuMDA3LTYuNzM3IDE0Ljc2OC04LjI3MyAyMy43NjYtNy42NjYgMjMuMTU2IDEuNTY5IDM5LjY5OCA3LjgwMyA0Ny44MzYgMTguMDI2IDUuNzUyIDcuMjI1IDcuNjA3IDE2LjYyMyA1LjY3MyAyOC43MzMtLjQxMyAyLjU4NS0uODI0IDUuMjQxLTEuMjQ1IDcuOTU5LTUuNzU2IDM3LjE5NC0xMi45MTkgODMuNDgzLTQ5Ljg3IDExNC42NjEtNC4yMjEgMy41NjEtNC43NTYgOS44Ny0xLjE5NCAxNC4wOTJhOS45OCA5Ljk4IDAgMCAwIDcuNjQ4IDMuNTUxIDkuOTU1IDkuOTU1IDAgMCAwIDYuNDQ0LTIuMzU4YzQyLjY3Mi0zNi4wMDUgNTAuODAyLTg4LjUzMyA1Ni43MzctMTI2Ljg4OC40MTUtMi42ODQuODIxLTUuMzA5IDEuMjI5LTcuODYzIDIuODM0LTE3LjcyMS0uNDU1LTMyLjY0MS05Ljc3Mi00NC4zNDV6bS0yMzIuMzA4IDQyLjYyYy01LjUxNCAwLTEwLTQuNDg2LTEwLTEwdi0xLjMzM2MwLTUuNTE0IDQuNDg2LTEwIDEwLTEwaDE1djIxLjMzM2gtMTV6bS0yLjUtNTIuNjY2YzAtNS41MTQgNC40ODYtMTAgMTAtMTBoNy41djIxLjMzM2gtNy41Yy01LjUxNCAwLTEwLTQuNDg2LTEwLTEwdi0xLjMzM3ptMTcuNSA5My45OTloLTcuNWMtNS41MTQgMC0xMC00LjQ4Ni0xMC0xMHYtMS4zMzNjMC01LjUxNCA0LjQ4Ni0xMCAxMC0xMGg3LjV2MjEuMzMzem0zMC43OTYgMjguODg3Yy01LjUxNCAwLTEwLTQuNDg2LTEwLTEwdi04LjI3MWg5MS40NTdjLS44NTEgNi42NjgtLjQzNyAxMi43ODcuNzMxIDE4LjI3MWgtODIuMTg4em03OS40ODItMTEzLjY5OGMtMy4xMjQgMjAuOTA2IDEyLjQyNyAzMy4xODQgMjEuNjI1IDM3LjA0IDUuNDQxIDIuOTY4IDcuNTUxIDUuNjQ3IDcuNzAxIDcuMTg4LjIxIDIuMTUtMi41NTMgNS42ODQtNC40NzcgNy4yNTEtLjQ4Mi4zNzgtLjkyOS44LTEuMzM1IDEuMjYxLTYuOTg3IDcuOTM2LTExLjk4MiAxNS41Mi0xNS40MzIgMjIuNjg4aC05Ny41NjRWMzBjMC01LjUxNCA0LjQ4Ni0xMCAxMC0xMGgxMjMuNzY5YzUuNTE0IDAgMTAgNC40ODYgMTAgMTB2MTM1LjU3OWMtMy4wMzItLjM4MS02LjE1LS42OTQtOS4zODktLjkxNC0yNS4xNTktMS42OTQtNDIuMzcgNy43NDgtNDQuODk4IDI0LjY2NnoiLz48cGF0aCBkPSJNMTc5LjEyOSA4My4xNjdoLTI0LjA2YTUgNSAwIDAgMC01IDV2MjQuMDYxYTUgNSAwIDAgMCA1IDVoMjQuMDZhNSA1IDAgMCAwIDUtNVY4OC4xNjdhNSA1IDAgMCAwLTUtNXpNMTcyLjYyOSAxNDIuODZoLTEyLjU2VjEzMC44YTUgNSAwIDEgMC0xMCAwdjE3LjA2MWE1IDUgMCAwIDAgNSA1aDE3LjU2YTUgNSAwIDEgMCAwLTEwLjAwMXpNMjE2LjU2OCA4My4xNjdoLTI0LjA2YTUgNSAwIDAgMC01IDV2MjQuMDYxYTUgNSAwIDAgMCA1IDVoMjQuMDZhNSA1IDAgMCAwIDUtNVY4OC4xNjdhNSA1IDAgMCAwLTUtNXptLTUgMjQuMDYxaC0xNC4wNlY5My4xNjdoMTQuMDZ2MTQuMDYxek0yMTEuNjY5IDEyNS45MzZIMTk3LjQxYTUgNSAwIDAgMC01IDV2MTQuMjU3YTUgNSAwIDAgMCA1IDVoMTQuMjU5YTUgNSAwIDAgMCA1LTV2LTE0LjI1N2E1IDUgMCAwIDAtNS01eiIvPjwvc3ZnPg==", en = t + "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA1OS4wMTggNTkuMDE4IiBzdHlsZT0iZW5hYmxlLWJhY2tncm91bmQ6bmV3IDAgMCA1OS4wMTggNTkuMDE4IiB4bWw6c3BhY2U9InByZXNlcnZlIj48cGF0aCBkPSJtNTguNzQxIDU0LjgwOS01Ljk2OS02LjI0NGExMC43NCAxMC43NCAwIDAgMCAyLjgyLTcuMjVjMC01Ljk1My00Ljg0My0xMC43OTYtMTAuNzk2LTEwLjc5NlMzNCAzNS4zNjEgMzQgNDEuMzE0IDM4Ljg0MyA1Mi4xMSA0NC43OTYgNTIuMTFjMi40NDEgMCA0LjY4OC0uODI0IDYuNDk5LTIuMTk2bDYuMDAxIDYuMjc3YS45OTguOTk4IDAgMCAwIDEuNDE0LjAzMiAxIDEgMCAwIDAgLjAzMS0xLjQxNHpNMzYgNDEuMzE0YzAtNC44NSAzLjk0Ni04Ljc5NiA4Ljc5Ni04Ljc5NnM4Ljc5NiAzLjk0NiA4Ljc5NiA4Ljc5Ni0zLjk0NiA4Ljc5Ni04Ljc5NiA4Ljc5NlMzNiA0Ni4xNjQgMzYgNDEuMzE0ek0xMC40MzEgMTYuMDg4YzAgMy4wNyAyLjQ5OCA1LjU2OCA1LjU2OSA1LjU2OHM1LjU2OS0yLjQ5OCA1LjU2OS01LjU2OGMwLTMuMDcxLTIuNDk4LTUuNTY5LTUuNTY5LTUuNTY5cy01LjU2OSAyLjQ5OC01LjU2OSA1LjU2OXptOS4xMzggMGMwIDEuOTY4LTEuNjAyIDMuNTY4LTMuNTY5IDMuNTY4cy0zLjU2OS0xLjYwMS0zLjU2OS0zLjU2OCAxLjYwMi0zLjU2OSAzLjU2OS0zLjU2OSAzLjU2OSAxLjYwMSAzLjU2OSAzLjU2OXoiLz48cGF0aCBkPSJtMzAuODgyIDI4Ljk4NyA5LjE4LTEwLjA1NCAxMS4yNjIgMTAuMzIzYTEgMSAwIDAgMCAxLjM1MS0xLjQ3NWwtMTItMTFhMSAxIDAgMCAwLTEuNDE0LjA2M2wtOS43OTQgMTAuNzI3LTQuNzQzLTQuNzQzYTEuMDAzIDEuMDAzIDAgMCAwLTEuMzY4LS4wNDRMNi4zMzkgMzcuNzY4YTEgMSAwIDEgMCAxLjMyMiAxLjUwMWwxNi4zMTMtMTQuMzYyIDcuMzE5IDcuMzE4YS45OTkuOTk5IDAgMSAwIDEuNDE0LTEuNDE0bC0xLjgyNS0xLjgyNHoiLz48cGF0aCBkPSJNMzAgNDYuNTE4SDJ2LTQyaDU0djI4YTEgMSAwIDEgMCAyIDB2LTI5YTEgMSAwIDAgMC0xLTFIMWExIDEgMCAwIDAtMSAxdjQ0YTEgMSAwIDAgMCAxIDFoMjlhMSAxIDAgMSAwIDAtMnoiLz48L3N2Zz4=", tn = t + "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0NjAgNDYwIiBzdHlsZT0iZW5hYmxlLWJhY2tncm91bmQ6bmV3IDAgMCA0NjAgNDYwIiB4bWw6c3BhY2U9InByZXNlcnZlIj48cGF0aCBkPSJNMjMwIDBDMTAyLjk3NSAwIDAgMTAyLjk3NSAwIDIzMHMxMDIuOTc1IDIzMCAyMzAgMjMwIDIzMC0xMDIuOTc0IDIzMC0yMzBTMzU3LjAyNSAwIDIzMCAwem0zOC4zMzMgMzc3LjM2YzAgOC42NzYtNy4wMzQgMTUuNzEtMTUuNzEgMTUuNzFoLTQzLjEwMWMtOC42NzYgMC0xNS43MS03LjAzNC0xNS43MS0xNS43MVYyMDIuNDc3YzAtOC42NzYgNy4wMzMtMTUuNzEgMTUuNzEtMTUuNzFoNDMuMTAxYzguNjc2IDAgMTUuNzEgNy4wMzMgMTUuNzEgMTUuNzFWMzc3LjM2ek0yMzAgMTU3Yy0yMS41MzkgMC0zOS0xNy40NjEtMzktMzlzMTcuNDYxLTM5IDM5LTM5IDM5IDE3LjQ2MSAzOSAzOS0xNy40NjEgMzktMzkgMzl6Ii8+PC9zdmc+", nn = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAAQgAAAEIBarqQRAAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAAE1SURBVDiNfdI7S0NBEAXgLya1otFgpbYSbISAgpXYi6CmiH9KCAiChaVga6OiWPgfRDQ+0itaGVNosXtluWwcuMzePfM4M3sq8lbHBubwg1dc4m1E/J/N4ghDPOIsfk/4xiEao5KX0McFljN4C9d4QTPXuY99jP3DsIoDPGM6BY5i5yI5R7O4q+ImFkJY2DCh3cAH2klyB+9J1xUMMAG7eCh1a+Mr+k48b5diXrFVwwLuS+BJ9MfR7+G0FHOHhTHhnXNWS87VDF4pcnfQK4Ep7XScNLmPTZgURNKKYENYWDpzW1BhscS1WHS8CDgURFJQrWcoF3c13KKbgg1BYQfy8xZWEzTTw1QZbAoKu8FqJnktdu5hcVSHmchiILzzuaDQvjBzV2m8yohCE1jHfPx/xhU+y4G/D75ELlRJsSYAAAAASUVORK5CYII=", 
// node_modules/html5-qrcode/esm/storage.js
rn = function() {
	function e() {}
	return e.createDefault = function() {
		return {
			hasPermission: !1,
			lastUsedCameraId: null
		};
	}, e;
}(), an = function() {
	function e() {
		this.data = rn.createDefault();
		var t = localStorage.getItem(e.LOCAL_STORAGE_KEY);
		t ? this.data = JSON.parse(t) : this.reset();
	}
	return e.prototype.hasCameraPermissions = function() {
		return this.data.hasPermission;
	}, e.prototype.getLastUsedCameraId = function() {
		return this.data.lastUsedCameraId;
	}, e.prototype.setHasPermission = function(e) {
		this.data.hasPermission = e, this.flush();
	}, e.prototype.setLastUsedCameraId = function(e) {
		this.data.lastUsedCameraId = e, this.flush();
	}, e.prototype.resetLastUsedCameraId = function() {
		this.data.lastUsedCameraId = null, this.flush();
	}, e.prototype.reset = function() {
		this.data = rn.createDefault(), this.flush();
	}, e.prototype.flush = function() {
		localStorage.setItem(e.LOCAL_STORAGE_KEY, JSON.stringify(this.data));
	}, e.LOCAL_STORAGE_KEY = "HTML5_QRCODE_DATA", e;
}(), 
// node_modules/html5-qrcode/esm/ui.js
on = function() {
	function e() {
		this.infoDiv = document.createElement("div");
	}
	return e.prototype.renderInto = function(e) {
		this.infoDiv.style.position = "absolute", this.infoDiv.style.top = "10px", this.infoDiv.style.right = "10px", this.infoDiv.style.zIndex = "2", this.infoDiv.style.display = "none", this.infoDiv.style.padding = "5pt", this.infoDiv.style.border = "1px solid #171717", this.infoDiv.style.fontSize = "10pt", this.infoDiv.style.background = "rgb(0 0 0 / 69%)", this.infoDiv.style.borderRadius = "5px", this.infoDiv.style.textAlign = "center", this.infoDiv.style.fontWeight = "400", this.infoDiv.style.color = "white", this.infoDiv.innerText = ee.poweredBy();
		var t = document.createElement("a");
		t.innerText = "ScanApp", t.href = "https://scanapp.org", t.target = "new", t.style.color = "white", this.infoDiv.appendChild(t);
		var n = document.createElement("br"), r = document.createElement("br");
		this.infoDiv.appendChild(n), this.infoDiv.appendChild(r);
		var i = document.createElement("a");
		i.innerText = ee.reportIssues(), i.href = "https://github.com/mebjas/html5-qrcode/issues", i.target = "new", i.style.color = "white", this.infoDiv.appendChild(i), e.appendChild(this.infoDiv);
	}, e.prototype.show = function() {
		this.infoDiv.style.display = "block";
	}, e.prototype.hide = function() {
		this.infoDiv.style.display = "none";
	}, e;
}(), sn = function() {
	function e(e, t) {
		this.isShowingInfoIcon = !0, this.onTapIn = e, this.onTapOut = t, this.infoIcon = document.createElement("img");
	}
	return e.prototype.renderInto = function(e) {
		var t = this;
		this.infoIcon.alt = "Info icon", this.infoIcon.src = tn, this.infoIcon.style.position = "absolute", this.infoIcon.style.top = "4px", this.infoIcon.style.right = "4px", this.infoIcon.style.opacity = "0.6", this.infoIcon.style.cursor = "pointer", this.infoIcon.style.zIndex = "2", this.infoIcon.style.width = "16px", this.infoIcon.style.height = "16px", this.infoIcon.onmouseover = function(e) {
			return t.onHoverIn();
		}, this.infoIcon.onmouseout = function(e) {
			return t.onHoverOut();
		}, this.infoIcon.onclick = function(e) {
			return t.onClick();
		}, e.appendChild(this.infoIcon);
	}, e.prototype.onHoverIn = function() {
		this.isShowingInfoIcon && (this.infoIcon.style.opacity = "1");
	}, e.prototype.onHoverOut = function() {
		this.isShowingInfoIcon && (this.infoIcon.style.opacity = "0.6");
	}, e.prototype.onClick = function() {
		this.isShowingInfoIcon ? (this.isShowingInfoIcon = !1, this.onTapIn(), this.infoIcon.src = nn, this.infoIcon.style.opacity = "1") : (this.isShowingInfoIcon = !0, this.onTapOut(), this.infoIcon.src = tn, this.infoIcon.style.opacity = "0.6");
	}, e;
}(), cn = function() {
	function e() {
		var e = this;
		this.infoDiv = new on(), this.infoIcon = new sn(function() {
			e.infoDiv.show();
		}, function() {
			e.infoDiv.hide();
		});
	}
	return e.prototype.renderInto = function(e) {
		this.infoDiv.renderInto(e), this.infoIcon.renderInto(e);
	}, e;
}(), ln = function(e, t) {
	var n = {
		label: 0,
		sent: function() {
			if (a[0] & 1) throw a[1];
			return a[1];
		},
		trys: [],
		ops: []
	}, r, i, a, o = {
		next: s(0),
		throw: s(1),
		return: s(2)
	};
	return typeof Symbol == "function" && (o[Symbol.iterator] = function() {
		return this;
	}), o;
	function s(s) {
		return function(c) {
			return function(s) {
				if (r) throw TypeError("Generator is already executing.");
				for (; o && (o = 0, s[0] && (n = 0)), n;) try {
					if (r = 1, i && (a = s[0] & 2 ? i.return : s[0] ? i.throw || ((a = i.return) && a.call(i), 0) : i.next) && !(a = a.call(i, s[1])).done) return a;
					switch (i = 0, a && (s = [s[0] & 2, a.value]), s[0]) {
						case 0:
						case 1:
							a = s;
							break;
						case 4: return n.label++, {
							value: s[1],
							done: !1
						};
						case 5:
							n.label++, i = s[1], s = [0];
							continue;
						case 7:
							s = n.ops.pop(), n.trys.pop();
							continue;
						default:
							if (a = n.trys, !(a = a.length > 0 && a[a.length - 1]) && (s[0] === 6 || s[0] === 2)) {
								n = 0;
								continue;
							}
							if (s[0] === 3 && (!a || s[1] > a[0] && s[1] < a[3])) {
								n.label = s[1];
								break;
							}
							if (s[0] === 6 && n.label < a[1]) {
								n.label = a[1], a = s;
								break;
							}
							if (a && n.label < a[2]) {
								n.label = a[2], n.ops.push(s);
								break;
							}
							a[2] && n.ops.pop(), n.trys.pop();
							continue;
					}
					s = t.call(e, n);
				} catch (e) {
					s = [6, e], i = 0;
				} finally {
					r = a = 0;
				}
				if (s[0] & 5) throw s[1];
				return {
					value: s[0] ? s[1] : void 0,
					done: !0
				};
			}([s, c]);
		};
	}
}, un = function() {
	function e() {}
	return e.hasPermissions = function() {
		return function(e, t, n, r) {
			return new (n ||= Promise)(function(t, i) {
				function a(e) {
					try {
						s(r.next(e));
					} catch (e) {
						i(e);
					}
				}
				function o(e) {
					try {
						s(r.throw(e));
					} catch (e) {
						i(e);
					}
				}
				function s(e) {
					e.done ? t(e.value) : function(e) {
						return e instanceof n ? e : new n(function(t) {
							t(e);
						});
					}(e.value).then(a, o);
				}
				s((r = r.apply(e, [])).next());
			});
		}(this, void 0, void 0, function() {
			var e, t, n, r;
			return ln(this, function(i) {
				switch (i.label) {
					case 0: return [4, navigator.mediaDevices.enumerateDevices()];
					case 1:
						for (e = i.sent(), t = 0, n = e; t < n.length; t++) if ((r = n[t]).kind === "videoinput" && r.label) return [2, !0];
						return [2, !1];
				}
			});
		});
	}, e;
}(), 
// node_modules/html5-qrcode/esm/ui/scanner/scan-type-selector.js
A = function() {
	function e(e) {
		this.supportedScanTypes = this.validateAndReturnScanTypes(e);
	}
	return e.prototype.getDefaultScanType = function() {
		return this.supportedScanTypes[0];
	}, e.prototype.hasMoreThanOneScanType = function() {
		return this.supportedScanTypes.length > 1;
	}, e.prototype.isCameraScanRequired = function() {
		for (var t = 0, n = this.supportedScanTypes; t < n.length; t++) {
			var r = n[t];
			if (e.isCameraScanType(r)) return !0;
		}
		return !1;
	}, e.isCameraScanType = function(e) {
		return e === d.SCAN_TYPE_CAMERA;
	}, e.isFileScanType = function(e) {
		return e === d.SCAN_TYPE_FILE;
	}, e.prototype.validateAndReturnScanTypes = function(e) {
		if (!e || e.length === 0) return f.DEFAULT_SUPPORTED_SCAN_TYPE;
		var t = f.DEFAULT_SUPPORTED_SCAN_TYPE.length;
		if (e.length > t) throw `Max ${t} values expected for supportedScanTypes`;
		for (var n = 0, r = e; n < r.length; n++) {
			var i = r[n];
			if (!f.DEFAULT_SUPPORTED_SCAN_TYPE.includes(i)) throw `Unsupported scan type ${i}`;
		}
		return e;
	}, e;
}(), 
// node_modules/html5-qrcode/esm/ui/scanner/base.js
j = function() {
	function e() {}
	return e.ALL_ELEMENT_CLASS = "html5-qrcode-element", e.CAMERA_PERMISSION_BUTTON_ID = "html5-qrcode-button-camera-permission", e.CAMERA_START_BUTTON_ID = "html5-qrcode-button-camera-start", e.CAMERA_STOP_BUTTON_ID = "html5-qrcode-button-camera-stop", e.TORCH_BUTTON_ID = "html5-qrcode-button-torch", e.CAMERA_SELECTION_SELECT_ID = "html5-qrcode-select-camera", e.FILE_SELECTION_BUTTON_ID = "html5-qrcode-button-file-selection", e.ZOOM_SLIDER_ID = "html5-qrcode-input-range-zoom", e.SCAN_TYPE_CHANGE_ANCHOR_ID = "html5-qrcode-anchor-scan-type-change", e.TORCH_BUTTON_CLASS_TORCH_ON = "html5-qrcode-button-torch-on", e.TORCH_BUTTON_CLASS_TORCH_OFF = "html5-qrcode-button-torch-off", e;
}(), M = function() {
	function e() {}
	return e.createElement = function(e, t) {
		var n = document.createElement(e);
		return n.id = t, n.classList.add(j.ALL_ELEMENT_CLASS), e === "button" && n.setAttribute("type", "button"), n;
	}, e;
}(), 
// node_modules/html5-qrcode/esm/ui/scanner/torch-button.js
N = function(e, t, n, r) {
	return new (n ||= Promise)(function(i, a) {
		function o(e) {
			try {
				c(r.next(e));
			} catch (e) {
				a(e);
			}
		}
		function s(e) {
			try {
				c(r.throw(e));
			} catch (e) {
				a(e);
			}
		}
		function c(e) {
			e.done ? i(e.value) : function(e) {
				return e instanceof n ? e : new n(function(t) {
					t(e);
				});
			}(e.value).then(o, s);
		}
		c((r = r.apply(e, t || [])).next());
	});
}, dn = function(e, t) {
	var n = {
		label: 0,
		sent: function() {
			if (a[0] & 1) throw a[1];
			return a[1];
		},
		trys: [],
		ops: []
	}, r, i, a, o = {
		next: s(0),
		throw: s(1),
		return: s(2)
	};
	return typeof Symbol == "function" && (o[Symbol.iterator] = function() {
		return this;
	}), o;
	function s(s) {
		return function(c) {
			return function(s) {
				if (r) throw TypeError("Generator is already executing.");
				for (; o && (o = 0, s[0] && (n = 0)), n;) try {
					if (r = 1, i && (a = s[0] & 2 ? i.return : s[0] ? i.throw || ((a = i.return) && a.call(i), 0) : i.next) && !(a = a.call(i, s[1])).done) return a;
					switch (i = 0, a && (s = [s[0] & 2, a.value]), s[0]) {
						case 0:
						case 1:
							a = s;
							break;
						case 4: return n.label++, {
							value: s[1],
							done: !1
						};
						case 5:
							n.label++, i = s[1], s = [0];
							continue;
						case 7:
							s = n.ops.pop(), n.trys.pop();
							continue;
						default:
							if (a = n.trys, !(a = a.length > 0 && a[a.length - 1]) && (s[0] === 6 || s[0] === 2)) {
								n = 0;
								continue;
							}
							if (s[0] === 3 && (!a || s[1] > a[0] && s[1] < a[3])) {
								n.label = s[1];
								break;
							}
							if (s[0] === 6 && n.label < a[1]) {
								n.label = a[1], a = s;
								break;
							}
							if (a && n.label < a[2]) {
								n.label = a[2], n.ops.push(s);
								break;
							}
							a[2] && n.ops.pop(), n.trys.pop();
							continue;
					}
					s = t.call(e, n);
				} catch (e) {
					s = [6, e], i = 0;
				} finally {
					r = a = 0;
				}
				if (s[0] & 5) throw s[1];
				return {
					value: s[0] ? s[1] : void 0,
					done: !0
				};
			}([s, c]);
		};
	}
}, er = function() {
	function e(e, t, n) {
		this.isTorchOn = !1, this.torchCapability = e, this.buttonController = t, this.onTorchActionFailureCallback = n;
	}
	return e.prototype.isTorchEnabled = function() {
		return this.isTorchOn;
	}, e.prototype.flipState = function() {
		return N(this, void 0, void 0, function() {
			var e, t;
			return dn(this, function(n) {
				switch (n.label) {
					case 0: this.buttonController.disable(), e = !this.isTorchOn, n.label = 1;
					case 1: return n.trys.push([
						1,
						3,
						,
						4
					]), [4, this.torchCapability.apply(e)];
					case 2: return n.sent(), this.updateUiBasedOnLatestSettings(this.torchCapability.value(), e), [3, 4];
					case 3: return t = n.sent(), this.propagateFailure(e, t), this.buttonController.enable(), [3, 4];
					case 4: return [2];
				}
			});
		});
	}, e.prototype.updateUiBasedOnLatestSettings = function(e, t) {
		e === t ? (this.buttonController.setText(t ? b.torchOffButton() : b.torchOnButton()), this.isTorchOn = t) : this.propagateFailure(t), this.buttonController.enable();
	}, e.prototype.propagateFailure = function(e, t) {
		var n = e ? b.torchOnFailedMessage() : b.torchOffFailedMessage();
		t && (n += "; Error = " + t), this.onTorchActionFailureCallback(n);
	}, e.prototype.reset = function() {
		this.isTorchOn = !1;
	}, e;
}(), tr = function() {
	function e(e, t) {
		this.onTorchActionFailureCallback = t, this.torchButton = M.createElement("button", j.TORCH_BUTTON_ID), this.torchController = new er(e, this, t);
	}
	return e.prototype.render = function(e, t) {
		var n = this;
		this.torchButton.innerText = b.torchOnButton(), this.torchButton.style.display = t.display, this.torchButton.style.marginLeft = t.marginLeft;
		var r = this;
		this.torchButton.addEventListener("click", function(e) {
			return N(n, void 0, void 0, function() {
				return dn(this, function(e) {
					switch (e.label) {
						case 0: return [4, r.torchController.flipState()];
						case 1: return e.sent(), r.torchController.isTorchEnabled() ? (r.torchButton.classList.remove(j.TORCH_BUTTON_CLASS_TORCH_OFF), r.torchButton.classList.add(j.TORCH_BUTTON_CLASS_TORCH_ON)) : (r.torchButton.classList.remove(j.TORCH_BUTTON_CLASS_TORCH_ON), r.torchButton.classList.add(j.TORCH_BUTTON_CLASS_TORCH_OFF)), [2];
					}
				});
			});
		}), e.appendChild(this.torchButton);
	}, e.prototype.updateTorchCapability = function(e) {
		this.torchController = new er(e, this, this.onTorchActionFailureCallback);
	}, e.prototype.getTorchButton = function() {
		return this.torchButton;
	}, e.prototype.hide = function() {
		this.torchButton.style.display = "none";
	}, e.prototype.show = function() {
		this.torchButton.style.display = "inline-block";
	}, e.prototype.disable = function() {
		this.torchButton.disabled = !0;
	}, e.prototype.enable = function() {
		this.torchButton.disabled = !1;
	}, e.prototype.setText = function(e) {
		this.torchButton.innerText = e;
	}, e.prototype.reset = function() {
		this.torchButton.innerText = b.torchOnButton(), this.torchController.reset();
	}, e.create = function(t, n, r, i) {
		var a = new e(n, i);
		return a.render(t, r), a;
	}, e;
}(), 
// node_modules/html5-qrcode/esm/ui/scanner/file-selection-ui.js
nr = function() {
	function e(e, t, n) {
		this.fileBasedScanRegion = this.createFileBasedScanRegion(), this.fileBasedScanRegion.style.display = t ? "block" : "none", e.appendChild(this.fileBasedScanRegion);
		var r = document.createElement("label");
		r.setAttribute("for", this.getFileScanInputId()), r.style.display = "inline-block", this.fileBasedScanRegion.appendChild(r), this.fileSelectionButton = M.createElement("button", j.FILE_SELECTION_BUTTON_ID), this.setInitialValueToButton(), this.fileSelectionButton.addEventListener("click", function(e) {
			r.click();
		}), r.append(this.fileSelectionButton), this.fileScanInput = M.createElement("input", this.getFileScanInputId()), this.fileScanInput.type = "file", this.fileScanInput.accept = "image/*", this.fileScanInput.style.display = "none", r.appendChild(this.fileScanInput);
		var i = this;
		this.fileScanInput.addEventListener("change", function(e) {
			if (e != null && e.target != null) {
				var t = e.target;
				if (!(t.files && t.files.length === 0)) {
					var r = t.files[0], a = r.name;
					i.setImageNameToButton(a), n(r);
				}
			}
		});
		var a = this.createDragAndDropMessage();
		this.fileBasedScanRegion.appendChild(a), this.fileBasedScanRegion.addEventListener("dragenter", function(e) {
			i.fileBasedScanRegion.style.border = i.fileBasedScanRegionActiveBorder(), e.stopPropagation(), e.preventDefault();
		}), this.fileBasedScanRegion.addEventListener("dragleave", function(e) {
			i.fileBasedScanRegion.style.border = i.fileBasedScanRegionDefaultBorder(), e.stopPropagation(), e.preventDefault();
		}), this.fileBasedScanRegion.addEventListener("dragover", function(e) {
			i.fileBasedScanRegion.style.border = i.fileBasedScanRegionActiveBorder(), e.stopPropagation(), e.preventDefault();
		}), this.fileBasedScanRegion.addEventListener("drop", function(e) {
			e.stopPropagation(), e.preventDefault(), i.fileBasedScanRegion.style.border = i.fileBasedScanRegionDefaultBorder();
			var t = e.dataTransfer;
			if (t) {
				var r = t.files;
				if (!r || r.length === 0) return;
				for (var o = !1, s = 0; s < r.length; ++s) {
					var c = r.item(s);
					if (c && c.type.match(/image.*/)) {
						o = !0;
						var l = c.name;
						i.setImageNameToButton(l), n(c), a.innerText = b.dragAndDropMessage();
						break;
					}
				}
				o || (a.innerText = b.dragAndDropMessageOnlyImages());
			}
		});
	}
	return e.prototype.hide = function() {
		this.fileBasedScanRegion.style.display = "none", this.fileScanInput.disabled = !0;
	}, e.prototype.show = function() {
		this.fileBasedScanRegion.style.display = "block", this.fileScanInput.disabled = !1;
	}, e.prototype.isShowing = function() {
		return this.fileBasedScanRegion.style.display === "block";
	}, e.prototype.resetValue = function() {
		this.fileScanInput.value = "", this.setInitialValueToButton();
	}, e.prototype.createFileBasedScanRegion = function() {
		var e = document.createElement("div");
		return e.style.textAlign = "center", e.style.margin = "auto", e.style.width = "80%", e.style.maxWidth = "600px", e.style.border = this.fileBasedScanRegionDefaultBorder(), e.style.padding = "10px", e.style.marginBottom = "10px", e;
	}, e.prototype.fileBasedScanRegionDefaultBorder = function() {
		return "6px dashed #ebebeb";
	}, e.prototype.fileBasedScanRegionActiveBorder = function() {
		return "6px dashed rgb(153 151 151)";
	}, e.prototype.createDragAndDropMessage = function() {
		var e = document.createElement("div");
		return e.innerText = b.dragAndDropMessage(), e.style.fontWeight = "400", e;
	}, e.prototype.setImageNameToButton = function(e) {
		if (e.length > 20) {
			var t = e.substring(0, 8), n = e.length;
			e = `${t}....${e.substring(n - 8, n)}`;
		}
		var r = b.fileSelectionChooseAnother() + " - " + e;
		this.fileSelectionButton.innerText = r;
	}, e.prototype.setInitialValueToButton = function() {
		var e = b.fileSelectionChooseImage() + " - " + b.fileSelectionNoImageSelected();
		this.fileSelectionButton.innerText = e;
	}, e.prototype.getFileScanInputId = function() {
		return "html5-qrcode-private-filescan-input";
	}, e.create = function(t, n, r) {
		return new e(t, n, r);
	}, e;
}(), 
// node_modules/html5-qrcode/esm/ui/scanner/camera-selection-ui.js
P = function() {
	function e(e) {
		this.selectElement = M.createElement("select", j.CAMERA_SELECTION_SELECT_ID), this.cameras = e, this.options = [];
	}
	return e.prototype.render = function(e) {
		var t = document.createElement("span");
		t.style.marginRight = "10px";
		var n = this.cameras.length;
		if (n === 0) throw Error("No cameras found");
		n === 1 ? t.style.display = "none" : t.innerText = `${b.selectCamera()} (${this.cameras.length})  `;
		for (var r = 1, i = 0, a = this.cameras; i < a.length; i++) {
			var o = a[i], s = o.id, c = o.label == null ? s : o.label;
			c && c !== "" || (c = [b.anonymousCameraPrefix(), r++].join(" "));
			var l = document.createElement("option");
			l.value = s, l.innerText = c, this.options.push(l), this.selectElement.appendChild(l);
		}
		t.appendChild(this.selectElement), e.appendChild(t);
	}, e.prototype.disable = function() {
		this.selectElement.disabled = !0;
	}, e.prototype.isDisabled = function() {
		return this.selectElement.disabled === !0;
	}, e.prototype.enable = function() {
		this.selectElement.disabled = !1;
	}, e.prototype.getValue = function() {
		return this.selectElement.value;
	}, e.prototype.hasValue = function(e) {
		for (var t = 0, n = this.options; t < n.length; t++) if (n[t].value === e) return !0;
		return !1;
	}, e.prototype.setValue = function(e) {
		if (!this.hasValue(e)) throw Error(`${e} is not present in the camera list.`);
		this.selectElement.value = e;
	}, e.prototype.hasSingleItem = function() {
		return this.cameras.length === 1;
	}, e.prototype.numCameras = function() {
		return this.cameras.length;
	}, e.create = function(t, n) {
		var r = new e(n);
		return r.render(t), r;
	}, e;
}(), 
// node_modules/html5-qrcode/esm/ui/scanner/camera-zoom-ui.js
rr = function() {
	function e() {
		this.onChangeCallback = null, this.zoomElementContainer = document.createElement("div"), this.rangeInput = M.createElement("input", j.ZOOM_SLIDER_ID), this.rangeInput.type = "range", this.rangeText = document.createElement("span"), this.rangeInput.min = "1", this.rangeInput.max = "5", this.rangeInput.value = "1", this.rangeInput.step = "0.1";
	}
	return e.prototype.render = function(e, t) {
		this.zoomElementContainer.style.display = t ? "block" : "none", this.zoomElementContainer.style.padding = "5px 10px", this.zoomElementContainer.style.textAlign = "center", e.appendChild(this.zoomElementContainer), this.rangeInput.style.display = "inline-block", this.rangeInput.style.width = "50%", this.rangeInput.style.height = "5px", this.rangeInput.style.background = "#d3d3d3", this.rangeInput.style.outline = "none", this.rangeInput.style.opacity = "0.7";
		var n = b.zoom();
		this.rangeText.innerText = `${this.rangeInput.value}x ${n}`, this.rangeText.style.marginRight = "10px";
		var r = this;
		this.rangeInput.addEventListener("input", function() {
			return r.onValueChange();
		}), this.rangeInput.addEventListener("change", function() {
			return r.onValueChange();
		}), this.zoomElementContainer.appendChild(this.rangeInput), this.zoomElementContainer.appendChild(this.rangeText);
	}, e.prototype.onValueChange = function() {
		var e = b.zoom();
		this.rangeText.innerText = `${this.rangeInput.value}x ${e}`, this.onChangeCallback && this.onChangeCallback(parseFloat(this.rangeInput.value));
	}, e.prototype.setValues = function(e, t, n, r) {
		this.rangeInput.min = e.toString(), this.rangeInput.max = t.toString(), this.rangeInput.step = r.toString(), this.rangeInput.value = n.toString(), this.onValueChange();
	}, e.prototype.show = function() {
		this.zoomElementContainer.style.display = "block";
	}, e.prototype.hide = function() {
		this.zoomElementContainer.style.display = "none";
	}, e.prototype.setOnCameraZoomValueChangeCallback = function(e) {
		this.onChangeCallback = e;
	}, e.prototype.removeOnCameraZoomValueChangeCallback = function() {
		this.onChangeCallback = null;
	}, e.create = function(t, n) {
		var r = new e();
		return r.render(t, n), r;
	}, e;
}(), 
// node_modules/html5-qrcode/esm/html5-qrcode-scanner.js
ir;
{
	let e = ir ||= {};
	e[e.STATUS_DEFAULT = 0] = "STATUS_DEFAULT", e[e.STATUS_SUCCESS = 1] = "STATUS_SUCCESS", e[e.STATUS_WARNING = 2] = "STATUS_WARNING", e[e.STATUS_REQUESTING_PERMISSION = 3] = "STATUS_REQUESTING_PERMISSION";
}
(function() {
	function e(e, t, n) {
		if (this.lastMatchFound = null, this.cameraScanImage = null, this.fileScanImage = null, this.fileSelectionUi = null, this.elementId = e, this.config = this.createConfig(t), this.verbose = n === !0, !document.getElementById(e)) throw `HTML Element with id=${e} not found`;
		this.scanTypeSelector = new A(this.config.supportedScanTypes), this.currentScanType = this.scanTypeSelector.getDefaultScanType(), this.sectionSwapAllowed = !0, this.logger = new _(this.verbose), this.persistedDataManager = new an(), t.rememberLastUsedCamera !== !0 && this.persistedDataManager.reset();
	}
	return e.prototype.render = function(e, t) {
		var n = this;
		this.lastMatchFound = null, this.qrCodeSuccessCallback = function(t, r) {
			if (e) e(t, r);
			else {
				if (n.lastMatchFound === t) return;
				n.lastMatchFound = t, n.setHeaderMessage(b.lastMatch(t), ir.STATUS_SUCCESS);
			}
		}, this.qrCodeErrorCallback = function(e, n) {
			t && t(e, n);
		};
		var r = document.getElementById(this.elementId);
		if (!r) throw `HTML Element with id=${this.elementId} not found`;
		r.innerHTML = "", this.createBasicLayout(r), this.html5Qrcode = new ut(this.getScanRegionId(), function(e, t) {
			return {
				formatsToSupport: e.formatsToSupport,
				useBarCodeDetectorIfSupported: e.useBarCodeDetectorIfSupported,
				experimentalFeatures: e.experimentalFeatures,
				verbose: t
			};
		}(this.config, this.verbose));
	}, e.prototype.pause = function(e) {
		(v(e) || e !== !0) && (e = !1), this.getHtml5QrcodeOrFail().pause(e);
	}, e.prototype.resume = function() {
		this.getHtml5QrcodeOrFail().resume();
	}, e.prototype.getState = function() {
		return this.getHtml5QrcodeOrFail().getState();
	}, e.prototype.clear = function() {
		var e = this, t = function() {
			var t = document.getElementById(e.elementId);
			t && (t.innerHTML = "", e.resetBasicLayout(t));
		};
		return this.html5Qrcode ? new Promise(function(n, r) {
			e.html5Qrcode ? e.html5Qrcode.isScanning ? e.html5Qrcode.stop().then(function(r) {
				e.html5Qrcode && (e.html5Qrcode.clear(), t()), n();
			}).catch(function(t) {
				e.verbose && e.logger.logError("Unable to stop qrcode scanner", t), r(t);
			}) : (e.html5Qrcode.clear(), t(), n()) : n();
		}) : Promise.resolve();
	}, e.prototype.getRunningTrackCapabilities = function() {
		return this.getHtml5QrcodeOrFail().getRunningTrackCapabilities();
	}, e.prototype.getRunningTrackSettings = function() {
		return this.getHtml5QrcodeOrFail().getRunningTrackSettings();
	}, e.prototype.applyVideoConstraints = function(e) {
		return this.getHtml5QrcodeOrFail().applyVideoConstraints(e);
	}, e.prototype.getHtml5QrcodeOrFail = function() {
		if (!this.html5Qrcode) throw "Code scanner not initialized.";
		return this.html5Qrcode;
	}, e.prototype.createConfig = function(e) {
		return e ? (e.fps ||= f.SCAN_DEFAULT_FPS, e.rememberLastUsedCamera !== !f.DEFAULT_REMEMBER_LAST_CAMERA_USED && (e.rememberLastUsedCamera = f.DEFAULT_REMEMBER_LAST_CAMERA_USED), e.supportedScanTypes ||= f.DEFAULT_SUPPORTED_SCAN_TYPE, e) : {
			fps: f.SCAN_DEFAULT_FPS,
			rememberLastUsedCamera: f.DEFAULT_REMEMBER_LAST_CAMERA_USED,
			supportedScanTypes: f.DEFAULT_SUPPORTED_SCAN_TYPE
		};
	}, e.prototype.createBasicLayout = function(e) {
		e.style.position = "relative", e.style.padding = "0px", e.style.border = "1px solid silver", this.createHeader(e);
		var t = document.createElement("div");
		t.id = this.getScanRegionId(), t.style.width = "100%", t.style.minHeight = "100px", t.style.textAlign = "center", e.appendChild(t), A.isCameraScanType(this.currentScanType) ? this.insertCameraScanImageToScanRegion() : this.insertFileScanImageToScanRegion();
		var n = document.createElement("div");
		n.id = this.getDashboardId(), n.style.width = "100%", e.appendChild(n), this.setupInitialDashboard(n);
	}, e.prototype.resetBasicLayout = function(e) {
		e.style.border = "none";
	}, e.prototype.setupInitialDashboard = function(e) {
		this.createSection(e), this.createSectionControlPanel(), this.scanTypeSelector.hasMoreThanOneScanType() && this.createSectionSwap();
	}, e.prototype.createHeader = function(e) {
		var t = document.createElement("div");
		t.style.textAlign = "left", t.style.margin = "0px", e.appendChild(t), new cn().renderInto(t);
		var n = document.createElement("div");
		n.id = this.getHeaderMessageContainerId(), n.style.display = "none", n.style.textAlign = "center", n.style.fontSize = "14px", n.style.padding = "2px 10px", n.style.margin = "4px", n.style.borderTop = "1px solid #f6f6f6", t.appendChild(n);
	}, e.prototype.createSection = function(e) {
		var t = document.createElement("div");
		t.id = this.getDashboardSectionId(), t.style.width = "100%", t.style.padding = "10px 0px 10px 0px", t.style.textAlign = "left", e.appendChild(t);
	}, e.prototype.createCameraListUi = function(e, t, n) {
		var r = this;
		r.showHideScanTypeSwapLink(!1), r.setHeaderMessage(b.cameraPermissionRequesting());
		var i = function() {
			n || r.createPermissionButton(e, t);
		};
		ut.getCameras().then(function(n) {
			r.persistedDataManager.setHasPermission(!0), r.showHideScanTypeSwapLink(!0), r.resetHeaderMessage(), n && n.length > 0 ? (t.parentNode === e && e.removeChild(t), r.renderCameraSelection(n)) : (r.setHeaderMessage(b.noCameraFound(), ir.STATUS_WARNING), i());
		}).catch(function(e) {
			r.persistedDataManager.setHasPermission(!1), n ? n.disabled = !1 : i(), r.setHeaderMessage(e, ir.STATUS_WARNING), r.showHideScanTypeSwapLink(!0);
		});
	}, e.prototype.createPermissionButton = function(e, t) {
		var n = this, r = M.createElement("button", this.getCameraPermissionButtonId());
		r.innerText = b.cameraPermissionTitle(), r.addEventListener("click", function() {
			r.disabled = !0, n.createCameraListUi(e, t, r);
		}), t.appendChild(r);
	}, e.prototype.createPermissionsUi = function(e, t) {
		var n = this;
		A.isCameraScanType(this.currentScanType) && this.persistedDataManager.hasCameraPermissions() ? un.hasPermissions().then(function(r) {
			r ? n.createCameraListUi(e, t) : (n.persistedDataManager.setHasPermission(!1), n.createPermissionButton(e, t));
		}).catch(function(r) {
			n.persistedDataManager.setHasPermission(!1), n.createPermissionButton(e, t);
		}) : this.createPermissionButton(e, t);
	}, e.prototype.createSectionControlPanel = function() {
		var e = document.getElementById(this.getDashboardSectionId()), t = document.createElement("div");
		e.appendChild(t);
		var n = document.createElement("div");
		n.id = this.getDashboardSectionCameraScanRegionId(), n.style.display = A.isCameraScanType(this.currentScanType) ? "block" : "none", t.appendChild(n);
		var r = document.createElement("div");
		r.style.textAlign = "center", n.appendChild(r), this.scanTypeSelector.isCameraScanRequired() && this.createPermissionsUi(n, r), this.renderFileScanUi(t);
	}, e.prototype.renderFileScanUi = function(e) {
		var t = A.isFileScanType(this.currentScanType), n = this, r = function(e) {
			if (!n.html5Qrcode) throw "html5Qrcode not defined";
			A.isFileScanType(n.currentScanType) && (n.setHeaderMessage(b.loadingImage()), n.html5Qrcode.scanFileV2(e, !0).then(function(e) {
				n.resetHeaderMessage(), n.qrCodeSuccessCallback(e.decodedText, e);
			}).catch(function(e) {
				n.setHeaderMessage(e, ir.STATUS_WARNING), n.qrCodeErrorCallback(e, g.createFrom(e));
			}));
		};
		this.fileSelectionUi = nr.create(e, t, r);
	}, e.prototype.renderCameraSelection = function(e) {
		var t = this, n = this, r = document.getElementById(this.getDashboardSectionCameraScanRegionId());
		r.style.textAlign = "center";
		var i = rr.create(r, !1), a = function(e) {
			var n = e.zoomFeature();
			if (n.isSupported()) {
				i.setOnCameraZoomValueChangeCallback(function(e) {
					n.apply(e);
				});
				var r = 1;
				t.config.defaultZoomValueIfSupported && (r = t.config.defaultZoomValueIfSupported), r = function(e, t, n) {
					return e > n ? n : e < t ? t : e;
				}(r, n.min(), n.max()), i.setValues(n.min(), n.max(), r, n.step()), i.show();
			}
		}, o = P.create(r, e), s = document.createElement("span"), c = M.createElement("button", j.CAMERA_START_BUTTON_ID);
		c.innerText = b.scanButtonStartScanningText(), s.appendChild(c);
		var l = M.createElement("button", j.CAMERA_STOP_BUTTON_ID);
		l.innerText = b.scanButtonStopScanningText(), l.style.display = "none", l.disabled = !0, s.appendChild(l);
		var u, d = function(e) {
			e.torchFeature().isSupported() ? (u ? u.updateTorchCapability(e.torchFeature()) : u = tr.create(s, e.torchFeature(), {
				display: "none",
				marginLeft: "5px"
			}, function(e) {
				n.setHeaderMessage(e, ir.STATUS_WARNING);
			}), u.show()) : u && u.hide();
		};
		r.appendChild(s);
		var f = function(e) {
			e || (c.style.display = "none"), c.innerText = b.scanButtonStartScanningText(), c.style.opacity = "1", c.disabled = !1, e && (c.style.display = "inline-block");
		};
		if (c.addEventListener("click", function(e) {
			var r;
			c.innerText = b.scanButtonScanningStarting(), o.disable(), c.disabled = !0, c.style.opacity = "0.5", t.scanTypeSelector.hasMoreThanOneScanType() && n.showHideScanTypeSwapLink(!1), n.resetHeaderMessage();
			var i = o.getValue();
			n.persistedDataManager.setLastUsedCameraId(i), n.html5Qrcode.start(i, (r = n.config, {
				fps: r.fps,
				qrbox: r.qrbox,
				aspectRatio: r.aspectRatio,
				disableFlip: r.disableFlip,
				videoConstraints: r.videoConstraints
			}), n.qrCodeSuccessCallback, n.qrCodeErrorCallback).then(function(e) {
				l.disabled = !1, l.style.display = "inline-block", f(!1);
				var r = n.html5Qrcode.getRunningTrackCameraCapabilities();
				t.config.showTorchButtonIfSupported === !0 && d(r), t.config.showZoomSliderIfSupported === !0 && a(r);
			}).catch(function(e) {
				n.showHideScanTypeSwapLink(!0), o.enable(), f(!0), n.setHeaderMessage(e, ir.STATUS_WARNING);
			});
		}), o.hasSingleItem() && c.click(), l.addEventListener("click", function(e) {
			if (!n.html5Qrcode) throw "html5Qrcode not defined";
			l.disabled = !0, n.html5Qrcode.stop().then(function(e) {
				t.scanTypeSelector.hasMoreThanOneScanType() && n.showHideScanTypeSwapLink(!0), o.enable(), c.disabled = !1, l.style.display = "none", c.style.display = "inline-block", u && (u.reset(), u.hide()), i.removeOnCameraZoomValueChangeCallback(), i.hide(), n.insertCameraScanImageToScanRegion();
			}).catch(function(e) {
				l.disabled = !1, n.setHeaderMessage(e, ir.STATUS_WARNING);
			});
		}), n.persistedDataManager.getLastUsedCameraId()) {
			var p = n.persistedDataManager.getLastUsedCameraId();
			o.hasValue(p) ? (o.setValue(p), c.click()) : n.persistedDataManager.resetLastUsedCameraId();
		}
	}, e.prototype.createSectionSwap = function() {
		var e = this, t = b.textIfCameraScanSelected(), n = b.textIfFileScanSelected(), r = document.getElementById(this.getDashboardSectionId()), i = document.createElement("div");
		i.style.textAlign = "center";
		var a = M.createElement("span", this.getDashboardSectionSwapLinkId());
		a.style.textDecoration = "underline", a.style.cursor = "pointer", a.innerText = A.isCameraScanType(this.currentScanType) ? t : n, a.addEventListener("click", function() {
			e.sectionSwapAllowed ? (e.resetHeaderMessage(), e.fileSelectionUi.resetValue(), e.sectionSwapAllowed = !1, A.isCameraScanType(e.currentScanType) ? (e.clearScanRegion(), e.getCameraScanRegion().style.display = "none", e.fileSelectionUi.show(), a.innerText = n, e.currentScanType = d.SCAN_TYPE_FILE, e.insertFileScanImageToScanRegion()) : (e.clearScanRegion(), e.getCameraScanRegion().style.display = "block", e.fileSelectionUi.hide(), a.innerText = t, e.currentScanType = d.SCAN_TYPE_CAMERA, e.insertCameraScanImageToScanRegion(), e.startCameraScanIfPermissionExistsOnSwap()), e.sectionSwapAllowed = !0) : e.verbose && e.logger.logError("Section swap called when not allowed");
		}), i.appendChild(a), r.appendChild(i);
	}, e.prototype.startCameraScanIfPermissionExistsOnSwap = function() {
		var e = this, t = this;
		this.persistedDataManager.hasCameraPermissions() && un.hasPermissions().then(function(n) {
			if (n) {
				var r = document.getElementById(t.getCameraPermissionButtonId());
				if (!r) throw e.logger.logError("Permission button not found, fail;"), "Permission button not found";
				r.click();
			} else t.persistedDataManager.setHasPermission(!1);
		}).catch(function(e) {
			t.persistedDataManager.setHasPermission(!1);
		});
	}, e.prototype.resetHeaderMessage = function() {
		var e = this.getHeaderMessageDiv();
		e && (e.style.display = "none");
	}, e.prototype.setHeaderMessage = function(e, t) {
		t ||= ir.STATUS_DEFAULT;
		var n = typeof e == "string" ? e : e instanceof Error ? e.message || String(e) : typeof Event < "u" && e instanceof Event ? `Failed with event: ${e.type}` : String(e), r = this.getHeaderMessageDiv();
		if (r) switch (r.innerText = n, r.style.display = "block", t) {
			case ir.STATUS_SUCCESS:
				r.style.background = "rgba(106, 175, 80, 0.26)", r.style.color = "#477735";
				break;
			case ir.STATUS_WARNING:
				r.style.background = "rgba(203, 36, 49, 0.14)", r.style.color = "#cb2431";
				break;
			case ir.STATUS_DEFAULT:
			default: r.style.background = "rgba(0, 0, 0, 0)", r.style.color = "rgb(17, 17, 17)";
		}
	}, e.prototype.showHideScanTypeSwapLink = function(e) {
		this.scanTypeSelector.hasMoreThanOneScanType() && (e !== !0 && (e = !1), this.sectionSwapAllowed = e, this.getDashboardSectionSwapLink().style.display = e ? "inline-block" : "none");
	}, e.prototype.insertCameraScanImageToScanRegion = function() {
		var e = this, t = document.getElementById(this.getScanRegionId());
		this.cameraScanImage ? (t.innerHTML = "<br>", t.appendChild(this.cameraScanImage)) : (this.cameraScanImage = new Image(), this.cameraScanImage.onload = function(n) {
			t.innerHTML = "<br>", t.appendChild(e.cameraScanImage);
		}, this.cameraScanImage.width = 64, this.cameraScanImage.style.opacity = "0.8", this.cameraScanImage.src = dt, this.cameraScanImage.alt = b.cameraScanAltText());
	}, e.prototype.insertFileScanImageToScanRegion = function() {
		var e = this, t = document.getElementById(this.getScanRegionId());
		this.fileScanImage ? (t.innerHTML = "<br>", t.appendChild(this.fileScanImage)) : (this.fileScanImage = new Image(), this.fileScanImage.onload = function(n) {
			t.innerHTML = "<br>", t.appendChild(e.fileScanImage);
		}, this.fileScanImage.width = 64, this.fileScanImage.style.opacity = "0.8", this.fileScanImage.src = en, this.fileScanImage.alt = b.fileScanAltText());
	}, e.prototype.clearScanRegion = function() {
		var e = document.getElementById(this.getScanRegionId());
		e.innerHTML = "";
	}, e.prototype.getDashboardSectionId = function() {
		return `${this.elementId}__dashboard_section`;
	}, e.prototype.getDashboardSectionCameraScanRegionId = function() {
		return `${this.elementId}__dashboard_section_csr`;
	}, e.prototype.getDashboardSectionSwapLinkId = function() {
		return j.SCAN_TYPE_CHANGE_ANCHOR_ID;
	}, e.prototype.getScanRegionId = function() {
		return `${this.elementId}__scan_region`;
	}, e.prototype.getDashboardId = function() {
		return `${this.elementId}__dashboard`;
	}, e.prototype.getHeaderMessageContainerId = function() {
		return `${this.elementId}__header_message`;
	}, e.prototype.getCameraPermissionButtonId = function() {
		return j.CAMERA_PERMISSION_BUTTON_ID;
	}, e.prototype.getCameraScanRegion = function() {
		return document.getElementById(this.getDashboardSectionCameraScanRegionId());
	}, e.prototype.getDashboardSectionSwapLink = function() {
		return document.getElementById(this.getDashboardSectionSwapLinkId());
	}, e.prototype.getHeaderMessageDiv = function() {
		return document.getElementById(this.getHeaderMessageContainerId());
	}, e;
})();
export { ut as Html5Qrcode, E as Html5QrcodeScannerState, s as Html5QrcodeSupportedFormats };
