# ADR-002: Cucumber.js + ESM + TypeScript Setup Issues

**Date:** 2026-03-17  
**Status:** Resolved — Option A implemented  
**Environment:** Node.js v24.14.0 | @cucumber/cucumber 12.7.0 | tsx 4.21.0

---

## Context

This project is a strict ESM package (`"type": "module"` in `package.json`) using TypeScript.
Setting up `cucumber-js` for acceptance tests required wiring three things together:

1. Cucumber finding and reading a configuration file
2. Cucumber loading `.ts` step definitions at runtime (transpilation)
3. Cucumber running the `.feature` files against those steps

What appeared to be a straightforward setup turned into a multi-layer investigation
revealing three distinct, compounding bugs.

---

## Bug 1 — Wrong config file export shape (double-nesting)

### What the official docs say

`transpiling.md` in the cucumber-js repo documents the ESM + TypeScript config as:

```js
// cucumber.js
export default {
  default: {
    paths: ["features/**/*.feature"],
    import: ["tsx/esm", "features/**/*.ts"],
  },
};
```

This matches the CommonJS idiom where `module.exports = { default: { ... } }` is the
conventional shape — the outer object is a map of profile names, and `default` is the
standard profile name.

### What actually happens

When `cucumber-js` loads a `.js` config file in an ESM package, it uses Node's dynamic
`import()`:

```js
definitions = await import(pathToFileURL(filePath).toString());
```

Dynamic `import()` always wraps the module's exports under a `default` key in the returned
namespace object. So `export default { default: { paths: [...] } }` yields:

```js
// definitions =
{
  default: {           // ← the ESM namespace wrapper
    default: {         // ← the exported object's own 'default' key
      paths: [...],
      import: [...]
    }
  }
}
```

Cucumber then does `definitions['default']` to extract the profile named `"default"`, and
gets `{ default: { paths: [...] } }` — one level too deep. This is then
`mergeConfiguration`'d into the flat config as an unknown key named `"default"`, and all
actual config values (`paths`, `import`, etc.) are silently ignored.

**The correct ESM export shape is:**

```js
// cucumber.js
export default {
  paths: ["tests/acceptance/**/*.feature"],
  import: ["tsx/esm", "tests/acceptance/**/*.ts"],
};
```

The `export default` expression IS the `"default"` profile — no extra wrapping needed.
For multiple named profiles, use named exports:

```js
// profiles defined via named exports
export const ci = { paths: ["tests/**/*.feature"], tags: "@ci" };
// default profile via default export
export default { paths: ["tests/**/*.feature"] };
```

**Why it's subtle:** The docs show the CJS shape (`module.exports = { default: { ... } }`)
and the ESM shape side by side, implying they are equivalent. They are not — the ESM
`import()` wrapping adds one extra level of nesting that the docs do not account for.
There is no error, no warning, and no validation failure. Cucumber silently runs with
zero scenarios.

---

## Bug 2 — `tsx/esm` in `import[]` is silently dropped

### What the official docs say

`transpiling.md` documents the ESM TypeScript config option as:

```
{ import: ['tsx/esm', 'features/step-definitions/**/*.ts'] }
```

This places the module specifier `tsx/esm` as the first entry in the `import` array,
alongside file globs for step definitions.

### What actually happens

Cucumber processes all entries in `import[]` through `resolvePaths()`, which calls
`glob(entry, { cwd, absolute: true })` on each one. `tsx/esm` is a Node module specifier,
not a file path. `glob('tsx/esm', ...)` returns `[]`. The specifier is silently dropped.

The remaining resolved paths are then loaded via:

```js
await import(pathToFileURL(path).toString());
```

`pathToFileURL('tsx/esm')` produces `file:///workspace/tsx/esm` — a non-existent path.
Even if `tsx/esm` somehow survived the glob step, it would fail to load.

**Effect:** The TypeScript loader is never registered. When Cucumber later tries to
`import()` a `.ts` step file, Node throws `ERR_UNKNOWN_FILE_EXTENSION` (or similar),
which may also be swallowed depending on the error path.

**The correct mechanism** for registering a loader specifier is the `loader` config key,
which calls `module.register(specifier, parentURL)` — the correct Node.js ESM hooks API.
This is distinct from `import` and does not glob-expand its values.

---

## Bug 3 — `tsx` v4 rejects `module.register()` registration

### What the `loader` key does

The `loader` config key maps to `loaders[]` in the converted configuration, which
cucumber processes as:

```js
for (const specifier of loaders) {
  register(specifier, pathToFileURL("./"));
}
```

This calls Node's `module.register()`, the standard ESM loader hooks API (Node 20.6+).
This is architecturally correct for registering a TypeScript transpiler.

### What actually happens

`tsx` v4 detects whether it is being loaded via `--import` or `--loader`/`module.register()`
and deliberately refuses the latter with an explicit error:

```
Error: tsx must be loaded with --import instead of --loader
The --loader flag was deprecated in Node v20.6.0 and v18.19.0
```

`tsx`'s position is that `module.register()` is the successor to the deprecated `--loader`
flag and it wants to be loaded exclusively via `--import tsx/esm` in a Node.js process
flag — not programmatically via `module.register()`.

This creates a direct conflict: cucumber's `loader` key is the right mechanism
architecturally, but `tsx` refuses to be invoked that way. The `import` key is the wrong
mechanism (it glob-expands). The result is that there is **no supported path** to register
`tsx` as a TypeScript loader through cucumber's configuration file alone on Node 24.

---

## Combined Effect

All three bugs compound. Even if the config file shape were correct (Bug 1 fixed),
the TypeScript loader would still not be registered (Bugs 2 and 3). And even if the
loader were registered, the `.ts` step files would still need to be discovered and
imported. The absence of any error messages at each stage makes each layer invisible
without deep source-level investigation.

---

## Solutions

### Option A — `NODE_OPTIONS` in the npm script (pragmatic workaround)

```json
"test:acceptance": "NODE_OPTIONS='--import tsx/esm' cucumber-js"
```

- `--import tsx/esm` is the Node.js process flag that tsx v4 supports
- Bypasses all of cucumber's loader/import machinery
- The config file only needs to specify `paths` and `import` (for step files), not the loader
- **Downside:** `NODE_OPTIONS` is a shell-level workaround; less portable across Windows

### Option B — Fix the config shape + use `loader` with an older tsx

Downgrade `tsx` to v3.x, which supports `module.register()`. Fix the config shape per
Bug 1. Use `loader: ['tsx/esm']`. This resolves Bugs 1 and 3 but Bug 2 means
`tsx/esm` still can't go in `import[]` — it belongs only in `loader[]`.

**Downside:** Pins to an older tsx; tsx v3 uses the deprecated `--loader` API internally.

### Option C — Use `ts-node/esm` instead of `tsx`

`ts-node` with ESM mode uses `module.register()` and is compatible with cucumber's
`loader` key. Requires a `tsconfig.json` with `"module": "NodeNext"` or similar.

```js
export default {
  paths: ["tests/acceptance/**/*.feature"],
  import: ["tests/acceptance/**/*.ts"],
  loader: ["ts-node/esm"],
};
```

**Downside:** `ts-node` is slower than `tsx`; requires tsconfig adjustments.

### Option D — Wait for cucumber-js to fix the docs and `import[]` handling

The correct long-term fix is for cucumber-js to:

1. Document the correct ESM config shape (profile = default export directly)
2. Treat non-glob entries in `import[]` as module specifiers, not file paths
3. Or provide a dedicated `registerLoader` config key that calls `module.register()`
   without the glob-expansion step

This is an upstream concern; issues should be filed against `cucumber/cucumber-js`.

---

## Recommended Fix for This Project

Apply Option A. It requires minimal change, uses tsx at its latest stable version,
and is the pattern that cucumber's own CI uses internally.

**`package.json`:**

```json
"test:acceptance": "NODE_OPTIONS='--import tsx/esm' cucumber-js"
```

**`cucumber.js`** (corrected export shape, no loader entry needed):

```js
export default {
  paths: ["tests/acceptance/**/*.feature"],
  import: ["tests/acceptance/**/*.ts"],
  format: ["progress-bar", "html:reports/cucumber-report.html"],
  publish: false,
};
```

The `import[]` array here contains only file globs for step definitions — no module
specifier. The TypeScript transpiler is registered separately via `NODE_OPTIONS`.

---

## Resolution

**Date:** 2026-03-17  
**Applied:** Option A (NODE_OPTIONS workaround)

### Changes Made

1. **Updated `package.json` script:**

   ```json
   "test:acceptance": "NODE_OPTIONS='--import tsx/esm' cucumber-js"
   ```

2. **Fixed `cucumber.js` export shape:**
   - Removed double-nesting (`default: { default: {...} }`)
   - Removed `tsx/esm` from `import[]` array
   - Final configuration:

   ```js
   export default {
     paths: ["tests/acceptance/**/*.feature"],
     import: ["tests/acceptance/**/*.ts"],
     format: ["progress-bar", "html:reports/cucumber-report.html"],
     publish: false,
   };
   ```

3. **Removed unused `tsconfig.acceptance.json`:**
   - This file was not referenced by any tooling
   - `tsx` works without requiring explicit TypeScript configuration
   - Kept only the main `tsconfig.json` for the build process

### Verification

Ran `npm run test:acceptance`:

- ✅ Cucumber successfully loads the configuration file
- ✅ TypeScript step definitions are transpiled and executed via tsx
- ✅ All 30 scenarios execute (26 failing due to implementation, not configuration)
- ✅ 157 steps processed without loader errors

Test failures are implementation-related (`spawn /bin/sh ENOENT`), not configuration issues. The Cucumber + ESM + TypeScript setup is working as intended.
