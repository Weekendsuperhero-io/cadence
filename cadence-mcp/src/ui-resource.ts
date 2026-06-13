/**
 * The widget-delivery seam. ALL of the "how does the HTML reach the host" decision lives here,
 * so swapping delivery never touches the renderer (`render.ts`) or the tool handler (`index.ts`).
 *
 * v1 strategy — `@mcp-ui/server` `createUIResource` with the **MCP Apps adapter** enabled. This
 * host (the gateway) renders `text/html;profile=mcp-app` resources (confirmed live: GitHub's
 * `ui://github-mcp-server/get-me`, the Weather chart). The mcpApps adapter makes `createUIResource`
 * emit exactly that MIME type and inject the host bridge, while the HTML (data baked in) still
 * travels in `resource.text`. No JS of our own, no external fetch.
 *
 * Fallbacks if a host ignores this (validate in the MCP Inspector first):
 *   1. Drop the adapter → plain `text/html` rawHtml (mcp-ui's lowest common denominator).
 *   2. Register a `ui://cadence/result` template via `@modelcontextprotocol/ext-apps/server`
 *      (already present transitively) and read tool output through the bridge.
 * Either is a one-file change here.
 */
import { createUIResource, type UIResource } from "@mcp-ui/server";

export const RESULT_URI = "ui://cadence/result" as const;

/** Wrap a self-contained HTML document as an MCP-Apps UI resource for the tool result. */
export function buildWidget(html: string): UIResource {
  return createUIResource({
    uri: RESULT_URI,
    content: { type: "rawHtml", htmlString: html },
    encoding: "text",
    adapters: { mcpApps: { enabled: true } },
  });
}
