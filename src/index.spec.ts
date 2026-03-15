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

      // And it should return a defined hooks object
      expect(hooks).toBeDefined();
      expect(typeof hooks).toBe("object");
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
