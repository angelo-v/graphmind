export declare const wikidataQuery: {
    description: string;
    args: {
        query: import("zod").ZodString;
        outputFormat: import("zod").ZodOptional<import("zod").ZodEnum<{
            "application/json": "application/json";
            "application/sparql-results+json": "application/sparql-results+json";
            "application/sparql-results+xml": "application/sparql-results+xml";
            "text/csv": "text/csv";
            "text/tab-separated-values": "text/tab-separated-values";
        }>>;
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
        outputFormat?: "application/json" | "application/sparql-results+json" | "application/sparql-results+xml" | "text/csv" | "text/tab-separated-values" | undefined;
        httpTimeout?: number | undefined;
        logLevel?: "error" | "warn" | "info" | "debug" | undefined;
    }, context: import("@opencode-ai/plugin").ToolContext): Promise<string>;
};
//# sourceMappingURL=wikidata-query.d.ts.map