import { describe, it, expect, vi } from "vitest";
import { RDFToolkitPlugin } from "./index";
import { PluginInput } from "@opencode-ai/plugin";

describe("RDFToolkitPlugin", () => {
  describe("when initializing the plugin", () => {
    it("should log initialization message and return hooks object", async () => {
      // Given a mock plugin context
      const { mockClient, mockContext } = mockPluginContext();

      // When the plugin is initialized
      const hooks = await RDFToolkitPlugin(mockContext);

      // Then it should log the initialization message
      expect(mockClient.app.log).toHaveBeenCalledWith({
        body: {
          service: "rdf-toolkit",
          level: "info",
          message: "RDF Toolkit plugin initialized",
        },
      });

      // And it should return a hooks object with tools
      expect(hooks).toBeDefined();
      expect(typeof hooks).toBe("object");
      expect(hooks.tool).toBeDefined();
    });

    it("should register the sparql_query tool", async () => {
      // Given a mock plugin context
      const { mockContext } = mockPluginContext();

      // When the plugin is initialized
      const hooks = await RDFToolkitPlugin(mockContext);

      // Then it should have the sparql_query tool registered
      expect(hooks.tool).toBeDefined();
      expect(hooks.tool?.sparql_query).toBeDefined();
      expect(hooks.tool?.sparql_query.description).toContain("SPARQL");
      expect(hooks.tool?.sparql_query.description).toContain("Comunica");
    });

    it("should have proper tool schema with required fields", async () => {
      // Given a mock plugin context
      const { mockContext } = mockPluginContext();

      // When the plugin is initialized
      const hooks = await RDFToolkitPlugin(mockContext);

      // Then the tool should have required args
      const tool = hooks.tool?.sparql_query;
      expect(tool?.args).toBeDefined();
      expect(tool?.args.query).toBeDefined();
      expect(tool?.args.sources).toBeDefined();

      // And optional args
      expect(tool?.args.outputFormat).toBeDefined();
      expect(tool?.args.baseIRI).toBeDefined();
      expect(tool?.args.lenient).toBeDefined();
      expect(tool?.args.httpTimeout).toBeDefined();
      expect(tool?.args.logLevel).toBeDefined();
    });
  });

  function mockPluginContext() {
    const mockClient = {
      app: {
        log: vi.fn().mockResolvedValue(undefined),
      },
    } as unknown as PluginInput["client"];

    const mockProject = { id: "test-project" } as PluginInput["project"];
    const mockShell = vi.fn() as unknown as PluginInput["$"];

    const mockContext: PluginInput = {
      client: mockClient,
      project: mockProject,
      directory: "/test/dir",
      worktree: "/test/worktree",
      serverUrl: new URL("http://localhost:3000"),
      $: mockShell,
    };
    return { mockClient, mockContext };
  }
});
