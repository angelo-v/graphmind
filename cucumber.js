export default {
  paths: ["tests/acceptance/**/*.feature"],
  import: ["tests/acceptance/**/*.ts"],
  format: ["progress-bar", "html:reports/cucumber-report.html"],
  publish: false,
};
