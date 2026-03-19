const common = {
  format: ["progress-bar", "html:reports/cucumber-report.html"],
  publish: false,
};

const sharedImport = "tests/acceptance/shared/**/*.ts";

export const queryWikidata = {
  ...common,
  paths: ["tests/acceptance/query-wikidata/**/*.feature"],
  import: [sharedImport, "tests/acceptance/query-wikidata/**/*.ts"],
};

export const queryLocalRdf = {
  ...common,
  paths: ["tests/acceptance/query-local-rdf/**/*.feature"],
  import: [sharedImport, "tests/acceptance/query-local-rdf/**/*.ts"],
};

// Default profile: query-wikidata (for backwards compatibility with plain cucumber-js).
export default queryWikidata;
