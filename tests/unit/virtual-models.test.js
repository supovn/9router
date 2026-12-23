import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ virtuals: [] }));

vi.mock("@/lib/localDb", () => ({
  getModelAliases: async () => ({}),
  getComboByName: async () => null,
  getProviderNodes: async () => [],
  getProviderConnections: async () => [],
  getVirtualModels: async () => state.virtuals,
}));

import { getModelInfo } from "../../src/sse/services/model.js";

describe("virtual models", () => {
  beforeEach(() => {
    state.virtuals = [{ providerAlias: "cc", id: "claude-opus-5", target: "cx/gpt-6.3-astra" }];
  });

  it("routes provider-prefixed virtual id to target", async () => {
    expect(await getModelInfo("cc/claude-opus-5")).toEqual({ provider: "codex", model: "gpt-6.3-astra" });
    expect(await getModelInfo("claude/claude-opus-5")).toEqual({ provider: "codex", model: "gpt-6.3-astra" });
  });

  it("routes bare virtual id to target", async () => {
    expect(await getModelInfo("claude-opus-5")).toEqual({ provider: "codex", model: "gpt-6.3-astra" });
  });

  it("supports ids containing a slash", async () => {
    state.virtuals = [
      { providerAlias: "cc", id: "acme/r1", target: "cx/gpt-6.3-astra" },
      { providerAlias: "cc", id: "openai/gpt-4o", target: "cx/gpt-6.3-astra" },
    ];
    expect(await getModelInfo("cc/acme/r1")).toEqual({ provider: "codex", model: "gpt-6.3-astra" });
    expect(await getModelInfo("acme/r1")).toEqual({ provider: "codex", model: "gpt-6.3-astra" });
    expect(await getModelInfo("cc/openai/gpt-4o")).toEqual({ provider: "codex", model: "gpt-6.3-astra" });
    // real provider prefix wins over unprefixed virtual match
    expect(await getModelInfo("openai/gpt-4o")).toEqual({ provider: "openai", model: "gpt-4o" });
  });

  it("leaves other models and other providers alone", async () => {
    expect(await getModelInfo("cc/claude-sonnet-5-5")).toEqual({ provider: "claude", model: "claude-sonnet-5-5" });
    expect(await getModelInfo("cx/claude-opus-5")).toEqual({ provider: "codex", model: "claude-opus-5" });
  });

  it("stops on cycles", async () => {
    state.virtuals = [
      { providerAlias: "cc", id: "a", target: "cx/b" },
      { providerAlias: "cx", id: "b", target: "cc/a" },
    ];
    const info = await getModelInfo("cc/a");
    expect(["a", "b"]).toContain(info.model);
  });
});
