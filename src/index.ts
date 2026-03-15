import type { Plugin } from "@opencode-ai/plugin";

/**
 * RDF Toolkit Plugin for OpenCode
 *
 * Minimal working plugin that we'll extend feature by feature.
 */
export const RDFToolkitPlugin: Plugin = async (ctx) => {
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
    // Minimal hook - we'll add more features step by step
  };
};

export default RDFToolkitPlugin;
