# ADR-008: Binary Path Testability via _io Effect Boundary

## Status

Accepted

## Context

The binary path fix (ADR-007) uses `import.meta.url` to resolve the Comunica binary at module load time. Tests need to control this path without depending on filesystem layout or `import.meta.url` behavior in the test runner.

The codebase already has an established effect boundary pattern: the `_io` object exposes IO dependencies (`execFileAsync`, `writeFile`, `unlink`, `access`) that tests override in `beforeEach`/`afterEach` blocks. This pattern is used consistently in `sparql-query.spec.ts`.

Quality attributes driving this decision:
- **Testability**: Tests must control the binary path to verify behavior without filesystem coupling
- **Consistency**: The solution must follow the existing patterns in the codebase
- **Simplicity**: Minimal new abstraction for a single injectable value

## Decision

Extend the `_io` effect boundary object with a `resolveBinaryPath` function that returns the binary path string.

In production, `resolveBinaryPath` returns the module-load-time constant derived from `import.meta.url`. In tests, it is overridden to return a controlled path (e.g., `/mock/binary` or whatever the test requires).

## Alternatives Considered

### Alternative 1: Module-level mutable variable

Export a `let comunicaPath = ...` variable. Tests reassign it directly.

**Evaluation**:
- Simpler than a function -- direct variable assignment
- Breaks the established `_io` pattern -- inconsistent with the rest of the codebase
- Mutable module-level state is harder to reason about
- No clear "reset" mechanism -- `afterEach` cleanup is manual

**Rejected because**: Inconsistent with the `_io` pattern. The `_io` object provides a single point for all IO overrides with a clean save/restore pattern in tests.

### Alternative 2: Constructor/factory injection

Wrap the tool in a factory function that accepts the binary path. Tests call the factory with a mock path.

**Evaluation**:
- More "pure" functional approach -- explicit dependency injection
- Would change the module's export shape
- Requires restructuring how the tool is registered in `index.ts`
- Over-engineered for a single string value

**Rejected because**: Changes the module's public interface for a single injectable value. The `_io` pattern is lighter and already proven in this codebase.

### Alternative 3: Environment variable

Read binary path from `GRAPHMIND_COMUNICA_PATH` environment variable, falling back to the `import.meta.url` resolution.

**Evaluation**:
- Tests set an env var before running
- Also useful for users who install Comunica globally
- Adds a public configuration surface that must be documented and maintained
- Environment variables are process-global state -- test isolation concerns

**Rejected because**: Introduces a new public configuration surface for what is a testing concern. If user-configurable binary paths are needed later, this can be revisited as a separate feature.

## Consequences

### Positive

- Consistent with established `_io` pattern -- no new patterns to learn
- Tests control the binary path with the same `beforeEach`/`afterEach` save/restore pattern used for `execFileAsync`, `writeFile`, etc.
- The `resolveBinaryPath` function is a pure seam -- production code calls it, tests override it
- No change to public API or module export shape

### Negative

- The `_io` object grows by one member. This is acceptable -- the object is small (5 members after this change) and cohesive (all IO/environment dependencies).
- `resolveBinaryPath` is not truly an "IO" operation -- it reads a constant. The naming is slightly misleading. However, it represents an **environment dependency** (where am I installed?), which fits the `_io` pattern's intent of isolating environment-dependent behavior.
