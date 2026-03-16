export declare const sparqlQuery: {
    description: string;
    args: {
        query: import("zod").ZodString;
        sources: import("zod").ZodArray<import("zod").ZodString>;
        outputFormat: import("zod").ZodOptional<import("zod").ZodEnum<{
            "application/json": "application/json";
            "application/sparql-results+json": "application/sparql-results+json";
            "application/sparql-results+xml": "application/sparql-results+xml";
            "text/csv": "text/csv";
            "text/tab-separated-values": "text/tab-separated-values";
            "application/trig": "application/trig";
            "application/n-triples": "application/n-triples";
            "text/turtle": "text/turtle";
            "application/n-quads": "application/n-quads";
            "application/ld+json": "application/ld+json";
        }>>;
        baseIRI: import("zod").ZodOptional<import("zod").ZodString>;
        lenient: import("zod").ZodOptional<import("zod").ZodBoolean>;
        httpTimeout: import("zod").ZodOptional<import("zod").ZodNumber>;
        logLevel: import("zod").ZodOptional<import("zod").ZodEnum<{
            error: "error";
            warn: "warn";
            info: "info";
            debug: "debug";
        }>>;
    };
    execute(args: {
        query: string;
        sources: string[];
        outputFormat?: "application/json" | "application/sparql-results+json" | "application/sparql-results+xml" | "text/csv" | "text/tab-separated-values" | "application/trig" | "application/n-triples" | "text/turtle" | "application/n-quads" | "application/ld+json" | undefined;
        baseIRI?: string | undefined;
        lenient?: boolean | undefined;
        httpTimeout?: number | undefined;
        logLevel?: "error" | "warn" | "info" | "debug" | undefined;
    }, context: import("@opencode-ai/plugin").ToolContext): Promise<string>;
};
//# sourceMappingURL=sparql-query.d.ts.map