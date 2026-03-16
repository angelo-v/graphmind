# Upstream Issues -- query-wikidata (DISTILL)

## AC-06 Reframing (DISCUSS -> DESIGN -> DISTILL)

### Context

The DISCUSS wave wrote AC-06-1 through AC-06-4 using "quoting" language, reflecting the assumed implementation of shell string escaping. The DESIGN wave (DD-6) determined that the architectural solution is `execFile` with argument arrays (ADR-001), which eliminates shell interpretation entirely. Quoting is no longer the mechanism; argument isolation is.

### Reframing

| Original AC (DISCUSS) | Reframed AC (DISTILL) | Rationale |
|----------------------|----------------------|-----------|
| AC-06-1: "URL is wrapped in quotes" | Source URL is passed as a distinct process argument without shell interpretation | `execFile` passes args as argv elements, no shell involved |
| AC-06-2: "file path is wrapped in quotes" | Query file path is passed as a distinct process argument | Temp file path is an array element, not embedded in a string |
| AC-06-3: "format string is wrapped in quotes" | Output format string is passed as a distinct process argument | Format value follows "-t" flag as separate array element |
| AC-06-4: "IRI is wrapped in quotes" | Base IRI is passed as a distinct process argument | IRI value follows "-b" flag as separate array element |

### Behavioral Intent Preserved

The behavioral intent is identical across all three waves:

> "Untrusted input (source URLs, file paths, format strings, IRIs) cannot cause unintended behavior in the CLI execution."

What changes is the verification method:
- **DISCUSS**: Check for quotes in command string
- **DISTILL/DELIVER**: Verify arguments are individual array elements, not part of a concatenated shell string

### Test Verification Approach

After the `exec` -> `execFile` migration (ADR-001):
- The mock captures `execFile(binary, args, options)` instead of `exec(commandString, options)`
- Assertions verify `args.includes(url)` instead of `commandString.includes('"' + url + '"')`
- A `@property`-tagged scenario (M2-17) verifies that no argument in the array contains embedded shell quotes

### Upstream Action Required

The DISCUSS wave's `acceptance-criteria.md` should be updated to reflect the reframed ACs. This is a documentation alignment issue, not a behavior change. The DISTILL wave acceptance tests use the reframed language.
