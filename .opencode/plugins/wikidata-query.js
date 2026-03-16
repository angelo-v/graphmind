import { tool } from "@opencode-ai/plugin";
import { sparqlQuery } from "./sparql-query.js";
const WIKIDATA_ENDPOINT = "https://query.wikidata.org/sparql";
export const wikidataQuery = tool({
    description: "Query Wikidata knowledge base for factual information about the world using SPARQL. " +
        "Wikidata contains structured data about people, places, events, concepts, and more. " +
        "Useful for answering questions about: historical facts, geographical data, people and organizations, " +
        "scientific concepts, cultural information, and general world knowledge. " +
        "The query should use Wikidata's entity format (e.g., wd:Q42 for Douglas Adams) and " +
        "property format (e.g., wdt:P31 for 'instance of'). " +
        "Tip: Use https://www.wikidata.org to search for entity and property IDs.",
    args: {
        query: tool.schema
            .string()
            .describe("The SPARQL query string to execute against Wikidata. " +
            "Must use Wikidata prefixes: wd: for entities, wdt: for truthy statements, " +
            "p: for properties, ps: for property statements, pq: for qualifiers, etc. " +
            "Example: SELECT ?countryLabel WHERE { wd:Q90 wdt:P17 ?country. SERVICE wikibase:label { bd:serviceParam wikibase:language 'en'. } }"),
        outputFormat: tool.schema
            .enum([
            "application/json",
            "application/sparql-results+json",
            "application/sparql-results+xml",
            "text/csv",
            "text/tab-separated-values",
        ])
            .optional()
            .describe("Output format for the results (default: application/json). " +
            "Note: Only result formats are supported for SELECT queries against Wikidata."),
        httpTimeout: tool.schema
            .number()
            .optional()
            .describe("HTTP request timeout in milliseconds (default: 30000). " +
            "Wikidata queries can be slow for complex queries, consider increasing if needed."),
        logLevel: tool.schema
            .enum(["error", "warn", "info", "debug"])
            .optional()
            .describe("Log level for the query execution (default: warn)"),
    },
    async execute(args, context) {
        const { query, outputFormat, httpTimeout, logLevel } = args;
        // Add helpful context to errors
        try {
            // Add common Wikidata prefixes if not present
            let enrichedQuery = query.trim();
            // Check if query already has PREFIX declarations
            const hasPrefixes = /PREFIX\s+\w+:/i.test(enrichedQuery);
            if (!hasPrefixes) {
                // Add standard Wikidata prefixes
                const wikidataPrefixes = `
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX wikibase: <http://wikiba.se/ontology#>
PREFIX p: <http://www.wikidata.org/prop/>
PREFIX ps: <http://www.wikidata.org/prop/statement/>
PREFIX pq: <http://www.wikidata.org/prop/qualifier/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX bd: <http://www.bigdata.com/rdf#>

`.trim();
                enrichedQuery = `${wikidataPrefixes}\n\n${enrichedQuery}`;
            }
            // Call the generic SPARQL query tool with Wikidata endpoint
            const result = await sparqlQuery.execute({
                query: enrichedQuery,
                sources: [WIKIDATA_ENDPOINT],
                outputFormat,
                httpTimeout: httpTimeout || 30000, // Default 30s timeout for Wikidata
                logLevel,
            }, context);
            return result;
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            // Provide helpful error messages with Wikidata-specific guidance
            let helpfulMessage = `Wikidata query failed: ${errorMessage}\n\n`;
            if (errorMessage.includes("timeout")) {
                helpfulMessage +=
                    "Tip: Try simplifying your query or increasing the httpTimeout parameter. " +
                        "Wikidata queries can be slow for complex queries.";
            }
            else if (errorMessage.includes("syntax")) {
                helpfulMessage +=
                    "Tip: Check your SPARQL syntax. Common issues include:\n" +
                        "- Missing dots (.) at the end of triple patterns\n" +
                        "- Incorrect use of Wikidata prefixes (wd:, wdt:, p:, ps:, pq:)\n" +
                        "- Unmatched braces or parentheses\n" +
                        "Visit https://query.wikidata.org to test your query interactively.";
            }
            else {
                helpfulMessage +=
                    "Tip: Visit https://query.wikidata.org to test your query. " +
                        "You can also search https://www.wikidata.org for entity and property IDs.";
            }
            throw new Error(helpfulMessage, { cause: error });
        }
    },
});
//# sourceMappingURL=wikidata-query.js.map