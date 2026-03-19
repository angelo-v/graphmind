const common = {
  format: ["progress-bar", "html:reports/cucumber-report.html"],
  publish: false,
};

// Default profile: query-wikidata (backwards compatible).
// Run specific profiles with: cucumber-js -p queryLocalRdf
export default {
  ...common,
  paths: ["tests/acceptance/query-wikidata/**/*.feature"],
  import: ["tests/acceptance/query-wikidata/**/*.ts"],
};

export const queryWikidata = {
  ...common,
  paths: ["tests/acceptance/query-wikidata/**/*.feature"],
  import: ["tests/acceptance/query-wikidata/**/*.ts"],
};

export const queryLocalRdf = {
  ...common,
  paths: ["tests/acceptance/query-local-rdf/**/*.feature"],
  import: ["tests/acceptance/query-local-rdf/**/*.ts"],
};
