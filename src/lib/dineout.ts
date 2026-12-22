// Query the Patia / KIIT area only. No profile fields, identities, or device location.
export function searchCall(cuisine: string) {
  return {
    jsonrpc: "2.0",
    id: 2,
    method: "tools/call",
    params: {
      name: "search_restaurants_dineout",
      arguments: { query: cuisine, latitude: 20.355, longitude: 85.819 },
    },
  };
}
function object(x: unknown): Record<string, unknown> {
  return x && typeof x === "object" ? (x as Record<string, unknown>) : {};
}
export function readPlaces(value: unknown) {
  const result = object(value);
  if (result.isError) throw Error("Dineout tool error");
  let payload = object(result.structuredContent || result);
  if (!payload.data && !payload.restaurants && Array.isArray(result.content)) {
    for (const item of result.content) {
      try {
        const p = object(JSON.parse(String(item.text)));
        if (p.data || p.restaurants) {
          payload = p;
          break;
        }
      } catch {
        continue;
      }
    }
  }
  const rows = object(payload.data || payload).restaurants;
  if (!Array.isArray(rows) || payload.success === false)
    throw Error("Unexpected search result");
  return rows
    .filter((p) => typeof p?.name === "string")
    .map((p) => ({
      name: String(p.name).slice(0, 90),
      area: String(p.locality || p.area || "Bhubaneswar").slice(0, 70),
      cost: String(p.costForTwo || "Price unknown").slice(0, 40),
    }));
}
export async function liveSearch(token: string, cuisine: string) {
  let session = "",
    version = "2025-03-26";
  async function rpc(body: {
    id?: number;
    method: string;
    params: object;
    jsonrpc: string;
  }) {
    const r = await fetch("https://mcp.swiggy.com/dineout", {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(14000),
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Authorization: "Bearer " + token,
        ...(session ? { "mcp-session-id": session } : {}),
        "MCP-Protocol-Version": version,
      },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw Error(r.status === 401 ? "reauth" : "Search unavailable");
    session = r.headers.get("mcp-session-id") || session;
    if (!body.id) return;
    if (r.headers.get("content-type")?.includes("event-stream") && r.body) {
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let stream = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          stream += value;
          const lines = stream.split(/\r?\n/);
          stream = lines.pop() || "";
          for (const line of lines)
            if (line.startsWith("data:")) {
              const msg = JSON.parse(line.slice(5));
              if (msg.id === body.id) return msg.result;
            }
        }
      } finally {
        await reader.cancel();
      }
      throw Error("Empty response");
    }
    return (await r.json()).result;
  }
  const init = await rpc({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: version,
      capabilities: {},
      clientInfo: { name: "TasteTwin", version: "1.0.0" },
    },
  });
  version = init.protocolVersion || version;
  await rpc({
    jsonrpc: "2.0",
    method: "notifications/initialized",
    params: {},
  });
  return readPlaces(await rpc(searchCall(cuisine))).slice(0, 5);
}
