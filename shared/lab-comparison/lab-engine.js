
var createMissyLabWasm = (() => {
  var _scriptName = typeof document != 'undefined' ? document.currentScript?.src : undefined;
  if (typeof __filename != 'undefined') _scriptName = _scriptName || __filename;
  return (
function(moduleArg = {}) {
  var moduleRtn;

// include: shell.js
// The Module object: Our interface to the outside world. We import
// and export values on it. There are various ways Module can be used:
// 1. Not defined. We create it here
// 2. A function parameter, function(moduleArg) => Promise<Module>
// 3. pre-run appended it, var Module = {}; ..generated code..
// 4. External script tag defines var Module.
// We need to check if Module already exists (e.g. case 3 above).
// Substitution will be replaced with actual code on later stage of the build,
// this way Closure Compiler will not mangle it (e.g. case 4. above).
// Note that if you want to run closure, and also to use Module
// after the generated code, you will need to define   var Module = {};
// before the code. Then that object will be used in the code, and you
// can continue to use Module afterwards as well.
var Module = moduleArg;

// Set up the promise that indicates the Module is initialized
var readyPromiseResolve, readyPromiseReject;
var readyPromise = new Promise((resolve, reject) => {
  readyPromiseResolve = resolve;
  readyPromiseReject = reject;
});
["_lab_side","_lab_pair","_lab_target","_lab_crossing","_lab_crossing_evidence","_lab_richards","_lab_marker_fixture","_malloc","_free","_memory","___indirect_function_table","onRuntimeInitialized"].forEach((prop) => {
  if (!Object.getOwnPropertyDescriptor(readyPromise, prop)) {
    Object.defineProperty(readyPromise, prop, {
      get: () => abort('You are getting ' + prop + ' on the Promise object, instead of the instance. Use .then() to get called back with the instance, see the MODULARIZE docs in src/settings.js'),
      set: () => abort('You are setting ' + prop + ' on the Promise object, instead of the instance. Use .then() to get called back with the instance, see the MODULARIZE docs in src/settings.js'),
    });
  }
});

// Determine the runtime environment we are in. You can customize this by
// setting the ENVIRONMENT setting at compile time (see settings.js).

// Attempt to auto-detect the environment
var ENVIRONMENT_IS_WEB = typeof window == 'object';
var ENVIRONMENT_IS_WORKER = typeof importScripts == 'function';
// N.b. Electron.js environment is simultaneously a NODE-environment, but
// also a web environment.
var ENVIRONMENT_IS_NODE = typeof process == 'object' && typeof process.versions == 'object' && typeof process.versions.node == 'string' && process.type != 'renderer';
var ENVIRONMENT_IS_SHELL = !ENVIRONMENT_IS_WEB && !ENVIRONMENT_IS_NODE && !ENVIRONMENT_IS_WORKER;

if (ENVIRONMENT_IS_NODE) {
  // `require()` is no-op in an ESM module, use `createRequire()` to construct
  // the require()` function.  This is only necessary for multi-environment
  // builds, `-sENVIRONMENT=node` emits a static import declaration instead.
  // TODO: Swap all `require()`'s with `import()`'s?

}

// --pre-jses are emitted after the Module integration code, so that they can
// refer to Module (if they choose; they can also define Module)


// Sometimes an existing Module object exists with properties
// meant to overwrite the default module functionality. Here
// we collect those properties and reapply _after_ we configure
// the current environment's defaults to avoid having to be so
// defensive during initialization.
var moduleOverrides = Object.assign({}, Module);

var arguments_ = [];
var thisProgram = './this.program';
var quit_ = (status, toThrow) => {
  throw toThrow;
};

// `/` should be present at the end if `scriptDirectory` is not empty
var scriptDirectory = '';
function locateFile(path) {
  if (Module['locateFile']) {
    return Module['locateFile'](path, scriptDirectory);
  }
  return scriptDirectory + path;
}

// Hooks that are implemented differently in different runtime environments.
var readAsync, readBinary;

if (ENVIRONMENT_IS_NODE) {
  if (typeof process == 'undefined' || !process.release || process.release.name !== 'node') throw new Error('not compiled for this environment (did you build to HTML and try to run it not on the web, or set ENVIRONMENT to something - like node - and run it someplace else - like on the web?)');

  var nodeVersion = process.versions.node;
  var numericVersion = nodeVersion.split('.').slice(0, 3);
  numericVersion = (numericVersion[0] * 10000) + (numericVersion[1] * 100) + (numericVersion[2].split('-')[0] * 1);
  var minVersion = 160000;
  if (numericVersion < 160000) {
    throw new Error('This emscripten-generated code requires node v16.0.0 (detected v' + nodeVersion + ')');
  }

  // These modules will usually be used on Node.js. Load them eagerly to avoid
  // the complexity of lazy-loading.
  var fs = require('fs');
  var nodePath = require('path');

  scriptDirectory = __dirname + '/';

// include: node_shell_read.js
readBinary = (filename) => {
  // We need to re-wrap `file://` strings to URLs. Normalizing isn't
  // necessary in that case, the path should already be absolute.
  filename = isFileURI(filename) ? new URL(filename) : nodePath.normalize(filename);
  var ret = fs.readFileSync(filename);
  assert(ret.buffer);
  return ret;
};

readAsync = (filename, binary = true) => {
  // See the comment in the `readBinary` function.
  filename = isFileURI(filename) ? new URL(filename) : nodePath.normalize(filename);
  return new Promise((resolve, reject) => {
    fs.readFile(filename, binary ? undefined : 'utf8', (err, data) => {
      if (err) reject(err);
      else resolve(binary ? data.buffer : data);
    });
  });
};
// end include: node_shell_read.js
  if (!Module['thisProgram'] && process.argv.length > 1) {
    thisProgram = process.argv[1].replace(/\\/g, '/');
  }

  arguments_ = process.argv.slice(2);

  // MODULARIZE will export the module in the proper place outside, we don't need to export here

  quit_ = (status, toThrow) => {
    process.exitCode = status;
    throw toThrow;
  };

} else
if (ENVIRONMENT_IS_SHELL) {

  if ((typeof process == 'object' && typeof require === 'function') || typeof window == 'object' || typeof importScripts == 'function') throw new Error('not compiled for this environment (did you build to HTML and try to run it not on the web, or set ENVIRONMENT to something - like node - and run it someplace else - like on the web?)');

} else

// Note that this includes Node.js workers when relevant (pthreads is enabled).
// Node.js workers are detected as a combination of ENVIRONMENT_IS_WORKER and
// ENVIRONMENT_IS_NODE.
if (ENVIRONMENT_IS_WEB || ENVIRONMENT_IS_WORKER) {
  if (ENVIRONMENT_IS_WORKER) { // Check worker, not web, since window could be polyfilled
    scriptDirectory = self.location.href;
  } else if (typeof document != 'undefined' && document.currentScript) { // web
    scriptDirectory = document.currentScript.src;
  }
  // When MODULARIZE, this JS may be executed later, after document.currentScript
  // is gone, so we saved it, and we use it here instead of any other info.
  if (_scriptName) {
    scriptDirectory = _scriptName;
  }
  // blob urls look like blob:http://site.com/etc/etc and we cannot infer anything from them.
  // otherwise, slice off the final part of the url to find the script directory.
  // if scriptDirectory does not contain a slash, lastIndexOf will return -1,
  // and scriptDirectory will correctly be replaced with an empty string.
  // If scriptDirectory contains a query (starting with ?) or a fragment (starting with #),
  // they are removed because they could contain a slash.
  if (scriptDirectory.startsWith('blob:')) {
    scriptDirectory = '';
  } else {
    scriptDirectory = scriptDirectory.substr(0, scriptDirectory.replace(/[?#].*/, '').lastIndexOf('/')+1);
  }

  if (!(typeof window == 'object' || typeof importScripts == 'function')) throw new Error('not compiled for this environment (did you build to HTML and try to run it not on the web, or set ENVIRONMENT to something - like node - and run it someplace else - like on the web?)');

  {
// include: web_or_worker_shell_read.js
readAsync = (url) => {
    assert(!isFileURI(url), "readAsync does not work with file:// URLs");
    return fetch(url, { credentials: 'same-origin' })
      .then((response) => {
        if (response.ok) {
          return response.arrayBuffer();
        }
        return Promise.reject(new Error(response.status + ' : ' + response.url));
      })
  };
// end include: web_or_worker_shell_read.js
  }
} else
{
  throw new Error('environment detection error');
}

var out = Module['print'] || console.log.bind(console);
var err = Module['printErr'] || console.error.bind(console);

// Merge back in the overrides
Object.assign(Module, moduleOverrides);
// Free the object hierarchy contained in the overrides, this lets the GC
// reclaim data used.
moduleOverrides = null;
checkIncomingModuleAPI();

// Emit code to handle expected values on the Module object. This applies Module.x
// to the proper local x. This has two benefits: first, we only emit it if it is
// expected to arrive, and second, by using a local everywhere else that can be
// minified.

if (Module['arguments']) arguments_ = Module['arguments'];legacyModuleProp('arguments', 'arguments_');

if (Module['thisProgram']) thisProgram = Module['thisProgram'];legacyModuleProp('thisProgram', 'thisProgram');

// perform assertions in shell.js after we set up out() and err(), as otherwise if an assertion fails it cannot print the message
// Assertions on removed incoming Module JS APIs.
assert(typeof Module['memoryInitializerPrefixURL'] == 'undefined', 'Module.memoryInitializerPrefixURL option was removed, use Module.locateFile instead');
assert(typeof Module['pthreadMainPrefixURL'] == 'undefined', 'Module.pthreadMainPrefixURL option was removed, use Module.locateFile instead');
assert(typeof Module['cdInitializerPrefixURL'] == 'undefined', 'Module.cdInitializerPrefixURL option was removed, use Module.locateFile instead');
assert(typeof Module['filePackagePrefixURL'] == 'undefined', 'Module.filePackagePrefixURL option was removed, use Module.locateFile instead');
assert(typeof Module['read'] == 'undefined', 'Module.read option was removed');
assert(typeof Module['readAsync'] == 'undefined', 'Module.readAsync option was removed (modify readAsync in JS)');
assert(typeof Module['readBinary'] == 'undefined', 'Module.readBinary option was removed (modify readBinary in JS)');
assert(typeof Module['setWindowTitle'] == 'undefined', 'Module.setWindowTitle option was removed (modify emscripten_set_window_title in JS)');
assert(typeof Module['TOTAL_MEMORY'] == 'undefined', 'Module.TOTAL_MEMORY has been renamed Module.INITIAL_MEMORY');
legacyModuleProp('asm', 'wasmExports');
legacyModuleProp('readAsync', 'readAsync');
legacyModuleProp('readBinary', 'readBinary');
legacyModuleProp('setWindowTitle', 'setWindowTitle');
var IDBFS = 'IDBFS is no longer included by default; build with -lidbfs.js';
var PROXYFS = 'PROXYFS is no longer included by default; build with -lproxyfs.js';
var WORKERFS = 'WORKERFS is no longer included by default; build with -lworkerfs.js';
var FETCHFS = 'FETCHFS is no longer included by default; build with -lfetchfs.js';
var ICASEFS = 'ICASEFS is no longer included by default; build with -licasefs.js';
var JSFILEFS = 'JSFILEFS is no longer included by default; build with -ljsfilefs.js';
var OPFS = 'OPFS is no longer included by default; build with -lopfs.js';

var NODEFS = 'NODEFS is no longer included by default; build with -lnodefs.js';

assert(!ENVIRONMENT_IS_WORKER, 'worker environment detected but not enabled at build time.  Add `worker` to `-sENVIRONMENT` to enable.');

assert(!ENVIRONMENT_IS_SHELL, 'shell environment detected but not enabled at build time.  Add `shell` to `-sENVIRONMENT` to enable.');

// end include: shell.js

// include: preamble.js
// === Preamble library stuff ===

// Documentation for the public APIs defined in this file must be updated in:
//    site/source/docs/api_reference/preamble.js.rst
// A prebuilt local version of the documentation is available at:
//    site/build/text/docs/api_reference/preamble.js.txt
// You can also build docs locally as HTML or other formats in site/
// An online HTML version (which may be of a different version of Emscripten)
//    is up at http://kripken.github.io/emscripten-site/docs/api_reference/preamble.js.html

var wasmBinary = Module['wasmBinary'];legacyModuleProp('wasmBinary', 'wasmBinary');

if (typeof WebAssembly != 'object') {
  err('no native wasm support detected');
}

// include: base64Utils.js
// Converts a string of base64 into a byte array (Uint8Array).
function intArrayFromBase64(s) {
  if (typeof ENVIRONMENT_IS_NODE != 'undefined' && ENVIRONMENT_IS_NODE) {
    var buf = Buffer.from(s, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.length);
  }

  var decoded = atob(s);
  var bytes = new Uint8Array(decoded.length);
  for (var i = 0 ; i < decoded.length ; ++i) {
    bytes[i] = decoded.charCodeAt(i);
  }
  return bytes;
}

// If filename is a base64 data URI, parses and returns data (Buffer on node,
// Uint8Array otherwise). If filename is not a base64 data URI, returns undefined.
function tryParseAsDataURI(filename) {
  if (!isDataURI(filename)) {
    return;
  }

  return intArrayFromBase64(filename.slice(dataURIPrefix.length));
}
// end include: base64Utils.js
// Wasm globals

var wasmMemory;

//========================================
// Runtime essentials
//========================================

// whether we are quitting the application. no code should run after this.
// set in exit() and abort()
var ABORT = false;

// set by exit() and abort().  Passed to 'onExit' handler.
// NOTE: This is also used as the process return code code in shell environments
// but only when noExitRuntime is false.
var EXITSTATUS;

// In STRICT mode, we only define assert() when ASSERTIONS is set.  i.e. we
// don't define it at all in release modes.  This matches the behaviour of
// MINIMAL_RUNTIME.
// TODO(sbc): Make this the default even without STRICT enabled.
/** @type {function(*, string=)} */
function assert(condition, text) {
  if (!condition) {
    abort('Assertion failed' + (text ? ': ' + text : ''));
  }
}

// We used to include malloc/free by default in the past. Show a helpful error in
// builds with assertions.

// Memory management

var HEAP,
/** @type {!Int8Array} */
  HEAP8,
/** @type {!Uint8Array} */
  HEAPU8,
/** @type {!Int16Array} */
  HEAP16,
/** @type {!Uint16Array} */
  HEAPU16,
/** @type {!Int32Array} */
  HEAP32,
/** @type {!Uint32Array} */
  HEAPU32,
/** @type {!Float32Array} */
  HEAPF32,
/** @type {!Float64Array} */
  HEAPF64;

// include: runtime_shared.js
function updateMemoryViews() {
  var b = wasmMemory.buffer;
  Module['HEAP8'] = HEAP8 = new Int8Array(b);
  Module['HEAP16'] = HEAP16 = new Int16Array(b);
  Module['HEAPU8'] = HEAPU8 = new Uint8Array(b);
  Module['HEAPU16'] = HEAPU16 = new Uint16Array(b);
  Module['HEAP32'] = HEAP32 = new Int32Array(b);
  Module['HEAPU32'] = HEAPU32 = new Uint32Array(b);
  Module['HEAPF32'] = HEAPF32 = new Float32Array(b);
  Module['HEAPF64'] = HEAPF64 = new Float64Array(b);
}

// end include: runtime_shared.js
assert(!Module['STACK_SIZE'], 'STACK_SIZE can no longer be set at runtime.  Use -sSTACK_SIZE at link time')

assert(typeof Int32Array != 'undefined' && typeof Float64Array !== 'undefined' && Int32Array.prototype.subarray != undefined && Int32Array.prototype.set != undefined,
       'JS engine does not provide full typed array support');

// If memory is defined in wasm, the user can't provide it, or set INITIAL_MEMORY
assert(!Module['wasmMemory'], 'Use of `wasmMemory` detected.  Use -sIMPORTED_MEMORY to define wasmMemory externally');
assert(!Module['INITIAL_MEMORY'], 'Detected runtime INITIAL_MEMORY setting.  Use -sIMPORTED_MEMORY to define wasmMemory dynamically');

// include: runtime_stack_check.js
// Initializes the stack cookie. Called at the startup of main and at the startup of each thread in pthreads mode.
function writeStackCookie() {
  var max = _emscripten_stack_get_end();
  assert((max & 3) == 0);
  // If the stack ends at address zero we write our cookies 4 bytes into the
  // stack.  This prevents interference with SAFE_HEAP and ASAN which also
  // monitor writes to address zero.
  if (max == 0) {
    max += 4;
  }
  // The stack grow downwards towards _emscripten_stack_get_end.
  // We write cookies to the final two words in the stack and detect if they are
  // ever overwritten.
  HEAPU32[((max)>>2)] = 0x02135467;
  HEAPU32[(((max)+(4))>>2)] = 0x89BACDFE;
  // Also test the global address 0 for integrity.
  HEAPU32[((0)>>2)] = 1668509029;
}

function checkStackCookie() {
  if (ABORT) return;
  var max = _emscripten_stack_get_end();
  // See writeStackCookie().
  if (max == 0) {
    max += 4;
  }
  var cookie1 = HEAPU32[((max)>>2)];
  var cookie2 = HEAPU32[(((max)+(4))>>2)];
  if (cookie1 != 0x02135467 || cookie2 != 0x89BACDFE) {
    abort(`Stack overflow! Stack cookie has been overwritten at ${ptrToString(max)}, expected hex dwords 0x89BACDFE and 0x2135467, but received ${ptrToString(cookie2)} ${ptrToString(cookie1)}`);
  }
  // Also test the global address 0 for integrity.
  if (HEAPU32[((0)>>2)] != 0x63736d65 /* 'emsc' */) {
    abort('Runtime error: The application has corrupted its heap memory area (address zero)!');
  }
}
// end include: runtime_stack_check.js
var __ATPRERUN__  = []; // functions called before the runtime is initialized
var __ATINIT__    = []; // functions called during startup
var __ATEXIT__    = []; // functions called during shutdown
var __ATPOSTRUN__ = []; // functions called after the main() is called

var runtimeInitialized = false;

function preRun() {
  var preRuns = Module['preRun'];
  if (preRuns) {
    if (typeof preRuns == 'function') preRuns = [preRuns];
    preRuns.forEach(addOnPreRun);
  }
  callRuntimeCallbacks(__ATPRERUN__);
}

function initRuntime() {
  assert(!runtimeInitialized);
  runtimeInitialized = true;

  checkStackCookie();

  
if (!Module['noFSInit'] && !FS.initialized)
  FS.init();
FS.ignorePermissions = false;

TTY.init();
  callRuntimeCallbacks(__ATINIT__);
}

function postRun() {
  checkStackCookie();

  var postRuns = Module['postRun'];
  if (postRuns) {
    if (typeof postRuns == 'function') postRuns = [postRuns];
    postRuns.forEach(addOnPostRun);
  }

  callRuntimeCallbacks(__ATPOSTRUN__);
}

function addOnPreRun(cb) {
  __ATPRERUN__.unshift(cb);
}

function addOnInit(cb) {
  __ATINIT__.unshift(cb);
}

function addOnExit(cb) {
}

function addOnPostRun(cb) {
  __ATPOSTRUN__.unshift(cb);
}

// include: runtime_math.js
// https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/imul

// https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/fround

// https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/clz32

// https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/trunc

assert(Math.imul, 'This browser does not support Math.imul(), build with LEGACY_VM_SUPPORT or POLYFILL_OLD_MATH_FUNCTIONS to add in a polyfill');
assert(Math.fround, 'This browser does not support Math.fround(), build with LEGACY_VM_SUPPORT or POLYFILL_OLD_MATH_FUNCTIONS to add in a polyfill');
assert(Math.clz32, 'This browser does not support Math.clz32(), build with LEGACY_VM_SUPPORT or POLYFILL_OLD_MATH_FUNCTIONS to add in a polyfill');
assert(Math.trunc, 'This browser does not support Math.trunc(), build with LEGACY_VM_SUPPORT or POLYFILL_OLD_MATH_FUNCTIONS to add in a polyfill');
// end include: runtime_math.js
// A counter of dependencies for calling run(). If we need to
// do asynchronous work before running, increment this and
// decrement it. Incrementing must happen in a place like
// Module.preRun (used by emcc to add file preloading).
// Note that you can add dependencies in preRun, even though
// it happens right before run - run will be postponed until
// the dependencies are met.
var runDependencies = 0;
var runDependencyWatcher = null;
var dependenciesFulfilled = null; // overridden to take different actions when all run dependencies are fulfilled
var runDependencyTracking = {};

function getUniqueRunDependency(id) {
  var orig = id;
  while (1) {
    if (!runDependencyTracking[id]) return id;
    id = orig + Math.random();
  }
}

function addRunDependency(id) {
  runDependencies++;

  Module['monitorRunDependencies']?.(runDependencies);

  if (id) {
    assert(!runDependencyTracking[id]);
    runDependencyTracking[id] = 1;
    if (runDependencyWatcher === null && typeof setInterval != 'undefined') {
      // Check for missing dependencies every few seconds
      runDependencyWatcher = setInterval(() => {
        if (ABORT) {
          clearInterval(runDependencyWatcher);
          runDependencyWatcher = null;
          return;
        }
        var shown = false;
        for (var dep in runDependencyTracking) {
          if (!shown) {
            shown = true;
            err('still waiting on run dependencies:');
          }
          err(`dependency: ${dep}`);
        }
        if (shown) {
          err('(end of list)');
        }
      }, 10000);
    }
  } else {
    err('warning: run dependency added without ID');
  }
}

function removeRunDependency(id) {
  runDependencies--;

  Module['monitorRunDependencies']?.(runDependencies);

  if (id) {
    assert(runDependencyTracking[id]);
    delete runDependencyTracking[id];
  } else {
    err('warning: run dependency removed without ID');
  }
  if (runDependencies == 0) {
    if (runDependencyWatcher !== null) {
      clearInterval(runDependencyWatcher);
      runDependencyWatcher = null;
    }
    if (dependenciesFulfilled) {
      var callback = dependenciesFulfilled;
      dependenciesFulfilled = null;
      callback(); // can add another dependenciesFulfilled
    }
  }
}

/** @param {string|number=} what */
function abort(what) {
  Module['onAbort']?.(what);

  what = 'Aborted(' + what + ')';
  // TODO(sbc): Should we remove printing and leave it up to whoever
  // catches the exception?
  err(what);

  ABORT = true;

  // Use a wasm runtime error, because a JS error might be seen as a foreign
  // exception, which means we'd run destructors on it. We need the error to
  // simply make the program stop.
  // FIXME This approach does not work in Wasm EH because it currently does not assume
  // all RuntimeErrors are from traps; it decides whether a RuntimeError is from
  // a trap or not based on a hidden field within the object. So at the moment
  // we don't have a way of throwing a wasm trap from JS. TODO Make a JS API that
  // allows this in the wasm spec.

  // Suppress closure compiler warning here. Closure compiler's builtin extern
  // definition for WebAssembly.RuntimeError claims it takes no arguments even
  // though it can.
  // TODO(https://github.com/google/closure-compiler/pull/3913): Remove if/when upstream closure gets fixed.
  /** @suppress {checkTypes} */
  var e = new WebAssembly.RuntimeError(what);

  readyPromiseReject(e);
  // Throw the error whether or not MODULARIZE is set because abort is used
  // in code paths apart from instantiation where an exception is expected
  // to be thrown when abort is called.
  throw e;
}

// include: memoryprofiler.js
// end include: memoryprofiler.js
// include: URIUtils.js
// Prefix of data URIs emitted by SINGLE_FILE and related options.
var dataURIPrefix = 'data:application/octet-stream;base64,';

/**
 * Indicates whether filename is a base64 data URI.
 * @noinline
 */
var isDataURI = (filename) => filename.startsWith(dataURIPrefix);

/**
 * Indicates whether filename is delivered via file protocol (as opposed to http/https)
 * @noinline
 */
var isFileURI = (filename) => filename.startsWith('file://');
// end include: URIUtils.js
function createExportWrapper(name, nargs) {
  return (...args) => {
    assert(runtimeInitialized, `native function \`${name}\` called before runtime initialization`);
    var f = wasmExports[name];
    assert(f, `exported native function \`${name}\` not found`);
    // Only assert for too many arguments. Too few can be valid since the missing arguments will be zero filled.
    assert(args.length <= nargs, `native function \`${name}\` called with ${args.length} args but expects ${nargs}`);
    return f(...args);
  };
}

// include: runtime_exceptions.js
// end include: runtime_exceptions.js
function findWasmBinary() {
    var f = 'data:application/octet-stream;base64,AGFzbQEAAAABswItYAF/AX9gA39/fwF/YAJ/fwF/YAF/AGAAAX9gAn9/AGABfAF8YAF/AXxgBH9/f38Bf2ADf35/AX5gA39/fwBgAABgAn9+AX9gBX9/f39/AX9gA39/fgF/YAF8AX9gBn9/f39/fwBgB39/f39/f38AYAV/f39/fwBgBH9/f38AYAN8fn4BfGABfABgAX4Bf2AGf3x/f39/AX9gAn5/AX9gBH9+fn8AYAJ/fwF8YAZ/f39/fH8Bf2AHf39/f3x/fwF/YAZ/f39/f38Bf2AFf398fH8Bf2ADf39/AX5gAn98AXxgAAF8YAJ8fAF8YAJ+fwF8YAN8fH8BfGACfH8BfGAHf39/f39/fwF/YAN+f38Bf2ABfAF+YAJ+fgF8YAR/f39+AX9gBH9/fn8BfmAEf35/fwF/ApACCgNlbnYEZXhpdAADA2VudhVfZW1zY3JpcHRlbl9tZW1jcHlfanMACgNlbnYQX19zeXNjYWxsX29wZW5hdAAIA2VudhFfX3N5c2NhbGxfZmNudGw2NAABA2Vudg9fX3N5c2NhbGxfaW9jdGwAARZ3YXNpX3NuYXBzaG90X3ByZXZpZXcxCGZkX3dyaXRlAAgWd2FzaV9zbmFwc2hvdF9wcmV2aWV3MQdmZF9yZWFkAAgWd2FzaV9zbmFwc2hvdF9wcmV2aWV3MQhmZF9jbG9zZQAAA2VudhZlbXNjcmlwdGVuX3Jlc2l6ZV9oZWFwAAAWd2FzaV9zbmFwc2hvdF9wcmV2aWV3MQdmZF9zZWVrAA0DpQGjAQsHBwcaBxscHRAIHhEREBIDAwQFAgATBQoKAgYMBQAAHwwOBQMEAAMgBgcHBg8UIRUGAwAAAAAAAAAAAAMBAAEJAQEAAAICAQACAgICAAADAQIDAwcGBgYPCQEECwAiDxYWBiMkFBUEBAQLAAkCAgIAAAIAAiUNJgoAEycYGBIBFwUoCAEAAQIEAAABAwICBRkZKQMECwQEBAMABA4qKwgNDSwEBQFwAQ0NBQcBAYICgIACBhcEfwFBgIAEC38BQQALfwFBAAt/AUEACwf6AxoGbWVtb3J5AgARX193YXNtX2NhbGxfY3RvcnMACgxsYWJfY3Jvc3NpbmcAEBVsYWJfY3Jvc3NpbmdfZXZpZGVuY2UAERJsYWJfbWFya2VyX2ZpeHR1cmUAEgxsYWJfcmljaGFyZHMAFAhsYWJfcGFpcgAVCGxhYl9zaWRlABgKbGFiX3RhcmdldAAZBGZyZWUAlgEGbWFsbG9jAJQBBmZmbHVzaAA+GV9faW5kaXJlY3RfZnVuY3Rpb25fdGFibGUBAAhzdHJlcnJvcgB6F19lbXNjcmlwdGVuX3RlbXByZXRfc2V0AJ0BF19lbXNjcmlwdGVuX3RlbXByZXRfZ2V0AJ4BFWVtc2NyaXB0ZW5fc3RhY2tfaW5pdACfARllbXNjcmlwdGVuX3N0YWNrX2dldF9mcmVlAKABGWVtc2NyaXB0ZW5fc3RhY2tfZ2V0X2Jhc2UAoQEYZW1zY3JpcHRlbl9zdGFja19nZXRfZW5kAKIBGV9lbXNjcmlwdGVuX3N0YWNrX3Jlc3RvcmUAowEXX2Vtc2NyaXB0ZW5fc3RhY2tfYWxsb2MApAEcZW1zY3JpcHRlbl9zdGFja19nZXRfY3VycmVudAClAQtkeW5DYWxsX2lpagCpAQxkeW5DYWxsX2lpaWoAqgEMZHluQ2FsbF9qaWppAKsBCRUBAEEBCwwrLC1KS0xOdXaKAYsBjgEMAQIK6e0DowEHABCfARB0C4MEAwZ/A34BfCMAQbABayIBJAAgAUHwAGpBGGoiAkIANwMAIAFBhAFqQQE6AAAgAUGQAWoiA0IBNwMAIAFB8ABqQTBqIABBMGopAAA3AwAgAUHwAGpBKGoiBCAAQShqKQAAIgc3AwAgAUL/////////dzcDYCABQQE2AmwgASAAKAAAIABBGGooAABBA3RqNgJwAkACQAJAQgAgByAHUBunIgVBAUgNACADQRBqIQYDQCADKQMAIgcgBCkDAHxCf3whCCABNAJsIgkgB1MNAiAJIAhVDQICQAJAIAErA2AgASgCcCAGKQMAIAkgB31+IAIpAwB8p0EDdGorAABkRQ0AIAEgASsDYDkDqAEMAQsgAykDACIHIAQpAwB8Qn98IQggATQCbCIJIAdTDQQgCSAIVQ0EIAEgASgCcCAGKQMAIAkgB31+IAIpAwB8p0EDdGorAAA5A6gBCyABIAErA6gBOQNgIAEgASgCbCIAQQFqNgJsIAAgBUcNAAsLIAErA2AhCiABQbABaiQAIAoPCyABQSBqIAg3AwAgAUEYaiAHNwMAIAFBEGpBATYCACABIAk3AwggAUGAgAQ2AgBBmMEEIAEQHQALIAFB0ABqIAg3AwAgAUHIAGogBzcDACABQcAAakEBNgIAIAEgCTcDOCABQYCABDYCMEGYwQQgAUEwahAdAAuFBAMGfwN+AXwjAEGwAWsiASQAIAFB8ABqQRhqIgJCADcDACABQYQBakEBOgAAIAFBkAFqIgNCATcDACABQfAAakEwaiAAQTBqKQAANwMAIAFB8ABqQShqIgQgAEEoaikAACIHNwMAIAFC//////////f/ADcDYCABQQE2AmwgASAAKAAAIABBGGooAABBA3RqNgJwAkACQAJAQgAgByAHUBunIgVBAUgNACADQRBqIQYDQCADKQMAIgcgBCkDAHxCf3whCCABNAJsIgkgB1MNAiAJIAhVDQICQAJAIAErA2AgASgCcCAGKQMAIAkgB31+IAIpAwB8p0EDdGorAABjRQ0AIAEgASsDYDkDqAEMAQsgAykDACIHIAQpAwB8Qn98IQggATQCbCIJIAdTDQQgCSAIVQ0EIAEgASgCcCAGKQMAIAkgB31+IAIpAwB8p0EDdGorAAA5A6gBCyABIAErA6gBOQNgIAEgASgCbCIAQQFqNgJsIAAgBUcNAAsLIAErA2AhCiABQbABaiQAIAoPCyABQSBqIAg3AwAgAUEYaiAHNwMAIAFBEGpBATYCACABIAk3AwggAUGAgAQ2AgBB2MEEIAEQHQALIAFB0ABqIAg3AwAgAUHIAGogBzcDACABQcAAakEBNgIAIAEgCTcDOCABQYCABDYCMEHYwQQgAUEwahAdAAvYAgMGfwN+AXwjAEHwAGsiASQAIAFBOGpBGGoiAkIANwMAIAFBzABqQQE6AAAgAUHYAGoiA0IBNwMAIAFBOGpBMGogAEEwaikAADcDACABQThqQShqIgQgAEEoaikAACIHNwMAIAFCADcDKCABQQE2AjQgASAAKAAAIABBGGooAABBA3RqNgI4AkACQEIAIAcgB1AbpyIFQQFIDQAgA0EQaiEGA0AgAykDACIHIAQpAwB8Qn98IQggATQCNCIJIAdTDQIgCSAIVQ0CIAErAyghCiABIAEoAjQiAEEBajYCNCABIAogASgCOCAGKQMAIAkgB31+IAIpAwB8p0EDdGorAACgOQMoIAAgBUcNAAsLIAErAyghCiABQfAAaiQAIAoPCyABQSBqIAg3AwAgAUEYaiAHNwMAIAFBEGpBATYCACABIAk3AwggAUGAgAQ2AgBBmMIEIAEQHQALzAEDA38CfgF8IwBBwABrIgIkACACQgA3AzAgAkEBNgI8AkACQCABKAAAIgNBAUgNAANAIAE0AAAhBSACNAI8IgZCAVMNAiAGIAVVDQIgAisDMCEHIAIgAigCPCIEQQFqNgI8IAIgByAAIAZCf3ynQQN0aisAAKA5AzAgBCADRw0ACwsgAisDMCEHIAJBwABqJAAgBw8LIAJBIGogBTcDACACQRhqQgE3AwAgAkEQakEBNgIAIAIgBjcDCCACQYCABDYCAEHYwgQgAhAdAAsmAgF/AXwjAEEQayIBJAAgASAAKwAAECUiAjkDCCABQRBqJAAgAgswAQF/IwBBEGsiBiQAIAYgACABIAIgAyAEIAUgBkEEahARIgU2AgAgBkEQaiQAIAULygoDBn8BfgF8IwBB8AJrIgckABAcIQgQHEIMECYhCRAcQgwQJiEKIAVCADcAACAHQQE2AsACIAdBBDYCxAIgB0ECNgK8AiAHQQM2ArgCIAdBBTYCsAIgB0EANgKkAiAHQQA2AqgCIAdBAzYCrAIgB0EBNgLgAiAHQQE2AtwCAkACQAJAAkACQAJAQQANAEIBQgRZDQAgCUEFNgAAIAcgBygC3AJBAWoiCzYC3AIgC6wiDUIBUw0BIA1CBFkNASAJIA1Cf3ynQQJ0akEANgAAIAcgBygC3AJBAWoiCzYC3AIgC6wiDUIBUw0CIA1CBFkNAiAJIA1Cf3ynQQJ0akEANgAAIAdBATYC5AIgB0EBNgLUAiAHQQE2AsgCIAcgBygC3AJBAWo2AtwCA0AgBygCyAIiC0ECdCAGakF8aiAHKALUAiIMQQJ0IAlqQXxqKAAANgAAIAcgDEEBajYC1AIgByALQQFqNgLIAiALQQNHDQALIAdBATYCtAICQAJAIABBAUgNAANAAkAgBygCtAJBAnQgA2pBfGooAABFDQAgByAHKAKoAkEBajYCqAICQCAHKAK0AkEDdCACakF4aisAACAEZkUNACAHQQE2AtgCIAdBATYC6AJBAA0IQgFCBFkNCCAKQQI2AAAgByAHKALYAkEBaiILNgLYAiALrCINQgFTDQkgDUIEWQ0JIAogDUJ/fKdBAnRqIAcoAqQCNgAAIAcgBygC2AJBAWoiCzYC2AIgC6wiDUIBUw0KIA1CBFkNCiAKIA1Cf3ynQQJ0aiAHKAK0AjYAACAHQQE2AuwCIAdBATYCzAIgB0EBNgLQAiAHIAcoAtgCQQFqNgLYAgNAIAcoAtACIgtBAnQgBmpBfGogBygCzAIiDEECdCAKakF8aigAADYAACAHIAxBAWo2AswCIAcgC0EBajYC0AIgC0EDRw0ACyAHKAKkAkUNBAJAIAcoArQCQQJ0IAFqQXxqKAAAIAcoAqQCQQJ0IAFqQXxqKAAAa0EBRg0AIAZBAzYAAAwFCyAFIAEgBygCpAJBf2oiC0ECdGooAAC3IAQgAiALQQN0aisAACIOoSAHKAK0AkEDdCACakF4aisAACAOoaOgOQAAIAZBATYAACAHQQE2AqwCDAQLIAcgBygCtAI2AqQCCyAHIAcoArQCIgtBAWo2ArQCIAsgAEcNAAsLIAYgBygCpAI2AAQgBygCqAJBAkgNACAGQQQ2AAAgB0ECNgKsAgsCQCAJRQ0AIAggCRAnCwJAIApFDQAgCCAKECcLIAcoAqwCIQsgB0HwAmokACALDwsgB0EgakIDNwMAIAdBGGpCATcDACAHQRBqQQE2AgAgB0IBNwMIIAdBvIYENgIAQciSBCAHEB0ACyAHQdAAakIDNwMAIAdByABqQgE3AwAgB0HAAGpBATYCACAHIA03AzggB0G8hgQ2AjBByJIEIAdBMGoQHQALIAdBgAFqQgM3AwAgB0H4AGpCATcDACAHQfAAakEBNgIAIAcgDTcDaCAHQbyGBDYCYEHIkgQgB0HgAGoQHQALIAdBsAFqQgM3AwAgB0GoAWpCATcDACAHQaABakEBNgIAIAdCATcDmAEgB0H3hQQ2ApABQYiTBCAHQZABahAdAAsgB0HgAWpCAzcDACAHQdgBakIBNwMAIAdB0AFqQQE2AgAgByANNwPIASAHQfeFBDYCwAFBiJMEIAdBwAFqEB0ACyAHQZACakIDNwMAIAdBiAJqQgE3AwAgB0GAAmpBATYCACAHIA03A/gBIAdB94UENgLwAUGIkwQgB0HwAWoQHQAL0Q0DBH8CfgF8IwBBsARrIgYkABAcIQcQHEIYECYhCCAGQQE2AvgDIAZBATYCqAMDQCAGKAL4AyIJQQN0IAFqQXhqQgA3AAAgBiAJQQFqNgL4AyAJQeMARw0ACyAGQQE2ApAEA0AgBigCkAQiCUEDdCACakF4akIANwAAIAYgCUEBajYCkAQgCUHjAEcNAAsgBkEBNgKMBANAIAYoAowEIglBA3QgA2pBeGpCADcAACAGIAlBAWo2AowEIAlBBUcNAAsgBkEBNgKIBANAIAYoAogEIglBA3QgBGpBeGpCADcAACAGIAlBAWo2AogEIAlBBUcNAAsgBkEBNgKEBANAIAYoAoQEIglBA3QgBWpBeGpCADcAACAGIAlBAWo2AoQEIAlBA0cNAAsCQAJAAkACQAJAAkACQAJAAkACQCAAQQFIDQAgAEEDSg0AIACsIgpCAVMNASAKQgRZDQEgBiAKQn98p0EDdEGgkwRqKwMAOQPoAyAKQgFTDQIgCkIEWQ0CIAYgCkJ/fKdBA3RB4JMEaisDADkD8AMgCkIBUw0DIApCBFkNAyAGQQE2ApgEIAZBATYClAQgBiAKQn98p0EDdEHAkwRqKwMAOQPgA0EADQRCAUIEWQ0EIAggBisD6AM5AAAgBiAGKAKUBEEBaiIJNgKUBCAJrCIKQgFTDQUgCkIEWQ0FIAggCkJ/fKdBA3RqIAYrA/ADOQAAIAYgBigClARBAWoiCTYClAQgCawiCkIBUw0GIApCBFkNBiAIIApCf3ynQQN0aiAGKwPgAzkAACAGQQE2ApwEIAZBATYC/AMgBkEBNgKABCAGIAYoApQEQQFqNgKUBANAIAYoAoAEIglBA3QgBWpBeGogBigC/AMiAEEDdCAIakF4aisAADkAACAGIABBAWo2AvwDIAYgCUEBajYCgAQgCUEDRw0ACyAGQQE2AqwDA0AgBjQCrAMiCkIBUw0IIApC5ABZDQggASAKQn98p0EDdGogBigCrANBf2q3RAAAAAAAAOA/okQAAAAAAADwP6A5AAAgBjQCrAMiCkIBUw0JIApC5ABZDQkgBjQCrAMiC0IBUw0KIAtC5ABZDQogAiAKQn98p0EDdGpEAAAAAAAAWUAgBisD6AMgASALQn98p0EDdGorAAChIAYrA/ADoxA2RAAAAAAAAPA/oCAGKwPgAxBoo0QAAAAAAAAkQKA5AAAgBiAGKAKsAyIJQQFqNgKsAyAJQeMARw0ACyAGQoCAgICAgICSwAA3A6gEIAZCgICAgICAwKzAADcDoAQgBkHoA2ogBkHwA2ogBkHgA2ogBkGgBGogBkGoBGogAxATIAZB4wAgASACIAZBsANqEBQiCTYCqAMgCQ0AAkACQCAGQdgDaisDACIMRAAAAAAAAD5AZg0AIAwgBkHQA2orAwCgRAAAAAAAAD5AZUUNAQsgBkEDNgKoAwwBCyAGQbADakEIciAGQcADaiAGQcgDaiAGQdADaiAGQdgDaiAEEBMgBCAGKwOwAzkAIAsCQCAIRQ0AIAcgCBAnCyAGKAKoAyEJIAZBsARqJAAgCQ8LIAZBIGpCAzcDACAGQRhqQgE3AwAgBkEQakEBNgIAIAYgCjcDCCAGQbyABDYCAEGolAQgBhAdAAsgBkHQAGpCAzcDACAGQcgAakIBNwMAIAZBwABqQQE2AgAgBiAKNwM4IAZByoAENgIwQeiUBCAGQTBqEB0ACyAGQYABakIDNwMAIAZB+ABqQgE3AwAgBkHwAGpBATYCACAGIAo3A2ggBkHRgAQ2AmBBqJUEIAZB4ABqEB0ACyAGQbABakIDNwMAIAZBqAFqQgE3AwAgBkGgAWpBATYCACAGQgE3A5gBIAZBsoUENgKQAUHolQQgBkGQAWoQHQALIAZB4AFqQgM3AwAgBkHYAWpCATcDACAGQdABakEBNgIAIAYgCjcDyAEgBkGyhQQ2AsABQeiVBCAGQcABahAdAAsgBkGQAmpCAzcDACAGQYgCakIBNwMAIAZBgAJqQQE2AgAgBiAKNwP4ASAGQbKFBDYC8AFB6JUEIAZB8AFqEB0ACyAGQcACakLjADcDACAGQbgCakIBNwMAIAZBsAJqQQE2AgAgBiAKNwOoAiAGQaGABDYCoAJBqJYEIAZBoAJqEB0ACyAGQfACakLjADcDACAGQegCakIBNwMAIAZB4AJqQQE2AgAgBiAKNwPYAiAGQYSABDYC0AJB6JYEIAZB0AJqEB0ACyAGQaADakLjADcDACAGQZgDakIBNwMAIAZBkANqQQE2AgAgBiALNwOIAyAGQaGABDYCgANBqJcEIAZBgANqEB0AC60HAwF/AX4EfCMAQaACayIGJAAgBkEBNgKEAiAGQQE2AogCAkACQAJAAkBBAA0AQgFCA1kNACAGRAAAAAAAAD5AIAQrAAChIAMrAACjOQPwASAGIAYoAoQCQQFqIgQ2AoQCIASsIgdCAVMNASAHQgNZDQEgBkHwAWogB0J/fKdBA3RqQrPmzJmz5szxPzcDACAGQQE2AowCIAZBATYC7AEgBkEBNgKQAiAGQQI2ApQCIAZBATYC6AEgBiAGKAKEAkEBajYChAICQEEADQADQCAGKALoASIEQQN0IAZB0AFqakF4aiAGKALsASIDQQN0IAZB8AFqakF4aisDADkDACAGIANBAWo2AuwBIAYgBEEBajYC6AEgBEECRw0ACwsgBkEBNgLMAQNAIAY0AswBIgdCAVMNAyAHQgNZDQMgBiAGQdABaiAHQn98p0EDdGorAwBEAAAAAAAA8D8gAisAAKMQaDkDwAEgBjQCzAEiB0IBUw0EIAdCBlkNBCAGIAYrA8ABIghEAAAAAAAA8D8gCKGjOQOYAiAFIAdCf3ynQQN0aiAAKwAAIAErAAAgBkGYAmoQD6KgOQAAIAYgBigCzAEiBEEBajYCzAEgBEECRw0ACyAFIAArAAAgASsAACACEA+ioDkAECAGIAIrAAAiCEQAAAAAAADwP6AiCSAIRAAAAAAAAABAoKIiCjkD4AEgBiAJIAggCKBEAAAAAAAA8D+goiIJOQO4ASAGIAggCKIiCyALoCAJIAkgCaIgCCAIIApEAAAAAAAAEMCioqKgn6CjIgg5A8ABIAYgCEQAAAAAAADwPyAIoaM5A5gCIAUgACsAACABKwAAIAZBmAJqEA+ioDkAGCAFIAUrABAgASsAAEQAAAAAAADwPyACKwAAo0QAAAAAAADwP6CioTkAICAGQaACaiQADwsgBkEgakICNwMAIAZBGGpCATcDACAGQRBqQQE2AgAgBkIBNwMIIAZBqIQENgIAQYihBCAGEB0ACyAGQdAAakICNwMAIAZByABqQgE3AwAgBkHAAGpBATYCACAGIAc3AzggBkGohAQ2AjBBiKEEIAZBMGoQHQALIAZBgAFqQgI3AwAgBkH4AGpCATcDACAGQfAAakEBNgIAIAYgBzcDaCAGQe6ABDYCYEHIoQQgBkHgAGoQHQALIAZBsAFqQgU3AwAgBkGoAWpCATcDACAGQaABakEBNgIAIAYgBzcDmAEgBkGbgQQ2ApABQYiiBCAGQZABahAdAAvDMgMJfwZ+AnwjAEGQD2siBCQAEBwhBSAEQYAIakEwakIANwMAIARBgAhqQShqQgE3AwAgBEGACGpBIGpCATcDACAEQYAIakEUakEBOgAAIARBuAhqQTBqQgA3AwAgBEG4CGpBKGpCATcDACAEQbgIakEgakIBNwMAIARBuAhqQRRqQQE6AAAgBEHwCGpBMGpCADcDACAEQfAIakEoakIBNwMAIARB8AhqQSBqQgE3AwAgBEEANgKACCAEQQA2ArgIIARBADYCoAcgBEEAIAAgAEEASBsiBjYC+AcgBCAGNgL8ByAEIAY2AvQHIAQgBEGACGo2AsAHIAQgBEG4CGo2AqgHIARB8AhqQRRqQQE6AAAgBEGoCWpBIGpCATcDACAEQagJakEoakIBNwMAIARBqAlqQTBqQgA3AwAgBEGoCWpBFGpBAToAACAEQeAJakEgakIBNwMAIARB4AlqQShqQgE3AwAgBEHgCWpBMGpCADcDACAEQeAJakEUakEBOgAAIARBmApqQTBqQgA3AwAgBEGYCmpBKGpCATcDACAEQZgKakEgakIBNwMAIARBADYC8AggBEEANgKoCSAEQQA2AuAJIARBADYC+AYgBCAEQfAIajYCoAcgBCAEQagJajYCmAcgBCAEQeAJajYCgAcgBEGYCmpBFGpBAToAACAEQdAKakEwakIANwMAIARB0ApqQShqQgE3AwAgBEHQCmpBIGpCATcDACAEQdAKakEUakEBOgAAIARBADYCmAogBEEANgLQCiAEKAL8ByEGIAQgBEGYCmo2AvgGIAQgBEHQCmo2AvAGEBwgBkEDdKwQJiEHIAQoAvgHIQYQHCAGQQN0rBAmIQggBCgC9AchBhAcIAZBA3SsECYhCSAEQQE2ArQGIARBATYC3AQDQCAEKAK0BiIGQQN0IANqQXhqQgA3AAAgBCAGQQFqNgK0BiAGQQZHDQALAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQCAAQQpIDQAgBEECNgLkBQJAIABBAkgNAANAIAQoAuQFQQN0IAFqIgZBeGorAAAgBkFwaisAAGUNAiAEIAQoAuQFIgZBAWo2AuQFIAYgAEcNAAsLIARBqAtqQgE3AwAgBEG4C2pCATcDACAEQZwLakEBOgAAIARBoAtqQgA3AwAgBEGwC2pCACAArCINIA1CAVMbNwMAIAQgAjYCiAsgBCABKwAAIhM5A5gFIAQgAEEDdCABakF4aisAACAToTkD8AQCQAJAIAQoAqAHIgYNACAEIARBiAtqNgKgBwwBCyAEKAKICyEKIAQpA5ALIQ4gBCgCmAshCyAEKQOgCyEPIAQpA6gLIRAgBCkDsAshESAEKQO4CyESIAYgBC0AnAs6ABQgBiAELQCdCzoAFSAGIAQtAJ4LOgAWIAYgBC0Anws6ABcgBiASNwMwIAYgETcDKCAGIBA3AyAgBiAPNwMYIAYgCzYCECAGIA43AwggBiAKNgIACyAEKAKgBxAMIRMgBEHgC2pCATcDACAEQfALakIBNwMAIARB1AtqQQE6AAAgBEHYC2pCADcDACAEQegLakIAIA0gDUIBUxs3AwAgBCATOQPABCAEIAI2AsALAkACQCAEKAKoByIGDQAgBCAEQcALajYCqAcMAQsgBCgCwAshCiAEKQPICyEOIAQoAtALIQsgBCkD2AshDyAEKQPgCyEQIAQpA+gLIREgBCkD8AshEiAGIAQtANQLOgAUIAYgBC0A1Qs6ABUgBiAELQDWCzoAFiAGIAQtANcLOgAXIAYgEjcDMCAGIBE3AyggBiAQNwMgIAYgDzcDGCAGIAs2AhAgBiAONwMIIAYgCjYCAAsgBCgCqAcQCyETIARBmAxqQgE3AwAgBEGoDGpCATcDACAEQYwMakEBOgAAIARBkAxqQgA3AwAgBEGgDGpCACANIA1CAVMbNwMAIAQgEzkDuAcgBEECNgLcBCAEIAI2AvgLIAQgEyAEKwPABKE5A+AEAkACQCAEKALAByIGDQAgBCAEQfgLajYCwAcMAQsgBCgC+AshCiAEKQOADCEOIAQoAogMIQsgBCkDkAwhDyAEKQOYDCEQIAQpA6AMIREgBCkDqAwhEiAGIAQtAIwMOgAUIAYgBC0AjQw6ABUgBiAELQCODDoAFiAGIAQtAI8MOgAXIAYgEjcDMCAGIBE3AyggBiAQNwMgIAYgDzcDGCAGIAs2AhAgBiAONwMIIAYgCjYCAAsgBCAEKALABxALIhM5A7AHIAQrA+AERAAAAAAAABAAIBOZIhMgBCsDwASZIhQgEyAUZBsiEyATRAAAAAAAABAAYxtEAAAAAAAAsDyiRAAAAAAAADBAomUNACAEQdAMakIBNwMAIARB4AxqQgE3AwAgBEHEDGpBAToAACAEQcgMakIANwMAIARB2AxqQgAgDSANQgFTGzcDACAEIAE2ArAMAkACQCAEKALwBiIGDQAgBCAEQbAMajYC8AYMAQsgBCgCsAwhCiAEKQO4DCEOIAQoAsAMIQsgBCkDyAwhDyAEKQPQDCEQIAQpA9gMIREgBCkD4AwhEiAGIAQtAMQMOgAUIAYgBC0AxQw6ABUgBiAELQDGDDoAFiAGIAQtAMcMOgAXIAYgEjcDMCAGIBE3AyggBiAQNwMgIAYgDzcDGCAGIAs2AhAgBiAONwMIIAYgCjYCAAsgBCAEKAL4ByIGNgLsDCAGIAQoAvAGQShqKAAAIgpHDQEgBEEBNgLwDCAEQQE2AuwGIAQgBCgC+AciBkEAIAYbIgw2AvQMIARCASAEKALwBiIGQSBqKQAAIAZBKGopAABQGz4C1AYCQCAMQQFIDQADQCAEKALsBiIKQQN0IAhqQXhqIAQoAvAGIgYoAAAgBkEwaikAACAEKALUBiILrSAGQSBqKQAAfX4gBkEYaikAAHynQQN0aisAACAEKwOYBaEgBCsD8ASjOQAAIAQgC0EBajYC1AYgBCAKQQFqNgLsBiAKIAxHDQALCyAEQfgMakEgakIBNwMAIARBqA1qQgE3AwAgBEGMDWpBAToAACAEQZANakIANwMAIARBoA1qQgAgDSANQgFTGzcDACAEIAI2AvgMAkACQCAEKAL4BiIGDQAgBCAEQfgMajYC+AYMAQsgBCgC+AwhCiAEKQOADSEOIAQoAogNIQsgBCkDkA0hDyAEKQOYDSEQIAQpA6ANIREgBCkDqA0hEiAGIAQtAIwNOgAUIAYgBC0AjQ06ABUgBiAELQCODToAFiAGIAQtAI8NOgAXIAYgEjcDMCAGIBE3AyggBiAQNwMgIAYgDzcDGCAGIAs2AhAgBiAONwMIIAYgCjYCAAsgBCAEKAL0ByIGNgK0DSAGIAQoAvgGQShqKAAAIgpHDQIgBEEBNgK4DSAEQQE2AtAGIAQgBCgC9AciBkEAIAYbIgw2ArwNIARCASAEKAL4BiIGQSBqKQAAIAZBKGopAABQGz4CzAYCQCAMQQFIDQADQCAEKALQBiIKQQN0IAlqQXhqIAQoAvgGIgYoAAAgBkEwaikAACAEKALMBiILrSAGQSBqKQAAfX4gBkEYaikAAHynQQN0aisAACAEKwPABKEgBCsD4ASjOQAAIAQgC0EBajYCzAYgBCAKQQFqNgLQBiAKIAxHDQALCyAEQcANakEgakIBNwMAIARB8A1qQgE3AwAgBEHUDWpBAToAACAEQdgNakIANwMAIARB6A1qQgAgDSAAQX5qrCIOfUIBfCANIA5TGzcDACAEIABBA3QgCWpBaGo2AsANAkACQCAEKAKAByIGDQAgBCAEQcANajYCgAcMAQsgBCgCwA0hCiAEKQPIDSENIAQoAtANIQsgBCkD2A0hDiAEKQPgDSEPIAQpA+gNIRAgBCkD8A0hESAGIAQtANQNOgAUIAYgBC0A1Q06ABUgBiAELQDWDToAFiAGIAQtANcNOgAXIAYgETcDMCAGIBA3AyggBiAPNwMgIAYgDjcDGCAGIAs2AhAgBiANNwMIIAYgCjYCAAsgBEGgDmpCAzcDACAEQZgOakIBNwMAIARBqA5qQgE3AwAgBEGMDmpBAToAACAEQZAOakIANwMAIAQgCTYC+A0CQAJAIAQoApgHIgYNACAEIARB+A1qNgKYBwwBCyAEKAL4DSEKIAQpA4AOIQ0gBCgCiA4hCyAEKQOQDiEOIAQpA5gOIQ8gBCkDoA4hECAEKQOoDiERIAYgBC0AjA46ABQgBiAELQCNDjoAFSAGIAQtAI4OOgAWIAYgBC0Ajw46ABcgBiARNwMwIAYgEDcDKCAGIA83AyAgBiAONwMYIAYgCzYCECAGIA03AwggBiAKNgIACyAEIAQoAoAHEA05A5AHIAQgBCgCmAcQDSITOQOIByAEKwOQByATZQ0AIARBATYCrAUgBEECNgLkBQJAIABBAkgNAANAIAQ0AvQHIQ4gBDQC5AUiDUIBUw0FIA0gDlUNBSAENAL0ByEPIAQ0AqwFIg5CAVMNBiAOIA9VDQYCQCAJIA1Cf3ynQQN0aisAAEQAAAAAAADgv6CZIAkgDkJ/fKdBA3RqKwAARAAAAAAAAOC/oJljRQ0AIAQgBCgC5AU2AqwFCyAEIAQoAuQFIgZBAWo2AuQFIAYgAEcNAAsLIARBATYCsA4gBELAmNbF1+PrisQANwPoBCAEQQM2ArQOIARBATYCyAYCQEEADQADQCAEKALIBiIGQQN0IARBgAZqakF4akIANwMAIAQgBkEBajYCyAYgBkEDRw0ACwsgBEEBNgK8BUIBQgRTIQsDQCAEQQE2AvAHIARBATYCuA5BAA0GIAtFDQYgBDQC+AchDiAENAKsBSINQgFTDQcgDSAOVQ0HIARB0AdqIAggDUJ/fKdBA3RqKwAAOQMAIAQgBCgC8AdBAWoiBjYC8AcgBqwiDUIBUw0IIA1CBFkNCCAEQdAHaiANQn98p0EDdGpCgICAgICAgIJANwMAIAQgBCgC8AdBAWoiBjYC8AcgBqwiDUIBUw0JIA1CBFkNCSAENAK8BSIOQgFTDQogDkIEWQ0KIARB0AdqIA1Cf3ynQQN0aiAOQn98p0EDdEHAlwRqKwMAOQMAIARBATYCvA4gBEEBNgLABiAEQQE2AsAOIARBAzYCxA4gBEEBNgLEBiAEIAQoAvAHQQFqNgLwBwJAQQANAANAIAQoAsQGIgZBA3QgBEHABWpqQXhqIAQoAsAGIgpBA3QgBEHQB2pqQXhqKwMAOQMAIAQgCkEBajYCwAYgBCAGQQFqNgLEBiAGQQNHDQALCyAEIAA2AsgOIARByA5qIAggCSAEQcAFaiAEQYAFaiAEQfgEaiAEQfQFahAWAkAgBCgC9AUgBCsD+AQgBCsD6ARjcUUNACAEIAQrA/gEOQPoBCAEQQE2AswOIARBATYCuAYgBEEBNgLQDiAEQQM2AtQOIARBATYCvAZBAA0AA0AgBCgCvAYiBkEDdCAEQYAGampBeGogBCgCuAYiCkEDdCAEQYAFampBeGorAwA5AwAgBCAKQQFqNgK4BiAEIAZBAWo2ArwGIAZBA0cNAAsLIAQgBCgCvAUiBkEBajYCvAUgBkEDRw0ACyAEQQM2AtwEIAQrA+gERHsUrkfhemQ/Zg0AIAQgADYCyA4gBEHIDmogCCAJIARBgAZqIARB6ARqIARBmAZqIARBoAVqEBcgBCAEKwOABjkD+AUgBCAEKwOIBiITEDY5A8gEIAQgBEGQBmorAwAiFBA2OQPoBSAUmUTsUbgehesDQGQNACATRFyPwvUoXBTAYw0AIBNEexSuR+F6hL9kDQAgBCAEKwP4BSAEKwPIBCAEQegFahAPoqAiEzkD2AUgE0QAAAAAAAAAAGUNACATRAAAAAAAAPA/Zg0AIARBATYC5AUCQCAAQQFIDQADQCAENAL4ByEOIAQ0AuQFIg1CAVMNDCANIA5VDQwgBCAEKwP4BSAIIA1Cf3ynQQN0aisAAKEgBCsDyASjOQOgBiAENAL8ByEOIAQ0AuQFIg1CAVMNDSANIA5VDQ0gBCAEKwOgBiITmZoQNkQAAAAAAADwP6A5A9gOIAcgDUJ/fKdBA3RqIAQrA+gFmkQAAAAAAAAAACATIBNEAAAAAAAAAABjGyAEQdgOahAPoKIQNjkAACAEIAQoAuQFIgZBAWo2AuQFIAYgAEcNAAsLIARCs+bMmbPmzPU/NwPQBCAEQpqz5syZs+bcPzcDsAUgBEEBNgLkDiAEQQE2AugGIARBADYCqAYgBCAEKAL8ByIGQQAgBhsiCjYC6A4CQCAKQQFIDQADQAJAIAQoAugGQQN0IAdqQXhqKwAAIAQrA7AFZUUNACAEIAQoAqgGQQFqNgKoBgsgBCAEKALoBiIGQQFqNgLoBiAGIApHDQALCyAEIAQoAqgGNgLEByAEQQE2AuwOIARBATYC5AYgBEEANgKwBiAEIAQoAvwHIgZBACAGGyIKNgLwDgJAIApBAUgNAANAAkAgBCgC5AZBA3QgB2pBeGorAAAgBCsD0ARmRQ0AIAQgBCgCsAZBAWo2ArAGCyAEIAQoAuQGIgZBAWo2AuQGIAYgCkcNAAsLIAQgBCgCsAY2AswHIARBADYCrAYgBCAEKAL8ByIGNgL0DiAEIAY2AvgOQQFFDQwgBCAEKAL8ByIGNgL8DiAEIAY2AoAPQQFFDQ0gBEEBNgKEDyAEQQE2AtwGIARBATYCiA8gBEEBNgLgBiAEIAQoAvwHIgZBACAGGyIKNgKMDwJAIApBAUgNAANAAkAgBCgC4AZBA3QgB2pBeGorAAAgBCsDsAVkRQ0AIAQoAtwGQQN0IAdqQXhqKwAAIAQrA9AEY0UNACAEIAQoAqwGQQFqNgKsBgsgBCAEKALcBkEBajYC3AYgBCAEKALgBiIGQQFqNgLgBiAGIApHDQALCyAEIAQoAqwGIgY2AsgHIAQoAsQHQQJIDQAgBCgCzAdBAkgNACAGQQNIDQAgAyAEKwOYBSAEKwPwBCAEKwPYBSAEKwPIBEQAAAAAAADwPyAEKwPoBaNEAAAAAAAA8D+goqGioCITOQAAAkACQCATIAErAABjDQAgEyAAQQN0IAFqQXhqKwAAZEUNAQsgBEEBNgLYBgNAIAQoAtgGIgZBA3QgA2pBeGpCADcAACAEIAZBAWo2AtgGIAZBBkcNAAwCCwALIAMgBCsD6AU5ABggAyAEKwPIBCAEKwPwBCITojkAECADIAQrA5gGIAQrA+AEIhSiOQAgIAMgBCsDmAUgEyAEKwP4BaKgOQAIIAMgBCsDwAQgFCAEKwOgBaKgOQAoIARBADYC3AQLAkAgB0UNACAFIAcQJwsCQCAIRQ0AIAUgCBAnCwJAIAlFDQAgBSAJECcLIAQoAtwEIQYgBEGQD2okACAGDwsgBEEYaiAKNgIAIARBFGogBjYCACAEQRBqQQE2AgAgBCAKNgIMIARBATYCCCAEIAY2AgQgBEGhgAQ2AgBBwJgEIAQQHQALIARBOGogCjYCACAEQTRqIAY2AgAgBEEwakEBNgIAIAQgCjYCLCAEQQE2AiggBCAGNgIkIARBhIAENgIgQbCZBCAEQSBqEB0ACyAEQeAAaiAONwMAIARB2ABqQgE3AwAgBEHQAGpBATYCACAEIA03A0ggBEGEgAQ2AkBB6JkEIARBwABqEB0ACyAEQZABaiAPNwMAIARBiAFqQgE3AwAgBEGAAWpBATYCACAEIA43A3ggBEGEgAQ2AnBBqJoEIARB8ABqEB0ACyAEQcABakIDNwMAIARBuAFqQgE3AwAgBEGwAWpBATYCACAEQgE3A6gBIARB7YQENgKgAUHomgQgBEGgAWoQHQALIARB8AFqIA43AwAgBEHoAWpCATcDACAEQeABakEBNgIAIAQgDTcD2AEgBEGhgAQ2AtABQaibBCAEQdABahAdAAsgBEGgAmpCAzcDACAEQZgCakIBNwMAIARBkAJqQQE2AgAgBCANNwOIAiAEQe2EBDYCgAJB6JoEIARBgAJqEB0ACyAEQdACakIDNwMAIARByAJqQgE3AwAgBEHAAmpBATYCACAEIA03A7gCIARB7YQENgKwAkHomgQgBEGwAmoQHQALIARBgANqQgM3AwAgBEH4AmpCATcDACAEQfACakEBNgIAIAQgDjcD6AIgBEGugAQ2AuACQeibBCAEQeACahAdAAsgBEGwA2ogDjcDACAEQagDakIBNwMAIARBoANqQQE2AgAgBCANNwOYAyAEQaGABDYCkANBqJwEIARBkANqEB0ACyAEQeADaiAONwMAIARB2ANqQgE3AwAgBEHQA2pBATYCACAEIA03A8gDIARB/4IENgLAA0HonAQgBEHAA2oQHQALIARBlARqIAY2AgAgBEGQBGogBjYCACAEQYwEakH/ggQ2AgAgBEGIBGpBATYCACAEQYQEaiAGNgIAIARBgARqQf+CBDYCACAEQQE2AvwDIAQgBjYC+AMgBEH/ggQ2AvQDIARB/4IENgLwA0HgnQQgBEHwA2oQHQALIARBuARqIAY2AgAgBEG0BGogBjYCACAEQbAEakEBNgIAIAQgBjYCrAQgBEEBNgKoBCAEIAY2AqQEIARB/4IENgKgBEHQngQgBEGgBGoQHQAL/QEBAn8jAEEQayIFQQE2AgwDQCAFKAIMIgZBA3QgBGpBeGpCADcAACAFIAZBAWo2AgwgBkECRw0ACwJAIAAoAABBAUgNACABKAAAQQFIDQAgBCADIAKhOQAAIAQgAkQAAAAAAADgP6IgA0QAAAAAAADgP6KgOQAIIAVBATYCCCAFKAIIDwsCQCAAKAAAQQFIDQAgASgABEEBSA0AIAVBAjYCCCAFKAIIDwsCQCAAKAAEQQFIDQAgASgAAEEBSA0AIAVBAzYCCCAFKAIIDwsCQCAAKAAEQQFIDQAgASgABEEBSA0AIAVBBDYCCCAFKAIIDwsgBUEFNgIIIAUoAggL13EDDH8FfgN8IwBBsB9rIgckABAcIQggB0GIEmpBMGpCADcDACAHQYgSakEoakIBNwMAIAdBiBJqQSBqQgE3AwAgB0GIEmpBFGpBAToAACAHQcASakEwakIANwMAIAdBwBJqQShqQgE3AwAgB0HAEmpBIGpCATcDACAHQcASakEUakEBOgAAIAdB+BJqQSBqQgE3AwAgB0H4EmpBKGpCATcDACAHQfgSakEwakIANwMAIAdBADYCiBIgB0EANgLAEiAHQQA2AugRIAdBACAAKAAAIgkgCUEASBsiCTYChBIgByAJNgKAEiAHIAdBiBJqNgL4ESAHIAdBwBJqNgLwESAHQfgSakEUakEBOgAAIAdBsBNqQSBqQgE3AwAgB0GwE2pBKGpCATcDACAHQbATakEwakIANwMAIAdBsBNqQRRqQQE6AAAgB0HoE2pBIGpCATcDACAHQegTakEoakIBNwMAIAdB6BNqQTBqQgA3AwAgB0HoE2pBFGpBAToAACAHQaAUakEwakIANwMAIAdBoBRqQShqQgE3AwAgB0GgFGpBIGpCATcDACAHQQA2AvgSIAdBADYCsBMgB0EANgLoEyAHQQA2AtARIAcgB0H4Emo2AugRIAcgB0GwE2o2AuARIAcgB0HoE2o2AtgRIAdBoBRqQRRqQQE6AAAgB0HYFGpBMGpCADcDACAHQdgUakEoakIBNwMAIAdB2BRqQSBqQgE3AwAgB0HYFGpBFGpBAToAACAHQZAVakEwakIANwMAIAdBkBVqQShqQgE3AwAgB0GQFWpBIGpCATcDACAHQZAVakEUakEBOgAAIAdBADYCoBQgB0EANgLYFCAHQQA2ApAVIAdBADYCkBEgByAHQaAUajYC0BEgByAHQdgUajYCoBEgByAHQZAVajYCmBEgB0HIFWpBMGpCADcDACAHQcgVakEoakIBNwMAIAdByBVqQSBqQgE3AwAgB0HIFWpBFGpBAToAACAHQQA2AsgVIAcgB0HIFWo2ApARIAdBADYCiBEgB0GAFmpBMGpCADcDACAHQYAWakEoakIBNwMAIAdBgBZqQSBqQgE3AwAgB0GAFmpBFGpBAToAACAHQQA2AoAWIAcgB0GAFmo2AogRIAdBADYCgBEgB0G4FmpBMGpCADcDACAHQbgWakEoakIBNwMAIAdBuBZqQSBqQgE3AwAgB0G4FmpBFGpBAToAACAHQQA2ArgWIAcgB0G4Fmo2AoARIAdBADYC+BAgB0HwFmpBMGpCADcDACAHQfAWakEoakIBNwMAIAdB8BZqQSBqQgE3AwAgB0HwFmpBFGpBAToAACAHQQA2AvAWIAcgB0HwFmo2AvgQIAdBADYC8BAgB0GoF2pBMGpCADcDACAHQagXakEoakIBNwMAIAdBqBdqQSBqQgE3AwAgB0GoF2pBFGpBAToAACAHQQA2AqgXIAcgB0GoF2o2AvAQIAdBADYC6BAgB0HgF2pBMGpCADcDACAHQeAXakEoakIBNwMAIAdB4BdqQSBqQgE3AwAgB0HgF2pBFGpBAToAACAHQQA2AuAXIAcgB0HgF2o2AugQIAdBADYC4BAgB0GYGGpBMGpCADcDACAHQZgYakEoakIBNwMAIAdBmBhqQSBqQgE3AwAgB0GYGGpBFGpBAToAACAHQQA2ApgYIAcgB0GYGGo2AuAQIAdBATYC3A0CQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQANAIAcgBygC3A0iCTYCwBEgCawiE0IBUw0BIBNCBVkNASAHQQE2AtwQIAdBATYCiA8gByAHQfAMaiATQgN+Qn18p0EDdGorAwA5A7gOA0AgBygCiA8iCa0gBzUCwBFCA358p0EDdCAHQfAMampBYGogBygC3BAiCkEDdCADakF4aisAADkDACAHIApBAWo2AtwQIAcgCUEBajYCiA8gCUEDRw0ACyAHIAcoAtwNIglBAWo2AtwNIAlBBEcNAAsgB0EBNgLcDQNAIAcoAtwNIgmsIhNCAVMNAiATQgRZDQIgCUEBaqwiFEIBUw0DIBRCBVkNAyAHKALcDSIJrCIVQgFTDQQgFUIEWQ0EIAlBAWqsIhZCAVMNBSAWQgVZDQUgBzQC3A0iF0IBUw0GIBdCBFkNBiAHQfAMaiAUQgN+IBNCf3x8Qn18p0EDdGogB0HwDGogFkIDfiAVQn98fEJ9fKdBA3RqKwMAIBdCf3ynQQN0QaCnBGorAwCgOQMAIAcgBygC3A0iCUEBajYC3A0gCUEDRw0ACyAHQQE2AtwNIAdB+BhqIQsgB0HQGGpBIGohDCAHQYAZaiENIAdB0BhqQRRqIQ4DQCALQgM3AwAgDEIBNwMAIA1CATcDACAOQQE6AAAgB0HQGGpBGGpCADcDACAHIAcoAtwNQRhsIAdB8AxqakFoajYC0BgCQAJAIAcoApgRIgkNACAHIAdB0BhqNgKYEQwBCyAHKALQGCEKIAcpA9gYIRMgBygC4BghAyAHKQPoGCEUIAcpA/AYIRUgBykD+BghFiAHKQOAGSEXIAkgBy0A5Bg6ABQgCSAHLQDlGDoAFSAJIActAOYYOgAWIAkgBy0A5xg6ABcgCSAXNwMwIAkgFjcDKCAJIBU3AyAgCSAUNwMYIAkgAzYCECAJIBM3AwggCSAKNgIACwJAAkAgBygCmBEiCQ0AQQAhCgwBCyAJKAAAQQBHIQoLIApFDQcgB0IBNwOIGSAHQQA2ApQZIAlBIGohAyAJQRRqLQAAIQoCQANAIAcoApQZIApODQEgByAHKAKUGSIJQQFqNgKUGSAHIAcpA4gZIAMgCUEYbGpBCGopAAB+NwOIGQwACwALIAcpA4gZIhNCAlcNCCAHNALcDSITQgFTDQkgE0IFWQ0JIAAgASACIAcoApgRIgkoAAAgCUEYaigAAEEDdGogB0HwDWogE0J/fKdBA3RqIAdBsA5qIAdBqA5qEBcgByAHKALcDSIJQQFqNgLcDSAJQQRHDQALIAZBADYAACAHQQE2AtQNIAdBmBlqQShqIQsgB0GYGWpBIGohDCAHQZgZakEwaiENIAdBmBlqQRRqIQ4gB0G4DWohDwNAIAdBATYC3A0DQCAHIAcoAtwNQQFqIgk2AtgNAkAgCUEESg0AA0AgBzQC2A0iE0IBUw0NIBNCBVkNDSAHNALcDSIUQgFTDQ4gFEIFWQ0OAkAgB0HwDWogE0J/fKdBA3RqKwMAIAdB8A1qIBRCf3ynQQN0aisDAGNFDQAgBzQC3A0iE0IBUw0QIBNCBVkNECAHIAdB8A1qIBNCf3ynQQN0aisDADkD6A0gBzQC3A0iE0IBUw0RIBNCBVkNESAHNALYDSIUQgFTDRIgFEIFWQ0SIAdB8A1qIBNCf3ynQQN0aiAHQfANaiAUQn98p0EDdGorAwA5AwAgBzQC2A0iE0IBUw0TIBNCBVkNEyALQgM3AwAgDEIBNwMAIA1CATcDACAOQQE6AAAgB0GYGWpBGGpCADcDACAHQfANaiATQn98p0EDdGogBysD6A05AwAgByAHKALcDUEYbCAHQfAMampBaGo2ApgZAkACQCAHKALoESIJDQAgByAHQZgZajYC6BEMAQsgBygCmBkhCiAHKQOgGSETIAcoAqgZIQMgBykDsBkhFCAHKQO4GSEVIAcpA8AZIRYgBykDyBkhFyAJIActAKwZOgAUIAkgBy0ArRk6ABUgCSAHLQCuGToAFiAJIActAK8ZOgAXIAkgFzcDMCAJIBY3AyggCSAVNwMgIAkgFDcDGCAJIAM2AhAgCSATNwMIIAkgCjYCAAsgB0EDNgLUGSAHKALoEUEoaigAACIJQQNHDRQgB0EBNgLYGSAHQQM2AtwZIAdBATYCsBAgB0IBIAcoAugRIglBIGopAAAgCUEoaikAAFAbPgKEEAJAQQANAANAIAcoArAQIgpBA3QgB0GQDGpqQXhqIAcoAugRIgkoAAAgCUEwaikAACAHKAKEECIDrSAJQSBqKQAAfX4gCUEYaikAAHynQQN0aisAADkDACAHIANBAWo2AoQQIAcgCkEBajYCsBAgCkEDRw0ACwsgByAHKALcDTYCzBECQAJAIAcoAvgRIgkNAEEAIQoMAQsgCSgAAEEARyEKCwJAIApFDQAgCCAJKAAAECcgCUEANgIACwJAAkAgBygC+BEiCQ0AQQAhCQwBCyAJKAAAQQBHIQkLIAkNFSAHKAL4ESIJQRhqQgA3AwAgCUEwakIBNwMAIAlBFGpBAToAACAJQShqQgM3AwAgCUEgakIBNwMAIAkQHEIYECY2AgAgB0HgGWpBKGpCAzcDACAHQeAZakEgakIBNwMAIAdB4BlqQTBqQgE3AwAgB0HgGWpBFGpBAToAACAHQeAZakEYakIANwMAIAcgBygC2A1BGGwgB0HwDGpqQWhqNgLgGQJAAkAgBygC4BEiCQ0AIAcgB0HgGWo2AuARDAELIAcoAuAZIQogBykD6BkhEyAHKALwGSEDIAcpA/gZIRQgBykDgBohFSAHKQOIGiEWIAcpA5AaIRcgCSAHLQD0GToAFCAJIActAPUZOgAVIAkgBy0A9hk6ABYgCSAHLQD3GToAFyAJIBc3AzAgCSAWNwMoIAkgFTcDICAJIBQ3AxggCSADNgIQIAkgEzcDCCAJIAo2AgALAkACQCAHKAL4ESIJDQBBACEJDAELIAkoAABBAEchCQsgCUUNFgJAAkAgBygC+BEiCQ0AQQAhCQwBCyAJKAAAQQBHIQkLAkAgCUUNACAHKALgEUEoaigAACIJIAcoAvgRQShqKAAAIgpHDRgLIAdCASAHKALgESIJQSBqKQAAIAlBKGopAABQGz4CrA8gB0IBIAcoAvgRIglBIGopAAAiEyAJQShqKQAAIhRQIgkbpyIKNgLYDwJAIApCACAUIBN8Qn98IAkbpyIDSg0AA0ACQAJAIAcoAvgRIgkNAEEAIQoMAQsgCSgAAEEARyEKCyAKRQ0aIAkoAAAgCUEwaikAACAHNALYDyAJQSBqKQAAfX4gCUEYaikAAHynQQN0aiAHKALgESIJKAAAIAlBMGopAAAgBygCrA8iCq0gCUEgaikAAH1+IAlBGGopAAB8p0EDdGorAAA5AAAgByAKQQFqNgKsDyAHIAcoAtgPIglBAWo2AtgPIAkgA0cNAAsLIAdBAzYCmBogBygC+BFBKGooAAAiCUEDRw0ZIAc0AswRIhNCAVMNGiATQgVZDRogB0EBNgKYDyAHIAdB8AxqIBNCA35CfXynQQN0aisDADkD0A4gB0IBIAcoAvgRIglBIGopAAAgCUEoaikAAFAbPgKUDwNAIAc1ApgPIRMgBzQClA8hFAJAAkAgBygC+BEiCQ0AQQAhCgwBCyAJKAAAQQBHIQoLIApFDRwgEyAHNQLMEUIDfnynQQN0IAdB8AxqakFgaiAJKAAAIAlBMGopAAAgFCAJQSBqKQAAfX4gCUEYaikAAHynQQN0aisAADkDACAHIAcoApQPQQFqNgKUDyAHIAcoApgPIglBAWo2ApgPIAlBA0cNAAsgByAHKALYDSIJNgLIESAJrCITQgFTDRwgE0IFWQ0cIAdBATYCnBogB0EBNgKMDyAHQQE2ApAPIAcgB0HwDGogE0IDfkJ9fKdBA3RqKwMAOQPIDgNAIAcoApAPIgmtIAc1AsgRQgN+fKdBA3QgB0HwDGpqQWBqIAcoAowPIgpBA3QgB0GQDGpqQXhqKwMAOQMAIAcgCkEBajYCjA8gByAJQQFqNgKQDyAJQQNHDQALCyAHIAcoAtgNIglBAWo2AtgNIAlBBEcNAAsLIAcgBygC3A0iCUEBajYC3A0gCUEDRw0ACyAHQQE2AtQQIAdC/////////3c3A/AOIAdBATYC2BADQCAHIAcoAtgQQQN0IAdB8AxqakEQaisDACAHKALUEEEDdCAHQfAMampBeGorAwChmSIYOQPYDgJAAkAgBysD8A4gGGRFDQAgByAHKwPwDjkDoBoMAQsgByAHKwPYDjkDoBoLIAcgBysDoBo5A/AOIAcgBygC1BBBAWo2AtQQIAcgBygC2BAiCUEBajYC2BAgCUEDRw0ACyAHIAcrA/AOOQOoESAHQv////////93NwOADyAHQQE2AswQIAdBATYC0BADQCAHIAcoAtAQQQN0IAdB8AxqakEoaisDACAHKALMEEEDdCAHQfAMampBeGorAwChmSIYOQPoDgJAAkAgBysDgA8gGGRFDQAgByAHKwOADzkDqBoMAQsgByAHKwPoDjkDqBoLIAcgBysDqBo5A4APIAcgBygCzBBBAWo2AswQIAcgBygC0BAiCUEBajYC0BAgCUEDRw0ACyAHIAcrA4APOQO4ESAHQv////////93NwP4DiAHQQE2AsQQIAdBATYCyBADQCAHIAcoAsgQQQN0IAdB8AxqakHAAGorAwAgBygCxBBBA3QgB0HwDGpqQXhqKwMAoZkiGDkD4A4CQAJAIAcrA/gOIBhkRQ0AIAcgBysD+A45A7AaDAELIAcgBysD4A45A7AaCyAHIAcrA7AaOQP4DiAHIAcoAsQQQQFqNgLEECAHIAcoAsgQIglBAWo2AsgQIAlBA0cNAAsgByAHKwP4DiIYOQOwEQJAAkAgGCAHKwO4ESIZIAcrA6gRIhogGSAaZBsiGSAYIBlkG0SN7bWg98awPmNFDQAgBkEBNgAADAELIAdBuBpqQShqQgM3AwAgB0G4GmpBIGpCATcDACAHQbgaakEwakIBNwMAIAdBuBpqQRRqQQE6AAAgB0G4GmpBGGpCADcDACAHIAdB8AxqQTBqNgK4GgJAAkAgBygC4BAiCQ0AIAcgB0G4Gmo2AuAQDAELIAcoArgaIQogBykDwBohEyAHKALIGiEDIAcpA9AaIRQgBykD2BohFSAHKQPgGiEWIAcpA+gaIRcgCSAHLQDMGjoAFCAJIActAM0aOgAVIAkgBy0Azho6ABYgCSAHLQDPGjoAFyAJIBc3AzAgCSAWNwMoIAkgFTcDICAJIBQ3AxggCSADNgIQIAkgEzcDCCAJIAo2AgALIAdB8BpqQShqQgM3AwAgB0HwGmpBIGpCATcDACAHQfAaakEwakIBNwMAIAdB8BpqQRRqQQE6AAAgB0HwGmpBGGpCADcDACAHIAdB8AxqNgLwGgJAAkAgBygCiBEiCQ0AIAcgB0HwGmo2AogRDAELIAcoAvAaIQogBykD+BohEyAHKAKAGyEDIAcpA4gbIRQgBykDkBshFSAHKQOYGyEWIAcpA6AbIRcgCSAHLQCEGzoAFCAJIActAIUbOgAVIAkgBy0Ahhs6ABYgCSAHLQCHGzoAFyAJIBc3AzAgCSAWNwMoIAkgFTcDICAJIBQ3AxggCSADNgIQIAkgEzcDCCAJIAo2AgALIAdBqBtqQShqQgM3AwAgB0GoG2pBIGpCATcDACAHQagbakEwakIBNwMAIAdBqBtqQRRqQQE6AAAgB0GoG2pBGGpCADcDACAHIAdB8AxqQRhqNgKoGwJAAkAgBygCgBEiCQ0AIAcgB0GoG2o2AoARDAELIAcoAqgbIQogBykDsBshEyAHKAK4GyEDIAcpA8AbIRQgBykDyBshFSAHKQPQGyEWIAcpA9gbIRcgCSAHLQC8GzoAFCAJIActAL0bOgAVIAkgBy0Avhs6ABYgCSAHLQC/GzoAFyAJIBc3AzAgCSAWNwMoIAkgFTcDICAJIBQ3AxggCSADNgIQIAkgEzcDCCAJIAo2AgALIAcoAoARQShqKAAAIgkgBygCiBFBKGooAAAiCkcNGiAHKALgEEEoaigAACIJIAcoAoARQShqKAAAIgpHDRsgB0EDNgLkGyAHKAKIEUEoaigAACIJQQNHDRwgB0EBNgLoGyAHQQM2AuwbIAdBATYCwBAgB0IBIAcoAogRIglBIGopAAAgCUEoaikAAFAbPgK8ECAHQgEgBygCgBEiCUEgaikAACAJQShqKQAAUBs+ArgQIAdCASAHKALgECIJQSBqKQAAIAlBKGopAABQGz4CtBACQEEADQADQCAHKALAEEEDdCAHQZAOampBeGogBygCiBEiCSgAACAJQTBqKQAAIAc1ArwQIAlBIGopAAB9fiAJQRhqKQAAfKdBA3RqKwAAIAcoAoARIgkoAAAgCUEwaikAACAHNQK4ECAJQSBqKQAAfX4gCUEYaikAAHynQQN0aisAAKAgBygC4BAiCSgAACAJQTBqKQAAIAc1ArQQIAlBIGopAAB9fiAJQRhqKQAAfKdBA3RqKwAAoEQAAAAAAAAIQKM5AwAgByAHKAK8EEEBajYCvBAgByAHKAK4EEEBajYCuBAgByAHKAK0EEEBajYCtBAgByAHKALAECIJQQFqNgLAECAJQQNHDQALCyAHQfAbakEoakIDNwMAIAdB8BtqQSBqQgE3AwAgB0HwG2pBMGpCATcDACAHQfAbakEUakEBOgAAIAdB8BtqQRhqQgA3AwAgByAPNgLwGwJAAkAgBygC+BAiCQ0AIAcgB0HwG2o2AvgQDAELIAcoAvAbIQogBykD+BshEyAHKAKAHCEDIAcpA4gcIRQgBykDkBwhFSAHKQOYHCEWIAcpA6AcIRcgCSAHLQCEHDoAFCAJIActAIUcOgAVIAkgBy0Ahhw6ABYgCSAHLQCHHDoAFyAJIBc3AzAgCSAWNwMoIAkgFTcDICAJIBQ3AxggCSADNgIQIAkgEzcDCCAJIAo2AgALIAdBAzYCqBwgBygC+BBBKGooAAAiCUEDRw0dIAdBATYCpBAgB0EBNgKoECAHQQE2AqwcIAdBATYCoBAgB0EBNgKwHCAHQQM2ArQcIAdBATYCrBAgB0IBIAcoAvgQIglBIGopAAAgCUEoaikAAFAbPgKcEAJAQQANAANAIAcoAqwQQQN0IAdB0AxqakF4aiAHKAKgECIKQQN0IAdBkA5qakF4aisDACIYIBigIAcoAvgQIgkoAAAgCUEwaikAACAHNQKcECAJQSBqKQAAfX4gCUEYaikAAHynQQN0aisAAKEiGCAHKAKkECIJQQN0QdimBGorAwAiGSAYIBljGyIYIAcoAqgQIgNBA3RB+KYEaisDACIZIBggGWQbOQMAIAcgA0EBajYCqBAgByAJQQFqNgKkECAHIApBAWo2AqAQIAcgBygCnBBBAWo2ApwQIAcgBygCrBAiCUEBajYCrBAgCUEDRw0ACwsgACABIAIgB0HQDGogB0HoDWogB0GwDmogB0GoDmoQFwJAAkAgBysD6A0gBysD8A1jRQ0AIAdBATYCkBAgB0EBNgKUECAHQQE2ArgcIAdBATYCjBAgB0EBNgK8HCAHQQE2AogQIAdBATYCwBwgB0EBNgKAECAHQQE2AsQcIAdBAzYCyBwgB0EBNgKYEAJAQQANAANAIAcoApgQIglBA3QgB0GwDGpqQXhqIAcoAowQIgpBA3QgB0GQDmpqQXhqKwMAIAcoAogQIgNBA3QgB0HQDGpqQXhqKwMAIAcoAoAQIhBBA3QgB0GQDmpqQXhqKwMAoSIYIBigoCIYIAcoApAQIhFBA3RB2KYEaisDACIZIBggGWMbIhggBygClBAiEkEDdEH4pgRqKwMAIhkgGCAZZBs5AwAgByASQQFqNgKUECAHIBFBAWo2ApAQIAcgCkEBajYCjBAgByADQQFqNgKIECAHIBBBAWo2AoAQIAcgCUEBajYCmBAgCUEDRw0ACwsgACABIAIgB0GwDGogB0HgDWogB0GwDmogB0GoDmoQFwJAIAcrA+ANIAcrA+gNY0UNACAHQQE2AvgPIAdBATYCzBwgB0EBNgL8DwNAIAcoAvwPIglBA3QgB0HwDGpqQcAAaiAHKAL4DyIKQQN0IAdBsAxqakF4aisDADkDACAHIApBAWo2AvgPIAcgCUEBajYC/A8gCUEDRw0ACyAHQfANakEYaiAHKwPgDTkDAAwCCyAHQQE2AvAPIAdBATYC0BwgB0EBNgL0DwNAIAcoAvQPIglBA3QgB0HwDGpqQcAAaiAHKALwDyIKQQN0IAdB0AxqakF4aisDADkDACAHIApBAWo2AvAPIAcgCUEBajYC9A8gCUEDRw0ACyAHQfANakEYaiAHKwPoDTkDAAwBCwJAIAcrA+gNIAdB8A1qQRBqKwMAY0UNACAHQQE2AugPIAdBATYC1BwgB0EBNgLsDwNAIAcoAuwPIglBA3QgB0HwDGpqQcAAaiAHKALoDyIKQQN0IAdB0AxqakF4aisDADkDACAHIApBAWo2AugPIAcgCUEBajYC7A8gCUEDRw0ACyAHQfANakEYaiAHKwPoDTkDAAwBCwJAAkAgBysD6A0gB0HwDWpBGGoiESsDAGNFDQAgB0EBNgLgDyAHQQE2AtgcIAdBATYC3BwgB0EBNgLcDyAHQQE2AuAcIAdBAzYC5BwgB0EBNgLkD0EADQEDQCAHKALkDyIJQQN0IAdBsAxqakF4aiAHKALgDyIKQQN0IAdBkA5qakF4aisDACAHKALcDyIDQQN0IAdB0AxqakF4aisDAKBEAAAAAAAA4D+iOQMAIAcgCkEBajYC4A8gByADQQFqNgLcDyAHIAlBAWo2AuQPIAlBA0cNAAwCCwALIAdB6BxqQShqQgM3AwAgB0HoHGpBIGpCATcDACAHQegcakEwakIBNwMAIAdB6BxqQRRqQQE6AAAgB0HoHGpBGGpCADcDACAHIA82AugcAkACQCAHKALwECIJDQAgByAHQegcajYC8BAMAQsgBygC6BwhCiAHKQPwHCETIAcoAvgcIQMgBykDgB0hFCAHKQOIHSEVIAcpA5AdIRYgBykDmB0hFyAJIActAPwcOgAUIAkgBy0A/Rw6ABUgCSAHLQD+HDoAFiAJIActAP8cOgAXIAkgFzcDMCAJIBY3AyggCSAVNwMgIAkgFDcDGCAJIAM2AhAgCSATNwMIIAkgCjYCAAsgB0EDNgKkHSAHKALwEEEoaigAACIJQQNHDSAgB0EBNgLQDyAHQQE2AqgdIAdBATYCrB0gB0EDNgKwHSAHQQE2AtQPIAdCASAHKALwECIJQSBqKQAAIAlBKGopAABQGz4CzA9BAA0AA0AgBygC1A8iCkEDdCAHQbAMampBeGogBygC0A8iA0EDdCAHQZAOampBeGorAwAgBygC8BAiCSgAACAJQTBqKQAAIAcoAswPIhCtIAlBIGopAAB9fiAJQRhqKQAAfKdBA3RqKwAAoEQAAAAAAADgP6I5AwAgByADQQFqNgLQDyAHIBBBAWo2AswPIAcgCkEBajYC1A8gCkEDRw0ACwsgACABIAIgB0GwDGogB0HgDWogB0GwDmogB0GoDmoQFwJAIAcrA+ANIBErAwAiGCAHKwPoDSIZIBggGWMbY0UNACAHQQE2AsQPIAdBATYCtB0gB0EBNgLIDwNAIAcoAsgPIglBA3QgB0HwDGpqQcAAaiAHKALEDyIKQQN0IAdBsAxqakF4aisDADkDACAHIApBAWo2AsQPIAcgCUEBajYCyA8gCUEDRw0ACyARIAcrA+ANOQMADAELIAdBAjYC2A0DQAJAAkAgBygCkBEiCQ0AQQAhCgwBCyAJKAAAQQBHIQoLAkAgCkUNACAIIAkoAAAQJyAJQQA2AgALAkACQCAHKAKQESIJDQBBACEJDAELIAkoAABBAEchCQsgCQ0hIAcoApARIglBGGpCADcDACAJQTBqQgE3AwAgCUEUakEBOgAAIAlBKGpCAzcDACAJQSBqQgE3AwAgCRAcQhgQJjYCACAHQbgdakEoakIDNwMAIAdBuB1qQSBqQgE3AwAgB0G4HWpBMGpCATcDACAHQbgdakEUakEBOgAAIAdBuB1qQRhqQgA3AwAgByAHQfAMajYCuB0CQAJAIAcoAtARIgkNACAHIAdBuB1qNgLQEQwBCyAHKAK4HSEKIAcpA8AdIRMgBygCyB0hAyAHKQPQHSEUIAcpA9gdIRUgBykD4B0hFiAHKQPoHSEXIAkgBy0AzB06ABQgCSAHLQDNHToAFSAJIActAM4dOgAWIAkgBy0Azx06ABcgCSAXNwMwIAkgFjcDKCAJIBU3AyAgCSAUNwMYIAkgAzYCECAJIBM3AwggCSAKNgIACwJAAkAgBygCkBEiCQ0AQQAhCQwBCyAJKAAAQQBHIQkLIAlFDSICQAJAIAcoApARIgkNAEEAIQkMAQsgCSgAAEEARyEJCwJAIAlFDQAgBygC0BFBKGooAAAiCSAHKAKQEUEoaigAACIKRw0kCyAHQgEgBygC0BEiCUEgaikAACAJQShqKQAAUBs+ArwPIAdCASAHKAKQESIJQSBqKQAAIhMgCUEoaikAACIUUCIJG6ciCjYCwA8CQCAKQgAgFCATfEJ/fCAJG6ciA0oNAANAAkACQCAHKAKQESIJDQBBACEKDAELIAkoAABBAEchCgsgCkUNJiAJKAAAIAlBMGopAAAgBzQCwA8gCUEgaikAAH1+IAlBGGopAAB8p0EDdGogBygC0BEiCSgAACAJQTBqKQAAIAcoArwPIgqtIAlBIGopAAB9fiAJQRhqKQAAfKdBA3RqKwAAOQAAIAcgCkEBajYCvA8gByAHKALADyIJQQFqNgLADyAJIANHDQALCwJAAkAgBygC6BAiCQ0AQQAhCgwBCyAJKAAAQQBHIQoLAkAgCkUNACAIIAkoAAAQJyAJQQA2AgALAkACQCAHKALoECIJDQBBACEJDAELIAkoAABBAEchCQsgCQ0lIAcoAugQIglBGGpCADcDACAJQTBqQgE3AwAgCUEUakEBOgAAIAlBKGpCAzcDACAJQSBqQgE3AwAgCRAcQhgQJjYCACAHQfAdakEoakIDNwMAIAdB8B1qQSBqQgE3AwAgB0HwHWpBMGpCATcDACAHQfAdakEUakEBOgAAIAdB8B1qQRhqQgA3AwAgByAHKALYDUEYbCAHQfAMampBaGo2AvAdAkACQCAHKALwESIJDQAgByAHQfAdajYC8BEMAQsgBygC8B0hCiAHKQP4HSETIAcoAoAeIQMgBykDiB4hFCAHKQOQHiEVIAcpA5geIRYgBykDoB4hFyAJIActAIQeOgAUIAkgBy0AhR46ABUgCSAHLQCGHjoAFiAJIActAIceOgAXIAkgFzcDMCAJIBY3AyggCSAVNwMgIAkgFDcDGCAJIAM2AhAgCSATNwMIIAkgCjYCAAsCQAJAIAcoAugQIgkNAEEAIQkMAQsgCSgAAEEARyEJCyAJRQ0mAkACQCAHKALoECIJDQBBACEJDAELIAkoAABBAEchCQsCQCAJRQ0AIAcoAvARQShqKAAAIgkgBygC6BBBKGooAAAiCkcNKAsgB0IBIAcoAvARIglBIGopAAAgCUEoaikAAFAbPgK0DyAHQgEgBygC6BAiCUEgaikAACITIAlBKGopAAAiFFAiCRunIgo2ArgPAkAgCkIAIBQgE3xCf3wgCRunIgNKDQADQAJAAkAgBygC6BAiCQ0AQQAhCgwBCyAJKAAAQQBHIQoLIApFDSogCSgAACAJQTBqKQAAIAc0ArgPIAlBIGopAAB9fiAJQRhqKQAAfKdBA3RqIAcoAvARIgkoAAAgCUEwaikAACAHKAK0DyIKrSAJQSBqKQAAfX4gCUEYaikAAHynQQN0aisAADkAACAHIApBAWo2ArQPIAcgBygCuA8iCUEBajYCuA8gCSADRw0ACwsgByAHKALYDTYCxBEgBygC6BBBKGooAAAiCSAHKAKQEUEoaigAACIKRw0pIAdBAzYCrB4gBygCkBFBKGooAAAiCUEDRw0qIAc0AsQRIhNCAVMNKyATQgVZDSsgB0EBNgKwDyAHIAdB8AxqIBNCA35CfXynQQN0aisDADkDwA4gB0IBIAcoApARIglBIGopAAAgCUEoaikAAFAbPgKoDyAHQgEgBygC6BAiCUEgaikAACAJQShqKQAAUBs+AqQPA0AgBzUCsA8hEyAHNAKoDyEUAkACQCAHKAKQESIJDQBBACEKDAELIAkoAABBAEchCgsgCkUNLQJAAkAgBygC6BAiCg0AQQAhAwwBCyAKKAAAQQBHIQMLIANFDS4gEyAHNQLEEUIDfnynQQN0IAdB8AxqakFgaiAJKAAAIAlBMGopAAAgFCAJQSBqKQAAfX4gCUEYaikAAHynQQN0aisAACAKKAAAIApBMGopAAAgBzQCpA8gCkEgaikAAH1+IApBGGopAAB8p0EDdGorAACgRAAAAAAAAOA/ojkDACAHIAcoAqgPQQFqNgKoDyAHIAcoAqQPQQFqNgKkDyAHIAcoArAPIglBAWo2ArAPIAlBA0cNAAsgB0GwHmpBKGpCAzcDACAHQbAeakEgakIBNwMAIAdBsB5qQTBqQgE3AwAgB0GwHmpBFGpBAToAACAHQbAeakEYakIANwMAIAcgBygC2A1BGGwgB0HwDGpqQWhqNgKwHgJAAkAgBygCoBEiCQ0AIAcgB0GwHmo2AqARDAELIAcoArAeIQogBykDuB4hEyAHKALAHiEDIAcpA8geIRQgBykD0B4hFSAHKQPYHiEWIAcpA+AeIRcgCSAHLQDEHjoAFCAJIActAMUeOgAVIAkgBy0Axh46ABYgCSAHLQDHHjoAFyAJIBc3AzAgCSAWNwMoIAkgFTcDICAJIBQ3AxggCSADNgIQIAkgEzcDCCAJIAo2AgALAkACQCAHKAKgESIJDQBBACEKDAELIAkoAABBAEchCgsgCkUNLiAHQgE3A+geIAdBADYC9B4gCUEgaiEDIAlBFGotAAAhCgJAA0AgBygC9B4gCk4NASAHIAcoAvQeIglBAWo2AvQeIAcgBykD6B4gAyAJQRhsakEIaikAAH43A+geDAALAAsgBykD6B4iE0ICVw0vIAc0AtgNIhNCAVMNMCATQgVZDTAgACABIAIgBygCoBEiCSgAACAJQRhqKAAAQQN0aiAHQfANaiATQn98p0EDdGogB0GwDmogB0GoDmoQFyAHIAcoAtgNIglBAWo2AtgNIAlBBEcNAAsLIAcgBygC1A0iCUEBajYC1A0gCUGmBEcNAQsLIAdBoB9qQgM3AwAgB0GYH2pCATcDACAHQagfakIBNwMAIAdBjB9qQQE6AAAgB0GQH2pCADcDACAHIAdB8AxqNgL4HgJAAkAgBygC2BEiCQ0AIAcgB0H4Hmo2AtgRDAELIAcoAvgeIQogBykDgB8hEyAHKAKIHyEDIAcpA5AfIRQgBykDmB8hFSAHKQOgHyEWIAcpA6gfIRcgCSAHLQCMHzoAFCAJIActAI0fOgAVIAkgBy0Ajh86ABYgCSAHLQCPHzoAFyAJIBc3AzAgCSAWNwMoIAkgFTcDICAJIBQ3AxggCSADNgIQIAkgEzcDCCAJIAo2AgALIAcoAtgRQShqKAAAIglBA0cNLSAHQQE2AqAPIAdCASAHKALYESIJQSBqKQAAIAlBKGopAABQGz4CnA8DQCAHKAKgDyIKQQN0IARqQXhqIAcoAtgRIgkoAAAgCUEwaikAACAHKAKcDyIDrSAJQSBqKQAAfX4gCUEYaikAAHynQQN0aisAADkAACAHIANBAWo2ApwPIAcgCkEBajYCoA8gCkEDRw0ACyAFIAcrA/ANOQAAIAcoAvgREBogBygCkBEQGiAHKALoEBAaIAdBsB9qJAAPCyAHQSBqQgQ3AwAgB0EYakIBNwMAIAdBEGpBAjYCACAHIBM3AwggB0HkgAQ2AgBB6KcEIAcQHQALIAdB0ABqQgM3AwAgB0HIAGpCATcDACAHQcAAakEBNgIAIAcgEzcDOCAHQeSABDYCMEGoqAQgB0EwahAdAAsgB0GAAWpCBDcDACAHQfgAakIBNwMAIAdB8ABqQQI2AgAgByAUNwNoIAdB5IAENgJgQaioBCAHQeAAahAdAAsgB0GwAWpCAzcDACAHQagBakIBNwMAIAdBoAFqQQE2AgAgByAVNwOYASAHQeSABDYCkAFB6KgEIAdBkAFqEB0ACyAHQeABakIENwMAIAdB2AFqQgE3AwAgB0HQAWpBAjYCACAHIBY3A8gBIAdB5IAENgLAAUHoqAQgB0HAAWoQHQALIAdBkAJqQgM3AwAgB0GIAmpCATcDACAHQYACakEBNgIAIAcgFzcD+AEgB0HEgAQ2AvABQaipBCAHQfABahAdAAsgB0G2gQQ2AqQCIAdBBDYCoAJB6KkEIAdBoAJqEB0ACyAHQcgCakIDNwMAIAdBwAJqQQQ2AgAgByATNwO4AiAHQbaBBDYCsAJBqKoEIAdBsAJqEB0ACyAHQfACakIENwMAIAdB6AJqQgE3AwAgB0HgAmpBATYCACAHIBM3A9gCIAdBoYEENgLQAkHoqgQgB0HQAmoQHQALIAdBoANqQgQ3AwAgB0GYA2pCATcDACAHQZADakEBNgIAIAcgEzcDiAMgB0GhgQQ2AoADQairBCAHQYADahAdAAsgB0HQA2pCBDcDACAHQcgDakIBNwMAIAdBwANqQQE2AgAgByAUNwO4AyAHQaGBBDYCsANB6KsEIAdBsANqEB0ACyAHQYAEakIENwMAIAdB+ANqQgE3AwAgB0HwA2pBATYCACAHIBM3A+gDIAdBoYEENgLgA0GorAQgB0HgA2oQHQALIAdBsARqQgQ3AwAgB0GoBGpCATcDACAHQaAEakEBNgIAIAcgEzcDmAQgB0GhgQQ2ApAEQeisBCAHQZAEahAdAAsgB0HgBGpCBDcDACAHQdgEakIBNwMAIAdB0ARqQQE2AgAgByAUNwPIBCAHQaGBBDYCwARBqK0EIAdBwARqEB0ACyAHQZAFakIENwMAIAdBiAVqQgE3AwAgB0GABWpBATYCACAHIBM3A/gEIAdBoYEENgLwBEHorQQgB0HwBGoQHQALIAdBuAVqIAk2AgAgB0G0BWpBAzYCACAHQbAFakEBNgIAIAcgCTYCrAUgB0EBNgKoBSAHQQM2AqQFIAdB4oAENgKgBUHgrgQgB0GgBWoQHQALIAdBgYcENgLEBSAHQYGHBDYCwAVBmK8EIAdBwAVqEB0AC0HYrwRBABAdAAsgB0GEDGogCTYCACAHQYAMaiAKNgIAIAdBATYC/AsgByAJNgL4CyAHQQE2AvQLIAcgCjYC8AtB0LAEIAdB8AtqEB0ACyAHQYGHBDYC0AVBiLEEIAdB0AVqEB0ACyAHQfQFaiAJNgIAIAdB8AVqQQM2AgAgB0EBNgLsBSAHIAk2AugFIAdBATYC5AUgB0EDNgLgBUGAsgQgB0HgBWoQHQALIAdBoAZqQgQ3AwAgB0GYBmpCATcDACAHQZAGakECNgIAIAcgEzcDiAYgB0HkgAQ2AoAGQbiyBCAHQYAGahAdAAsgB0GBhwQ2ArAGQYixBCAHQbAGahAdAAsgB0HgBmpCBDcDACAHQdgGakIBNwMAIAdB0AZqQQI2AgAgByATNwPIBiAHQeSABDYCwAZB+LIEIAdBwAZqEB0ACyAHQbQHaiAJNgIAIAdBsAdqIAo2AgAgB0GsB2pBpYgENgIAIAdBqAdqQQE2AgAgB0GkB2ogCTYCACAHQaAHakHvgwQ2AgAgB0EBNgKcByAHIAo2ApgHIAdBpYgENgKUByAHQe+DBDYCkAdB8LMEIAdBkAdqEB0ACyAHQeQHaiAJNgIAIAdB4AdqIAo2AgAgB0HcB2pBtYMENgIAIAdB2AdqQQE2AgAgB0HUB2ogCTYCACAHQdAHakGliAQ2AgAgB0EBNgLMByAHIAo2AsgHIAdBtYMENgLEByAHQaWIBDYCwAdB4LQEIAdBwAdqEB0ACyAHQYgIaiAJNgIAIAdBhAhqQQM2AgAgB0GACGpBATYCACAHIAk2AvwHIAdBATYC+AcgB0EDNgL0ByAHQamABDYC8AdB0LUEIAdB8AdqEB0ACyAHQbQIaiAJNgIAIAdBsAhqQQM2AgAgB0GsCGpBgYgENgIAIAdBqAhqQQE2AgAgB0GkCGogCTYCACAHQaAIakGpgAQ2AgAgB0EBNgKcCCAHQQM2ApgIIAdBgYgENgKUCCAHQamABDYCkAhBwLYEIAdBkAhqEB0ACyAHQeQLaiAJNgIAIAdB4AtqQQM2AgAgB0HcC2pB3YcENgIAIAdB2AtqQQE2AgAgB0HUC2ogCTYCACAHQdALakGpgAQ2AgAgB0EBNgLMCyAHQQM2AsgLIAdB3YcENgLECyAHQamABDYCwAtBsLcEIAdBwAtqEB0ACyAHQcmIBDYCxAggB0HJiAQ2AsAIQei3BCAHQcAIahAdAAtBqLgEQQAQHQALIAdBtAtqIAk2AgAgB0GwC2ogCjYCACAHQQE2AqwLIAcgCTYCqAsgB0EBNgKkCyAHIAo2AqALQaC5BCAHQaALahAdAAsgB0HJiAQ2AtAIQdi5BCAHQdAIahAdAAsgB0G5hwQ2AuQIIAdBuYcENgLgCEGYugQgB0HgCGoQHQALQdi6BEEAEB0ACyAHQZQLaiAJNgIAIAdBkAtqIAo2AgAgB0EBNgKMCyAHIAk2AogLIAdBATYChAsgByAKNgKAC0HQuwQgB0GAC2oQHQALIAdBuYcENgLwCEGIvAQgB0HwCGoQHQALIAdBpAlqIAk2AgAgB0GgCWogCjYCACAHQZwJakG5hwQ2AgAgB0GYCWpBATYCACAHQZQJaiAJNgIAIAdBkAlqQcmIBDYCACAHQQE2AowJIAcgCjYCiAkgB0G5hwQ2AoQJIAdByYgENgKACUGAvQQgB0GACWoQHQALIAdBxAlqIAk2AgAgB0HACWpBAzYCACAHQQE2ArwJIAcgCTYCuAkgB0EBNgK0CSAHQQM2ArAJQfC9BCAHQbAJahAdAAsgB0HwCWpCBDcDACAHQegJakIBNwMAIAdB4AlqQQI2AgAgByATNwPYCSAHQeSABDYC0AlBqL4EIAdB0AlqEB0ACyAHQcmIBDYCgApB2LkEIAdBgApqEB0ACyAHQbmHBDYCkApBiLwEIAdBkApqEB0ACyAHQbaBBDYCpAogB0EENgKgCkHovgQgB0GgCmoQHQALIAdByApqQgM3AwAgB0HACmpBBDYCACAHIBM3A7gKIAdBtoEENgKwCkGovwQgB0GwCmoQHQALIAdB8ApqQgQ3AwAgB0HoCmpCATcDACAHQeAKakEBNgIAIAcgEzcD2AogB0GhgQQ2AtAKQei/BCAHQdAKahAdAAsgB0GIB2ogCTYCACAHQYAHakKBgICAMDcDACAHIAk2AvwGIAdCg4CAgBA3AvQGIAdBo4AENgLwBkHgwAQgB0HwBmoQHQAL7AwDBX8CfgF8IwBB0ANrIgckABAcIQggB0EAIAAoAAAiCSAJQQBIGyIJNgKcAyAHIAk2ApgDIAcgCTYClAMQHCAJQQN0rBAmIQkgBELAmNbF1+PrisQANwAAIAVCADcAACAGQgA3AAAgByADKwAIEDY5A8ACIAcgAysAEBA2OQOwAiAHQQE2AqQCAkACQAJAAkACQAJAAkAgACgAACIKQQFIDQADQCAHNAKYAyEMIAc0AqQCIg1CAVMNAiANIAxVDQIgByADKwAAIAEgDUJ/fKdBA3RqKwAAoSAHKwPAAqMiDjkDkAIgByAOmZoQNkQAAAAAAADwP6A5A6ADIAdEAAAAAAAAAAAgDiAORAAAAAAAAAAAYxsgB0GgA2oQD6A5A5gCIAc0ApwDIQwgBzQCpAIiDUIBUw0DIA0gDFUNAyAJIA1Cf3ynQQN0aiAHKwOwApogBysDmAKiEDY5AAAgByAHKAKkAiILQQFqNgKkAiALIApHDQALCyAHIAkgB0GcA2oQDiIOOQOIAyAHIA4gACgAALejOQOoAiAHIAIgB0GUA2oQDiIOOQOAAyAHQgA3A8gCIAdBATYCrAMgB0EBNgLkAiAHIAcoApwDIgtBACALGyIDNgKwAyAHIA4gACgAALejOQOAAgJAIANBAUgNAANAIAcgBygC5AIiC0EBajYC5AIgByAHKwPIAiALQQN0IAlqQXhqKwAAIAcrA6gCoSIOIA6ioDkDyAIgCyADRw0ACwsgByAHKwPIAjkDiAIgB0IANwPYAiAHIAcoApwDIgs2ArQDIAsgBygClAMiA0cNAiAHIAcoApwDIgs2ArgDIAcgCzYCvANBAUUNAyAHQQE2AsADIAdBATYC8AIgB0EBNgL0AiAHIAcoApwDIgtBACALGyIBNgLEAwJAIAFBAUgNAANAIAcgBygC8AIiA0EBajYC8AIgByAHKAL0AiILQQFqNgL0AiAHIAcrA9gCIAtBA3QgCWpBeGorAAAgBysDqAKhIANBA3QgAmpBeGorAAAgBysDgAKhoqA5A9gCIAsgAUcNAAsLIAcgBysD2AIiDjkDuAICQCAHKwOIAiAAKAAAt0QR6i2BmZdxPaJjDQAgDkQAAAAAAAAAAGUNACAFIAcrA7gCIAcrA4gCoyIOOQAAIAYgBysDgAIgDiAHKwOoAqKhOQAAIAdCADcD0AIgByAHKAKcAyILNgLIAyALIAcoApQDIgNHDQVBAUUNBiAHQQE2AswDIAdBATYC6AIgB0EBNgLsAgJAIAcoApQDIgFBAUgNAANAIAcgBygC6AIiA0EBajYC6AIgByAHKALsAiILQQFqNgLsAiAHIAcrA9ACIAtBA3QgAmpBeGorAAAgBisAACAFKwAAIANBA3QgCWpBeGorAACioKEiDiAOoqA5A9ACIAsgAUcNAAsLIAQgBysD0AIiDiAAKAAAt6M5AAAgByAOOQP4AgsCQCAJRQ0AIAggCRAnCyAHQdADaiQADwsgB0EgaiAMNwMAIAdBGGpCATcDACAHQRBqQQE2AgAgByANNwMIIAdBoYAENgIAQciiBCAHEB0ACyAHQdAAaiAMNwMAIAdByABqQgE3AwAgB0HAAGpBATYCACAHIA03AzggB0GdgQQ2AjBBiKMEIAdBMGoQHQALIAdBhAFqIAM2AgAgB0GAAWogCzYCACAHQfwAakGEgAQ2AgAgB0H4AGpBATYCACAHQfQAaiADNgIAIAdB8ABqQZ2BBDYCACAHQQE2AmwgByALNgJoIAdBhIAENgJkIAdBnYEENgJgQYCkBCAHQeAAahAdAAsgB0GoAWogCzYCACAHQaQBaiALNgIAIAdBoAFqQQE2AgAgByALNgKcASAHQQE2ApgBIAcgCzYClAEgB0GdgQQ2ApABQfCkBCAHQZABahAdAAsgB0HUAWogCzYCACAHQdABaiADNgIAIAdBzAFqQZ2BBDYCACAHQcgBakEBNgIAIAdBxAFqIAs2AgAgB0HAAWpBhIAENgIAIAdBATYCvAEgByADNgK4ASAHQZ2BBDYCtAEgB0GEgAQ2ArABQeClBCAHQbABahAdAAsgB0H4AWogBygClAMiCTYCACAHQfQBaiAJNgIAIAdB8AFqQQE2AgAgByAJNgLsASAHQQE2AugBIAcgCTYC5AEgB0GEgAQ2AuABQdCmBCAHQeABahAdAAuaBgMCfwJ+A3wjAEGQAWsiBiQAIAZBATYCiAEDQCAGKAKIASIHQQJ0IARqQXxqQQA2AAAgBiAHQQFqNgKIASAHQQhHDQALIAZBATYCjAEDQCAGKAKMASIHQQN0IAVqQXhqQgA3AAAgBiAHQQFqNgKMASAHQQJHDQALIAZBADYChAEgBkEBNgKAASAGQgA3A1gCQAJAAkADQCAGKAKAASAASg0BIAQgBCgAEEEBajYAECAGIAYoAoABNgJ8IAZBADYCdCAGQgA3A2ACQANAIAYoAnwgAEoNASAGKAJ8QQJ0IAFqQXxqKAAAIAYoAoABQQJ0IAFqQXxqKAAARw0BIAYgBigCfEECdCACakF8aigAACIHNgJ4AkACQCAHQQFIDQAgB0EFSA0BCyAGQQQ2AngLIAY0AngiCEIBUw0EIAhCCVkNBCAGNAJ4IglCAVMNBSAJQglZDQUgBCAIQn98p0ECdGogBCAJQn98p0ECdGooAABBAWo2AAACQCAGKAJ4QQFHDQAgBiAGKAJ0QQFqIgc2AnQgBiAGKAJ8QQN0IANqQXhqKwAAIgogBisDYCILoSIMOQNoIAYgCyAMIAe3o6AiCzkDYCAGIAYrA1ggDCAKIAuhoqA5A1gLIAYgBigCfEEBajYCfAwACwALAkAgBigCdEEBSA0AIAQgBCgAFEEBaiIHNgAUIAUgBSsAACIMIAYrA2AgDKEgB7ejoDkAACAGIAYoAoQBIAYoAnRqQX9qNgKEAQsgBiAGKAJ8NgKAAQwACwALIAQgBigChAEiBzYAGCAEIAQoAAAgBCgABGogBCgADGo2ABwCQCAHQQFIDQAgBSAGKwNYIAYoAoQBt6MiDEQAAAAAAAAAACAMRAAAAAAAAAAAZBufOQAICyAGQZABaiQADwsgBkEgakIINwMAIAZBGGpCATcDACAGQRBqQQE2AgAgBiAINwMIIAZBtYAENgIAQYifBCAGEB0ACyAGQdAAakIINwMAIAZByABqQgE3AwAgBkHAAGpBATYCACAGIAk3AzggBkG1gAQ2AjBByJ8EIAZBMGoQHQALpQMDAn8CfgF8IwBB8ABrIgUkACAFQQE2AmwDQCAFKAJsIgZBAnQgA2pBfGpBADYAACAFIAZBAWo2AmwgBkEFRw0ACyAEQgA3AAAgBUEBNgJoAkACQAJAIABBAUgNAANAIAUgBSgCaEECdCABakF8aigAACIGNgJkAkACQCAGQQFIDQAgBkEGSA0BCyAFQQU2AmQLIAU0AmQiB0IBUw0CIAdCBlkNAiAFNAJkIghCAVMNAyAIQgZZDQMgAyAHQn98p0ECdGogAyAIQn98p0ECdGooAABBAWo2AAACQCAFKAJkQQFHDQAgBCAEKwAAIgkgBSgCaEEDdCACakF4aisAACAJoSADKAAAt6OgOQAACyAFIAUoAmgiBkEBajYCaCAGIABHDQALCyAFQfAAaiQADwsgBUEgakIFNwMAIAVBGGpCATcDACAFQRBqQQE2AgAgBSAHNwMIIAVBtYAENgIAQYigBCAFEB0ACyAFQdAAakIFNwMAIAVByABqQgE3AwAgBUHAAGpBATYCACAFIAg3AzggBUG1gAQ2AjBByKAEIAVBMGoQHQALDgACQCAARQ0AIAAQGwsLGwEBfxAcIQECQCAAKAIAIgBFDQAgASAAECcLCwcAQeCqBQ8LyAkBIn8jAEGAAWshAiACJAAgAiAANgJ8IAIgATYCeCACIAIoAnwoAgAgAkH4AGoQHjYCdCACQQA2AnACQCACKAJ8KAIIQQBLQQFxRQ0AIAIgAigCfCgCCEECdBCUATYCcAJAIAIoAnBBAEdBAXENAEEAKAKwlQVBs5EEQQAQURpBARAAAAsLIAJBADYCbAJAA0AgAigCbCACKAJ8KAIISUEBcUUNASACKAJ8KAIEIAIoAmxBBHRqKAIEIAJB+ABqEB4hAyACKAJwIAIoAmxBAnRqIAM2AgAgAiACKAJsQQFqNgJsDAALAAsgAkEAKALIrgVBAEdBAXE6AGtBACEEQf8BGiACLQBrIARB/wFxRyEFIAJBloEEQZiSBCAFQQFxGzYCZEEAIQZB/wEaIAItAGsgBkH/AXFHIQcgAkGPgQRBmJIEIAdBAXEbNgJgQQAhCEH/ARogAi0AayAIQf8BcUchCSACQYWBBEGYkgQgCUEBcRs2AlxBACEKQf8BGiACLQBrIApB/wFxRyELIAJB+4AEQZiSBCALQQFxGzYCWEEAKAKwlQUhDCACKAJcIQ0gAigCZCEOIAIoAmAhDyACKAJ0IRAgAigCZCERIAJBMGogETYCACACIBA2AiwgAiAPNgIoIAIgDjYCJCACIA02AiAgDEHwkQQgAkEgahBRGiACQQA2AlQgAkEANgJQAkADQCACKAJQIAIoAnwoAghJQQFxRQ0BIAIoAnwoAgQgAigCUEEEdGohEkEAIRNB/wEaAkAgEi0AACATQf8BcUdBAXFFDQAgAiACKAJ8KAIEIAIoAlBBBHRqNgJUDAILIAIgAigCUEEBajYCUAwACwALAkAgAigCVEEAR0EBcUUNACACKAJUKAIMQQBLQQFxRQ0AIAIgAigCVCgCCDYCTAJAAkAgAigCTCgCAEEAR0EBcUUNACACKAJMKAIAIRQMAQtB5oAEIRQLIAIgFDYCSCACIAIoAkwoAgQQHzYCREEAKAKwlQUhFSACKAJEIRYgAigCWCEXIAIoAmQhGCACKAJIIRkgAigCTCgCBCEaIAIoAkwoAgghGyACQRhqIBs2AgAgAkEUaiAaNgIAIAJBEGogGTYCACACIBg2AgwgAiAXNgIIIAJBmJIENgIEIAIgFjYCACAVQdGRBCACEFEaIAJBADYCQAJAA0AgAigCQCACKAJ8KAIISUEBcUUNASACIAIoAnwoAgQgAigCQEEEdGo2AjwgAkEANgI4AkADQCACKAI4IAIoAjwoAgxJQQFxRQ0BIAIoAjwoAgggAigCOEEUbGohHCACKAI8IR1BACEeQf8BGiAdLQAAIB5B/wFxRyEfAkACQCACKAI4DQAgAigCcCACKAJAQQJ0aigCACEgDAELQQAhIAsgICEhQQAhIkH/ARogAi0AayAiQf8BcUchIyAcIB9BAXEgISAjQQFxECAgAiACKAI4QQFqNgI4DAALAAsgAiACKAJAQQFqNgJADAALAAsLQQAoArCVBRA+GiACQQA2AjQCQANAIAIoAjQgAigCfCgCCElBAXFFDQEgAigCcCACKAI0QQJ0aigCABCWASACIAIoAjRBAWo2AjQMAAsACyACKAJwEJYBIAIoAnQQlgFBARAAAAv9DAI8fwF+IwBB8AFrIQIgAiQAIAIgADYC7AEgAiABNgLoASACQQA2AuABIAJCADcD2AEgAkHYAWpBABAhIAIoAtgBQQA6AAACQAJAIAIoAuwBQQBHQQFxRQ0AIAIoAuwBIQMMAQtBmJIEIQMLIAIgAzYC1AECQANAIAIoAtQBIQRBACEFQf8BGiAELQAAIAVB/wFxR0EBcUUNASACIAIoAtQBQSUQdzYC0AECQCACKALQAUEAR0EBcQ0AIAIoAtQBIQYgAigC1AEQeyEHIAJB2AFqIAYgBxAiDAILIAIoAtQBIQggAigC0AEgAigC1AFrIQkgAkHYAWogCCAJECIgAiACKALQAUEBaiACKALQAUEBakG+jwQQfGo2AswBIAIgAigCzAEgAigCzAFBqoMEEHxqNgLIASACIAIoAsgBIAIoAtABa0EBajYCnAEgAigCyAEhCkEAIQtB/wEaAkACQCAKLQAAIAtB/wFxR0EBcUUNACACKAKcAUEgT0EBcUUNAQsgAigC0AEhDCACKALQARB7IQ0gAkHYAWogDCANECIMAgsgAkGgAWohDiACKALQASEPIAIoApwBIRACQCAQRQ0AIA4gDyAQ/AoAAAsgAigCnAEgAkGgAWpqQQA6AAAgAigCyAEhESACIBFBAWo2AsgBIAIgES0AADoAmwEgAigCzAEsAABB7ABGIRJBACETIBJBAXEhFCATIRUCQCAURQ0AIAIoAswBLAABQewARyEVCyACIBVBAXE6AJoBIAIoAswBLAAAQewARiEWQQAhFyAWQQFxIRggFyEZAkAgGEUNACACKALMASwAAUHsAEYhGQsgAiAZQQFxOgCZASACLACbAUFbaiEaIBpB0wBLGgJAAkACQAJAAkACQAJAIBoOVAQFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUBBQUFAQEBBQUFBQUFBQUFBQUFBQUFBQAFBQUFBQUFBQEFAAABAQEFAAUFBQUFAAMFBQIFAAUFAAULQQAhG0H/ARoCQAJAIAItAJkBIBtB/wFxR0EBcUUNACACQaABaiEcIAIoAugBIR0gHSgCAEEHakF4cSEeIB0gHkEIajYCACACIB4pAwA3AwAgAkHYAWogHCACECMMAQtBACEfQf8BGgJAAkAgAi0AmgEgH0H/AXFHQQFxRQ0AIAJBoAFqISAgAigC6AEhISAhKAIAISIgISAiQQRqNgIAIAIgIigCADYCECACQdgBaiAgIAJBEGoQIwwBCwJAAkAgAigCzAEsAABB6gBGQQFxRQ0AIAJBoAFqISMgAigC6AEhJCAkKAIAQQdqQXhxISUgJCAlQQhqNgIAIAIgJSkDADcDICACQdgBaiAjIAJBIGoQIwwBCwJAAkAgAigCzAEsAABB+gBGQQFxRQ0AIAJBoAFqISYgAigC6AEhJyAnKAIAISggJyAoQQRqNgIAIAIgKCgCADYCMCACQdgBaiAmIAJBMGoQIwwBCwJAAkAgAigCzAEsAABB9ABGQQFxRQ0AIAJBoAFqISkgAigC6AEhKiAqKAIAISsgKiArQQRqNgIAIAIgKygCADYCQCACQdgBaiApIAJBwABqECMMAQsgAkGgAWohLCACKALoASEtIC0oAgAhLiAtIC5BBGo2AgAgAiAuKAIANgJQIAJB2AFqICwgAkHQAGoQIwsLCwsLDAULAkACQCACKALMASwAAEHMAEZBAXFFDQAgAkGgAWohLyACKALoASEwIDAoAgBBB2pBeHEhMSAwIDFBEGo2AgAgMSkDCCE+IAIgMSkDADcDYCACID43A2ggAkHYAWogLyACQeAAahAjDAELIAJBoAFqITIgAigC6AEhMyAzKAIAQQdqQXhxITQgMyA0QQhqNgIAIAIgNCsDADkDcCACQdgBaiAyIAJB8ABqECMLDAQLIAJBoAFqITUgAigC6AEhNiA2KAIAITcgNiA3QQRqNgIAIAIgNygCADYCgAEgAkHYAWogNSACQYABahAjDAMLIAJBoAFqITggAigC6AEhOSA5KAIAITogOSA6QQRqNgIAIAIgOigCADYCkAEgAkHYAWogOCACQZABahAjDAILIAJB2AFqQaeRBEEBECIMAQsgAigC0AEhOyACKALIASACKALQAWshPCACQdgBaiA7IDwQIgsgAiACKALIATYC1AEMAAsACyACKALYASE9IAJB8AFqJAAgPQ8LjgEBAX8jAEEQayEBIAEgADYCCAJAAkAgASgCCEGQzgBPQQFxRQ0AIAFBBTYCDAwBCwJAIAEoAghB6AdPQQFxRQ0AIAFBBDYCDAwBCwJAIAEoAghB5ABPQQFxRQ0AIAFBAzYCDAwBCwJAIAEoAghBCk9BAXFFDQAgAUECNgIMDAELIAFBATYCDAsgASgCDA8LrggBH38jAEHQAWshBCAEJAAgBCAANgLMASAEIAE6AMsBIAQgAjYCxAEgBCADOgDDAUEAIQVB/wEaIAQtAMMBIAVB/wFxRyEGIARBloEEQZiSBCAGQQFxGzYCvAFBACEHQf8BGiAELQDDASAHQf8BcUchCCAEQfuABEGYkgQgCEEBcRs2ArgBQQAhCUH/ARogBC0AwwEgCUH/AXFHIQogBEGFgQRBmJIEIApBAXEbNgK0AUEAIQtB/wEaAkACQCAELQDLASALQf8BcUdBAXFFDQAgBCgCtAEhDAwBCyAEKAK4ASEMCyAEIAw2ArABQQAhDUH/ARogBC0AywEgDUH/AXFHIQ4gBEHeAEH+ACAOQQFxGzoArwEgBCAEKALMASgCBDYCqAEgBCAEKALMASgCCDYCpAECQAJAIAQoAswBKAIEIAQoAswBKAIMRkEBcUUNACAEKALMASgCECEPDAELIAQoAqQBIQ8LIAQgDzYCoAECQAJAIAQoAswBKAIAQQBHQQFxRQ0AIAQoAswBKAIAIRAMAQtB5oAEIRALIAQgEDYCnAEgBCAEKAKcASAEKAKoARAkNgKYAQJAAkAgBCgCmAFBAEdBAXENAAwBCyAEIAQoAqgBEB82ApQBQQAoArCVBSERIAQoApQBQQFqIRIgBCgCuAEhEyAEIAQoArwBNgJMIAQgEzYCSCAEQZiSBDYCRCAEIBI2AkAgEUHmkQQgBEHAAGoQURpBACgCsJUFIRQgBCgCuAEhFSAEKAKUASEWIAQoAqgBIRcgBCgCvAEhGCAEKAKYASEZIARB4ABqIBk2AgAgBCAYNgJcIAQgFzYCWCAEIBY2AlQgBCAVNgJQIBRBi5IEIARB0ABqEFEaQQAoArCVBSEaIAQoApQBQQFqIRsgBCgCuAEhHCAEIAQoArwBNgJ8IAQgHDYCeCAEQZiSBDYCdCAEIBs2AnAgGkGpkQQgBEHwAGoQURoCQCAEKAKkAUEBS0EBcUUNAEEAKAKwlQUhHSAEKAKkAUEBayEeIARBmJIENgI0IAQgHjYCMCAdQdiABCAEQTBqEFEaC0EAKAKwlQUhHyAEIAQoArABNgIgIB9B3YAEIARBIGoQURoCQAJAIAQoAqABIAQoAqQBT0EBcUUNACAEKAKgASAEKAKkAWtBAWohIAwBC0EBISALIAQgIDYCkAEgBEEANgKMAQJAA0AgBCgCjAEgBCgCkAFJQQFxRQ0BIAQsAK8BQQAoArCVBRBUGiAEIAQoAowBQQFqNgKMAQwACwALAkAgBCgCxAFBAEdBAXFFDQAgBCgCxAEsAABFDQBBACgCsJUFISEgBCAEKALEATYCECAhQdyABCAEQRBqEFEaC0EAKAKwlQUhIiAEIAQoArwBNgIAICJBlZIEIAQQURogBCgCmAEQlgELIARB0AFqJAAPC4sCAQR/IwBBEGshAiACJAAgAiAANgIMIAIgATYCCAJAAkAgAigCDCgCBCACKAIIakEBaiACKAIMKAIITUEBcUUNAAwBCwJAAkAgAigCDCgCCEEAS0EBcUUNACACKAIMKAIIIQMMAQtBwAAhAwsgAiADNgIEAkADQCACKAIEIAIoAgwoAgQgAigCCGpBAWpJQQFxRQ0BIAIgAigCBEEBdDYCBAwACwALIAIgAigCDCgCACACKAIEEJcBNgIAAkAgAigCAEEAR0EBcQ0AQQAoArCVBUGzkQRBABBRGkEBEAAACyACKAIAIQQgAigCDCAENgIAIAIoAgQhBSACKAIMIAU2AggLIAJBEGokAA8LnAEBBn8jAEEQayEDIAMkACADIAA2AgwgAyABNgIIIAMgAjYCBCADKAIMIAMoAgQQISADKAIMKAIAIAMoAgwoAgRqIQQgAygCCCEFIAMoAgQhBgJAIAZFDQAgBCAFIAb8CgAACyADKAIEIQcgAygCDCEIIAggByAIKAIEajYCBCADKAIMKAIAIAMoAgwoAgRqQQA6AAAgA0EQaiQADwu3AQEGfyMAQSBrIQMgAyQAIAMgADYCHCADIAE2AhggAyACNgIUIAMgAygCFDYCECADKAIYIQQgAygCECEFQQAhBiADIAYgBiAEIAUQjQE2AgwCQCADKAIMQQBKQQFxRQ0AIAMoAhwgAygCDBAhIAMoAhwoAgAgAygCHCgCBGogAygCDEEBaiADKAIYIAMoAhQQjQEaIAMoAgwhByADKAIcIQggCCAHIAgoAgRqNgIECyADQSBqJAAPC+kBAQN/IwBBIGshAiACJAAgAiAANgIYIAIgATYCFCACIAIoAhhB4IAEEFA2AhACQAJAIAIoAhBBAEdBAXENACACQQA2AhwMAQsgAkEANgIMIAJBADYCCCACQQE2AgQCQANAIAIoAhAhAyACQQxqIAJBCGogAxAqQn9SQQFxRQ0BAkAgAigCBCACKAIURkEBcUUNACACKAIQED0aIAIoAgwQLiACIAIoAgw2AhwMAwsgAiACKAIEQQFqNgIEDAALAAsgAigCEBA9GiACKAIMEJYBIAJBADYCHAsgAigCHCEEIAJBIGokACAEDwsrAgF/AXwjAEEQayEBIAEkACABIAA5AwggASsDCBBhIQIgAUEQaiQAIAIPC0UBA38jAEEQayECIAIkACACIAA2AgwgAiABNwMAIAIoAgwoAgAhAyACKAIMKAIMIAIpAwAgAxEMACEEIAJBEGokACAEDwtBAQJ/IwBBEGshAiACJAAgAiAANgIMIAIgATYCCCACKAIMKAIIIQMgAigCDCgCDCACKAIIIAMRBQAgAkEQaiQADwuRBAESfyMAQSBrIQEgASQAIAEgADYCGAJAAkAgASgCGBApQQFxDQAgASABKAIYEEE2AhwMAQsCQEEAKAK8rgVBACgCwK4FRkEBcUUNAAJAQQAoAsSuBUUNACABQX82AhwMAgsgAUEANgIUIAFBADYCEEEAKAKwrgUhAiABQQAoArSuBSABQRRqIAFBEGogAhEBADYCDAJAAkAgASgCDA0AAkAgASgCFEEAR0EBcQ0AIAEoAhANAQsgASgCEEF/RkEBcQ0AIAEoAhBFDQEgASgCFCEDIAEoAhAhBCADQQogBBBkQQBHQQFxRQ0BCyABKAIMQQBIIQVBf0EBIAVBAXEbIQZBACAGNgLErgUgAUF/NgIcDAILIAFBACgCuK4FIAEoAhBBAWoQlwE2AggCQCABKAIIQQBHQQFxDQBBASEHQQAgBzYCxK4FIAFBfzYCHAwCCyABKAIIIQhBACAINgK4rgUCQCABKAIQRQ0AQQAoAriuBSEJIAEoAhQhCiABKAIQIQsCQCALRQ0AIAkgCiAL/AoAAAsLQQAoAriuBSABKAIQakEKOgAAIAEoAhBBAWohDEEAIAw2AsCuBUEAIQ1BACANNgK8rgULQQAoAriuBSEOQQAoAryuBSEPIA9BAWohEEEAIBA2AryuBSAOIA9qIRFB/wEaIAEgES0AADYCHAsgASgCHCESIAFBIGokACASDwtKAQV/IwBBEGshASABIAA2AgxBACgCsK4FQQBHIQJBACEDIAJBAXEhBCADIQUCQCAERQ0AIAEoAgxBACgCtJUFRiEFCyAFQQFxDwuOBAIIfwF+IwBBMGshAyADJAAgAyAANgIkIAMgATYCICADIAI2AhwCQAJAAkAgAygCJEEAR0EBcUUNACADKAIgQQBHQQFxRQ0AIAMoAhxBAEdBAXENAQsQL0EcNgIAIANCfzcDKAwBCwJAAkAgAygCJCgCAEEARkEBcQ0AIAMoAiAoAgANAQsgAygCIEGAATYCACADKAIgKAIAEJQBIQQgAygCJCAENgIAAkAgAygCJCgCAEEAR0EBcQ0AEC9BMDYCACADQn83AygMAgsLIANBADYCGCADQQA2AhQCQANAIAMoAhwQKCEFIAMgBTYCFCAFQX9HQQFxRQ0BAkAgAygCGEEBaiADKAIgKAIAT0EBcUUNACADIAMoAiAoAgBBAXQ2AhAgAyADKAIkKAIAIAMoAhAQlwE2AgwCQCADKAIMQQBHQQFxDQAQL0EwNgIAIANCfzcDKAwECyADKAIMIQYgAygCJCAGNgIAIAMoAhAhByADKAIgIAc2AgALIAMoAhQhCCADKAIkKAIAIQkgAygCGCEKIAMgCkEBajYCGCAJIApqIAg6AAACQCADKAIUQQpGQQFxRQ0ADAILDAALAAsCQCADKAIYDQAgAygCFEF/RkEBcUUNACADQn83AygMAQsgAygCJCgCACADKAIYakEAOgAAIAMgAzUCGDcDKAsgAykDKCELIANBMGokACALDwsyAQJ/IwBBEGshAiACJAAgAiAANgIMIAIgATcDACACKQMApxCUASEDIAJBEGokACADDws+AQJ/IwBBEGshAyADJAAgAyAANgIMIAMgATYCCCADIAI3AwAgAygCCCADKQMApxCXASEEIANBEGokACAEDwstAQF/IwBBEGshAiACJAAgAiAANgIMIAIgATYCCCACKAIIEJYBIAJBEGokAA8LpAIBBn8jAEEQayEBIAEkACABIAA2AgwgASABKAIMNgIIIAEgASgCDDYCBAJAA0AgASgCCCECQQAhA0H/ARogAi0AACADQf8BcUdBAXFFDQECQAJAIAEoAggsAABBCUZBAXFFDQAgASgCBCEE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ACgCACEBIABBADYCACABCwkAIABBARBbGguQBAEDfwJAIAJBgARJDQAgACABIAIQASAADwsgACACaiEDAkACQCABIABzQQNxDQACQAJAIABBA3ENACAAIQIMAQsCQCACDQAgACECDAELIAAhAgNAIAIgAS0AADoAACABQQFqIQEgAkEBaiICQQNxRQ0BIAIgA0kNAAsLIANBfHEhBAJAIANBwABJDQAgAiAEQUBqIgVLDQADQCACIAEoAgA2AgAgAiABKAIENgIEIAIgASgCCDYCCCACIAEoAgw2AgwgAiABKAIQNgIQIAIgASgCFDYCFCACIAEoAhg2AhggAiABKAIcNgIcIAIgASgCIDYCICACIAEoAiQ2AiQgAiABKAIoNgIoIAIgASgCLDYCLCACIAEoAjA2AjAgAiABKAI0NgI0IAIgASgCODYCOCACIAEoAjw2AjwgAUHAAGohASACQcAAaiICIAVNDQALCyACIARPDQEDQCACIAEoAgA2AgAgAUEEaiEBIAJBBGoiAiAESQ0ADAILAAsCQCADQQRPDQAgACECDAELAkAgA0F8aiIEIABPDQAgACECDAELIAAhAgNAIAIgAS0AADoAACACIAEtAAE6AAEgAiABLQACOgACIAIgAS0AAzoAAyABQQRqIQEgAkEEaiICIARNDQALCwJAIAIgA08NAANAIAIgAS0AADoAACABQQFqIQEgAkEBaiICIANHDQALCyAAC3EBAX9BAiEBAkAgAEErEHcNACAALQAAQfIARyEBCyABQYABciABIABB+AAQdxsiAUGAgCByIAEgAEHlABB3GyIBIAFBwAByIAAtAAAiAEHyAEYbIgFBgARyIAEgAEH3AEYbIgFBgAhyIAEgAEHhAEYbC/ICAgN/AX4CQCACRQ0AIAAgAToAACAAIAJqIgNBf2ogAToAACACQQNJDQAgACABOgACIAAgAToAASADQX1qIAE6AAAgA0F+aiABOgAAIAJBB0kNACAAIAE6AAMgA0F8aiABOgAAIAJBCUkNACAAQQAgAGtBA3EiBGoiAyABQf8BcUGBgoQIbCIBNgIAIAMgAiAEa0F8cSIEaiICQXxqIAE2AgAgBEEJSQ0AIAMgATYCCCADIAE2AgQgAkF4aiABNgIAIAJBdGogATYCACAEQRlJDQAgAyABNgIYIAMgATYCFCADIAE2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AEKBgICAgICAgAhUDQAgB0IBfCEHDAELIABCgICAgICAgIAIUg0AIAdCAYMgB3whBwtCACAHIAdC/////////wdWIgMbIQAgA60gCHwhBwwBCwJAIAAgB4RQDQAgCEL//wFSDQAgAEI8iCAHQgSGhEKAgICAgICABIQhAEL/DyEHDAELAkAgA0H+hwFNDQBC/w8hB0IAIQAMAQsCQEGA+ABBgfgAIAhQIgQbIgUgA2siBkHwAEwNAEIAIQBCACEHDAELIAJBEGogACAHIAdCgICAgICAwACEIAQbIgdBgAEgBmsQmgEgAiAAIAcgBhCbASACKQMAIgdCPIggAkEIaikDAEIEhoQhAAJAAkAgB0L//////////w+DIAUgA0cgAikDECACQRBqQQhqKQMAhEIAUnGthCIHQoGAgICAgICACFQNACAAQgF8IQAMAQsgB0KAgICAgICAgAhSDQAgAEIBgyAAfCEACyAAQoCAgICAgIAIhSAAIABC/////////wdWIgMbIQAgA60hBwsgAkEgaiQAIAdCNIYgAUKAgICAgICAgIB/g4QgAIS/CwYAIAAkAQsEACMBCxIAQYCABCQDQQBBD2pBcHEkAgsHACMAIwJrCwQAIwMLBAAjAgsGACAAJAALEgECfyMAIABrQXBxIgEkACABCwQAIwALCwAgASACIAARDAALDQAgASACIAMgABEOAAsNACABIAIgAyAAEQkACxMAIAAgASACrSADrUIghoQQpgELFQAgACABIAIgA60gBK1CIIaEEKcBCyUBAX4gACABIAKtIAOtQiCGhCAEEKgBIQUgBUIgiKcQnQEgBacLEwAgACABpyABQiCIpyACIAMQCQsLwq4BAgBBgIAEC+CqAWFycmF5AC0rICAgMFgweAAtMFgrMFggMFgtMHgrMHggMHgAcG9pbnQAY2VudABzdGFydHMAY291bnRzAGNlbnRlcnMAc3RlcHMAd2lkdGhzAHNoYXBlcwAlKnMAICVzAHIAdG1wAHVua25vd24AZnJhY3Rpb24AbmFuABtbMDszNDsxbQAbWzA7MzE7MW0AG1swOzFtABtbMDswbQBnAGluZgBub3QgYWxsb2NhdGVkIGhlcmUAcHJvamVjdF9zaGFwZQBBcnJheSBzaXplIG1pc21hdGNoIGluIHN1YnJvdXRpbmUgJyVzJy4gVHJpZWQgdG8gbWF0Y2ggc2l6ZSAlbGxkIG9mIGFyZ3VtZW50IG51bWJlciAlZCwgYnV0IGV4cGVjdGVkIHNpemUgaXMgJWxsZABUaGlzIGlzIHVuYWxsb2NhdGVkAENhbm5vdCBhbGxvY2F0ZSAnJXMnIGJlY2F1c2UgaXQgaXMgYWxyZWFkeSBhbGxvY2F0ZWQAcHJlZABSSFMgc2l6ZSBpcyAlZABMSFMgc2l6ZSBpcyAlZAByd2EATkFOAGhsanp0TABJTkYAX19saWJhc3JfY3JlYXRlZF9yZWFsX2Jpbm9wX3JpZ2h0X19MVGdPZ0lwZ3doTUxmSUlTTUFZQTdEAF9fbGliYXNyX2NyZWF0ZWRfcmVhbF9iaW5vcF9sZWZ0X19MVGdPZ0lwZ3doTUxmSUlTTUFZQTdEAF9fbGliYXNyX19jcmVhdGVkX192YXJfXzRfX2FycmF5X2NvbnN0cnVjdG9yX19MVGdPZ0lwZ3doTUxmSUlTTUFZQTdEAF9fbGliYXNyX19jcmVhdGVkX192YXJfXzNfX2FycmF5X2NvbnN0cnVjdG9yX19MVGdPZ0lwZ3doTUxmSUlTTUFZQTdEAF9fbGliYXNyX19jcmVhdGVkX192YXJfXzJfX2FycmF5X2NvbnN0cnVjdG9yX19MVGdPZ0lwZ3doTUxmSUlTTUFZQTdEAF9fbGliYXNyX19jcmVhdGVkX192YXJfXzFfX2FycmF5X2NvbnN0cnVjdG9yX19MVGdPZ0lwZ3doTUxmSUlTTUFZQTdEAF9fbGliYXNyX19jcmVhdGVkX192YXJfXzBfX2FycmF5X2NvbnN0cnVjdG9yX19MVGdPZ0lwZ3doTUxmSUlTTUFZQTdEAF9fbGliYXNyX2NyZWF0ZWRfX2FycmF5X3NlY3Rpb25fX0xUZ09nSXBnd2hNTGZJSVNNQVlBN0QAX19saWJhc3JfY3JlYXRlZF9yZWFsX2Jpbm9wX3JpZ2h0XzQAX19saWJhc3JfY3JlYXRlZF9yZWFsX2Jpbm9wX3JpZ2h0XzMAX19saWJhc3JfY3JlYXRlZF9yZWFsX2Jpbm9wX3JpZ2h0XzIAX19saWJhc3JfY3JlYXRlZF9yZWFsX2Jpbm9wX3JpZ2h0XzEAX19saWJhc3JfY3JlYXRlZF9yZWFsX2Jpbm9wX2xlZnRfMQAvbW50L2MvVXNlcnMvQW5hIHNpIE1paGFpL0RvY3VtZW50cy9NSVNTWS1kZXZlbG9wbWVudC93b3Jrc3BhY2VzL1IyL2ZvcnRyYW4vcjJfbGFiX2NvbXBhcmlzb24uZjkwAEFycmF5IGlzIG5vdCBhbGxvY2F0ZWQuIEFsbG9jYXRlIGl0IG1hbnVhbGx5IG9yIHVzZSB0aGUgJy0tcmVhbGxvYy1saHMtYXJyYXlzJyBvcHRpb24gdG8gYWxsb2NhdGUgaXQgYXV0b21hdGljYWxseS4AQXJyYXkgc2hhcGUgbWlzbWF0Y2ggaW4gYXNzaWdubWVudC4gVHJpZWQgdG8gbWF0Y2ggc2l6ZSAlZCBvZiBkaW1lbnNpb24gJWQgb2YgTEhTIHdpdGggc2l6ZSAlZCBvZiBkaW1lbnNpb24gJWQgb2YgUkhTLiBVc2UgJy0tcmVhbGxvYy1saHMtYXJyYXlzJyBvcHRpb24gdG8gcmVhbGxvY2F0ZSBMSFMgYXV0b21hdGljYWxseS4AQXJndW1lbnQgJWQgb2Ygc3Vicm91dGluZSAlcyBpcyB1bmFsbG9jYXRlZC4AQXJyYXkgJyVzJyBpcyBpbmRleGVkIGJ1dCBub3QgYWxsb2NhdGVkLgBSdW50aW1lIGVycm9yOiBBcnJheSAnJXMnIGluZGV4IG91dCBvZiBib3VuZHMuIFRyaWVkIHRvIGFjY2VzcyBpbmRleCAlZCBvZiBkaW1lbnNpb24gJWQsIGJ1dCB2YWxpZCByYW5nZSBpcyAlZCB0byAlZC4AQXJyYXkgc2hhcGUgbWlzbWF0Y2ggaW4gYXNzaWdubWVudC4gVHJpZWQgdG8gbWF0Y2ggc2l6ZSAlZCBvZiBkaW1lbnNpb24gJWQgb2YgTEhTIHdpdGggc2l6ZSAlZCBvZiBkaW1lbnNpb24gJWQgb2YgUkhTLgBBcnJheSBzaGFwZSBtaXNtYXRjaCBpbiBhc3NpZ25tZW50IHRvICclcycuIFRyaWVkIHRvIG1hdGNoIHNpemUgJWQgb2YgZGltZW5zaW9uICVkIG9mIExIUyB3aXRoIHNpemUgJWQgb2YgZGltZW5zaW9uICVkIG9mIFJIUy4ALSsgIzAxMjM0NTY3ODkuAEFycmF5IHNoYXBlIG1pc21hdGNoIGluIGJpbmFyeSBvcGVyYXRpb24gd2l0aCBvcGVyYW5kcyAnJXMnIGFuZCAnJXMnLiBUcmllZCB0byBtYXRjaCBzaXplICVkIG9mIGRpbWVuc2lvbiAlZCBvZiAnJXMnIHdpdGggc2l6ZSAlZCBvZiBkaW1lbnNpb24gJWQgb2YgJyVzJy4AKG51bGwpAEF0dGVtcHRpbmcgdG8gYWxsb2NhdGUgYWxyZWFkeSBhbGxvY2F0ZWQgdmFyaWFibGUgJyVzJwAlACUqcyVzfCVzIABydW50aW1lIGVycm9yOiBvdXQgb2YgbWVtb3J5CgAlKnMlcy0tPiVzICVzOiV1OiV1CgAlKnMlc3wlcwoAJXNydW50aW1lIGVycm9yJXMlczogJXMlcwoAJXMlKnUgfCVzICVzCgAAAAAAAAAAbAQBAG8AAAAMAAAAbwAAAB0AAAAAAAAAAQAAABgJAQAgCQEAAQAAAFIGAQA4CQEAAQAAAAAAAAAAAAAAAAAAAGwEAQB0AAAADgAAAHQAAAAhAAAAAAAAAAEAAAAYCQEAYAkBAAEAAABSBgEAeAkBAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAA8QAAAAAAAADxAAAAAAAAAQ0AAAAAAAAAAAAAAAAAAAPA/mpmZmZmZ2T+amZmZmZn5PwAAAAAAAAAAMzMzMzMz8z8zMzMzMzPzP5qZmZmZmek/AAAAAAAAAABsBAEAMwEAAAUAAAAzAQAAEgAAAAAAAAABAAAAGAkBAAAKAQABAAAAUgYBABgKAQABAAAAAAAAAAAAAAAAAAAAbAQBADMBAAAWAAAAMwEAACIAAAAAAAAAAQAAABgJAQBACgEAAQAAAFIGAQBYCgEAAQAAAAAAAAAAAAAAAAAAAGwEAQAzAQAAJgAAADMBAAAyAAAAAAAAAAEAAAAYCQEAgAoBAAEAAABSBgEAmAoBAAEAAAAAAAAAAAAAAAAAAABsBAEAMwEAADsAAAAzAQAAQQAAAAAAAAABAAAAGAkBAMAKAQABAAAAUgYBANgKAQABAAAAAAAAAAAAAAAAAAAAbAQBADUBAAAEAAAANQEAAAcAAAAAAAAAAQAAABgJAQAACwEAAQAAAFIGAQAYCwEAAQAAAAAAAAAAAAAAAAAAAGwEAQA2AQAABAAAADYBAAAHAAAAAAAAAAEAAAAYCQEAQAsBAAEAAABSBgEAWAsBAAEAAAAAAAAAAAAAAAAAAABsBAEANgEAACoAAAA2AQAALQAAAAAAAAABAAAAGAkBAIALAQABAAAAUgYBAJgLAQABAAAAAAAAAAAAAAAAAAAAzczMzMzM7L8AAAAAAAAAAJqZmZmZmfE/AAAAAAAAAABsBAEA8gAAAAMAAADyAAAAAwAAAAAAAAAAAAAAAAAAAGwEAQDyAAAABgAAAPIAAAAPAAAAAAAAAAAAAAAAAAAAAQAAAJMBAQDgCwEAAQAAAAEAAACEAQEAAAwBAAEAAAA/BwEAIAwBAAIAAAAAAAAAbAQBAPIAAAAgAAAA8gAAACAAAAAAAAAAAAAAAAAAAABsBAEA8gAAACMAAADyAAAALAAAAAAAAAAAAAAAAAAAAAEAAACTAQEAUAwBAAEAAAABAAAAhAEBAHAMAQABAAAAPwcBAJAMAQACAAAAAAAAAGwEAQD2AAAACwAAAPYAAAAOAAAAAAAAAAEAAAAYCQEAwAwBAAEAAABSBgEA2AwBAAEAAAAAAAAAAAAAAAAAAABsBAEA9gAAAB8AAAD2AAAAJAAAAAAAAAABAAAAGAkBAAANAQABAAAAUgYBABgNAQABAAAAAAAAAAAAAAAAAAAAbAQBAPoAAAAMAAAA+gAAACkAAAAAAAAAAQAAABgJAQBADQEAAQAAAFIGAQBYDQEAAQAAAAAAAAAAAAAAAAAAAGwEAQD6AAAADQAAAPoAAAASAAAAAAAAAAEAAAAYCQEAgA0BAAEAAABSBgEAmA0BAAEAAAAAAAAAAAAAAAAAAABsBAEA+gAAACAAAAD6AAAAKAAAAAAAAAABAAAAGAkBAMANAQABAAAAUgYBANgNAQABAAAAAAAAAAAAAAAAAAAAbAQBAAgBAAAQAAAACAEAABMAAAAAAAAAAQAAABgJAQAADgEAAQAAAFIGAQAYDgEAAQAAAAAAAAAAAAAAAAAAAGwEAQAJAQAABAAAAAkBAAAKAAAAAAAAAAEAAAAYCQEAQA4BAAEAAABSBgEAWA4BAAEAAAAAAAAAAAAAAAAAAABsBAEADAEAADwAAAAMAQAAPwAAAAAAAAAAAAAAAAAAAGwEAQAMAQAASwAAAAwBAABOAAAAAAAAAAAAAAAAAAAAAQAAAJMBAQCADgEAAQAAAAEAAACEAQEAoA4BAAEAAADOBwEAwA4BAAIAAAAAAAAAbAQBAAwBAAA8AAAADAEAAD8AAAAAAAAAAAAAAAAAAABsBAEADAEAADwAAAAMAQAAPwAAAAAAAAAAAAAAAAAAAAEAAACTAQEA8A4BAAEAAAABAAAAhAEBABAPAQABAAAAPwcBADAPAQACAAAAAAAAAGwEAQAdAAAABQAAAB0AAAANAAAAAAAAAAEAAAAYCQEAYA8BAAEAAABSBgEAeA8BAAEAAAAAAAAAAAAAAAAAAABsBAEAHQAAAA8AAAAdAAAAFwAAAAAAAAABAAAAGAkBAKAPAQABAAAAUgYBALgPAQABAAAAAAAAAAAAAAAAAAAAbAQBAFEAAAAEAAAAUQAAAAwAAAAAAAAAAQAAABgJAQDgDwEAAQAAAFIGAQD4DwEAAQAAAAAAAAAAAAAAAAAAAGwEAQBRAAAADgAAAFEAAAAWAAAAAAAAAAEAAAAYCQEAIBABAAEAAABSBgEAOBABAAEAAAAAAAAAAAAAAAAAAABsBAEAHQEAAAwAAAAdAQAALAAAAAAAAAABAAAAGAkBAGAQAQABAAAAUgYBAHgQAQABAAAAAAAAAAAAAAAAAAAAbAQBAB8BAAAGAAAAHwEAABAAAAAAAAAAAQAAABgJAQCgEAEAAQAAAFIGAQC4EAEAAQAAAAAAAAAAAAAAAAAAAGwEAQAgAQAABAAAACABAAAHAAAAAAAAAAEAAAAYCQEA4BABAAEAAABSBgEA+BABAAEAAAAAAAAAAAAAAAAAAABsBAEAkgAAAAwAAACSAAAADwAAAAAAAAABAAAAGAkBACARAQABAAAAUgYBADgRAQABAAAAAAAAAAAAAAAAAAAAbAQBAJQAAAAEAAAAlAAAAAcAAAAAAAAAAQAAABgJAQBgEQEAAQAAAFIGAQB4EQEAAQAAAAAAAAAAAAAAAAAAAGwEAQCXAAAAHgAAAJcAAAAeAAAAAAAAAAAAAAAAAAAAbAQBAJcAAAAlAAAAlwAAACUAAAAAAAAAAAAAAAAAAAABAAAAkwEBAKARAQABAAAAAQAAAIQBAQDAEQEAAQAAAM4HAQDgEQEAAgAAAAAAAABsBAEAlwAAAB4AAACXAAAAHgAAAAAAAAAAAAAAAAAAAGwEAQCXAAAAHgAAAJcAAAAeAAAAAAAAAAAAAAAAAAAAAQAAAJMBAQAQEgEAAQAAAAEAAACEAQEAMBIBAAEAAAA/BwEAUBIBAAIAAAAAAAAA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IGluZm9ybWF0aW9uAElsbGVnYWwgYnl0ZSBzZXF1ZW5jZQBEb21haW4gZXJyb3IAUmVzdWx0IG5vdCByZXByZXNlbnRhYmxlAE5vdCBhIHR0eQBQZXJtaXNzaW9uIGRlbmllZABPcGVyYXRpb24gbm90IHBlcm1pdHRlZABObyBzdWNoIGZpbGUgb3IgZGlyZWN0b3J5AE5vIHN1Y2ggcHJvY2VzcwBGaWxlIGV4aXN0cwBWYWx1ZSB0b28gbGFyZ2UgZm9yIGRhdGEgdHlwZQBObyBzcGFjZSBsZWZ0IG9uIGRldmljZQBPdXQgb2YgbWVtb3J5AFJlc291cmNlIGJ1c3kASW50ZXJydXB0ZWQgc3lzdGVtIGNhbGwAUmVzb3VyY2UgdGVtcG9yYXJpbHkgdW5hdmFpbGFibGUASW52YWxpZCBzZWVrAENyb3NzLWRldmljZSBsaW5rAFJlYWQtb25seSBmaWxlIHN5c3RlbQBEaXJlY3Rvcnkgbm90IGVtcHR5AENvbm5lY3Rpb24gcmVzZXQgYnkgcGVlcgBPcGVyYXRpb24gdGltZWQgb3V0AENvbm5lY3Rpb24gcmVmdXNlZABIb3N0IGlzIGRvd24ASG9zdCBpcyB1bnJlYWNoYWJsZQBBZGRyZXNzIGluIHVzZQBCcm9rZW4gcGlwZQBJL08gZXJyb3IATm8gc3VjaCBkZXZpY2Ugb3IgYWRkcmVzcwBCbG9jayBkZXZpY2UgcmVxdWlyZWQATm8gc3VjaCBkZXZpY2UATm90IGEgZGlyZWN0b3J5AElzIGEgZGlyZWN0b3J5AFRleHQgZmlsZSBidXN5AEV4ZWMgZm9ybWF0IGVycm9yAEludmFsaWQgYXJndW1lbnQAQXJndW1lbnQgbGlzdCB0b28gbG9uZwBTeW1ib2xpYyBsaW5rIGxvb3AARmlsZW5hbWUgdG9vIGxvbmcAVG9vIG1hbnkgb3BlbiBmaWxlcyBpbiBzeXN0ZW0ATm8gZmlsZSBkZXNjcmlwdG9ycyBhdmFpbGFibGUAQmFkIGZpbGUgZGVzY3JpcHRvcgBObyBjaGlsZCBwcm9jZXNzAEJhZCBhZGRyZXNzAEZpbGUgdG9vIGxhcmdlAFRvbyBtYW55IGxpbmtzAE5vIGxvY2tzIGF2YWlsYWJsZQBSZXNvdXJjZSBkZWFkbG9jayB3b3VsZCBvY2N1cgBTdGF0ZSBub3QgcmVjb3ZlcmFibGUAUHJldmlvdXMgb3duZXIgZGllZABPcGVyYXRpb24gY2FuY2VsZWQARnVuY3Rpb24gbm90IGltcGxlbWVudGVkAE5vIG1lc3NhZ2Ugb2YgZGVzaXJlZCB0eXBlAElkZW50aWZpZXIgcmVtb3ZlZABEZXZpY2Ugbm90IGEgc3RyZWFtAE5vIGRhdGEgYXZhaWxhYmxlAERldmljZSB0aW1lb3V0AE91dCBvZiBzdHJlYW1zIHJlc291cmNlcwBMaW5rIGhhcyBiZWVuIHNldmVyZWQAUHJvdG9jb2wgZXJyb3IAQmFkIG1lc3NhZ2UARmlsZSBkZXNjcmlwdG9yIGluIGJhZCBzdGF0ZQBOb3QgYSBzb2NrZXQARGVzdGluYXRpb24gYWRkcmVzcyByZXF1aXJlZABNZXNzYWdlIHRvbyBsYXJnZQBQcm90b2NvbCB3cm9uZyB0eXBlIGZvciBzb2NrZXQAUHJvdG9jb2wgbm90IGF2YWlsYWJsZQBQcm90b2NvbCBub3Qgc3VwcG9ydGVkAFNvY2tldCB0eXBlIG5vdCBzdXBwb3J0ZWQATm90IHN1cHBvcnRlZABQcm90b2NvbCBmYW1pbHkgbm90IHN1cHBvcnRlZABBZGRyZXNzIGZhbWlseSBub3Qgc3VwcG9ydGVkIGJ5IHByb3RvY29sAEFkZHJlc3Mgbm90IGF2YWlsYWJsZQBOZXR3b3JrIGlzIGRvd24ATmV0d29yayB1bnJlYWNoYWJsZQBDb25uZWN0aW9uIHJlc2V0IGJ5IG5ldHdvcmsAQ29ubmVjdGlvbiBhYm9ydGVkAE5vIGJ1ZmZlciBzcGFjZSBhdmFpbGFibGUAU29ja2V0IGlzIGNvbm5lY3RlZABTb2NrZXQgbm90IGNvbm5lY3RlZABDYW5ub3Qgc2VuZCBhZnRlciBzb2NrZXQgc2h1dGRvd24AT3BlcmF0aW9uIGFscmVhZHkgaW4gcHJvZ3Jlc3MAT3BlcmF0aW9uIGluIHByb2dyZXNzAFN0YWxlIGZpbGUgaGFuZGxlAFJlbW90ZSBJL08gZXJyb3IAUXVvdGEgZXhjZWVkZWQATm8gbWVkaXVtIGZvdW5kAFdyb25nIG1lZGl1bSB0eXBlAE11bHRpaG9wIGF0dGVtcHRlZABSZXF1aXJlZCBrZXkgbm90IGF2YWlsYWJsZQBLZXkgaGFzIGV4cGlyZWQAS2V5IGhhcyBiZWVuIHJldm9rZWQAS2V5IHdhcyByZWplY3RlZCBieSBzZXJ2aWNlAAAAAAAAAAAAAAAAAAAAAAClAlsA8AG1BYwFJQGDBh0DlAT/AMcDMQMLBrwBjwF/A8oEKwDaBq8AQgNOA9wBDgQVAKEGDQGUAgsCOAZkArwC/wJdA+cECwfPAssF7wXbBeECHgZFAoUAggJsA28E8QDzAxgF2QDaA0wGVAJ7AZ0DvQQAAFEAFQK7ALMDbQD/AYUELwX5BDgAZQFGAZ8AtwaoAXMCUwEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAhBAAAAAAAAAAALwIAAAAAAAAAAAAAAAAAAAAAAAAAADUERwRWBAAAAAAAAAAAAAAAAAAAAACgBAAAAAAAAAAAAAAAAAAAAAAAAEYFYAVuBWEGAADPAQAAAAAAAAAAyQbpBvkGHgc5B0kHXgcAAAAAAAAAAAAAAAAZAAsAGRkZAAAAAAUAAAAAAAAJAAAAAAsAAAAAAAAAABkACgoZGRkDCgcAAQAJCxgAAAkGCwAACwAGGQAAABkZGQAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAZAAsNGRkZAA0AAAIACQ4AAAAJAA4AAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAAAAAAAEwAAAAATAAAAAAkMAAAAAAAMAAAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAA8AAAAEDwAAAAAJEAAAAAAAEAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAASAAAAAAAAAAAAAAARAAAAABEAAAAACRIAAAAAABIAABIAABoAAAAaGhoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGgAAABoaGgAAAAAAAAkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAABcAAAAAFwAAAAAJFAAAAAAAFAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWAAAAAAAAAAAAAAAVAAAAABUAAAAACRYAAAAAABYAABYAADAxMjM0NTY3ODlBQkNERUYAQeCqBQvQAwEAAAACAAAAAwAAAAAAAAAFAAAAAAAAAAAAAAAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAABAAAABxYAQAAAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAA//////////8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwVQEAAAAAAAkAAAAAAAAAAAAAAAcAAAAAAAAAAAAAAAAAAAAAAAAABgAAAAAAAAAEAAAAKFgBAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/////AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAJAAAAOFwBAAAEAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAD/////CgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJhWAQAwYgEA';
    return f;
}

var wasmBinaryFile;

function getBinarySync(file) {
  if (file == wasmBinaryFile && wasmBinary) {
    return new Uint8Array(wasmBinary);
  }
  var binary = tryParseAsDataURI(file);
  if (binary) {
    return binary;
  }
  if (readBinary) {
    return readBinary(file);
  }
  throw 'both async and sync fetching of the wasm failed';
}

function getBinaryPromise(binaryFile) {

  // Otherwise, getBinarySync should be able to get it synchronously
  return Promise.resolve().then(() => getBinarySync(binaryFile));
}

function instantiateArrayBuffer(binaryFile, imports, receiver) {
  return getBinaryPromise(binaryFile).then((binary) => {
    return WebAssembly.instantiate(binary, imports);
  }).then(receiver, (reason) => {
    err(`failed to asynchronously prepare wasm: ${reason}`);

    // Warn on some common problems.
    if (isFileURI(wasmBinaryFile)) {
      err(`warning: Loading from a file URI (${wasmBinaryFile}) is not supported in most browsers. See https://emscripten.org/docs/getting_started/FAQ.html#how-do-i-run-a-local-webserver-for-testing-why-does-my-program-stall-in-downloading-or-preparing`);
    }
    abort(reason);
  });
}

function instantiateAsync(binary, binaryFile, imports, callback) {
  return instantiateArrayBuffer(binaryFile, imports, callback);
}

function getWasmImports() {
  // prepare imports
  return {
    'env': wasmImports,
    'wasi_snapshot_preview1': wasmImports,
  }
}

// Create the wasm instance.
// Receives the wasm imports, returns the exports.
function createWasm() {
  var info = getWasmImports();
  // Load the wasm module and create an instance of using native support in the JS engine.
  // handle a generated wasm instance, receiving its exports and
  // performing other necessary setup
  /** @param {WebAssembly.Module=} module*/
  function receiveInstance(instance, module) {
    wasmExports = instance.exports;

    

    wasmMemory = wasmExports['memory'];
    
    assert(wasmMemory, 'memory not found in wasm exports');
    updateMemoryViews();

    addOnInit(wasmExports['__wasm_call_ctors']);

    removeRunDependency('wasm-instantiate');
    return wasmExports;
  }
  // wait for the pthread pool (if any)
  addRunDependency('wasm-instantiate');

  // Prefer streaming instantiation if available.
  // Async compilation can be confusing when an error on the page overwrites Module
  // (for example, if the order of elements is wrong, and the one defining Module is
  // later), so we save Module and check it later.
  var trueModule = Module;
  function receiveInstantiationResult(result) {
    // 'result' is a ResultObject object which has both the module and instance.
    // receiveInstance() will swap in the exports (to Module.asm) so they can be called
    assert(Module === trueModule, 'the Module object should not be replaced during async compilation - perhaps the order of HTML elements is wrong?');
    trueModule = null;
    // TODO: Due to Closure regression https://github.com/google/closure-compiler/issues/3193, the above line no longer optimizes out down to the following line.
    // When the regression is fixed, can restore the above PTHREADS-enabled path.
    receiveInstance(result['instance']);
  }

  // User shell pages can write their own Module.instantiateWasm = function(imports, successCallback) callback
  // to manually instantiate the Wasm module themselves. This allows pages to
  // run the instantiation parallel to any other async startup actions they are
  // performing.
  // Also pthreads and wasm workers initialize the wasm instance through this
  // path.
  if (Module['instantiateWasm']) {
    try {
      return Module['instantiateWasm'](info, receiveInstance);
    } catch(e) {
      err(`Module.instantiateWasm callback failed with error: ${e}`);
        // If instantiation fails, reject the module ready promise.
        readyPromiseReject(e);
    }
  }

  wasmBinaryFile ??= findWasmBinary();

  // If instantiation fails, reject the module ready promise.
  instantiateAsync(wasmBinary, wasmBinaryFile, info, receiveInstantiationResult).catch(readyPromiseReject);
  return {}; // no exports yet; we'll fill them in later
}

// Globals used by JS i64 conversions (see makeSetValue)
var tempDouble;
var tempI64;

// include: runtime_debug.js
// Endianness check
(() => {
  var h16 = new Int16Array(1);
  var h8 = new Int8Array(h16.buffer);
  h16[0] = 0x6373;
  if (h8[0] !== 0x73 || h8[1] !== 0x63) throw 'Runtime error: expected the system to be little-endian! (Run with -sSUPPORT_BIG_ENDIAN to bypass)';
})();

if (Module['ENVIRONMENT']) {
  throw new Error('Module.ENVIRONMENT has been deprecated. To force the environment, use the ENVIRONMENT compile-time option (for example, -sENVIRONMENT=web or -sENVIRONMENT=node)');
}

function legacyModuleProp(prop, newName, incoming=true) {
  if (!Object.getOwnPropertyDescriptor(Module, prop)) {
    Object.defineProperty(Module, prop, {
      configurable: true,
      get() {
        let extra = incoming ? ' (the initial value can be provided on Module, but after startup the value is only looked for on a local variable of that name)' : '';
        abort(`\`Module.${prop}\` has been replaced by \`${newName}\`` + extra);

      }
    });
  }
}

function ignoredModuleProp(prop) {
  if (Object.getOwnPropertyDescriptor(Module, prop)) {
    abort(`\`Module.${prop}\` was supplied but \`${prop}\` not included in INCOMING_MODULE_JS_API`);
  }
}

// forcing the filesystem exports a few things by default
function isExportedByForceFilesystem(name) {
  return name === 'FS_createPath' ||
         name === 'FS_createDataFile' ||
         name === 'FS_createPreloadedFile' ||
         name === 'FS_unlink' ||
         name === 'addRunDependency' ||
         // The old FS has some functionality that WasmFS lacks.
         name === 'FS_createLazyFile' ||
         name === 'FS_createDevice' ||
         name === 'removeRunDependency';
}

/**
 * Intercept access to a global symbol.  This enables us to give informative
 * warnings/errors when folks attempt to use symbols they did not include in
 * their build, or no symbols that no longer exist.
 */
function hookGlobalSymbolAccess(sym, func) {
  // In MODULARIZE mode the generated code runs inside a function scope and not
  // the global scope, and JavaScript does not provide access to function scopes
  // so we cannot dynamically modify the scrope using `defineProperty` in this
  // case.
  //
  // In this mode we simply ignore requests for `hookGlobalSymbolAccess`. Since
  // this is a debug-only feature, skipping it is not major issue.
}

function missingGlobal(sym, msg) {
  hookGlobalSymbolAccess(sym, () => {
    warnOnce(`\`${sym}\` is not longer defined by emscripten. ${msg}`);
  });
}

missingGlobal('buffer', 'Please use HEAP8.buffer or wasmMemory.buffer');
missingGlobal('asm', 'Please use wasmExports instead');

function missingLibrarySymbol(sym) {
  hookGlobalSymbolAccess(sym, () => {
    // Can't `abort()` here because it would break code that does runtime
    // checks.  e.g. `if (typeof SDL === 'undefined')`.
    var msg = `\`${sym}\` is a library symbol and not included by default; add it to your library.js __deps or to DEFAULT_LIBRARY_FUNCS_TO_INCLUDE on the command line`;
    // DEFAULT_LIBRARY_FUNCS_TO_INCLUDE requires the name as it appears in
    // library.js, which means $name for a JS name with no prefix, or name
    // for a JS name like _name.
    var librarySymbol = sym;
    if (!librarySymbol.startsWith('_')) {
      librarySymbol = '$' + sym;
    }
    msg += ` (e.g. -sDEFAULT_LIBRARY_FUNCS_TO_INCLUDE='${librarySymbol}')`;
    if (isExportedByForceFilesystem(sym)) {
      msg += '. Alternatively, forcing filesystem support (-sFORCE_FILESYSTEM) can export this for you';
    }
    warnOnce(msg);
  });

  // Any symbol that is not included from the JS library is also (by definition)
  // not exported on the Module object.
  unexportedRuntimeSymbol(sym);
}

function unexportedRuntimeSymbol(sym) {
  if (!Object.getOwnPropertyDescriptor(Module, sym)) {
    Object.defineProperty(Module, sym, {
      configurable: true,
      get() {
        var msg = `'${sym}' was not exported. add it to EXPORTED_RUNTIME_METHODS (see the Emscripten FAQ)`;
        if (isExportedByForceFilesystem(sym)) {
          msg += '. Alternatively, forcing filesystem support (-sFORCE_FILESYSTEM) can export this for you';
        }
        abort(msg);
      }
    });
  }
}

// Used by XXXXX_DEBUG settings to output debug messages.
function dbg(...args) {
  // TODO(sbc): Make this configurable somehow.  Its not always convenient for
  // logging to show up as warnings.
  console.warn(...args);
}
// end include: runtime_debug.js
// === Body ===
// end include: preamble.js


  /** @constructor */
  function ExitStatus(status) {
      this.name = 'ExitStatus';
      this.message = `Program terminated with exit(${status})`;
      this.status = status;
    }

  var callRuntimeCallbacks = (callbacks) => {
      // Pass the module as the first argument.
      callbacks.forEach((f) => f(Module));
    };

  
    /**
     * @param {number} ptr
     * @param {string} type
     */
  function getValue(ptr, type = 'i8') {
    if (type.endsWith('*')) type = '*';
    switch (type) {
      case 'i1': return HEAP8[ptr];
      case 'i8': return HEAP8[ptr];
      case 'i16': return HEAP16[((ptr)>>1)];
      case 'i32': return HEAP32[((ptr)>>2)];
      case 'i64': abort('to do getValue(i64) use WASM_BIGINT');
      case 'float': return HEAPF32[((ptr)>>2)];
      case 'double': return HEAPF64[((ptr)>>3)];
      case '*': return HEAPU32[((ptr)>>2)];
      default: abort(`invalid type for getValue: ${type}`);
    }
  }

  var noExitRuntime = Module['noExitRuntime'] || true;

  var ptrToString = (ptr) => {
      assert(typeof ptr === 'number');
      // With CAN_ADDRESS_2GB or MEMORY64, pointers are already unsigned.
      ptr >>>= 0;
      return '0x' + ptr.toString(16).padStart(8, '0');
    };

  
    /**
     * @param {number} ptr
     * @param {number} value
     * @param {string} type
     */
  function setValue(ptr, value, type = 'i8') {
    if (type.endsWith('*')) type = '*';
    switch (type) {
      case 'i1': HEAP8[ptr] = value; break;
      case 'i8': HEAP8[ptr] = value; break;
      case 'i16': HEAP16[((ptr)>>1)] = value; break;
      case 'i32': HEAP32[((ptr)>>2)] = value; break;
      case 'i64': abort('to do setValue(i64) use WASM_BIGINT');
      case 'float': HEAPF32[((ptr)>>2)] = value; break;
      case 'double': HEAPF64[((ptr)>>3)] = value; break;
      case '*': HEAPU32[((ptr)>>2)] = value; break;
      default: abort(`invalid type for setValue: ${type}`);
    }
  }

  var stackRestore = (val) => __emscripten_stack_restore(val);

  var stackSave = () => _emscripten_stack_get_current();

  var warnOnce = (text) => {
      warnOnce.shown ||= {};
      if (!warnOnce.shown[text]) {
        warnOnce.shown[text] = 1;
        if (ENVIRONMENT_IS_NODE) text = 'warning: ' + text;
        err(text);
      }
    };

  /** @suppress {duplicate } */
  function syscallGetVarargI() {
      assert(SYSCALLS.varargs != undefined);
      // the `+` prepended here is necessary to convince the JSCompiler that varargs is indeed a number.
      var ret = HEAP32[((+SYSCALLS.varargs)>>2)];
      SYSCALLS.varargs += 4;
      return ret;
    }
  var syscallGetVarargP = syscallGetVarargI;
  
  
  var PATH = {
  isAbs:(path) => path.charAt(0) === '/',
  splitPath:(filename) => {
        var splitPathRe = /^(\/?|)([\s\S]*?)((?:\.{1,2}|[^\/]+?|)(\.[^.\/]*|))(?:[\/]*)$/;
        return splitPathRe.exec(filename).slice(1);
      },
  normalizeArray:(parts, allowAboveRoot) => {
        // if the path tries to go above the root, `up` ends up > 0
        var up = 0;
        for (var i = parts.length - 1; i >= 0; i--) {
          var last = parts[i];
          if (last === '.') {
            parts.splice(i, 1);
          } else if (last === '..') {
            parts.splice(i, 1);
            up++;
          } else if (up) {
            parts.splice(i, 1);
            up--;
          }
        }
        // if the path is allowed to go above the root, restore leading ..s
        if (allowAboveRoot) {
          for (; up; up--) {
            parts.unshift('..');
          }
        }
        return parts;
      },
  normalize:(path) => {
        var isAbsolute = PATH.isAbs(path),
            trailingSlash = path.substr(-1) === '/';
        // Normalize the path
        path = PATH.normalizeArray(path.split('/').filter((p) => !!p), !isAbsolute).join('/');
        if (!path && !isAbsolute) {
          path = '.';
        }
        if (path && trailingSlash) {
          path += '/';
        }
        return (isAbsolute ? '/' : '') + path;
      },
  dirname:(path) => {
        var result = PATH.splitPath(path),
            root = result[0],
            dir = result[1];
        if (!root && !dir) {
          // No dirname whatsoever
          return '.';
        }
        if (dir) {
          // It has a dirname, strip trailing slash
          dir = dir.substr(0, dir.length - 1);
        }
        return root + dir;
      },
  basename:(path) => {
        // EMSCRIPTEN return '/'' for '/', not an empty string
        if (path === '/') return '/';
        path = PATH.normalize(path);
        path = path.replace(/\/$/, "");
        var lastSlash = path.lastIndexOf('/');
        if (lastSlash === -1) return path;
        return path.substr(lastSlash+1);
      },
  join:(...paths) => PATH.normalize(paths.join('/')),
  join2:(l, r) => PATH.normalize(l + '/' + r),
  };
  
  var initRandomFill = () => {
      if (typeof crypto == 'object' && typeof crypto['getRandomValues'] == 'function') {
        // for modern web browsers
        return (view) => crypto.getRandomValues(view);
      } else
      if (ENVIRONMENT_IS_NODE) {
        // for nodejs with or without crypto support included
        try {
          var crypto_module = require('crypto');
          var randomFillSync = crypto_module['randomFillSync'];
          if (randomFillSync) {
            // nodejs with LTS crypto support
            return (view) => crypto_module['randomFillSync'](view);
          }
          // very old nodejs with the original crypto API
          var randomBytes = crypto_module['randomBytes'];
          return (view) => (
            view.set(randomBytes(view.byteLength)),
            // Return the original view to match modern native implementations.
            view
          );
        } catch (e) {
          // nodejs doesn't have crypto support
        }
      }
      // we couldn't find a proper implementation, as Math.random() is not suitable for /dev/random, see emscripten-core/emscripten/pull/7096
      abort('no cryptographic support found for randomDevice. consider polyfilling it if you want to use something insecure like Math.random(), e.g. put this in a --pre-js: var crypto = { getRandomValues: (array) => { for (var i = 0; i < array.length; i++) array[i] = (Math.random()*256)|0 } };');
    };
  var randomFill = (view) => {
      // Lazily init on the first invocation.
      return (randomFill = initRandomFill())(view);
    };
  
  
  
  var PATH_FS = {
  resolve:(...args) => {
        var resolvedPath = '',
          resolvedAbsolute = false;
        for (var i = args.length - 1; i >= -1 && !resolvedAbsolute; i--) {
          var path = (i >= 0) ? args[i] : FS.cwd();
          // Skip empty and invalid entries
          if (typeof path != 'string') {
            throw new TypeError('Arguments to path.resolve must be strings');
          } else if (!path) {
            return ''; // an invalid portion invalidates the whole thing
          }
          resolvedPath = path + '/' + resolvedPath;
          resolvedAbsolute = PATH.isAbs(path);
        }
        // At this point the path should be resolved to a full absolute path, but
        // handle relative paths to be safe (might happen when process.cwd() fails)
        resolvedPath = PATH.normalizeArray(resolvedPath.split('/').filter((p) => !!p), !resolvedAbsolute).join('/');
        return ((resolvedAbsolute ? '/' : '') + resolvedPath) || '.';
      },
  relative:(from, to) => {
        from = PATH_FS.resolve(from).substr(1);
        to = PATH_FS.resolve(to).substr(1);
        function trim(arr) {
          var start = 0;
          for (; start < arr.length; start++) {
            if (arr[start] !== '') break;
          }
          var end = arr.length - 1;
          for (; end >= 0; end--) {
            if (arr[end] !== '') break;
          }
          if (start > end) return [];
          return arr.slice(start, end - start + 1);
        }
        var fromParts = trim(from.split('/'));
        var toParts = trim(to.split('/'));
        var length = Math.min(fromParts.length, toParts.length);
        var samePartsLength = length;
        for (var i = 0; i < length; i++) {
          if (fromParts[i] !== toParts[i]) {
            samePartsLength = i;
            break;
          }
        }
        var outputParts = [];
        for (var i = samePartsLength; i < fromParts.length; i++) {
          outputParts.push('..');
        }
        outputParts = outputParts.concat(toParts.slice(samePartsLength));
        return outputParts.join('/');
      },
  };
  
  
  var UTF8Decoder = typeof TextDecoder != 'undefined' ? new TextDecoder() : undefined;
  
    /**
     * Given a pointer 'idx' to a null-terminated UTF8-encoded string in the given
     * array that contains uint8 values, returns a copy of that string as a
     * Javascript String object.
     * heapOrArray is either a regular array, or a JavaScript typed array view.
     * @param {number=} idx
     * @param {number=} maxBytesToRead
     * @return {string}
     */
  var UTF8ArrayToString = (heapOrArray, idx = 0, maxBytesToRead = NaN) => {
      var endIdx = idx + maxBytesToRead;
      var endPtr = idx;
      // TextDecoder needs to know the byte length in advance, it doesn't stop on
      // null terminator by itself.  Also, use the length info to avoid running tiny
      // strings through TextDecoder, since .subarray() allocates garbage.
      // (As a tiny code save trick, compare endPtr against endIdx using a negation,
      // so that undefined/NaN means Infinity)
      while (heapOrArray[endPtr] && !(endPtr >= endIdx)) ++endPtr;
  
      if (endPtr - idx > 16 && heapOrArray.buffer && UTF8Decoder) {
        return UTF8Decoder.decode(heapOrArray.subarray(idx, endPtr));
      }
      var str = '';
      // If building with TextDecoder, we have already computed the string length
      // above, so test loop end condition against that
      while (idx < endPtr) {
        // For UTF8 byte structure, see:
        // http://en.wikipedia.org/wiki/UTF-8#Description
        // https://www.ietf.org/rfc/rfc2279.txt
        // https://tools.ietf.org/html/rfc3629
        var u0 = heapOrArray[idx++];
        if (!(u0 & 0x80)) { str += String.fromCharCode(u0); continue; }
        var u1 = heapOrArray[idx++] & 63;
        if ((u0 & 0xE0) == 0xC0) { str += String.fromCharCode(((u0 & 31) << 6) | u1); continue; }
        var u2 = heapOrArray[idx++] & 63;
        if ((u0 & 0xF0) == 0xE0) {
          u0 = ((u0 & 15) << 12) | (u1 << 6) | u2;
        } else {
          if ((u0 & 0xF8) != 0xF0) warnOnce('Invalid UTF-8 leading byte ' + ptrToString(u0) + ' encountered when deserializing a UTF-8 string in wasm memory to a JS string!');
          u0 = ((u0 & 7) << 18) | (u1 << 12) | (u2 << 6) | (heapOrArray[idx++] & 63);
        }
  
        if (u0 < 0x10000) {
          str += String.fromCharCode(u0);
        } else {
          var ch = u0 - 0x10000;
          str += String.fromCharCode(0xD800 | (ch >> 10), 0xDC00 | (ch & 0x3FF));
        }
      }
      return str;
    };
  
  var FS_stdin_getChar_buffer = [];
  
  var lengthBytesUTF8 = (str) => {
      var len = 0;
      for (var i = 0; i < str.length; ++i) {
        // Gotcha: charCodeAt returns a 16-bit word that is a UTF-16 encoded code
        // unit, not a Unicode code point of the character! So decode
        // UTF16->UTF32->UTF8.
        // See http://unicode.org/faq/utf_bom.html#utf16-3
        var c = str.charCodeAt(i); // possibly a lead surrogate
        if (c <= 0x7F) {
          len++;
        } else if (c <= 0x7FF) {
          len += 2;
        } else if (c >= 0xD800 && c <= 0xDFFF) {
          len += 4; ++i;
        } else {
          len += 3;
        }
      }
      return len;
    };
  
  var stringToUTF8Array = (str, heap, outIdx, maxBytesToWrite) => {
      assert(typeof str === 'string', `stringToUTF8Array expects a string (got ${typeof str})`);
      // Parameter maxBytesToWrite is not optional. Negative values, 0, null,
      // undefined and false each don't write out any bytes.
      if (!(maxBytesToWrite > 0))
        return 0;
  
      var startIdx = outIdx;
      var endIdx = outIdx + maxBytesToWrite - 1; // -1 for string null terminator.
      for (var i = 0; i < str.length; ++i) {
        // Gotcha: charCodeAt returns a 16-bit word that is a UTF-16 encoded code
        // unit, not a Unicode code point of the character! So decode
        // UTF16->UTF32->UTF8.
        // See http://unicode.org/faq/utf_bom.html#utf16-3
        // For UTF8 byte structure, see http://en.wikipedia.org/wiki/UTF-8#Description
        // and https://www.ietf.org/rfc/rfc2279.txt
        // and https://tools.ietf.org/html/rfc3629
        var u = str.charCodeAt(i); // possibly a lead surrogate
        if (u >= 0xD800 && u <= 0xDFFF) {
          var u1 = str.charCodeAt(++i);
          u = 0x10000 + ((u & 0x3FF) << 10) | (u1 & 0x3FF);
        }
        if (u <= 0x7F) {
          if (outIdx >= endIdx) break;
          heap[outIdx++] = u;
        } else if (u <= 0x7FF) {
          if (outIdx + 1 >= endIdx) break;
          heap[outIdx++] = 0xC0 | (u >> 6);
          heap[outIdx++] = 0x80 | (u & 63);
        } else if (u <= 0xFFFF) {
          if (outIdx + 2 >= endIdx) break;
          heap[outIdx++] = 0xE0 | (u >> 12);
          heap[outIdx++] = 0x80 | ((u >> 6) & 63);
          heap[outIdx++] = 0x80 | (u & 63);
        } else {
          if (outIdx + 3 >= endIdx) break;
          if (u > 0x10FFFF) warnOnce('Invalid Unicode code point ' + ptrToString(u) + ' encountered when serializing a JS string to a UTF-8 string in wasm memory! (Valid unicode code points should be in range 0-0x10FFFF).');
          heap[outIdx++] = 0xF0 | (u >> 18);
          heap[outIdx++] = 0x80 | ((u >> 12) & 63);
          heap[outIdx++] = 0x80 | ((u >> 6) & 63);
          heap[outIdx++] = 0x80 | (u & 63);
        }
      }
      // Null-terminate the pointer to the buffer.
      heap[outIdx] = 0;
      return outIdx - startIdx;
    };
  /** @type {function(string, boolean=, number=)} */
  function intArrayFromString(stringy, dontAddNull, length) {
    var len = length > 0 ? length : lengthBytesUTF8(stringy)+1;
    var u8array = new Array(len);
    var numBytesWritten = stringToUTF8Array(stringy, u8array, 0, u8array.length);
    if (dontAddNull) u8array.length = numBytesWritten;
    return u8array;
  }
  var FS_stdin_getChar = () => {
      if (!FS_stdin_getChar_buffer.length) {
        var result = null;
        if (ENVIRONMENT_IS_NODE) {
          // we will read data by chunks of BUFSIZE
          var BUFSIZE = 256;
          var buf = Buffer.alloc(BUFSIZE);
          var bytesRead = 0;
  
          // For some reason we must suppress a closure warning here, even though
          // fd definitely exists on process.stdin, and is even the proper way to
          // get the fd of stdin,
          // https://github.com/nodejs/help/issues/2136#issuecomment-523649904
          // This started to happen after moving this logic out of library_tty.js,
          // so it is related to the surrounding code in some unclear manner.
          /** @suppress {missingProperties} */
          var fd = process.stdin.fd;
  
          try {
            bytesRead = fs.readSync(fd, buf, 0, BUFSIZE);
          } catch(e) {
            // Cross-platform differences: on Windows, reading EOF throws an
            // exception, but on other OSes, reading EOF returns 0. Uniformize
            // behavior by treating the EOF exception to return 0.
            if (e.toString().includes('EOF')) bytesRead = 0;
            else throw e;
          }
  
          if (bytesRead > 0) {
            result = buf.slice(0, bytesRead).toString('utf-8');
          }
        } else
        if (typeof window != 'undefined' &&
          typeof window.prompt == 'function') {
          // Browser.
          result = window.prompt('Input: ');  // returns null on cancel
          if (result !== null) {
            result += '\n';
          }
        } else
        {}
        if (!result) {
          return null;
        }
        FS_stdin_getChar_buffer = intArrayFromString(result, true);
      }
      return FS_stdin_getChar_buffer.shift();
    };
  var TTY = {
  ttys:[],
  init() {
        // https://github.com/emscripten-core/emscripten/pull/1555
        // if (ENVIRONMENT_IS_NODE) {
        //   // currently, FS.init does not distinguish if process.stdin is a file or TTY
        //   // device, it always assumes it's a TTY device. because of this, we're forcing
        //   // process.stdin to UTF8 encoding to at least make stdin reading compatible
        //   // with text files until FS.init can be refactored.
        //   process.stdin.setEncoding('utf8');
        // }
      },
  shutdown() {
        // https://github.com/emscripten-core/emscripten/pull/1555
        // if (ENVIRONMENT_IS_NODE) {
        //   // inolen: any idea as to why node -e 'process.stdin.read()' wouldn't exit immediately (with process.stdin being a tty)?
        //   // isaacs: because now it's reading from the stream, you've expressed interest in it, so that read() kicks off a _read() which creates a ReadReq operation
        //   // inolen: I thought read() in that case was a synchronous operation that just grabbed some amount of buffered data if it exists?
        //   // isaacs: it is. but it also triggers a _read() call, which calls readStart() on the handle
        //   // isaacs: do process.stdin.pause() and i'd think it'd probably close the pending call
        //   process.stdin.pause();
        // }
      },
  register(dev, ops) {
        TTY.ttys[dev] = { input: [], output: [], ops: ops };
        FS.registerDevice(dev, TTY.stream_ops);
      },
  stream_ops:{
  open(stream) {
          var tty = TTY.ttys[stream.node.rdev];
          if (!tty) {
            throw new FS.ErrnoError(43);
          }
          stream.tty = tty;
          stream.seekable = false;
        },
  close(stream) {
          // flush any pending line data
          stream.tty.ops.fsync(stream.tty);
        },
  fsync(stream) {
          stream.tty.ops.fsync(stream.tty);
        },
  read(stream, buffer, offset, length, pos /* ignored */) {
          if (!stream.tty || !stream.tty.ops.get_char) {
            throw new FS.ErrnoError(60);
          }
          var bytesRead = 0;
          for (var i = 0; i < length; i++) {
            var result;
            try {
              result = stream.tty.ops.get_char(stream.tty);
            } catch (e) {
              throw new FS.ErrnoError(29);
            }
            if (result === undefined && bytesRead === 0) {
              throw new FS.ErrnoError(6);
            }
            if (result === null || result === undefined) break;
            bytesRead++;
            buffer[offset+i] = result;
          }
          if (bytesRead) {
            stream.node.timestamp = Date.now();
          }
          return bytesRead;
        },
  write(stream, buffer, offset, length, pos) {
          if (!stream.tty || !stream.tty.ops.put_char) {
            throw new FS.ErrnoError(60);
          }
          try {
            for (var i = 0; i < length; i++) {
              stream.tty.ops.put_char(stream.tty, buffer[offset+i]);
            }
          } catch (e) {
            throw new FS.ErrnoError(29);
          }
          if (length) {
            stream.node.timestamp = Date.now();
          }
          return i;
        },
  },
  default_tty_ops:{
  get_char(tty) {
          return FS_stdin_getChar();
        },
  put_char(tty, val) {
          if (val === null || val === 10) {
            out(UTF8ArrayToString(tty.output));
            tty.output = [];
          } else {
            if (val != 0) tty.output.push(val); // val == 0 would cut text output off in the middle.
          }
        },
  fsync(tty) {
          if (tty.output && tty.output.length > 0) {
            out(UTF8ArrayToString(tty.output));
            tty.output = [];
          }
        },
  ioctl_tcgets(tty) {
          // typical setting
          return {
            c_iflag: 25856,
            c_oflag: 5,
            c_cflag: 191,
            c_lflag: 35387,
            c_cc: [
              0x03, 0x1c, 0x7f, 0x15, 0x04, 0x00, 0x01, 0x00, 0x11, 0x13, 0x1a, 0x00,
              0x12, 0x0f, 0x17, 0x16, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
              0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
            ]
          };
        },
  ioctl_tcsets(tty, optional_actions, data) {
          // currently just ignore
          return 0;
        },
  ioctl_tiocgwinsz(tty) {
          return [24, 80];
        },
  },
  default_tty1_ops:{
  put_char(tty, val) {
          if (val === null || val === 10) {
            err(UTF8ArrayToString(tty.output));
            tty.output = [];
          } else {
            if (val != 0) tty.output.push(val);
          }
        },
  fsync(tty) {
          if (tty.output && tty.output.length > 0) {
            err(UTF8ArrayToString(tty.output));
            tty.output = [];
          }
        },
  },
  };
  
  
  var zeroMemory = (address, size) => {
      HEAPU8.fill(0, address, address + size);
    };
  
  var alignMemory = (size, alignment) => {
      assert(alignment, "alignment argument is required");
      return Math.ceil(size / alignment) * alignment;
    };
  var mmapAlloc = (size) => {
      abort('internal error: mmapAlloc called but `emscripten_builtin_memalign` native symbol not exported');
    };
  var MEMFS = {
  ops_table:null,
  mount(mount) {
        return MEMFS.createNode(null, '/', 16384 | 511 /* 0777 */, 0);
      },
  createNode(parent, name, mode, dev) {
        if (FS.isBlkdev(mode) || FS.isFIFO(mode)) {
          // no supported
          throw new FS.ErrnoError(63);
        }
        MEMFS.ops_table ||= {
          dir: {
            node: {
              getattr: MEMFS.node_ops.getattr,
              setattr: MEMFS.node_ops.setattr,
              lookup: MEMFS.node_ops.lookup,
              mknod: MEMFS.node_ops.mknod,
              rename: MEMFS.node_ops.rename,
              unlink: MEMFS.node_ops.unlink,
              rmdir: MEMFS.node_ops.rmdir,
              readdir: MEMFS.node_ops.readdir,
              symlink: MEMFS.node_ops.symlink
            },
            stream: {
              llseek: MEMFS.stream_ops.llseek
            }
          },
          file: {
            node: {
              getattr: MEMFS.node_ops.getattr,
              setattr: MEMFS.node_ops.setattr
            },
            stream: {
              llseek: MEMFS.stream_ops.llseek,
              read: MEMFS.stream_ops.read,
              write: MEMFS.stream_ops.write,
              allocate: MEMFS.stream_ops.allocate,
              mmap: MEMFS.stream_ops.mmap,
              msync: MEMFS.stream_ops.msync
            }
          },
          link: {
            node: {
              getattr: MEMFS.node_ops.getattr,
              setattr: MEMFS.node_ops.setattr,
              readlink: MEMFS.node_ops.readlink
            },
            stream: {}
          },
          chrdev: {
            node: {
              getattr: MEMFS.node_ops.getattr,
              setattr: MEMFS.node_ops.setattr
            },
            stream: FS.chrdev_stream_ops
          }
        };
        var node = FS.createNode(parent, name, mode, dev);
        if (FS.isDir(node.mode)) {
          node.node_ops = MEMFS.ops_table.dir.node;
          node.stream_ops = MEMFS.ops_table.dir.stream;
          node.contents = {};
        } else if (FS.isFile(node.mode)) {
          node.node_ops = MEMFS.ops_table.file.node;
          node.stream_ops = MEMFS.ops_table.file.stream;
          node.usedBytes = 0; // The actual number of bytes used in the typed array, as opposed to contents.length which gives the whole capacity.
          // When the byte data of the file is populated, this will point to either a typed array, or a normal JS array. Typed arrays are preferred
          // for performance, and used by default. However, typed arrays are not resizable like normal JS arrays are, so there is a small disk size
          // penalty involved for appending file writes that continuously grow a file similar to std::vector capacity vs used -scheme.
          node.contents = null; 
        } else if (FS.isLink(node.mode)) {
          node.node_ops = MEMFS.ops_table.link.node;
          node.stream_ops = MEMFS.ops_table.link.stream;
        } else if (FS.isChrdev(node.mode)) {
          node.node_ops = MEMFS.ops_table.chrdev.node;
          node.stream_ops = MEMFS.ops_table.chrdev.stream;
        }
        node.timestamp = Date.now();
        // add the new node to the parent
        if (parent) {
          parent.contents[name] = node;
          parent.timestamp = node.timestamp;
        }
        return node;
      },
  getFileDataAsTypedArray(node) {
        if (!node.contents) return new Uint8Array(0);
        if (node.contents.subarray) return node.contents.subarray(0, node.usedBytes); // Make sure to not return excess unused bytes.
        return new Uint8Array(node.contents);
      },
  expandFileStorage(node, newCapacity) {
        var prevCapacity = node.contents ? node.contents.length : 0;
        if (prevCapacity >= newCapacity) return; // No need to expand, the storage was already large enough.
        // Don't expand strictly to the given requested limit if it's only a very small increase, but instead geometrically grow capacity.
        // For small filesizes (<1MB), perform size*2 geometric increase, but for large sizes, do a much more conservative size*1.125 increase to
        // avoid overshooting the allocation cap by a very large margin.
        var CAPACITY_DOUBLING_MAX = 1024 * 1024;
        newCapacity = Math.max(newCapacity, (prevCapacity * (prevCapacity < CAPACITY_DOUBLING_MAX ? 2.0 : 1.125)) >>> 0);
        if (prevCapacity != 0) newCapacity = Math.max(newCapacity, 256); // At minimum allocate 256b for each file when expanding.
        var oldContents = node.contents;
        node.contents = new Uint8Array(newCapacity); // Allocate new storage.
        if (node.usedBytes > 0) node.contents.set(oldContents.subarray(0, node.usedBytes), 0); // Copy old data over to the new storage.
      },
  resizeFileStorage(node, newSize) {
        if (node.usedBytes == newSize) return;
        if (newSize == 0) {
          node.contents = null; // Fully decommit when requesting a resize to zero.
          node.usedBytes = 0;
        } else {
          var oldContents = node.contents;
          node.contents = new Uint8Array(newSize); // Allocate new storage.
          if (oldContents) {
            node.contents.set(oldContents.subarray(0, Math.min(newSize, node.usedBytes))); // Copy old data over to the new storage.
          }
          node.usedBytes = newSize;
        }
      },
  node_ops:{
  getattr(node) {
          var attr = {};
          // device numbers reuse inode numbers.
          attr.dev = FS.isChrdev(node.mode) ? node.id : 1;
          attr.ino = node.id;
          attr.mode = node.mode;
          attr.nlink = 1;
          attr.uid = 0;
          attr.gid = 0;
          attr.rdev = node.rdev;
          if (FS.isDir(node.mode)) {
            attr.size = 4096;
          } else if (FS.isFile(node.mode)) {
            attr.size = node.usedBytes;
          } else if (FS.isLink(node.mode)) {
            attr.size = node.link.length;
          } else {
            attr.size = 0;
          }
          attr.atime = new Date(node.timestamp);
          attr.mtime = new Date(node.timestamp);
          attr.ctime = new Date(node.timestamp);
          // NOTE: In our implementation, st_blocks = Math.ceil(st_size/st_blksize),
          //       but this is not required by the standard.
          attr.blksize = 4096;
          attr.blocks = Math.ceil(attr.size / attr.blksize);
          return attr;
        },
  setattr(node, attr) {
          if (attr.mode !== undefined) {
            node.mode = attr.mode;
          }
          if (attr.timestamp !== undefined) {
            node.timestamp = attr.timestamp;
          }
          if (attr.size !== undefined) {
            MEMFS.resizeFileStorage(node, attr.size);
          }
        },
  lookup(parent, name) {
          throw FS.genericErrors[44];
        },
  mknod(parent, name, mode, dev) {
          return MEMFS.createNode(parent, name, mode, dev);
        },
  rename(old_node, new_dir, new_name) {
          // if we're overwriting a directory at new_name, make sure it's empty.
          if (FS.isDir(old_node.mode)) {
            var new_node;
            try {
              new_node = FS.lookupNode(new_dir, new_name);
            } catch (e) {
            }
            if (new_node) {
              for (var i in new_node.contents) {
                throw new FS.ErrnoError(55);
              }
            }
          }
          // do the internal rewiring
          delete old_node.parent.contents[old_node.name];
          old_node.parent.timestamp = Date.now()
          old_node.name = new_name;
          new_dir.contents[new_name] = old_node;
          new_dir.timestamp = old_node.parent.timestamp;
        },
  unlink(parent, name) {
          delete parent.contents[name];
          parent.timestamp = Date.now();
        },
  rmdir(parent, name) {
          var node = FS.lookupNode(parent, name);
          for (var i in node.contents) {
            throw new FS.ErrnoError(55);
          }
          delete parent.contents[name];
          parent.timestamp = Date.now();
        },
  readdir(node) {
          var entries = ['.', '..'];
          for (var key of Object.keys(node.contents)) {
            entries.push(key);
          }
          return entries;
        },
  symlink(parent, newname, oldpath) {
          var node = MEMFS.createNode(parent, newname, 511 /* 0777 */ | 40960, 0);
          node.link = oldpath;
          return node;
        },
  readlink(node) {
          if (!FS.isLink(node.mode)) {
            throw new FS.ErrnoError(28);
          }
          return node.link;
        },
  },
  stream_ops:{
  read(stream, buffer, offset, length, position) {
          var contents = stream.node.contents;
          if (position >= stream.node.usedBytes) return 0;
          var size = Math.min(stream.node.usedBytes - position, length);
          assert(size >= 0);
          if (size > 8 && contents.subarray) { // non-trivial, and typed array
            buffer.set(contents.subarray(position, position + size), offset);
          } else {
            for (var i = 0; i < size; i++) buffer[offset + i] = contents[position + i];
          }
          return size;
        },
  write(stream, buffer, offset, length, position, canOwn) {
          // The data buffer should be a typed array view
          assert(!(buffer instanceof ArrayBuffer));
          // If the buffer is located in main memory (HEAP), and if
          // memory can grow, we can't hold on to references of the
          // memory buffer, as they may get invalidated. That means we
          // need to do copy its contents.
          if (buffer.buffer === HEAP8.buffer) {
            canOwn = false;
          }
  
          if (!length) return 0;
          var node = stream.node;
          node.timestamp = Date.now();
  
          if (buffer.subarray && (!node.contents || node.contents.subarray)) { // This write is from a typed array to a typed array?
            if (canOwn) {
              assert(position === 0, 'canOwn must imply no weird position inside the file');
              node.contents = buffer.subarray(offset, offset + length);
              node.usedBytes = length;
              return length;
            } else if (node.usedBytes === 0 && position === 0) { // If this is a simple first write to an empty file, do a fast set since we don't need to care about old data.
              node.contents = buffer.slice(offset, offset + length);
              node.usedBytes = length;
              return length;
            } else if (position + length <= node.usedBytes) { // Writing to an already allocated and used subrange of the file?
              node.contents.set(buffer.subarray(offset, offset + length), position);
              return length;
            }
          }
  
          // Appending to an existing file and we need to reallocate, or source data did not come as a typed array.
          MEMFS.expandFileStorage(node, position+length);
          if (node.contents.subarray && buffer.subarray) {
            // Use typed array write which is available.
            node.contents.set(buffer.subarray(offset, offset + length), position);
          } else {
            for (var i = 0; i < length; i++) {
             node.contents[position + i] = buffer[offset + i]; // Or fall back to manual write if not.
            }
          }
          node.usedBytes = Math.max(node.usedBytes, position + length);
          return length;
        },
  llseek(stream, offset, whence) {
          var position = offset;
          if (whence === 1) {
            position += stream.position;
          } else if (whence === 2) {
            if (FS.isFile(stream.node.mode)) {
              position += stream.node.usedBytes;
            }
          }
          if (position < 0) {
            throw new FS.ErrnoError(28);
          }
          return position;
        },
  allocate(stream, offset, length) {
          MEMFS.expandFileStorage(stream.node, offset + length);
          stream.node.usedBytes = Math.max(stream.node.usedBytes, offset + length);
        },
  mmap(stream, length, position, prot, flags) {
          if (!FS.isFile(stream.node.mode)) {
            throw new FS.ErrnoError(43);
          }
          var ptr;
          var allocated;
          var contents = stream.node.contents;
          // Only make a new copy when MAP_PRIVATE is specified.
          if (!(flags & 2) && contents && contents.buffer === HEAP8.buffer) {
            // We can't emulate MAP_SHARED when the file is not backed by the
            // buffer we're mapping to (e.g. the HEAP buffer).
            allocated = false;
            ptr = contents.byteOffset;
          } else {
            allocated = true;
            ptr = mmapAlloc(length);
            if (!ptr) {
              throw new FS.ErrnoError(48);
            }
            if (contents) {
              // Try to avoid unnecessary slices.
              if (position > 0 || position + length < contents.length) {
                if (contents.subarray) {
                  contents = contents.subarray(position, position + length);
                } else {
                  contents = Array.prototype.slice.call(contents, position, position + length);
                }
              }
              HEAP8.set(contents, ptr);
            }
          }
          return { ptr, allocated };
        },
  msync(stream, buffer, offset, length, mmapFlags) {
          MEMFS.stream_ops.write(stream, buffer, 0, length, offset, false);
          // should we check if bytesWritten and length are the same?
          return 0;
        },
  },
  };
  
  /** @param {boolean=} noRunDep */
  var asyncLoad = (url, onload, onerror, noRunDep) => {
      var dep = !noRunDep ? getUniqueRunDependency(`al ${url}`) : '';
      readAsync(url).then(
        (arrayBuffer) => {
          assert(arrayBuffer, `Loading data file "${url}" failed (no arrayBuffer).`);
          onload(new Uint8Array(arrayBuffer));
          if (dep) removeRunDependency(dep);
        },
        (err) => {
          if (onerror) {
            onerror();
          } else {
            throw `Loading data file "${url}" failed.`;
          }
        }
      );
      if (dep) addRunDependency(dep);
    };
  
  
  var FS_createDataFile = (parent, name, fileData, canRead, canWrite, canOwn) => {
      FS.createDataFile(parent, name, fileData, canRead, canWrite, canOwn);
    };
  
  var preloadPlugins = Module['preloadPlugins'] || [];
  var FS_handledByPreloadPlugin = (byteArray, fullname, finish, onerror) => {
      // Ensure plugins are ready.
      if (typeof Browser != 'undefined') Browser.init();
  
      var handled = false;
      preloadPlugins.forEach((plugin) => {
        if (handled) return;
        if (plugin['canHandle'](fullname)) {
          plugin['handle'](byteArray, fullname, finish, onerror);
          handled = true;
        }
      });
      return handled;
    };
  var FS_createPreloadedFile = (parent, name, url, canRead, canWrite, onload, onerror, dontCreateFile, canOwn, preFinish) => {
      // TODO we should allow people to just pass in a complete filename instead
      // of parent and name being that we just join them anyways
      var fullname = name ? PATH_FS.resolve(PATH.join2(parent, name)) : parent;
      var dep = getUniqueRunDependency(`cp ${fullname}`); // might have several active requests for the same fullname
      function processData(byteArray) {
        function finish(byteArray) {
          preFinish?.();
          if (!dontCreateFile) {
            FS_createDataFile(parent, name, byteArray, canRead, canWrite, canOwn);
          }
          onload?.();
          removeRunDependency(dep);
        }
        if (FS_handledByPreloadPlugin(byteArray, fullname, finish, () => {
          onerror?.();
          removeRunDependency(dep);
        })) {
          return;
        }
        finish(byteArray);
      }
      addRunDependency(dep);
      if (typeof url == 'string') {
        asyncLoad(url, processData, onerror);
      } else {
        processData(url);
      }
    };
  
  var FS_modeStringToFlags = (str) => {
      var flagModes = {
        'r': 0,
        'r+': 2,
        'w': 512 | 64 | 1,
        'w+': 512 | 64 | 2,
        'a': 1024 | 64 | 1,
        'a+': 1024 | 64 | 2,
      };
      var flags = flagModes[str];
      if (typeof flags == 'undefined') {
        throw new Error(`Unknown file open mode: ${str}`);
      }
      return flags;
    };
  
  var FS_getMode = (canRead, canWrite) => {
      var mode = 0;
      if (canRead) mode |= 292 | 73;
      if (canWrite) mode |= 146;
      return mode;
    };
  
  
  
  
  
  
    /**
     * Given a pointer 'ptr' to a null-terminated UTF8-encoded string in the
     * emscripten HEAP, returns a copy of that string as a Javascript String object.
     *
     * @param {number} ptr
     * @param {number=} maxBytesToRead - An optional length that specifies the
     *   maximum number of bytes to read. You can omit this parameter to scan the
     *   string until the first 0 byte. If maxBytesToRead is passed, and the string
     *   at [ptr, ptr+maxBytesToReadr[ contains a null byte in the middle, then the
     *   string will cut short at that byte index (i.e. maxBytesToRead will not
     *   produce a string of exact length [ptr, ptr+maxBytesToRead[) N.B. mixing
     *   frequent uses of UTF8ToString() with and without maxBytesToRead may throw
     *   JS JIT optimizations off, so it is worth to consider consistently using one
     * @return {string}
     */
  var UTF8ToString = (ptr, maxBytesToRead) => {
      assert(typeof ptr == 'number', `UTF8ToString expects a number (got ${typeof ptr})`);
      return ptr ? UTF8ArrayToString(HEAPU8, ptr, maxBytesToRead) : '';
    };
  
  var strError = (errno) => {
      return UTF8ToString(_strerror(errno));
    };
  
  var ERRNO_CODES = {
      'EPERM': 63,
      'ENOENT': 44,
      'ESRCH': 71,
      'EINTR': 27,
      'EIO': 29,
      'ENXIO': 60,
      'E2BIG': 1,
      'ENOEXEC': 45,
      'EBADF': 8,
      'ECHILD': 12,
      'EAGAIN': 6,
      'EWOULDBLOCK': 6,
      'ENOMEM': 48,
      'EACCES': 2,
      'EFAULT': 21,
      'ENOTBLK': 105,
      'EBUSY': 10,
      'EEXIST': 20,
      'EXDEV': 75,
      'ENODEV': 43,
      'ENOTDIR': 54,
      'EISDIR': 31,
      'EINVAL': 28,
      'ENFILE': 41,
      'EMFILE': 33,
      'ENOTTY': 59,
      'ETXTBSY': 74,
      'EFBIG': 22,
      'ENOSPC': 51,
      'ESPIPE': 70,
      'EROFS': 69,
      'EMLINK': 34,
      'EPIPE': 64,
      'EDOM': 18,
      'ERANGE': 68,
      'ENOMSG': 49,
      'EIDRM': 24,
      'ECHRNG': 106,
      'EL2NSYNC': 156,
      'EL3HLT': 107,
      'EL3RST': 108,
      'ELNRNG': 109,
      'EUNATCH': 110,
      'ENOCSI': 111,
      'EL2HLT': 112,
      'EDEADLK': 16,
      'ENOLCK': 46,
      'EBADE': 113,
      'EBADR': 114,
      'EXFULL': 115,
      'ENOANO': 104,
      'EBADRQC': 103,
      'EBADSLT': 102,
      'EDEADLOCK': 16,
      'EBFONT': 101,
      'ENOSTR': 100,
      'ENODATA': 116,
      'ETIME': 117,
      'ENOSR': 118,
      'ENONET': 119,
      'ENOPKG': 120,
      'EREMOTE': 121,
      'ENOLINK': 47,
      'EADV': 122,
      'ESRMNT': 123,
      'ECOMM': 124,
      'EPROTO': 65,
      'EMULTIHOP': 36,
      'EDOTDOT': 125,
      'EBADMSG': 9,
      'ENOTUNIQ': 126,
      'EBADFD': 127,
      'EREMCHG': 128,
      'ELIBACC': 129,
      'ELIBBAD': 130,
      'ELIBSCN': 131,
      'ELIBMAX': 132,
      'ELIBEXEC': 133,
      'ENOSYS': 52,
      'ENOTEMPTY': 55,
      'ENAMETOOLONG': 37,
      'ELOOP': 32,
      'EOPNOTSUPP': 138,
      'EPFNOSUPPORT': 139,
      'ECONNRESET': 15,
      'ENOBUFS': 42,
      'EAFNOSUPPORT': 5,
      'EPROTOTYPE': 67,
      'ENOTSOCK': 57,
      'ENOPROTOOPT': 50,
      'ESHUTDOWN': 140,
      'ECONNREFUSED': 14,
      'EADDRINUSE': 3,
      'ECONNABORTED': 13,
      'ENETUNREACH': 40,
      'ENETDOWN': 38,
      'ETIMEDOUT': 73,
      'EHOSTDOWN': 142,
      'EHOSTUNREACH': 23,
      'EINPROGRESS': 26,
      'EALREADY': 7,
      'EDESTADDRREQ': 17,
      'EMSGSIZE': 35,
      'EPROTONOSUPPORT': 66,
      'ESOCKTNOSUPPORT': 137,
      'EADDRNOTAVAIL': 4,
      'ENETRESET': 39,
      'EISCONN': 30,
      'ENOTCONN': 53,
      'ETOOMANYREFS': 141,
      'EUSERS': 136,
      'EDQUOT': 19,
      'ESTALE': 72,
      'ENOTSUP': 138,
      'ENOMEDIUM': 148,
      'EILSEQ': 25,
      'EOVERFLOW': 61,
      'ECANCELED': 11,
      'ENOTRECOVERABLE': 56,
      'EOWNERDEAD': 62,
      'ESTRPIPE': 135,
    };
  var FS = {
  root:null,
  mounts:[],
  devices:{
  },
  streams:[],
  nextInode:1,
  nameTable:null,
  currentPath:"/",
  initialized:false,
  ignorePermissions:true,
  ErrnoError:class extends Error {
        // We set the `name` property to be able to identify `FS.ErrnoError`
        // - the `name` is a standard ECMA-262 property of error objects. Kind of good to have it anyway.
        // - when using PROXYFS, an error can come from an underlying FS
        // as different FS objects have their own FS.ErrnoError each,
        // the test `err instanceof FS.ErrnoError` won't detect an error coming from another filesystem, causing bugs.
        // we'll use the reliable test `err.name == "ErrnoError"` instead
        constructor(errno) {
          super(runtimeInitialized ? strError(errno) : '');
          // TODO(sbc): Use the inline member declaration syntax once we
          // support it in acorn and closure.
          this.name = 'ErrnoError';
          this.errno = errno;
          for (var key in ERRNO_CODES) {
            if (ERRNO_CODES[key] === errno) {
              this.code = key;
              break;
            }
          }
        }
      },
  genericErrors:{
  },
  filesystems:null,
  syncFSRequests:0,
  readFiles:{
  },
  FSStream:class {
        constructor() {
          // TODO(https://github.com/emscripten-core/emscripten/issues/21414):
          // Use inline field declarations.
          this.shared = {};
        }
        get object() {
          return this.node;
        }
        set object(val) {
          this.node = val;
        }
        get isRead() {
          return (this.flags & 2097155) !== 1;
        }
        get isWrite() {
          return (this.flags & 2097155) !== 0;
        }
        get isAppend() {
          return (this.flags & 1024);
        }
        get flags() {
          return this.shared.flags;
        }
        set flags(val) {
          this.shared.flags = val;
        }
        get position() {
          return this.shared.position;
        }
        set position(val) {
          this.shared.position = val;
        }
      },
  FSNode:class {
        constructor(parent, name, mode, rdev) {
          if (!parent) {
            parent = this;  // root node sets parent to itself
          }
          this.parent = parent;
          this.mount = parent.mount;
          this.mounted = null;
          this.id = FS.nextInode++;
          this.name = name;
          this.mode = mode;
          this.node_ops = {};
          this.stream_ops = {};
          this.rdev = rdev;
          this.readMode = 292 | 73;
          this.writeMode = 146;
        }
        get read() {
          return (this.mode & this.readMode) === this.readMode;
        }
        set read(val) {
          val ? this.mode |= this.readMode : this.mode &= ~this.readMode;
        }
        get write() {
          return (this.mode & this.writeMode) === this.writeMode;
        }
        set write(val) {
          val ? this.mode |= this.writeMode : this.mode &= ~this.writeMode;
        }
        get isFolder() {
          return FS.isDir(this.mode);
        }
        get isDevice() {
          return FS.isChrdev(this.mode);
        }
      },
  lookupPath(path, opts = {}) {
        path = PATH_FS.resolve(path);
  
        if (!path) return { path: '', node: null };
  
        var defaults = {
          follow_mount: true,
          recurse_count: 0
        };
        opts = Object.assign(defaults, opts)
  
        if (opts.recurse_count > 8) {  // max recursive lookup of 8
          throw new FS.ErrnoError(32);
        }
  
        // split the absolute path
        var parts = path.split('/').filter((p) => !!p);
  
        // start at the root
        var current = FS.root;
        var current_path = '/';
  
        for (var i = 0; i < parts.length; i++) {
          var islast = (i === parts.length-1);
          if (islast && opts.parent) {
            // stop resolving
            break;
          }
  
          current = FS.lookupNode(current, parts[i]);
          current_path = PATH.join2(current_path, parts[i]);
  
          // jump to the mount's root node if this is a mountpoint
          if (FS.isMountpoint(current)) {
            if (!islast || (islast && opts.follow_mount)) {
              current = current.mounted.root;
            }
          }
  
          // by default, lookupPath will not follow a symlink if it is the final path component.
          // setting opts.follow = true will override this behavior.
          if (!islast || opts.follow) {
            var count = 0;
            while (FS.isLink(current.mode)) {
              var link = FS.readlink(current_path);
              current_path = PATH_FS.resolve(PATH.dirname(current_path), link);
  
              var lookup = FS.lookupPath(current_path, { recurse_count: opts.recurse_count + 1 });
              current = lookup.node;
  
              if (count++ > 40) {  // limit max consecutive symlinks to 40 (SYMLOOP_MAX).
                throw new FS.ErrnoError(32);
              }
            }
          }
        }
  
        return { path: current_path, node: current };
      },
  getPath(node) {
        var path;
        while (true) {
          if (FS.isRoot(node)) {
            var mount = node.mount.mountpoint;
            if (!path) return mount;
            return mount[mount.length-1] !== '/' ? `${mount}/${path}` : mount + path;
          }
          path = path ? `${node.name}/${path}` : node.name;
          node = node.parent;
        }
      },
  hashName(parentid, name) {
        var hash = 0;
  
        for (var i = 0; i < name.length; i++) {
          hash = ((hash << 5) - hash + name.charCodeAt(i)) | 0;
        }
        return ((parentid + hash) >>> 0) % FS.nameTable.length;
      },
  hashAddNode(node) {
        var hash = FS.hashName(node.parent.id, node.name);
        node.name_next = FS.nameTable[hash];
        FS.nameTable[hash] = node;
      },
  hashRemoveNode(node) {
        var hash = FS.hashName(node.parent.id, node.name);
        if (FS.nameTable[hash] === node) {
          FS.nameTable[hash] = node.name_next;
        } else {
          var current = FS.nameTable[hash];
          while (current) {
            if (current.name_next === node) {
              current.name_next = node.name_next;
              break;
            }
            current = current.name_next;
          }
        }
      },
  lookupNode(parent, name) {
        var errCode = FS.mayLookup(parent);
        if (errCode) {
          throw new FS.ErrnoError(errCode);
        }
        var hash = FS.hashName(parent.id, name);
        for (var node = FS.nameTable[hash]; node; node = node.name_next) {
          var nodeName = node.name;
          if (node.parent.id === parent.id && nodeName === name) {
            return node;
          }
        }
        // if we failed to find it in the cache, call into the VFS
        return FS.lookup(parent, name);
      },
  createNode(parent, name, mode, rdev) {
        assert(typeof parent == 'object')
        var node = new FS.FSNode(parent, name, mode, rdev);
  
        FS.hashAddNode(node);
  
        return node;
      },
  destroyNode(node) {
        FS.hashRemoveNode(node);
      },
  isRoot(node) {
        return node === node.parent;
      },
  isMountpoint(node) {
        return !!node.mounted;
      },
  isFile(mode) {
        return (mode & 61440) === 32768;
      },
  isDir(mode) {
        return (mode & 61440) === 16384;
      },
  isLink(mode) {
        return (mode & 61440) === 40960;
      },
  isChrdev(mode) {
        return (mode & 61440) === 8192;
      },
  isBlkdev(mode) {
        return (mode & 61440) === 24576;
      },
  isFIFO(mode) {
        return (mode & 61440) === 4096;
      },
  isSocket(mode) {
        return (mode & 49152) === 49152;
      },
  flagsToPermissionString(flag) {
        var perms = ['r', 'w', 'rw'][flag & 3];
        if ((flag & 512)) {
          perms += 'w';
        }
        return perms;
      },
  nodePermissions(node, perms) {
        if (FS.ignorePermissions) {
          return 0;
        }
        // return 0 if any user, group or owner bits are set.
        if (perms.includes('r') && !(node.mode & 292)) {
          return 2;
        } else if (perms.includes('w') && !(node.mode & 146)) {
          return 2;
        } else if (perms.includes('x') && !(node.mode & 73)) {
          return 2;
        }
        return 0;
      },
  mayLookup(dir) {
        if (!FS.isDir(dir.mode)) return 54;
        var errCode = FS.nodePermissions(dir, 'x');
        if (errCode) return errCode;
        if (!dir.node_ops.lookup) return 2;
        return 0;
      },
  mayCreate(dir, name) {
        try {
          var node = FS.lookupNode(dir, name);
          return 20;
        } catch (e) {
        }
        return FS.nodePermissions(dir, 'wx');
      },
  mayDelete(dir, name, isdir) {
        var node;
        try {
          node = FS.lookupNode(dir, name);
        } catch (e) {
          return e.errno;
        }
        var errCode = FS.nodePermissions(dir, 'wx');
        if (errCode) {
          return errCode;
        }
        if (isdir) {
          if (!FS.isDir(node.mode)) {
            return 54;
          }
          if (FS.isRoot(node) || FS.getPath(node) === FS.cwd()) {
            return 10;
          }
        } else {
          if (FS.isDir(node.mode)) {
            return 31;
          }
        }
        return 0;
      },
  mayOpen(node, flags) {
        if (!node) {
          return 44;
        }
        if (FS.isLink(node.mode)) {
          return 32;
        } else if (FS.isDir(node.mode)) {
          if (FS.flagsToPermissionString(flags) !== 'r' || // opening for write
              (flags & 512)) { // TODO: check for O_SEARCH? (== search for dir only)
            return 31;
          }
        }
        return FS.nodePermissions(node, FS.flagsToPermissionString(flags));
      },
  MAX_OPEN_FDS:4096,
  nextfd() {
        for (var fd = 0; fd <= FS.MAX_OPEN_FDS; fd++) {
          if (!FS.streams[fd]) {
            return fd;
          }
        }
        throw new FS.ErrnoError(33);
      },
  getStreamChecked(fd) {
        var stream = FS.getStream(fd);
        if (!stream) {
          throw new FS.ErrnoError(8);
        }
        return stream;
      },
  getStream:(fd) => FS.streams[fd],
  createStream(stream, fd = -1) {
        assert(fd >= -1);
  
        // clone it, so we can return an instance of FSStream
        stream = Object.assign(new FS.FSStream(), stream);
        if (fd == -1) {
          fd = FS.nextfd();
        }
        stream.fd = fd;
        FS.streams[fd] = stream;
        return stream;
      },
  closeStream(fd) {
        FS.streams[fd] = null;
      },
  dupStream(origStream, fd = -1) {
        var stream = FS.createStream(origStream, fd);
        stream.stream_ops?.dup?.(stream);
        return stream;
      },
  chrdev_stream_ops:{
  open(stream) {
          var device = FS.getDevice(stream.node.rdev);
          // override node's stream ops with the device's
          stream.stream_ops = device.stream_ops;
          // forward the open call
          stream.stream_ops.open?.(stream);
        },
  llseek() {
          throw new FS.ErrnoError(70);
        },
  },
  major:(dev) => ((dev) >> 8),
  minor:(dev) => ((dev) & 0xff),
  makedev:(ma, mi) => ((ma) << 8 | (mi)),
  registerDevice(dev, ops) {
        FS.devices[dev] = { stream_ops: ops };
      },
  getDevice:(dev) => FS.devices[dev],
  getMounts(mount) {
        var mounts = [];
        var check = [mount];
  
        while (check.length) {
          var m = check.pop();
  
          mounts.push(m);
  
          check.push(...m.mounts);
        }
  
        return mounts;
      },
  syncfs(populate, callback) {
        if (typeof populate == 'function') {
          callback = populate;
          populate = false;
        }
  
        FS.syncFSRequests++;
  
        if (FS.syncFSRequests > 1) {
          err(`warning: ${FS.syncFSRequests} FS.syncfs operations in flight at once, probably just doing extra work`);
        }
  
        var mounts = FS.getMounts(FS.root.mount);
        var completed = 0;
  
        function doCallback(errCode) {
          assert(FS.syncFSRequests > 0);
          FS.syncFSRequests--;
          return callback(errCode);
        }
  
        function done(errCode) {
          if (errCode) {
            if (!done.errored) {
              done.errored = true;
              return doCallback(errCode);
            }
            return;
          }
          if (++completed >= mounts.length) {
            doCallback(null);
          }
        };
  
        // sync all mounts
        mounts.forEach((mount) => {
          if (!mount.type.syncfs) {
            return done(null);
          }
          mount.type.syncfs(mount, populate, done);
        });
      },
  mount(type, opts, mountpoint) {
        if (typeof type == 'string') {
          // The filesystem was not included, and instead we have an error
          // message stored in the variable.
          throw type;
        }
        var root = mountpoint === '/';
        var pseudo = !mountpoint;
        var node;
  
        if (root && FS.root) {
          throw new FS.ErrnoError(10);
        } else if (!root && !pseudo) {
          var lookup = FS.lookupPath(mountpoint, { follow_mount: false });
  
          mountpoint = lookup.path;  // use the absolute path
          node = lookup.node;
  
          if (FS.isMountpoint(node)) {
            throw new FS.ErrnoError(10);
          }
  
          if (!FS.isDir(node.mode)) {
            throw new FS.ErrnoError(54);
          }
        }
  
        var mount = {
          type,
          opts,
          mountpoint,
          mounts: []
        };
  
        // create a root node for the fs
        var mountRoot = type.mount(mount);
        mountRoot.mount = mount;
        mount.root = mountRoot;
  
        if (root) {
          FS.root = mountRoot;
        } else if (node) {
          // set as a mountpoint
          node.mounted = mount;
  
          // add the new mount to the current mount's children
          if (node.mount) {
            node.mount.mounts.push(mount);
          }
        }
  
        return mountRoot;
      },
  unmount(mountpoint) {
        var lookup = FS.lookupPath(mountpoint, { follow_mount: false });
  
        if (!FS.isMountpoint(lookup.node)) {
          throw new FS.ErrnoError(28);
        }
  
        // destroy the nodes for this mount, and all its child mounts
        var node = lookup.node;
        var mount = node.mounted;
        var mounts = FS.getMounts(mount);
  
        Object.keys(FS.nameTable).forEach((hash) => {
          var current = FS.nameTable[hash];
  
          while (current) {
            var next = current.name_next;
  
            if (mounts.includes(current.mount)) {
              FS.destroyNode(current);
            }
  
            current = next;
          }
        });
  
        // no longer a mountpoint
        node.mounted = null;
  
        // remove this mount from the child mounts
        var idx = node.mount.mounts.indexOf(mount);
        assert(idx !== -1);
        node.mount.mounts.splice(idx, 1);
      },
  lookup(parent, name) {
        return parent.node_ops.lookup(parent, name);
      },
  mknod(path, mode, dev) {
        var lookup = FS.lookupPath(path, { parent: true });
        var parent = lookup.node;
        var name = PATH.basename(path);
        if (!name || name === '.' || name === '..') {
          throw new FS.ErrnoError(28);
        }
        var errCode = FS.mayCreate(parent, name);
        if (errCode) {
          throw new FS.ErrnoError(errCode);
        }
        if (!parent.node_ops.mknod) {
          throw new FS.ErrnoError(63);
        }
        return parent.node_ops.mknod(parent, name, mode, dev);
      },
  create(path, mode) {
        mode = mode !== undefined ? mode : 438 /* 0666 */;
        mode &= 4095;
        mode |= 32768;
        return FS.mknod(path, mode, 0);
      },
  mkdir(path, mode) {
        mode = mode !== undefined ? mode : 511 /* 0777 */;
        mode &= 511 | 512;
        mode |= 16384;
        return FS.mknod(path, mode, 0);
      },
  mkdirTree(path, mode) {
        var dirs = path.split('/');
        var d = '';
        for (var i = 0; i < dirs.length; ++i) {
          if (!dirs[i]) continue;
          d += '/' + dirs[i];
          try {
            FS.mkdir(d, mode);
          } catch(e) {
            if (e.errno != 20) throw e;
          }
        }
      },
  mkdev(path, mode, dev) {
        if (typeof dev == 'undefined') {
          dev = mode;
          mode = 438 /* 0666 */;
        }
        mode |= 8192;
        return FS.mknod(path, mode, dev);
      },
  symlink(oldpath, newpath) {
        if (!PATH_FS.resolve(oldpath)) {
          throw new FS.ErrnoError(44);
        }
        var lookup = FS.lookupPath(newpath, { parent: true });
        var parent = lookup.node;
        if (!parent) {
          throw new FS.ErrnoError(44);
        }
        var newname = PATH.basename(newpath);
        var errCode = FS.mayCreate(parent, newname);
        if (errCode) {
          throw new FS.ErrnoError(errCode);
        }
        if (!parent.node_ops.symlink) {
          throw new FS.ErrnoError(63);
        }
        return parent.node_ops.symlink(parent, newname, oldpath);
      },
  rename(old_path, new_path) {
        var old_dirname = PATH.dirname(old_path);
        var new_dirname = PATH.dirname(new_path);
        var old_name = PATH.basename(old_path);
        var new_name = PATH.basename(new_path);
        // parents must exist
        var lookup, old_dir, new_dir;
  
        // let the errors from non existent directories percolate up
        lookup = FS.lookupPath(old_path, { parent: true });
        old_dir = lookup.node;
        lookup = FS.lookupPath(new_path, { parent: true });
        new_dir = lookup.node;
  
        if (!old_dir || !new_dir) throw new FS.ErrnoError(44);
        // need to be part of the same mount
        if (old_dir.mount !== new_dir.mount) {
          throw new FS.ErrnoError(75);
        }
        // source must exist
        var old_node = FS.lookupNode(old_dir, old_name);
        // old path should not be an ancestor of the new path
        var relative = PATH_FS.relative(old_path, new_dirname);
        if (relative.charAt(0) !== '.') {
          throw new FS.ErrnoError(28);
        }
        // new path should not be an ancestor of the old path
        relative = PATH_FS.relative(new_path, old_dirname);
        if (relative.charAt(0) !== '.') {
          throw new FS.ErrnoError(55);
        }
        // see if the new path already exists
        var new_node;
        try {
          new_node = FS.lookupNode(new_dir, new_name);
        } catch (e) {
          // not fatal
        }
        // early out if nothing needs to change
        if (old_node === new_node) {
          return;
        }
        // we'll need to delete the old entry
        var isdir = FS.isDir(old_node.mode);
        var errCode = FS.mayDelete(old_dir, old_name, isdir);
        if (errCode) {
          throw new FS.ErrnoError(errCode);
        }
        // need delete permissions if we'll be overwriting.
        // need create permissions if new doesn't already exist.
        errCode = new_node ?
          FS.mayDelete(new_dir, new_name, isdir) :
          FS.mayCreate(new_dir, new_name);
        if (errCode) {
          throw new FS.ErrnoError(errCode);
        }
        if (!old_dir.node_ops.rename) {
          throw new FS.ErrnoError(63);
        }
        if (FS.isMountpoint(old_node) || (new_node && FS.isMountpoint(new_node))) {
          throw new FS.ErrnoError(10);
        }
        // if we are going to change the parent, check write permissions
        if (new_dir !== old_dir) {
          errCode = FS.nodePermissions(old_dir, 'w');
          if (errCode) {
            throw new FS.ErrnoError(errCode);
          }
        }
        // remove the node from the lookup hash
        FS.hashRemoveNode(old_node);
        // do the underlying fs rename
        try {
          old_dir.node_ops.rename(old_node, new_dir, new_name);
          // update old node (we do this here to avoid each backend 
          // needing to)
          old_node.parent = new_dir;
        } catch (e) {
          throw e;
        } finally {
          // add the node back to the hash (in case node_ops.rename
          // changed its name)
          FS.hashAddNode(old_node);
        }
      },
  rmdir(path) {
        var lookup = FS.lookupPath(path, { parent: true });
        var parent = lookup.node;
        var name = PATH.basename(path);
        var node = FS.lookupNode(parent, name);
        var errCode = FS.mayDelete(parent, name, true);
        if (errCode) {
          throw new FS.ErrnoError(errCode);
        }
        if (!parent.node_ops.rmdir) {
          throw new FS.ErrnoError(63);
        }
        if (FS.isMountpoint(node)) {
          throw new FS.ErrnoError(10);
        }
        parent.node_ops.rmdir(parent, name);
        FS.destroyNode(node);
      },
  readdir(path) {
        var lookup = FS.lookupPath(path, { follow: true });
        var node = lookup.node;
        if (!node.node_ops.readdir) {
          throw new FS.ErrnoError(54);
        }
        return node.node_ops.readdir(node);
      },
  unlink(path) {
        var lookup = FS.lookupPath(path, { parent: true });
        var parent = lookup.node;
        if (!parent) {
          throw new FS.ErrnoError(44);
        }
        var name = PATH.basename(path);
        var node = FS.lookupNode(parent, name);
        var errCode = FS.mayDelete(parent, name, false);
        if (errCode) {
          // According to POSIX, we should map EISDIR to EPERM, but
          // we instead do what Linux does (and we must, as we use
          // the musl linux libc).
          throw new FS.ErrnoError(errCode);
        }
        if (!parent.node_ops.unlink) {
          throw new FS.ErrnoError(63);
        }
        if (FS.isMountpoint(node)) {
          throw new FS.ErrnoError(10);
        }
        parent.node_ops.unlink(parent, name);
        FS.destroyNode(node);
      },
  readlink(path) {
        var lookup = FS.lookupPath(path);
        var link = lookup.node;
        if (!link) {
          throw new FS.ErrnoError(44);
        }
        if (!link.node_ops.readlink) {
          throw new FS.ErrnoError(28);
        }
        return PATH_FS.resolve(FS.getPath(link.parent), link.node_ops.readlink(link));
      },
  stat(path, dontFollow) {
        var lookup = FS.lookupPath(path, { follow: !dontFollow });
        var node = lookup.node;
        if (!node) {
          throw new FS.ErrnoError(44);
        }
        if (!node.node_ops.getattr) {
          throw new FS.ErrnoError(63);
        }
        return node.node_ops.getattr(node);
      },
  lstat(path) {
        return FS.stat(path, true);
      },
  chmod(path, mode, dontFollow) {
        var node;
        if (typeof path == 'string') {
          var lookup = FS.lookupPath(path, { follow: !dontFollow });
          node = lookup.node;
        } else {
          node = path;
        }
        if (!node.node_ops.setattr) {
          throw new FS.ErrnoError(63);
        }
        node.node_ops.setattr(node, {
          mode: (mode & 4095) | (node.mode & ~4095),
          timestamp: Date.now()
        });
      },
  lchmod(path, mode) {
        FS.chmod(path, mode, true);
      },
  fchmod(fd, mode) {
        var stream = FS.getStreamChecked(fd);
        FS.chmod(stream.node, mode);
      },
  chown(path, uid, gid, dontFollow) {
        var node;
        if (typeof path == 'string') {
          var lookup = FS.lookupPath(path, { follow: !dontFollow });
          node = lookup.node;
        } else {
          node = path;
        }
        if (!node.node_ops.setattr) {
          throw new FS.ErrnoError(63);
        }
        node.node_ops.setattr(node, {
          timestamp: Date.now()
          // we ignore the uid / gid for now
        });
      },
  lchown(path, uid, gid) {
        FS.chown(path, uid, gid, true);
      },
  fchown(fd, uid, gid) {
        var stream = FS.getStreamChecked(fd);
        FS.chown(stream.node, uid, gid);
      },
  truncate(path, len) {
        if (len < 0) {
          throw new FS.ErrnoError(28);
        }
        var node;
        if (typeof path == 'string') {
          var lookup = FS.lookupPath(path, { follow: true });
          node = lookup.node;
        } else {
          node = path;
        }
        if (!node.node_ops.setattr) {
          throw new FS.ErrnoError(63);
        }
        if (FS.isDir(node.mode)) {
          throw new FS.ErrnoError(31);
        }
        if (!FS.isFile(node.mode)) {
          throw new FS.ErrnoError(28);
        }
        var errCode = FS.nodePermissions(node, 'w');
        if (errCode) {
          throw new FS.ErrnoError(errCode);
        }
        node.node_ops.setattr(node, {
          size: len,
          timestamp: Date.now()
        });
      },
  ftruncate(fd, len) {
        var stream = FS.getStreamChecked(fd);
        if ((stream.flags & 2097155) === 0) {
          throw new FS.ErrnoError(28);
        }
        FS.truncate(stream.node, len);
      },
  utime(path, atime, mtime) {
        var lookup = FS.lookupPath(path, { follow: true });
        var node = lookup.node;
        node.node_ops.setattr(node, {
          timestamp: Math.max(atime, mtime)
        });
      },
  open(path, flags, mode) {
        if (path === "") {
          throw new FS.ErrnoError(44);
        }
        flags = typeof flags == 'string' ? FS_modeStringToFlags(flags) : flags;
        if ((flags & 64)) {
          mode = typeof mode == 'undefined' ? 438 /* 0666 */ : mode;
          mode = (mode & 4095) | 32768;
        } else {
          mode = 0;
        }
        var node;
        if (typeof path == 'object') {
          node = path;
        } else {
          path = PATH.normalize(path);
          try {
            var lookup = FS.lookupPath(path, {
              follow: !(flags & 131072)
            });
            node = lookup.node;
          } catch (e) {
            // ignore
          }
        }
        // perhaps we need to create the node
        var created = false;
        if ((flags & 64)) {
          if (node) {
            // if O_CREAT and O_EXCL are set, error out if the node already exists
            if ((flags & 128)) {
              throw new FS.ErrnoError(20);
            }
          } else {
            // node doesn't exist, try to create it
            node = FS.mknod(path, mode, 0);
            created = true;
          }
        }
        if (!node) {
          throw new FS.ErrnoError(44);
        }
        // can't truncate a device
        if (FS.isChrdev(node.mode)) {
          flags &= ~512;
        }
        // if asked only for a directory, then this must be one
        if ((flags & 65536) && !FS.isDir(node.mode)) {
          throw new FS.ErrnoError(54);
        }
        // check permissions, if this is not a file we just created now (it is ok to
        // create and write to a file with read-only permissions; it is read-only
        // for later use)
        if (!created) {
          var errCode = FS.mayOpen(node, flags);
          if (errCode) {
            throw new FS.ErrnoError(errCode);
          }
        }
        // do truncation if necessary
        if ((flags & 512) && !created) {
          FS.truncate(node, 0);
        }
        // we've already handled these, don't pass down to the underlying vfs
        flags &= ~(128 | 512 | 131072);
  
        // register the stream with the filesystem
        var stream = FS.createStream({
          node,
          path: FS.getPath(node),  // we want the absolute path to the node
          flags,
          seekable: true,
          position: 0,
          stream_ops: node.stream_ops,
          // used by the file family libc calls (fopen, fwrite, ferror, etc.)
          ungotten: [],
          error: false
        });
        // call the new stream's open function
        if (stream.stream_ops.open) {
          stream.stream_ops.open(stream);
        }
        if (Module['logReadFiles'] && !(flags & 1)) {
          if (!(path in FS.readFiles)) {
            FS.readFiles[path] = 1;
          }
        }
        return stream;
      },
  close(stream) {
        if (FS.isClosed(stream)) {
          throw new FS.ErrnoError(8);
        }
        if (stream.getdents) stream.getdents = null; // free readdir state
        try {
          if (stream.stream_ops.close) {
            stream.stream_ops.close(stream);
          }
        } catch (e) {
          throw e;
        } finally {
          FS.closeStream(stream.fd);
        }
        stream.fd = null;
      },
  isClosed(stream) {
        return stream.fd === null;
      },
  llseek(stream, offset, whence) {
        if (FS.isClosed(stream)) {
          throw new FS.ErrnoError(8);
        }
        if (!stream.seekable || !stream.stream_ops.llseek) {
          throw new FS.ErrnoError(70);
        }
        if (whence != 0 && whence != 1 && whence != 2) {
          throw new FS.ErrnoError(28);
        }
        stream.position = stream.stream_ops.llseek(stream, offset, whence);
        stream.ungotten = [];
        return stream.position;
      },
  read(stream, buffer, offset, length, position) {
        assert(offset >= 0);
        if (length < 0 || position < 0) {
          throw new FS.ErrnoError(28);
        }
        if (FS.isClosed(stream)) {
          throw new FS.ErrnoError(8);
        }
        if ((stream.flags & 2097155) === 1) {
          throw new FS.ErrnoError(8);
        }
        if (FS.isDir(stream.node.mode)) {
          throw new FS.ErrnoError(31);
        }
        if (!stream.stream_ops.read) {
          throw new FS.ErrnoError(28);
        }
        var seeking = typeof position != 'undefined';
        if (!seeking) {
          position = stream.position;
        } else if (!stream.seekable) {
          throw new FS.ErrnoError(70);
        }
        var bytesRead = stream.stream_ops.read(stream, buffer, offset, length, position);
        if (!seeking) stream.position += bytesRead;
        return bytesRead;
      },
  write(stream, buffer, offset, length, position, canOwn) {
        assert(offset >= 0);
        if (length < 0 || position < 0) {
          throw new FS.ErrnoError(28);
        }
        if (FS.isClosed(stream)) {
          throw new FS.ErrnoError(8);
        }
        if ((stream.flags & 2097155) === 0) {
          throw new FS.ErrnoError(8);
        }
        if (FS.isDir(stream.node.mode)) {
          throw new FS.ErrnoError(31);
        }
        if (!stream.stream_ops.write) {
          throw new FS.ErrnoError(28);
        }
        if (stream.seekable && stream.flags & 1024) {
          // seek to the end before writing in append mode
          FS.llseek(stream, 0, 2);
        }
        var seeking = typeof position != 'undefined';
        if (!seeking) {
          position = stream.position;
        } else if (!stream.seekable) {
          throw new FS.ErrnoError(70);
        }
        var bytesWritten = stream.stream_ops.write(stream, buffer, offset, length, position, canOwn);
        if (!seeking) stream.position += bytesWritten;
        return bytesWritten;
      },
  allocate(stream, offset, length) {
        if (FS.isClosed(stream)) {
          throw new FS.ErrnoError(8);
        }
        if (offset < 0 || length <= 0) {
          throw new FS.ErrnoError(28);
        }
        if ((stream.flags & 2097155) === 0) {
          throw new FS.ErrnoError(8);
        }
        if (!FS.isFile(stream.node.mode) && !FS.isDir(stream.node.mode)) {
          throw new FS.ErrnoError(43);
        }
        if (!stream.stream_ops.allocate) {
          throw new FS.ErrnoError(138);
        }
        stream.stream_ops.allocate(stream, offset, length);
      },
  mmap(stream, length, position, prot, flags) {
        // User requests writing to file (prot & PROT_WRITE != 0).
        // Checking if we have permissions to write to the file unless
        // MAP_PRIVATE flag is set. According to POSIX spec it is possible
        // to write to file opened in read-only mode with MAP_PRIVATE flag,
        // as all modifications will be visible only in the memory of
        // the current process.
        if ((prot & 2) !== 0
            && (flags & 2) === 0
            && (stream.flags & 2097155) !== 2) {
          throw new FS.ErrnoError(2);
        }
        if ((stream.flags & 2097155) === 1) {
          throw new FS.ErrnoError(2);
        }
        if (!stream.stream_ops.mmap) {
          throw new FS.ErrnoError(43);
        }
        if (!length) {
          throw new FS.ErrnoError(28);
        }
        return stream.stream_ops.mmap(stream, length, position, prot, flags);
      },
  msync(stream, buffer, offset, length, mmapFlags) {
        assert(offset >= 0);
        if (!stream.stream_ops.msync) {
          return 0;
        }
        return stream.stream_ops.msync(stream, buffer, offset, length, mmapFlags);
      },
  ioctl(stream, cmd, arg) {
        if (!stream.stream_ops.ioctl) {
          throw new FS.ErrnoError(59);
        }
        return stream.stream_ops.ioctl(stream, cmd, arg);
      },
  readFile(path, opts = {}) {
        opts.flags = opts.flags || 0;
        opts.encoding = opts.encoding || 'binary';
        if (opts.encoding !== 'utf8' && opts.encoding !== 'binary') {
          throw new Error(`Invalid encoding type "${opts.encoding}"`);
        }
        var ret;
        var stream = FS.open(path, opts.flags);
        var stat = FS.stat(path);
        var length = stat.size;
        var buf = new Uint8Array(length);
        FS.read(stream, buf, 0, length, 0);
        if (opts.encoding === 'utf8') {
          ret = UTF8ArrayToString(buf);
        } else if (opts.encoding === 'binary') {
          ret = buf;
        }
        FS.close(stream);
        return ret;
      },
  writeFile(path, data, opts = {}) {
        opts.flags = opts.flags || 577;
        var stream = FS.open(path, opts.flags, opts.mode);
        if (typeof data == 'string') {
          var buf = new Uint8Array(lengthBytesUTF8(data)+1);
          var actualNumBytes = stringToUTF8Array(data, buf, 0, buf.length);
          FS.write(stream, buf, 0, actualNumBytes, undefined, opts.canOwn);
        } else if (ArrayBuffer.isView(data)) {
          FS.write(stream, data, 0, data.byteLength, undefined, opts.canOwn);
        } else {
          throw new Error('Unsupported data type');
        }
        FS.close(stream);
      },
  cwd:() => FS.currentPath,
  chdir(path) {
        var lookup = FS.lookupPath(path, { follow: true });
        if (lookup.node === null) {
          throw new FS.ErrnoError(44);
        }
        if (!FS.isDir(lookup.node.mode)) {
          throw new FS.ErrnoError(54);
        }
        var errCode = FS.nodePermissions(lookup.node, 'x');
        if (errCode) {
          throw new FS.ErrnoError(errCode);
        }
        FS.currentPath = lookup.path;
      },
  createDefaultDirectories() {
        FS.mkdir('/tmp');
        FS.mkdir('/home');
        FS.mkdir('/home/web_user');
      },
  createDefaultDevices() {
        // create /dev
        FS.mkdir('/dev');
        // setup /dev/null
        FS.registerDevice(FS.makedev(1, 3), {
          read: () => 0,
          write: (stream, buffer, offset, length, pos) => length,
        });
        FS.mkdev('/dev/null', FS.makedev(1, 3));
        // setup /dev/tty and /dev/tty1
        // stderr needs to print output using err() rather than out()
        // so we register a second tty just for it.
        TTY.register(FS.makedev(5, 0), TTY.default_tty_ops);
        TTY.register(FS.makedev(6, 0), TTY.default_tty1_ops);
        FS.mkdev('/dev/tty', FS.makedev(5, 0));
        FS.mkdev('/dev/tty1', FS.makedev(6, 0));
        // setup /dev/[u]random
        // use a buffer to avoid overhead of individual crypto calls per byte
        var randomBuffer = new Uint8Array(1024), randomLeft = 0;
        var randomByte = () => {
          if (randomLeft === 0) {
            randomLeft = randomFill(randomBuffer).byteLength;
          }
          return randomBuffer[--randomLeft];
        };
        FS.createDevice('/dev', 'random', randomByte);
        FS.createDevice('/dev', 'urandom', randomByte);
        // we're not going to emulate the actual shm device,
        // just create the tmp dirs that reside in it commonly
        FS.mkdir('/dev/shm');
        FS.mkdir('/dev/shm/tmp');
      },
  createSpecialDirectories() {
        // create /proc/self/fd which allows /proc/self/fd/6 => readlink gives the
        // name of the stream for fd 6 (see test_unistd_ttyname)
        FS.mkdir('/proc');
        var proc_self = FS.mkdir('/proc/self');
        FS.mkdir('/proc/self/fd');
        FS.mount({
          mount() {
            var node = FS.createNode(proc_self, 'fd', 16384 | 511 /* 0777 */, 73);
            node.node_ops = {
              lookup(parent, name) {
                var fd = +name;
                var stream = FS.getStreamChecked(fd);
                var ret = {
                  parent: null,
                  mount: { mountpoint: 'fake' },
                  node_ops: { readlink: () => stream.path },
                };
                ret.parent = ret; // make it look like a simple root node
                return ret;
              }
            };
            return node;
          }
        }, {}, '/proc/self/fd');
      },
  createStandardStreams(input, output, error) {
        // TODO deprecate the old functionality of a single
        // input / output callback and that utilizes FS.createDevice
        // and instead require a unique set of stream ops
  
        // by default, we symlink the standard streams to the
        // default tty devices. however, if the standard streams
        // have been overwritten we create a unique device for
        // them instead.
        if (input) {
          FS.createDevice('/dev', 'stdin', input);
        } else {
          FS.symlink('/dev/tty', '/dev/stdin');
        }
        if (output) {
          FS.createDevice('/dev', 'stdout', null, output);
        } else {
          FS.symlink('/dev/tty', '/dev/stdout');
        }
        if (error) {
          FS.createDevice('/dev', 'stderr', null, error);
        } else {
          FS.symlink('/dev/tty1', '/dev/stderr');
        }
  
        // open default streams for the stdin, stdout and stderr devices
        var stdin = FS.open('/dev/stdin', 0);
        var stdout = FS.open('/dev/stdout', 1);
        var stderr = FS.open('/dev/stderr', 1);
        assert(stdin.fd === 0, `invalid handle for stdin (${stdin.fd})`);
        assert(stdout.fd === 1, `invalid handle for stdout (${stdout.fd})`);
        assert(stderr.fd === 2, `invalid handle for stderr (${stderr.fd})`);
      },
  staticInit() {
        // Some errors may happen quite a bit, to avoid overhead we reuse them (and suffer a lack of stack info)
        [44].forEach((code) => {
          FS.genericErrors[code] = new FS.ErrnoError(code);
          FS.genericErrors[code].stack = '<generic error, no stack>';
        });
  
        FS.nameTable = new Array(4096);
  
        FS.mount(MEMFS, {}, '/');
  
        FS.createDefaultDirectories();
        FS.createDefaultDevices();
        FS.createSpecialDirectories();
  
        FS.filesystems = {
          'MEMFS': MEMFS,
        };
      },
  init(input, output, error) {
        assert(!FS.initialized, 'FS.init was previously called. If you want to initialize later with custom parameters, remove any earlier calls (note that one is automatically added to the generated code)');
        FS.initialized = true;
  
        // Allow Module.stdin etc. to provide defaults, if none explicitly passed to us here
        input ??= Module['stdin'];
        output ??= Module['stdout'];
        error ??= Module['stderr'];
  
        FS.createStandardStreams(input, output, error);
      },
  quit() {
        FS.initialized = false;
        // force-flush all streams, so we get musl std streams printed out
        _fflush(0);
        // close all of our streams
        for (var i = 0; i < FS.streams.length; i++) {
          var stream = FS.streams[i];
          if (!stream) {
            continue;
          }
          FS.close(stream);
        }
      },
  findObject(path, dontResolveLastLink) {
        var ret = FS.analyzePath(path, dontResolveLastLink);
        if (!ret.exists) {
          return null;
        }
        return ret.object;
      },
  analyzePath(path, dontResolveLastLink) {
        // operate from within the context of the symlink's target
        try {
          var lookup = FS.lookupPath(path, { follow: !dontResolveLastLink });
          path = lookup.path;
        } catch (e) {
        }
        var ret = {
          isRoot: false, exists: false, error: 0, name: null, path: null, object: null,
          parentExists: false, parentPath: null, parentObject: null
        };
        try {
          var lookup = FS.lookupPath(path, { parent: true });
          ret.parentExists = true;
          ret.parentPath = lookup.path;
          ret.parentObject = lookup.node;
          ret.name = PATH.basename(path);
          lookup = FS.lookupPath(path, { follow: !dontResolveLastLink });
          ret.exists = true;
          ret.path = lookup.path;
          ret.object = lookup.node;
          ret.name = lookup.node.name;
          ret.isRoot = lookup.path === '/';
        } catch (e) {
          ret.error = e.errno;
        };
        return ret;
      },
  createPath(parent, path, canRead, canWrite) {
        parent = typeof parent == 'string' ? parent : FS.getPath(parent);
        var parts = path.split('/').reverse();
        while (parts.length) {
          var part = parts.pop();
          if (!part) continue;
          var current = PATH.join2(parent, part);
          try {
            FS.mkdir(current);
          } catch (e) {
            // ignore EEXIST
          }
          parent = current;
        }
        return current;
      },
  createFile(parent, name, properties, canRead, canWrite) {
        var path = PATH.join2(typeof parent == 'string' ? parent : FS.getPath(parent), name);
        var mode = FS_getMode(canRead, canWrite);
        return FS.create(path, mode);
      },
  createDataFile(parent, name, data, canRead, canWrite, canOwn) {
        var path = name;
        if (parent) {
          parent = typeof parent == 'string' ? parent : FS.getPath(parent);
          path = name ? PATH.join2(parent, name) : parent;
        }
        var mode = FS_getMode(canRead, canWrite);
        var node = FS.create(path, mode);
        if (data) {
          if (typeof data == 'string') {
            var arr = new Array(data.length);
            for (var i = 0, len = data.length; i < len; ++i) arr[i] = data.charCodeAt(i);
            data = arr;
          }
          // make sure we can write to the file
          FS.chmod(node, mode | 146);
          var stream = FS.open(node, 577);
          FS.write(stream, data, 0, data.length, 0, canOwn);
          FS.close(stream);
          FS.chmod(node, mode);
        }
      },
  createDevice(parent, name, input, output) {
        var path = PATH.join2(typeof parent == 'string' ? parent : FS.getPath(parent), name);
        var mode = FS_getMode(!!input, !!output);
        FS.createDevice.major ??= 64;
        var dev = FS.makedev(FS.createDevice.major++, 0);
        // Create a fake device that a set of stream ops to emulate
        // the old behavior.
        FS.registerDevice(dev, {
          open(stream) {
            stream.seekable = false;
          },
          close(stream) {
            // flush any pending line data
            if (output?.buffer?.length) {
              output(10);
            }
          },
          read(stream, buffer, offset, length, pos /* ignored */) {
            var bytesRead = 0;
            for (var i = 0; i < length; i++) {
              var result;
              try {
                result = input();
              } catch (e) {
                throw new FS.ErrnoError(29);
              }
              if (result === undefined && bytesRead === 0) {
                throw new FS.ErrnoError(6);
              }
              if (result === null || result === undefined) break;
              bytesRead++;
              buffer[offset+i] = result;
            }
            if (bytesRead) {
              stream.node.timestamp = Date.now();
            }
            return bytesRead;
          },
          write(stream, buffer, offset, length, pos) {
            for (var i = 0; i < length; i++) {
              try {
                output(buffer[offset+i]);
              } catch (e) {
                throw new FS.ErrnoError(29);
              }
            }
            if (length) {
              stream.node.timestamp = Date.now();
            }
            return i;
          }
        });
        return FS.mkdev(path, mode, dev);
      },
  forceLoadFile(obj) {
        if (obj.isDevice || obj.isFolder || obj.link || obj.contents) return true;
        if (typeof XMLHttpRequest != 'undefined') {
          throw new Error("Lazy loading should have been performed (contents set) in createLazyFile, but it was not. Lazy loading only works in web workers. Use --embed-file or --preload-file in emcc on the main thread.");
        } else { // Command-line.
          try {
            obj.contents = readBinary(obj.url);
            obj.usedBytes = obj.contents.length;
          } catch (e) {
            throw new FS.ErrnoError(29);
          }
        }
      },
  createLazyFile(parent, name, url, canRead, canWrite) {
        // Lazy chunked Uint8Array (implements get and length from Uint8Array).
        // Actual getting is abstracted away for eventual reuse.
        class LazyUint8Array {
          constructor() {
            this.lengthKnown = false;
            this.chunks = []; // Loaded chunks. Index is the chunk number
          }
          get(idx) {
            if (idx > this.length-1 || idx < 0) {
              return undefined;
            }
            var chunkOffset = idx % this.chunkSize;
            var chunkNum = (idx / this.chunkSize)|0;
            return this.getter(chunkNum)[chunkOffset];
          }
          setDataGetter(getter) {
            this.getter = getter;
          }
          cacheLength() {
            // Find length
            var xhr = new XMLHttpRequest();
            xhr.open('HEAD', url, false);
            xhr.send(null);
            if (!(xhr.status >= 200 && xhr.status < 300 || xhr.status === 304)) throw new Error("Couldn't load " + url + ". Status: " + xhr.status);
            var datalength = Number(xhr.getResponseHeader("Content-length"));
            var header;
            var hasByteServing = (header = xhr.getResponseHeader("Accept-Ranges")) && header === "bytes";
            var usesGzip = (header = xhr.getResponseHeader("Content-Encoding")) && header === "gzip";
  
            var chunkSize = 1024*1024; // Chunk size in bytes
  
            if (!hasByteServing) chunkSize = datalength;
  
            // Function to get a range from the remote URL.
            var doXHR = (from, to) => {
              if (from > to) throw new Error("invalid range (" + from + ", " + to + ") or no bytes requested!");
              if (to > datalength-1) throw new Error("only " + datalength + " bytes available! programmer error!");
  
              // TODO: Use mozResponseArrayBuffer, responseStream, etc. if available.
              var xhr = new XMLHttpRequest();
              xhr.open('GET', url, false);
              if (datalength !== chunkSize) xhr.setRequestHeader("Range", "bytes=" + from + "-" + to);
  
              // Some hints to the browser that we want binary data.
              xhr.responseType = 'arraybuffer';
              if (xhr.overrideMimeType) {
                xhr.overrideMimeType('text/plain; charset=x-user-defined');
              }
  
              xhr.send(null);
              if (!(xhr.status >= 200 && xhr.status < 300 || xhr.status === 304)) throw new Error("Couldn't load " + url + ". Status: " + xhr.status);
              if (xhr.response !== undefined) {
                return new Uint8Array(/** @type{Array<number>} */(xhr.response || []));
              }
              return intArrayFromString(xhr.responseText || '', true);
            };
            var lazyArray = this;
            lazyArray.setDataGetter((chunkNum) => {
              var start = chunkNum * chunkSize;
              var end = (chunkNum+1) * chunkSize - 1; // including this byte
              end = Math.min(end, datalength-1); // if datalength-1 is selected, this is the last block
              if (typeof lazyArray.chunks[chunkNum] == 'undefined') {
                lazyArray.chunks[chunkNum] = doXHR(start, end);
              }
              if (typeof lazyArray.chunks[chunkNum] == 'undefined') throw new Error('doXHR failed!');
              return lazyArray.chunks[chunkNum];
            });
  
            if (usesGzip || !datalength) {
              // if the server uses gzip or doesn't supply the length, we have to download the whole file to get the (uncompressed) length
              chunkSize = datalength = 1; // this will force getter(0)/doXHR do download the whole file
              datalength = this.getter(0).length;
              chunkSize = datalength;
              out("LazyFiles on gzip forces download of the whole file when length is accessed");
            }
  
            this._length = datalength;
            this._chunkSize = chunkSize;
            this.lengthKnown = true;
          }
          get length() {
            if (!this.lengthKnown) {
              this.cacheLength();
            }
            return this._length;
          }
          get chunkSize() {
            if (!this.lengthKnown) {
              this.cacheLength();
            }
            return this._chunkSize;
          }
        }
  
        if (typeof XMLHttpRequest != 'undefined') {
          if (!ENVIRONMENT_IS_WORKER) throw 'Cannot do synchronous binary XHRs outside webworkers in modern browsers. Use --embed-file or --preload-file in emcc';
          var lazyArray = new LazyUint8Array();
          var properties = { isDevice: false, contents: lazyArray };
        } else {
          var properties = { isDevice: false, url: url };
        }
  
        var node = FS.createFile(parent, name, properties, canRead, canWrite);
        // This is a total hack, but I want to get this lazy file code out of the
        // core of MEMFS. If we want to keep this lazy file concept I feel it should
        // be its own thin LAZYFS proxying calls to MEMFS.
        if (properties.contents) {
          node.contents = properties.contents;
        } else if (properties.url) {
          node.contents = null;
          node.url = properties.url;
        }
        // Add a function that defers querying the file size until it is asked the first time.
        Object.defineProperties(node, {
          usedBytes: {
            get: function() { return this.contents.length; }
          }
        });
        // override each stream op with one that tries to force load the lazy file first
        var stream_ops = {};
        var keys = Object.keys(node.stream_ops);
        keys.forEach((key) => {
          var fn = node.stream_ops[key];
          stream_ops[key] = (...args) => {
            FS.forceLoadFile(node);
            return fn(...args);
          };
        });
        function writeChunks(stream, buffer, offset, length, position) {
          var contents = stream.node.contents;
          if (position >= contents.length)
            return 0;
          var size = Math.min(contents.length - position, length);
          assert(size >= 0);
          if (contents.slice) { // normal array
            for (var i = 0; i < size; i++) {
              buffer[offset + i] = contents[position + i];
            }
          } else {
            for (var i = 0; i < size; i++) { // LazyUint8Array from sync binary XHR
              buffer[offset + i] = contents.get(position + i);
            }
          }
          return size;
        }
        // use a custom read function
        stream_ops.read = (stream, buffer, offset, length, position) => {
          FS.forceLoadFile(node);
          return writeChunks(stream, buffer, offset, length, position)
        };
        // use a custom mmap function
        stream_ops.mmap = (stream, length, position, prot, flags) => {
          FS.forceLoadFile(node);
          var ptr = mmapAlloc(length);
          if (!ptr) {
            throw new FS.ErrnoError(48);
          }
          writeChunks(stream, HEAP8, ptr, length, position);
          return { ptr, allocated: true };
        };
        node.stream_ops = stream_ops;
        return node;
      },
  absolutePath() {
        abort('FS.absolutePath has been removed; use PATH_FS.resolve instead');
      },
  createFolder() {
        abort('FS.createFolder has been removed; use FS.mkdir instead');
      },
  createLink() {
        abort('FS.createLink has been removed; use FS.symlink instead');
      },
  joinPath() {
        abort('FS.joinPath has been removed; use PATH.join instead');
      },
  mmapAlloc() {
        abort('FS.mmapAlloc has been replaced by the top level function mmapAlloc');
      },
  standardizePath() {
        abort('FS.standardizePath has been removed; use PATH.normalize instead');
      },
  };
  
  var SYSCALLS = {
  DEFAULT_POLLMASK:5,
  calculateAt(dirfd, path, allowEmpty) {
        if (PATH.isAbs(path)) {
          return path;
        }
        // relative path
        var dir;
        if (dirfd === -100) {
          dir = FS.cwd();
        } else {
          var dirstream = SYSCALLS.getStreamFromFD(dirfd);
          dir = dirstream.path;
        }
        if (path.length == 0) {
          if (!allowEmpty) {
            throw new FS.ErrnoError(44);;
          }
          return dir;
        }
        return PATH.join2(dir, path);
      },
  doStat(func, path, buf) {
        var stat = func(path);
        HEAP32[((buf)>>2)] = stat.dev;
        HEAP32[(((buf)+(4))>>2)] = stat.mode;
        HEAPU32[(((buf)+(8))>>2)] = stat.nlink;
        HEAP32[(((buf)+(12))>>2)] = stat.uid;
        HEAP32[(((buf)+(16))>>2)] = stat.gid;
        HEAP32[(((buf)+(20))>>2)] = stat.rdev;
        (tempI64 = [stat.size>>>0,(tempDouble = stat.size,(+(Math.abs(tempDouble))) >= 1.0 ? (tempDouble > 0.0 ? (+(Math.floor((tempDouble)/4294967296.0)))>>>0 : (~~((+(Math.ceil((tempDouble - +(((~~(tempDouble)))>>>0))/4294967296.0)))))>>>0) : 0)], HEAP32[(((buf)+(24))>>2)] = tempI64[0],HEAP32[(((buf)+(28))>>2)] = tempI64[1]);
        HEAP32[(((buf)+(32))>>2)] = 4096;
        HEAP32[(((buf)+(36))>>2)] = stat.blocks;
        var atime = stat.atime.getTime();
        var mtime = stat.mtime.getTime();
        var ctime = stat.ctime.getTime();
        (tempI64 = [Math.floor(atime / 1000)>>>0,(tempDouble = Math.floor(atime / 1000),(+(Math.abs(tempDouble))) >= 1.0 ? (tempDouble > 0.0 ? (+(Math.floor((tempDouble)/4294967296.0)))>>>0 : (~~((+(Math.ceil((tempDouble - +(((~~(tempDouble)))>>>0))/4294967296.0)))))>>>0) : 0)], HEAP32[(((buf)+(40))>>2)] = tempI64[0],HEAP32[(((buf)+(44))>>2)] = tempI64[1]);
        HEAPU32[(((buf)+(48))>>2)] = (atime % 1000) * 1000 * 1000;
        (tempI64 = [Math.floor(mtime / 1000)>>>0,(tempDouble = Math.floor(mtime / 1000),(+(Math.abs(tempDouble))) >= 1.0 ? (tempDouble > 0.0 ? (+(Math.floor((tempDouble)/4294967296.0)))>>>0 : (~~((+(Math.ceil((tempDouble - +(((~~(tempDouble)))>>>0))/4294967296.0)))))>>>0) : 0)], HEAP32[(((buf)+(56))>>2)] = tempI64[0],HEAP32[(((buf)+(60))>>2)] = tempI64[1]);
        HEAPU32[(((buf)+(64))>>2)] = (mtime % 1000) * 1000 * 1000;
        (tempI64 = [Math.floor(ctime / 1000)>>>0,(tempDouble = Math.floor(ctime / 1000),(+(Math.abs(tempDouble))) >= 1.0 ? (tempDouble > 0.0 ? (+(Math.floor((tempDouble)/4294967296.0)))>>>0 : (~~((+(Math.ceil((tempDouble - +(((~~(tempDouble)))>>>0))/4294967296.0)))))>>>0) : 0)], HEAP32[(((buf)+(72))>>2)] = tempI64[0],HEAP32[(((buf)+(76))>>2)] = tempI64[1]);
        HEAPU32[(((buf)+(80))>>2)] = (ctime % 1000) * 1000 * 1000;
        (tempI64 = [stat.ino>>>0,(tempDouble = stat.ino,(+(Math.abs(tempDouble))) >= 1.0 ? (tempDouble > 0.0 ? (+(Math.floor((tempDouble)/4294967296.0)))>>>0 : (~~((+(Math.ceil((tempDouble - +(((~~(tempDouble)))>>>0))/4294967296.0)))))>>>0) : 0)], HEAP32[(((buf)+(88))>>2)] = tempI64[0],HEAP32[(((buf)+(92))>>2)] = tempI64[1]);
        return 0;
      },
  doMsync(addr, stream, len, flags, offset) {
        if (!FS.isFile(stream.node.mode)) {
          throw new FS.ErrnoError(43);
        }
        if (flags & 2) {
          // MAP_PRIVATE calls need not to be synced back to underlying fs
          return 0;
        }
        var buffer = HEAPU8.slice(addr, addr + len);
        FS.msync(stream, buffer, offset, len, flags);
      },
  getStreamFromFD(fd) {
        var stream = FS.getStreamChecked(fd);
        return stream;
      },
  varargs:undefined,
  getStr(ptr) {
        var ret = UTF8ToString(ptr);
        return ret;
      },
  };
  function ___syscall_fcntl64(fd, cmd, varargs) {
  SYSCALLS.varargs = varargs;
  try {
  
      var stream = SYSCALLS.getStreamFromFD(fd);
      switch (cmd) {
        case 0: {
          var arg = syscallGetVarargI();
          if (arg < 0) {
            return -28;
          }
          while (FS.streams[arg]) {
            arg++;
          }
          var newStream;
          newStream = FS.dupStream(stream, arg);
          return newStream.fd;
        }
        case 1:
        case 2:
          return 0;  // FD_CLOEXEC makes no sense for a single process.
        case 3:
          return stream.flags;
        case 4: {
          var arg = syscallGetVarargI();
          stream.flags |= arg;
          return 0;
        }
        case 12: {
          var arg = syscallGetVarargP();
          var offset = 0;
          // We're always unlocked.
          HEAP16[(((arg)+(offset))>>1)] = 2;
          return 0;
        }
        case 13:
        case 14:
          return 0; // Pretend that the locking is successful.
      }
      return -28;
    } catch (e) {
    if (typeof FS == 'undefined' || !(e.name === 'ErrnoError')) throw e;
    return -e.errno;
  }
  }

  
  function ___syscall_ioctl(fd, op, varargs) {
  SYSCALLS.varargs = varargs;
  try {
  
      var stream = SYSCALLS.getStreamFromFD(fd);
      switch (op) {
        case 21509: {
          if (!stream.tty) return -59;
          return 0;
        }
        case 21505: {
          if (!stream.tty) return -59;
          if (stream.tty.ops.ioctl_tcgets) {
            var termios = stream.tty.ops.ioctl_tcgets(stream);
            var argp = syscallGetVarargP();
            HEAP32[((argp)>>2)] = termios.c_iflag || 0;
            HEAP32[(((argp)+(4))>>2)] = termios.c_oflag || 0;
            HEAP32[(((argp)+(8))>>2)] = termios.c_cflag || 0;
            HEAP32[(((argp)+(12))>>2)] = termios.c_lflag || 0;
            for (var i = 0; i < 32; i++) {
              HEAP8[(argp + i)+(17)] = termios.c_cc[i] || 0;
            }
            return 0;
          }
          return 0;
        }
        case 21510:
        case 21511:
        case 21512: {
          if (!stream.tty) return -59;
          return 0; // no-op, not actually adjusting terminal settings
        }
        case 21506:
        case 21507:
        case 21508: {
          if (!stream.tty) return -59;
          if (stream.tty.ops.ioctl_tcsets) {
            var argp = syscallGetVarargP();
            var c_iflag = HEAP32[((argp)>>2)];
            var c_oflag = HEAP32[(((argp)+(4))>>2)];
            var c_cflag = HEAP32[(((argp)+(8))>>2)];
            var c_lflag = HEAP32[(((argp)+(12))>>2)];
            var c_cc = []
            for (var i = 0; i < 32; i++) {
              c_cc.push(HEAP8[(argp + i)+(17)]);
            }
            return stream.tty.ops.ioctl_tcsets(stream.tty, op, { c_iflag, c_oflag, c_cflag, c_lflag, c_cc });
          }
          return 0; // no-op, not actually adjusting terminal settings
        }
        case 21519: {
          if (!stream.tty) return -59;
          var argp = syscallGetVarargP();
          HEAP32[((argp)>>2)] = 0;
          return 0;
        }
        case 21520: {
          if (!stream.tty) return -59;
          return -28; // not supported
        }
        case 21531: {
          var argp = syscallGetVarargP();
          return FS.ioctl(stream, op, argp);
        }
        case 21523: {
          // TODO: in theory we should write to the winsize struct that gets
          // passed in, but for now musl doesn't read anything on it
          if (!stream.tty) return -59;
          if (stream.tty.ops.ioctl_tiocgwinsz) {
            var winsize = stream.tty.ops.ioctl_tiocgwinsz(stream.tty);
            var argp = syscallGetVarargP();
            HEAP16[((argp)>>1)] = winsize[0];
            HEAP16[(((argp)+(2))>>1)] = winsize[1];
          }
          return 0;
        }
        case 21524: {
          // TODO: technically, this ioctl call should change the window size.
          // but, since emscripten doesn't have any concept of a terminal window
          // yet, we'll just silently throw it away as we do TIOCGWINSZ
          if (!stream.tty) return -59;
          return 0;
        }
        case 21515: {
          if (!stream.tty) return -59;
          return 0;
        }
        default: return -28; // not supported
      }
    } catch (e) {
    if (typeof FS == 'undefined' || !(e.name === 'ErrnoError')) throw e;
    return -e.errno;
  }
  }

  
  function ___syscall_openat(dirfd, path, flags, varargs) {
  SYSCALLS.varargs = varargs;
  try {
  
      path = SYSCALLS.getStr(path);
      path = SYSCALLS.calculateAt(dirfd, path);
      var mode = varargs ? syscallGetVarargI() : 0;
      return FS.open(path, flags, mode).fd;
    } catch (e) {
    if (typeof FS == 'undefined' || !(e.name === 'ErrnoError')) throw e;
    return -e.errno;
  }
  }

  var __emscripten_memcpy_js = (dest, src, num) => HEAPU8.copyWithin(dest, src, src + num);

  var getHeapMax = () =>
      // Stay one Wasm page short of 4GB: while e.g. Chrome is able to allocate
      // full 4GB Wasm memories, the size will wrap back to 0 bytes in Wasm side
      // for any code that deals with heap sizes, which would require special
      // casing all heap size related code to treat 0 specially.
      2147483648;
  
  
  var growMemory = (size) => {
      var b = wasmMemory.buffer;
      var pages = ((size - b.byteLength + 65535) / 65536) | 0;
      try {
        // round size grow request up to wasm page size (fixed 64KB per spec)
        wasmMemory.grow(pages); // .grow() takes a delta compared to the previous size
        updateMemoryViews();
        return 1 /*success*/;
      } catch(e) {
        err(`growMemory: Attempted to grow heap from ${b.byteLength} bytes to ${size} bytes, but got error: ${e}`);
      }
      // implicit 0 return to save code size (caller will cast "undefined" into 0
      // anyhow)
    };
  var _emscripten_resize_heap = (requestedSize) => {
      var oldSize = HEAPU8.length;
      // With CAN_ADDRESS_2GB or MEMORY64, pointers are already unsigned.
      requestedSize >>>= 0;
      // With multithreaded builds, races can happen (another thread might increase the size
      // in between), so return a failure, and let the caller retry.
      assert(requestedSize > oldSize);
  
      // Memory resize rules:
      // 1.  Always increase heap size to at least the requested size, rounded up
      //     to next page multiple.
      // 2a. If MEMORY_GROWTH_LINEAR_STEP == -1, excessively resize the heap
      //     geometrically: increase the heap size according to
      //     MEMORY_GROWTH_GEOMETRIC_STEP factor (default +20%), At most
      //     overreserve by MEMORY_GROWTH_GEOMETRIC_CAP bytes (default 96MB).
      // 2b. If MEMORY_GROWTH_LINEAR_STEP != -1, excessively resize the heap
      //     linearly: increase the heap size by at least
      //     MEMORY_GROWTH_LINEAR_STEP bytes.
      // 3.  Max size for the heap is capped at 2048MB-WASM_PAGE_SIZE, or by
      //     MAXIMUM_MEMORY, or by ASAN limit, depending on which is smallest
      // 4.  If we were unable to allocate as much memory, it may be due to
      //     over-eager decision to excessively reserve due to (3) above.
      //     Hence if an allocation fails, cut down on the amount of excess
      //     growth, in an attempt to succeed to perform a smaller allocation.
  
      // A limit is set for how much we can grow. We should not exceed that
      // (the wasm binary specifies it, so if we tried, we'd fail anyhow).
      var maxHeapSize = getHeapMax();
      if (requestedSize > maxHeapSize) {
        err(`Cannot enlarge memory, requested ${requestedSize} bytes, but the limit is ${maxHeapSize} bytes!`);
        return false;
      }
  
      // Loop through potential heap size increases. If we attempt a too eager
      // reservation that fails, cut down on the attempted size and reserve a
      // smaller bump instead. (max 3 times, chosen somewhat arbitrarily)
      for (var cutDown = 1; cutDown <= 4; cutDown *= 2) {
        var overGrownHeapSize = oldSize * (1 + 0.2 / cutDown); // ensure geometric growth
        // but limit overreserving (default to capping at +96MB overgrowth at most)
        overGrownHeapSize = Math.min(overGrownHeapSize, requestedSize + 100663296 );
  
        var newSize = Math.min(maxHeapSize, alignMemory(Math.max(requestedSize, overGrownHeapSize), 65536));
  
        var replacement = growMemory(newSize);
        if (replacement) {
  
          return true;
        }
      }
      err(`Failed to grow the heap from ${oldSize} bytes to ${newSize} bytes, not enough memory!`);
      return false;
    };

  
  var runtimeKeepaliveCounter = 0;
  var keepRuntimeAlive = () => noExitRuntime || runtimeKeepaliveCounter > 0;
  var _proc_exit = (code) => {
      EXITSTATUS = code;
      if (!keepRuntimeAlive()) {
        Module['onExit']?.(code);
        ABORT = true;
      }
      quit_(code, new ExitStatus(code));
    };
  
  /** @suppress {duplicate } */
  /** @param {boolean|number=} implicit */
  var exitJS = (status, implicit) => {
      EXITSTATUS = status;
  
      checkUnflushedContent();
  
      // if exit() was called explicitly, warn the user if the runtime isn't actually being shut down
      if (keepRuntimeAlive() && !implicit) {
        var msg = `program exited (with status: ${status}), but keepRuntimeAlive() is set (counter=${runtimeKeepaliveCounter}) due to an async operation, so halting execution but not exiting the runtime or preventing further async execution (you can use emscripten_force_exit, if you want to force a true shutdown)`;
        readyPromiseReject(msg);
        err(msg);
      }
  
      _proc_exit(status);
    };
  var _exit = exitJS;

  function _fd_close(fd) {
  try {
  
      var stream = SYSCALLS.getStreamFromFD(fd);
      FS.close(stream);
      return 0;
    } catch (e) {
    if (typeof FS == 'undefined' || !(e.name === 'ErrnoError')) throw e;
    return e.errno;
  }
  }

  /** @param {number=} offset */
  var doReadv = (stream, iov, iovcnt, offset) => {
      var ret = 0;
      for (var i = 0; i < iovcnt; i++) {
        var ptr = HEAPU32[((iov)>>2)];
        var len = HEAPU32[(((iov)+(4))>>2)];
        iov += 8;
        var curr = FS.read(stream, HEAP8, ptr, len, offset);
        if (curr < 0) return -1;
        ret += curr;
        if (curr < len) break; // nothing more to read
        if (typeof offset != 'undefined') {
          offset += curr;
        }
      }
      return ret;
    };
  
  function _fd_read(fd, iov, iovcnt, pnum) {
  try {
  
      var stream = SYSCALLS.getStreamFromFD(fd);
      var num = doReadv(stream, iov, iovcnt);
      HEAPU32[((pnum)>>2)] = num;
      return 0;
    } catch (e) {
    if (typeof FS == 'undefined' || !(e.name === 'ErrnoError')) throw e;
    return e.errno;
  }
  }

  
  var convertI32PairToI53Checked = (lo, hi) => {
      assert(lo == (lo >>> 0) || lo == (lo|0)); // lo should either be a i32 or a u32
      assert(hi === (hi|0));                    // hi should be a i32
      return ((hi + 0x200000) >>> 0 < 0x400001 - !!lo) ? (lo >>> 0) + hi * 4294967296 : NaN;
    };
  function _fd_seek(fd,offset_low, offset_high,whence,newOffset) {
    var offset = convertI32PairToI53Checked(offset_low, offset_high);
  
    
  try {
  
      if (isNaN(offset)) return 61;
      var stream = SYSCALLS.getStreamFromFD(fd);
      FS.llseek(stream, offset, whence);
      (tempI64 = [stream.position>>>0,(tempDouble = stream.position,(+(Math.abs(tempDouble))) >= 1.0 ? (tempDouble > 0.0 ? (+(Math.floor((tempDouble)/4294967296.0)))>>>0 : (~~((+(Math.ceil((tempDouble - +(((~~(tempDouble)))>>>0))/4294967296.0)))))>>>0) : 0)], HEAP32[((newOffset)>>2)] = tempI64[0],HEAP32[(((newOffset)+(4))>>2)] = tempI64[1]);
      if (stream.getdents && offset === 0 && whence === 0) stream.getdents = null; // reset readdir state
      return 0;
    } catch (e) {
    if (typeof FS == 'undefined' || !(e.name === 'ErrnoError')) throw e;
    return e.errno;
  }
  ;
  }

  /** @param {number=} offset */
  var doWritev = (stream, iov, iovcnt, offset) => {
      var ret = 0;
      for (var i = 0; i < iovcnt; i++) {
        var ptr = HEAPU32[((iov)>>2)];
        var len = HEAPU32[(((iov)+(4))>>2)];
        iov += 8;
        var curr = FS.write(stream, HEAP8, ptr, len, offset);
        if (curr < 0) return -1;
        ret += curr;
        if (curr < len) {
          // No more space to write.
          break;
        }
        if (typeof offset != 'undefined') {
          offset += curr;
        }
      }
      return ret;
    };
  
  function _fd_write(fd, iov, iovcnt, pnum) {
  try {
  
      var stream = SYSCALLS.getStreamFromFD(fd);
      var num = doWritev(stream, iov, iovcnt);
      HEAPU32[((pnum)>>2)] = num;
      return 0;
    } catch (e) {
    if (typeof FS == 'undefined' || !(e.name === 'ErrnoError')) throw e;
    return e.errno;
  }
  }

  FS.createPreloadedFile = FS_createPreloadedFile;
  FS.staticInit();
  // Set module methods based on EXPORTED_RUNTIME_METHODS
  ;
function checkIncomingModuleAPI() {
  ignoredModuleProp('fetchSettings');
}
var wasmImports = {
  /** @export */
  __syscall_fcntl64: ___syscall_fcntl64,
  /** @export */
  __syscall_ioctl: ___syscall_ioctl,
  /** @export */
  __syscall_openat: ___syscall_openat,
  /** @export */
  _emscripten_memcpy_js: __emscripten_memcpy_js,
  /** @export */
  emscripten_resize_heap: _emscripten_resize_heap,
  /** @export */
  exit: _exit,
  /** @export */
  fd_close: _fd_close,
  /** @export */
  fd_read: _fd_read,
  /** @export */
  fd_seek: _fd_seek,
  /** @export */
  fd_write: _fd_write
};
var wasmExports = createWasm();
var ___wasm_call_ctors = createExportWrapper('__wasm_call_ctors', 0);
var _lab_crossing = Module['_lab_crossing'] = createExportWrapper('lab_crossing', 6);
var _lab_crossing_evidence = Module['_lab_crossing_evidence'] = createExportWrapper('lab_crossing_evidence', 7);
var _lab_marker_fixture = Module['_lab_marker_fixture'] = createExportWrapper('lab_marker_fixture', 6);
var _lab_richards = Module['_lab_richards'] = createExportWrapper('lab_richards', 4);
var _lab_pair = Module['_lab_pair'] = createExportWrapper('lab_pair', 5);
var _lab_side = Module['_lab_side'] = createExportWrapper('lab_side', 6);
var _lab_target = Module['_lab_target'] = createExportWrapper('lab_target', 5);
var _free = Module['_free'] = createExportWrapper('free', 1);
var _malloc = Module['_malloc'] = createExportWrapper('malloc', 1);
var _fflush = createExportWrapper('fflush', 1);
var _strerror = createExportWrapper('strerror', 1);
var __emscripten_tempret_set = createExportWrapper('_emscripten_tempret_set', 1);
var __emscripten_tempret_get = createExportWrapper('_emscripten_tempret_get', 0);
var _emscripten_stack_init = () => (_emscripten_stack_init = wasmExports['emscripten_stack_init'])();
var _emscripten_stack_get_free = () => (_emscripten_stack_get_free = wasmExports['emscripten_stack_get_free'])();
var _emscripten_stack_get_base = () => (_emscripten_stack_get_base = wasmExports['emscripten_stack_get_base'])();
var _emscripten_stack_get_end = () => (_emscripten_stack_get_end = wasmExports['emscripten_stack_get_end'])();
var __emscripten_stack_restore = (a0) => (__emscripten_stack_restore = wasmExports['_emscripten_stack_restore'])(a0);
var __emscripten_stack_alloc = (a0) => (__emscripten_stack_alloc = wasmExports['_emscripten_stack_alloc'])(a0);
var _emscripten_stack_get_current = () => (_emscripten_stack_get_current = wasmExports['emscripten_stack_get_current'])();
var dynCall_iij = Module['dynCall_iij'] = createExportWrapper('dynCall_iij', 4);
var dynCall_iiij = Module['dynCall_iiij'] = createExportWrapper('dynCall_iiij', 5);
var dynCall_jiji = Module['dynCall_jiji'] = createExportWrapper('dynCall_jiji', 5);


// include: postamble.js
// === Auto-generated postamble setup entry stuff ===

var missingLibrarySymbols = [
  'writeI53ToI64',
  'writeI53ToI64Clamped',
  'writeI53ToI64Signaling',
  'writeI53ToU64Clamped',
  'writeI53ToU64Signaling',
  'readI53FromI64',
  'readI53FromU64',
  'convertI32PairToI53',
  'convertU32PairToI53',
  'stackAlloc',
  'getTempRet0',
  'setTempRet0',
  'inetPton4',
  'inetNtop4',
  'inetPton6',
  'inetNtop6',
  'readSockaddr',
  'writeSockaddr',
  'emscriptenLog',
  'readEmAsmArgs',
  'jstoi_q',
  'getExecutableName',
  'listenOnce',
  'autoResumeAudioContext',
  'dynCallLegacy',
  'getDynCaller',
  'dynCall',
  'handleException',
  'runtimeKeepalivePush',
  'runtimeKeepalivePop',
  'callUserCallback',
  'maybeExit',
  'asmjsMangle',
  'HandleAllocator',
  'getNativeTypeSize',
  'STACK_SIZE',
  'STACK_ALIGN',
  'POINTER_SIZE',
  'ASSERTIONS',
  'getCFunc',
  'ccall',
  'cwrap',
  'uleb128Encode',
  'sigToWasmTypes',
  'generateFuncType',
  'convertJsFunctionToWasm',
  'getEmptyTableSlot',
  'updateTableMap',
  'getFunctionAddress',
  'addFunction',
  'removeFunction',
  'reallyNegative',
  'unSign',
  'strLen',
  'reSign',
  'formatString',
  'stringToUTF8',
  'intArrayToString',
  'AsciiToString',
  'stringToAscii',
  'UTF16ToString',
  'stringToUTF16',
  'lengthBytesUTF16',
  'UTF32ToString',
  'stringToUTF32',
  'lengthBytesUTF32',
  'stringToNewUTF8',
  'stringToUTF8OnStack',
  'writeArrayToMemory',
  'registerKeyEventCallback',
  'maybeCStringToJsString',
  'findEventTarget',
  'getBoundingClientRect',
  'fillMouseEventData',
  'registerMouseEventCallback',
  'registerWheelEventCallback',
  'registerUiEventCallback',
  'registerFocusEventCallback',
  'fillDeviceOrientationEventData',
  'registerDeviceOrientationEventCallback',
  'fillDeviceMotionEventData',
  'registerDeviceMotionEventCallback',
  'screenOrientation',
  'fillOrientationChangeEventData',
  'registerOrientationChangeEventCallback',
  'fillFullscreenChangeEventData',
  'registerFullscreenChangeEventCallback',
  'JSEvents_requestFullscreen',
  'JSEvents_resizeCanvasForFullscreen',
  'registerRestoreOldStyle',
  'hideEverythingExceptGivenElement',
  'restoreHiddenElements',
  'setLetterbox',
  'softFullscreenResizeWebGLRenderTarget',
  'doRequestFullscreen',
  'fillPointerlockChangeEventData',
  'registerPointerlockChangeEventCallback',
  'registerPointerlockErrorEventCallback',
  'requestPointerLock',
  'fillVisibilityChangeEventData',
  'registerVisibilityChangeEventCallback',
  'registerTouchEventCallback',
  'fillGamepadEventData',
  'registerGamepadEventCallback',
  'registerBeforeUnloadEventCallback',
  'fillBatteryEventData',
  'battery',
  'registerBatteryEventCallback',
  'setCanvasElementSize',
  'getCanvasElementSize',
  'jsStackTrace',
  'getCallstack',
  'convertPCtoSourceLocation',
  'getEnvStrings',
  'checkWasiClock',
  'wasiRightsToMuslOFlags',
  'wasiOFlagsToMuslOFlags',
  'createDyncallWrapper',
  'safeSetTimeout',
  'setImmediateWrapped',
  'clearImmediateWrapped',
  'polyfillSetImmediate',
  'registerPostMainLoop',
  'registerPreMainLoop',
  'getPromise',
  'makePromise',
  'idsToPromises',
  'makePromiseCallback',
  'ExceptionInfo',
  'findMatchingCatch',
  'Browser_asyncPrepareDataCounter',
  'safeRequestAnimationFrame',
  'isLeapYear',
  'ydayFromDate',
  'arraySum',
  'addDays',
  'getSocketFromFD',
  'getSocketAddress',
  'FS_unlink',
  'FS_mkdirTree',
  '_setNetworkCallback',
  'heapObjectForWebGLType',
  'toTypedArrayIndex',
  'webgl_enable_ANGLE_instanced_arrays',
  'webgl_enable_OES_vertex_array_object',
  'webgl_enable_WEBGL_draw_buffers',
  'webgl_enable_WEBGL_multi_draw',
  'webgl_enable_EXT_polygon_offset_clamp',
  'webgl_enable_EXT_clip_control',
  'webgl_enable_WEBGL_polygon_mode',
  'emscriptenWebGLGet',
  'computeUnpackAlignedImageSize',
  'colorChannelsInGlTextureFormat',
  'emscriptenWebGLGetTexPixelData',
  'emscriptenWebGLGetUniform',
  'webglGetUniformLocation',
  'webglPrepareUniformLocationsBeforeFirstUse',
  'webglGetLeftBracePos',
  'emscriptenWebGLGetVertexAttrib',
  '__glGetActiveAttribOrUniform',
  'writeGLArray',
  'registerWebGlEventCallback',
  'runAndAbortIfError',
  'ALLOC_NORMAL',
  'ALLOC_STACK',
  'allocate',
  'writeStringToMemory',
  'writeAsciiToMemory',
  'setErrNo',
  'demangle',
  'stackTrace',
];
missingLibrarySymbols.forEach(missingLibrarySymbol)

var unexportedSymbols = [
  'run',
  'addOnPreRun',
  'addOnInit',
  'addOnPreMain',
  'addOnExit',
  'addOnPostRun',
  'addRunDependency',
  'removeRunDependency',
  'out',
  'err',
  'callMain',
  'abort',
  'wasmMemory',
  'wasmExports',
  'writeStackCookie',
  'checkStackCookie',
  'intArrayFromBase64',
  'tryParseAsDataURI',
  'convertI32PairToI53Checked',
  'stackSave',
  'stackRestore',
  'ptrToString',
  'zeroMemory',
  'exitJS',
  'getHeapMax',
  'growMemory',
  'ENV',
  'ERRNO_CODES',
  'strError',
  'DNS',
  'Protocols',
  'Sockets',
  'initRandomFill',
  'randomFill',
  'timers',
  'warnOnce',
  'readEmAsmArgsArray',
  'jstoi_s',
  'keepRuntimeAlive',
  'asyncLoad',
  'alignMemory',
  'mmapAlloc',
  'wasmTable',
  'noExitRuntime',
  'freeTableIndexes',
  'functionsInTableMap',
  'setValue',
  'getValue',
  'PATH',
  'PATH_FS',
  'UTF8Decoder',
  'UTF8ArrayToString',
  'UTF8ToString',
  'stringToUTF8Array',
  'lengthBytesUTF8',
  'intArrayFromString',
  'UTF16Decoder',
  'JSEvents',
  'specialHTMLTargets',
  'findCanvasEventTarget',
  'currentFullscreenStrategy',
  'restoreOldWindowedStyle',
  'UNWIND_CACHE',
  'ExitStatus',
  'doReadv',
  'doWritev',
  'promiseMap',
  'uncaughtExceptionCount',
  'exceptionLast',
  'exceptionCaught',
  'Browser',
  'getPreloadedImageData__data',
  'wget',
  'MONTH_DAYS_REGULAR',
  'MONTH_DAYS_LEAP',
  'MONTH_DAYS_REGULAR_CUMULATIVE',
  'MONTH_DAYS_LEAP_CUMULATIVE',
  'SYSCALLS',
  'preloadPlugins',
  'FS_createPreloadedFile',
  'FS_modeStringToFlags',
  'FS_getMode',
  'FS_stdin_getChar_buffer',
  'FS_stdin_getChar',
  'FS_createPath',
  'FS_createDevice',
  'FS_readFile',
  'FS',
  'FS_createDataFile',
  'FS_createLazyFile',
  'MEMFS',
  'TTY',
  'PIPEFS',
  'SOCKFS',
  'tempFixedLengthArray',
  'miniTempWebGLFloatBuffers',
  'miniTempWebGLIntBuffers',
  'GL',
  'AL',
  'GLUT',
  'EGL',
  'GLEW',
  'IDBStore',
  'SDL',
  'SDL_gfx',
  'allocateUTF8',
  'allocateUTF8OnStack',
  'print',
  'printErr',
];
unexportedSymbols.forEach(unexportedRuntimeSymbol);



var calledRun;
var calledPrerun;

dependenciesFulfilled = function runCaller() {
  // If run has never been called, and we should call run (INVOKE_RUN is true, and Module.noInitialRun is not false)
  if (!calledRun) run();
  if (!calledRun) dependenciesFulfilled = runCaller; // try this again later, after new deps are fulfilled
};

function stackCheckInit() {
  // This is normally called automatically during __wasm_call_ctors but need to
  // get these values before even running any of the ctors so we call it redundantly
  // here.
  _emscripten_stack_init();
  // TODO(sbc): Move writeStackCookie to native to to avoid this.
  writeStackCookie();
}

function run() {

  if (runDependencies > 0) {
    return;
  }

    stackCheckInit();

  if (!calledPrerun) {
    calledPrerun = 1;
    preRun();

    // a preRun added a dependency, run will be called later
    if (runDependencies > 0) {
      return;
    }
  }

  function doRun() {
    // run may have just been called through dependencies being fulfilled just in this very frame,
    // or while the async setStatus time below was happening
    if (calledRun) return;
    calledRun = 1;
    Module['calledRun'] = 1;

    if (ABORT) return;

    initRuntime();

    readyPromiseResolve(Module);
    Module['onRuntimeInitialized']?.();

    assert(!Module['_main'], 'compiled without a main, but one is present. if you added it from JS, use Module["onRuntimeInitialized"]');

    postRun();
  }

  if (Module['setStatus']) {
    Module['setStatus']('Running...');
    setTimeout(() => {
      setTimeout(() => Module['setStatus'](''), 1);
      doRun();
    }, 1);
  } else
  {
    doRun();
  }
  checkStackCookie();
}

function checkUnflushedContent() {
  // Compiler settings do not allow exiting the runtime, so flushing
  // the streams is not possible. but in ASSERTIONS mode we check
  // if there was something to flush, and if so tell the user they
  // should request that the runtime be exitable.
  // Normally we would not even include flush() at all, but in ASSERTIONS
  // builds we do so just for this check, and here we see if there is any
  // content to flush, that is, we check if there would have been
  // something a non-ASSERTIONS build would have not seen.
  // How we flush the streams depends on whether we are in SYSCALLS_REQUIRE_FILESYSTEM=0
  // mode (which has its own special function for this; otherwise, all
  // the code is inside libc)
  var oldOut = out;
  var oldErr = err;
  var has = false;
  out = err = (x) => {
    has = true;
  }
  try { // it doesn't matter if it fails
    _fflush(0);
    // also flush in the JS FS layer
    ['stdout', 'stderr'].forEach((name) => {
      var info = FS.analyzePath('/dev/' + name);
      if (!info) return;
      var stream = info.object;
      var rdev = stream.rdev;
      var tty = TTY.ttys[rdev];
      if (tty?.output?.length) {
        has = true;
      }
    });
  } catch(e) {}
  out = oldOut;
  err = oldErr;
  if (has) {
    warnOnce('stdio streams had content in them that was not flushed. you should set EXIT_RUNTIME to 1 (see the Emscripten FAQ), or make sure to emit a newline when you printf etc.');
  }
}

if (Module['preInit']) {
  if (typeof Module['preInit'] == 'function') Module['preInit'] = [Module['preInit']];
  while (Module['preInit'].length > 0) {
    Module['preInit'].pop()();
  }
}

run();

// end include: postamble.js

// include: postamble_modularize.js
// In MODULARIZE mode we wrap the generated code in a factory function
// and return either the Module itself, or a promise of the module.
//
// We assign to the `moduleRtn` global here and configure closure to see
// this as and extern so it won't get minified.

moduleRtn = readyPromise;

// Assertion for attempting to access module properties on the incoming
// moduleArg.  In the past we used this object as the prototype of the module
// and assigned properties to it, but now we return a distinct object.  This
// keeps the instance private until it is ready (i.e the promise has been
// resolved).
for (const prop of Object.keys(Module)) {
  if (!(prop in moduleArg)) {
    Object.defineProperty(moduleArg, prop, {
      configurable: true,
      get() {
        abort(`Access to module property ('${prop}') is no longer possible via the module constructor argument; Instead, use the result of the module constructor.`)
      }
    });
  }
}
// end include: postamble_modularize.js



  return moduleRtn;
}
);
})();
if (typeof exports === 'object' && typeof module === 'object')
  module.exports = createMissyLabWasm;
else if (typeof define === 'function' && define['amd'])
  define([], () => createMissyLabWasm);

// This bridge interns source identifiers and transfers typed arrays to the Fortran statistics routines.
async function MissyLabComparison() {
  const wasm = await createMissyLabWasm();
  const states = ['detected', 'undetected', 'missing', 'invalid'];
  const classes = ['paired', 'a-only', 'b-only', 'neither', 'incomplete'];
  function withMemory(bytes, fn) {
    const ptr = wasm._malloc(bytes);
    if (!ptr) throw new Error('Insufficient memory for the imported run.');
    try { return fn(ptr); } finally { wasm._free(ptr); }
  }
  function stringKey(row, field) {
    if (typeof row[field] !== 'string' || !row[field].trim()) throw new Error('Missing ' + field + ' identifier.');
    return row[field].trim();
  }
  function side(runs) {
    let n=0;
    for (const reactions of runs.values()) n+=reactions.length;
    return withMemory(16*n+48, base=>{
      const rp=base, sp=base+4*n, qp=base+8*n, counts=base+16*n, stats=counts+32;
      let i=0, run=0;
      for (const reactions of runs.values()) {
        ++run;
        for (const row of reactions) {
          wasm.HEAP32[rp/4+i]=run;
          wasm.HEAP32[sp/4+i]=states.indexOf(row.status)+1;
          wasm.HEAPF64[qp/8+i]=row.status==='detected'?row.cq:0;
          ++i;
        }
      }
      wasm._lab_side(n,rp,sp,qp,counts,stats);
      const raw=Array.from(wasm.HEAP32.subarray(counts/4,counts/4+8));
      const [detected,undetected,missing,invalid,runCount,detectedRuns,df,attempted]=raw;
      return {raw,data:{detected,undetected,missing,invalid,attempted,runs:runCount,detectedRuns,
        mean:detectedRuns?wasm.HEAPF64[stats/8]:null,sd:df?wasm.HEAPF64[stats/8+1]:null}};
    });
  }
  function compare(rows) {
    const records=new Map(), seen=new Set(), byTarget=new Map(), groups=[], targets=[];
    for (const row of rows) {
      if (!['A','B'].includes(row.lab) || !states.includes(row.status)) throw new Error('Unknown laboratory or Cq status.');
      if (row.status==='detected' && !Number.isFinite(row.cq)) throw new Error('Detected Cq must be finite.');
      if (row.status!=='detected' && row.cq!=null) throw new Error('Only detected results can carry a Cq.');
      const material=stringKey(row,'material'),target=stringKey(row,'target');
      const run=stringKey(row,'run'),reaction=stringKey(row,'reaction');
      const source=row.source||'',channel=row.channel||'';
      const identity=JSON.stringify([row.lab,source,run,reaction,target,channel]);
      if (seen.has(identity)) throw new Error('Duplicate or ambiguous reaction assignment: '+reaction+' / '+target+'.');
      seen.add(identity);
      const key=JSON.stringify([material,target]), runKey=JSON.stringify([source,run]);
      if (!records.has(key)) records.set(key,{material,target,A:new Map(),B:new Map()});
      const runs=records.get(key)[row.lab];
      if (!runs.has(runKey)) runs.set(runKey,[]);
      runs.get(runKey).push(row);
    }
    for (const {material,target,A,B} of records.values()) {
      const a=side(A),b=side(B);
      const g=withMemory(80,p=>{
        wasm.HEAP32.set(a.raw,p/4);wasm.HEAP32.set(b.raw,p/4+8);
        const code=wasm._lab_pair(p,p+32,a.data.mean??0,b.data.mean??0,p+64);
        const delta=code===1?wasm.HEAPF64[p/8+8]:null;
        const midpoint=code===1?wasm.HEAPF64[p/8+9]:null;
        if(!byTarget.has(target))byTarget.set(target,[]);
        byTarget.get(target).push({code,delta});
        return {material,target,a:a.data,b:b.data,classification:classes[code-1],delta,midpoint};
      });
      groups.push(g);
    }
    for (const [target,list] of byTarget) {
      const n=list.length;
      targets.push(withMemory(16*n+32,p=>{
        const dp=p+8*n,cp=p+16*n,bp=cp+24;
        list.forEach(({code,delta},i)=>{wasm.HEAP32[p/4+i]=code;wasm.HEAPF64[dp/8+i]=delta??0;});
        wasm._lab_target(n,p,dp,cp,bp);
        const [paired,aOnly,bOnly,neither,incomplete]=wasm.HEAP32.subarray(cp/4,cp/4+5);
        return {target,paired,aOnly,bOnly,neither,incomplete,bias:paired?wasm.HEAPF64[bp/8]:null};
      }));
    }
    return {groups,targets};
  }
  function crossingEvidence(cycles,fluorescence,threshold=1) {
    const n=cycles.length;
    if(n!==fluorescence.length || !Number.isFinite(threshold)) throw new Error('Invalid common-threshold inputs.');
    const invalid={status:'invalid',cq:null,reason:'invalid',left:null,right:null};
    return withMemory(16*n+24,p=>{
      const yp=p+8*n,ap=p+4*n,out=p+16*n;
      for(let i=0;i<n;++i){
        if(!Number.isSafeInteger(cycles[i]) || cycles[i]<1 || cycles[i]>2147483647 || (i>0 && cycles[i]<=cycles[i-1]))
          return invalid;
        const v=fluorescence[i];
        if(v!=null && !Number.isFinite(v))return invalid;
        wasm.HEAP32[p/4+i]=cycles[i];wasm.HEAP32[ap/4+i]=v==null?0:1;wasm.HEAPF64[yp/8+i]=v??0;
      }
      const ep=out+8;
      const code=wasm._lab_crossing_evidence(n,p,yp,ap,threshold,out,ep);
      const [reason,lo,hi]=wasm.HEAP32.subarray(ep/4,ep/4+3);
      const sample=i=>i?{cycle:cycles[i-1],value:fluorescence[i-1]}:null;
      return {status:states[code-1],cq:code===1?wasm.HEAPF64[out/8]:null,
        reason:['crossing','first-at-or-above','gap','below','insufficient'][reason-1],left:sample(lo),right:sample(hi)};
    });
  }
  function crossing(cycles,fluorescence,threshold=1){
    const {status,cq}=crossingEvidence(cycles,fluorescence,threshold);
    return {status,cq};
  }
  function richards(cycles, fluorescence) {
    const reject = reason=>({status:'missing',cq:null,reason});
    if (cycles.length!==fluorescence.length) return reject('Mismatched acquisitions');
    const x=[], y=[];
    for (let i=0;i<cycles.length;i++){
      if (!Number.isFinite(cycles[i]) || (i && cycles[i]<=cycles[i-1])) return reject('Invalid cycle coordinates');
      if (fluorescence[i]==null) continue;
      if (!Number.isFinite(fluorescence[i]) || Math.abs(fluorescence[i])>1e150) return reject('Invalid fluorescence');
      x.push(cycles[i]); y.push(fluorescence[i]);
    }
    const n=x.length;
    if(n<10)return reject('Fewer than 10 acquired points');
    if(n>4096)return reject('Trace exceeds fit limit of 4096 points');
    return withMemory(16*n+48,p=>{
      wasm.HEAPF64.set(x,p/8); wasm.HEAPF64.set(y,p/8+n);
      const rc=wasm._lab_richards(n,p,p+8*n,p+16*n);
      if(rc!==0)return reject(['','Invalid acquisitions','Flat or non-rising','Fit or plateau insufficient'][rc]);
      const [cq,center,width,shape,amplitude,baseline]=wasm.HEAPF64.slice(p/8+2*n,p/8+2*n+6);
      return {status:'detected',cq,center,width,shape,amplitude,baseline,reason:'Fitted'};
    });
  }
  function markerFixture(id){
    if(!Number.isInteger(id)||id<1||id>3)throw Error('Unknown fixture');
    return withMemory(211*8,p=>{
      const rc=wasm._lab_marker_fixture(id,p,p+99*8,p+198*8,p+203*8,p+208*8);
      if(rc)throw Error('Richards fixture fit unavailable');
      const read=(offset,count)=>Array.from(wasm.HEAPF64.subarray(p/8+offset,p/8+offset+count));
      return {x:read(0,99), y:read(99,99),truth:read(198,5), fitted:read(203,5),params:read(208,3)};
    });
  }
  return {compare,crossing,crossingEvidence,richards,markerFixture};
}
globalThis.MissyLabComparison=MissyLabComparison;
