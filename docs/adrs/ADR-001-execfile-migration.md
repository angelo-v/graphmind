# ADR-001: Migrate from exec() to execFile() for CLI Execution

## Status

Accepted

## Context

The `sparql_query` tool constructs CLI commands by concatenating strings and executing them via `child_process.exec()`. This means:

1. The command string is interpreted by the system shell (`/bin/sh` on Unix, `cmd.exe` on Windows)
2. User-provided values (source URLs, file paths, format strings) are embedded in the shell command
3. Manual double-quoting (`"${value}"`) is used to prevent shell interpretation of special characters
4. Shell metacharacters inside double quotes (backticks, `$()`, `${}`) can still cause unintended behavior

The DISCUSS wave identified this as a security concern (US-QW-06). The current quoting is fragile -- it prevents some issues but not all. The plugin is published to npm, meaning untrusted URLs from AI-generated inputs could contain adversarial patterns.

Quality attributes driving this decision:
- **Correctness**: Command must execute exactly as intended regardless of input content
- **Maintainability**: Command construction should be simple and obvious
- **Testability**: Arguments should be individually inspectable in tests

## Decision

Replace `child_process.exec()` with `child_process.execFile()` using an argument array.

`execFile()` spawns the process directly without invoking a shell. Arguments are passed as an array of strings, each delivered to the child process as a distinct argv element. No shell interpretation occurs.

## Alternatives Considered

### Alternative 1: Shell escaping library (e.g., shell-quote)

Use a library like `shell-quote` to properly escape all values before embedding in the command string, keeping `exec()`.

**Evaluation**:
- Adds a runtime dependency for a security-critical function
- Must trust the library handles all edge cases across platforms
- Still uses shell interpretation -- defense in depth is weaker
- Shell escaping rules differ between Unix and Windows shells

**Rejected because**: Adds complexity and a dependency to solve a problem that `execFile` eliminates entirely.

### Alternative 2: Keep exec() with improved quoting

Improve the current double-quoting strategy: escape internal double quotes, backticks, and dollar signs in all interpolated values.

**Evaluation**:
- Zero dependencies
- Requires correct escaping for every platform's shell
- Error-prone: easy to miss edge cases
- Every new parameter requires remembering to escape

**Rejected because**: Manual escaping is a maintenance burden and a reliable source of bugs. The problem is structural (using a shell), not tactical (escaping).

### Alternative 3: Use spawn() with shell: false

Use `child_process.spawn()` instead of `execFile()`. Both bypass the shell when `shell: false`.

**Evaluation**:
- Equivalent security to `execFile`
- Returns a stream, not a buffered result -- requires manual stdout/stderr collection
- More code to achieve the same result

**Rejected because**: `execFile` is simpler for this use case (collect all stdout/stderr, then process). `spawn` is better for streaming large output, but the 10MB buffer limit makes `execFile` sufficient.

## Consequences

### Positive

- **Shell injection eliminated by construction**: No shell is invoked. Source URLs, file paths, and format strings cannot cause command injection regardless of content. US-QW-06 acceptance criteria are satisfied structurally.
- **Simpler argument construction**: No quoting, no string joining. Each argument is a distinct array element. The code becomes a straightforward array push sequence.
- **Platform-safe**: No dependency on shell quoting rules. Works identically on Unix and Windows.
- **Easier testing**: Tests can assert on individual array elements instead of parsing a command string. Assertions become `expect(args).toContain(url)` instead of `expect(commandString).toContain('"' + url + '"')`.

### Negative

- **Existing tests require updating**: All `sparql-query.spec.ts` tests that mock `exec` and assert on command string format must be rewritten to mock `execFile` and assert on argument arrays. This is a one-time cost.
- **No shell features available**: Pipe, redirect, glob, and environment variable expansion are unavailable. None of these are needed for this use case.
- **promisify pattern changes**: `promisify(exec)` becomes `promisify(execFile)` -- a single-line change but it affects the mock setup in tests.

## Notes

- `execFile` has been available since Node.js 0.1.x. The minimum Node.js version (>=18) is well supported.
- The `maxBuffer` option works identically with `execFile` as with `exec`.
- The `cwd` option works identically with `execFile` as with `exec`.
