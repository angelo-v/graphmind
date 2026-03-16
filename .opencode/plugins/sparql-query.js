import { tool } from "@opencode-ai/plugin";
import { exec } from "node:child_process";
import { promisify } from "node:util";
import { writeFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
const execAsync = promisify(exec);
export const sparqlQuery = tool({
    description: "Execute SPARQL queries over RDF data sources using Comunica CLI. " +
        "Supports SELECT, CONSTRUCT, DESCRIBE, and ASK queries. " +
        "Can query multiple sources simultaneously including SPARQL endpoints, " +
        "Triple Pattern Fragments servers, RDF files, and more. " +
        "Useful for querying knowledge graphs, Solid pods, and linked data on the web.",
    args: {
        query: tool.schema
            .string()
            .describe("The SPARQL query string to execute (SELECT, CONSTRUCT, ASK, or DESCRIBE)"),
        sources: tool.schema
            .array(tool.schema.string().url())
            .min(1)
            .describe("One or more URLs to query over (e.g., SPARQL endpoints, RDF files, TPF servers)"),
        outputFormat: tool.schema
            .enum([
            "application/json",
            "application/sparql-results+json",
            "application/sparql-results+xml",
            "text/csv",
            "text/tab-separated-values",
            "application/trig",
            "application/n-triples",
            "text/turtle",
            "application/n-quads",
            "application/ld+json",
        ])
            .optional()
            .describe("Output format for the results (default: application/json for SELECT, text/turtle for CONSTRUCT)"),
        baseIRI: tool.schema
            .string()
            .url()
            .optional()
            .describe("Base IRI for the query"),
        lenient: tool.schema
            .boolean()
            .optional()
            .describe("If true, log errors instead of throwing (default: false)"),
        httpTimeout: tool.schema
            .number()
            .optional()
            .describe("HTTP request timeout in milliseconds"),
        logLevel: tool.schema
            .enum(["error", "warn", "info", "debug"])
            .optional()
            .describe("Log level for Comunica (default: warn)"),
    },
    async execute(args, context) {
        const { query, sources, outputFormat, baseIRI, lenient, httpTimeout, logLevel, } = args;
        try {
            // Write query to a temporary file
            const queryFile = join(tmpdir(), `comunica-query-${Date.now()}.sparql`);
            await writeFile(queryFile, query, "utf-8");
            try {
                // Build the Comunica CLI command
                const comunicaPath = join(context.directory, "node_modules", ".bin", "comunica-sparql");
                const cmdParts = [comunicaPath];
                // Add sources
                cmdParts.push(...sources.map((s) => `"${s}"`));
                // Add query file
                cmdParts.push("-f", `"${queryFile}"`);
                // Add optional parameters
                if (outputFormat) {
                    cmdParts.push("-t", `"${outputFormat}"`);
                }
                if (baseIRI) {
                    cmdParts.push("-b", `"${baseIRI}"`);
                }
                if (lenient) {
                    cmdParts.push("--lenient");
                }
                if (httpTimeout) {
                    cmdParts.push("--httpTimeout", httpTimeout.toString());
                }
                if (logLevel) {
                    cmdParts.push("-l", logLevel);
                }
                const command = cmdParts.join(" ");
                // Execute the command
                const { stdout, stderr } = await execAsync(command, {
                    maxBuffer: 10 * 1024 * 1024, // 10MB buffer for large results
                    cwd: context.directory,
                });
                if (stderr && !lenient) {
                    // Check if stderr contains actual errors or just warnings
                    if (stderr.toLowerCase().includes("error")) {
                        throw new Error(`Comunica error: ${stderr}`);
                    }
                }
                return (stdout ||
                    JSON.stringify({ message: "Query executed successfully, no output" }));
            }
            finally {
                // Clean up temporary query file
                await unlink(queryFile).catch(() => {
                    // Ignore cleanup errors
                });
            }
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`SPARQL query failed: ${errorMessage}`, { cause: error });
        }
    },
});
//# sourceMappingURL=sparql-query.js.map