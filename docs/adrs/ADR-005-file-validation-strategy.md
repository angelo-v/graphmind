# ADR-005: File Validation Strategy -- fs.access() with F_OK

## Status

Accepted

## Context

The source-processing pipeline must pre-validate that file path sources exist on disk before invoking Comunica CLI. This provides clear "File not found" error messages instead of letting Comunica fail with cryptic errors.

The validation needs to:
- Check that a file exists at the resolved absolute path
- Not read the file contents (Comunica does that)
- Not check file permissions beyond basic existence (Comunica will report permission errors)
- Be fast (one check per file source per query)
- Produce a clear error with the resolved path when the file is missing

Quality attributes driving this decision:
- **Correctness**: Validation must accurately reflect filesystem state
- **Testability**: The validation effect must be mockable for unit tests

## Decision

Use `fs.access(resolvedPath, fs.constants.F_OK)` from `node:fs/promises` for file existence validation.

`fs.access()` with the `F_OK` flag checks whether the file exists (is visible to the calling process). It does not open the file, read its contents, or retrieve metadata.

The `access` function is added to the `_io` effect object in `sparql-query.ts`, following the established pattern for effect interception in tests.

## Alternatives Considered

### Alternative 1: fs.stat()

Use `fs.stat(resolvedPath)` to check file existence by retrieving file metadata.

**Evaluation**:
- Confirms file existence (throws ENOENT if missing)
- Returns a `Stats` object with size, permissions, timestamps, file type
- Could be used to check `stats.isFile()` to reject directories
- More expensive than `access()`: retrieves full stat structure from the filesystem
- The `Stats` object is allocated and discarded -- we do not need any metadata

**Rejected because**: `fs.stat()` retrieves metadata that the pipeline does not need. The only question is "does this path exist?" -- `fs.access(F_OK)` answers exactly that question with minimal overhead. If directory rejection becomes a future requirement, `fs.stat()` can be reconsidered.

### Alternative 2: fs.open() + close()

Open the file with `fs.open()` to confirm existence and readability, then immediately close it.

**Evaluation**:
- Confirms both existence and readability
- Opens a file descriptor -- more expensive than a mere existence check
- Requires explicit close to avoid file descriptor leaks
- Over-validates: Comunica will open the file itself; double-opening is redundant

**Rejected because**: Opening and closing files is a heavier operation than an existence check, and it verifies readability that Comunica will verify anyway. If Comunica cannot read the file (permissions), it produces its own error, which is the correct behavior.

### Alternative 3: No pre-validation (let Comunica fail)

Skip file existence checks entirely. Pass file:// URLs to Comunica and let it report errors.

**Evaluation**:
- Zero additional code
- Comunica's error messages for missing files are not user-friendly (often wrapped in RDF parsing errors or generic HTTP fetch errors)
- The AI assistant receives a cryptic error and cannot tell the user which file is missing
- Violates requirement FR-3 (pre-validate file existence)

**Rejected because**: This is the current behavior for URL sources (Comunica handles errors). For file sources, the DISCUSS wave explicitly requires pre-validation with clear "File not found" messages (FR-3, AC-03-1 through AC-03-5). The AI needs actionable error messages to self-correct or inform the user.

## Consequences

### Positive

- **Minimal overhead**: `fs.access(F_OK)` performs a single system call (`access(2)` on Linux) without opening the file or reading metadata. This is the lightest possible existence check.
- **Clear error signal**: When the file is missing, `fs.access()` rejects with an `ENOENT` error. The pipeline catches this and produces "File not found: {resolved path}" -- a clear, actionable message for the AI.
- **Testable via _io pattern**: Adding `access` to the `_io` object allows tests to mock filesystem behavior without touching the real filesystem.
- **No file descriptor management**: Unlike `fs.open()`, `fs.access()` does not open file descriptors, so there is no cleanup concern.

### Negative

- **TOCTOU race**: There is a time-of-check-to-time-of-use gap between `fs.access()` and Comunica's file read. A file could be deleted after validation but before Comunica reads it. This is an inherent limitation of pre-validation and is acceptable: the user gets a Comunica error in this rare case, which is no worse than the current behavior for URLs.
- **No directory rejection**: `fs.access(F_OK)` succeeds for directories, not just files. If a user passes a directory path, it will pass validation but Comunica will fail with a parsing error. This is acceptable: directory paths are an unlikely user error, and Comunica's error will be informative enough.

## Notes

- `fs.access()` is available in `node:fs/promises` since Node.js 10.0.0. The project requires `>=18.0.0`.
- `fs.constants.F_OK` is the flag for existence-only checks (no read/write permission check).
- The Node.js documentation explicitly recommends `fs.access()` for checking file existence before operations, noting that it is preferable to `fs.stat()` when metadata is not needed.
