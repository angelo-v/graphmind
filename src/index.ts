import type { Plugin } from "@opencode-ai/plugin";
import { sparqlQuery } from "./sparql-query.js";
import { wikidataQuery } from "./wikidata-query.js";

/**
 * RDF Toolkit Plugin for OpenCode
 *
 * Provides tools for working with RDF knowledge graphs, SPARQL queries, and Solid pods.
 */
const RDFToolkitPlugin: Plugin = async (ctx) => {
  const { client } = ctx;

  // Log plugin initialization
  await client.app.log({
    body: {
      service: "rdf-toolkit",
      level: "info",
      message: "RDF Toolkit plugin initialized",
    },
  });

  return {
    tool: {
      sparql_query: sparqlQuery,
      wikidata_query: wikidataQuery,
    },
  };
};

export default RDFToolkitPlugin;
