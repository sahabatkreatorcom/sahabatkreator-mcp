#!/usr/bin/env node
// src/index.ts
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

// ../../packages/api/src/mcp/tools.ts
import { z as z2 } from "zod";

// ../../packages/api/src/public-api/platforms.ts
import { z } from "zod";
var PlatformEnum = z.enum([
  "instagram",
  "instagram_standalone",
  "facebook",
  "threads",
  "tiktok",
  "youtube",
  "pinterest",
  "linkedin",
  "linkedin_org",
  "bluesky",
  "google_business"
]);

// ../../packages/api/src/mcp/tools.ts
var MCP_TOOLS = [
  {
    name: "ping",
    title: "Cek Koneksi & Token",
    description: "Cek koneksi & validitas token Sahabat Kreator.",
    scope: "",
    method: "GET",
    path: "/v1/ping"
  },
  {
    name: "list_accounts",
    title: "Daftar Akun Sosial Media",
    description: "Daftar akun sosial media organisasi (status koneksi).",
    scope: "accounts:read",
    method: "GET",
    path: "/v1/accounts"
  },
  {
    name: "list_posts",
    title: "Daftar Post",
    description: "Daftar post (draft, terjadwal, sudah tayang).",
    scope: "posts:read",
    method: "GET",
    path: "/v1/posts",
    params: {
      status: z2.string().optional().describe("Filter status: draft|scheduled|published|failed"),
      page: z2.number().optional().describe("Halaman (default 1)"),
      perPage: z2.number().optional().describe("Item per halaman (default 50, max 100)")
    }
  },
  {
    name: "get_post",
    title: "Detail Post",
    description: "Detail satu post group berdasarkan ID.",
    scope: "posts:read",
    method: "GET",
    path: "/v1/posts/{id}",
    params: { id: z2.string().describe("Post group ID") }
  },
  {
    name: "analytics_overview",
    title: "Ringkasan Performa",
    description: "Ringkasan performa (followers, engagement) periode terakhir.",
    scope: "analytics:read",
    method: "GET",
    path: "/v1/analytics/overview",
    params: { days: z2.number().optional().describe("Jumlah hari (default 30)") }
  },
  {
    name: "analytics_top_posts",
    title: "Post Paling Berperforma",
    description: "Post dengan engagement tertinggi.",
    scope: "analytics:read",
    method: "GET",
    path: "/v1/analytics/top-posts",
    params: { limit: z2.number().optional().describe("Jumlah post (default 10)") }
  },
  {
    name: "report_summary",
    title: "Ringkasan Laporan",
    description: "Ringkasan laporan periode (post, engagement, goals).",
    scope: "reports:read",
    method: "GET",
    path: "/v1/reports/summary"
  },
  {
    name: "list_media",
    title: "Daftar Media",
    description: "Daftar media library organisasi.",
    scope: "media:read",
    method: "GET",
    path: "/v1/media"
  },
  {
    name: "render_manifest",
    title: "Daftar Hasil Render",
    description: "Daftar hasil render video yang sudah selesai.",
    scope: "renders:read",
    method: "GET",
    path: "/v1/renders/manifest"
  },
  {
    name: "ai_caption",
    title: "Generate Caption AI",
    description: "Generate caption + hashtag dari prompt (mengonsumsi kredit AI).",
    scope: "ai:write",
    method: "POST",
    path: "/v1/ai/caption",
    mode: "body",
    openWorld: true,
    params: {
      prompt: z2.string().min(3).describe("Topik/deskripsi konten"),
      platform: PlatformEnum.describe("Platform target"),
      tone: z2.enum(["santai", "profesional", "lucu", "inspiratif", "promosi"]).optional().describe("Gaya bahasa (default santai)")
    }
  },
  {
    name: "ai_hashtag",
    title: "Generate Hashtag AI",
    description: "Generate hashtag dari prompt (mengonsumsi kredit AI).",
    scope: "ai:write",
    method: "POST",
    path: "/v1/ai/hashtag",
    mode: "body",
    openWorld: true,
    params: {
      prompt: z2.string().min(3).describe("Topik konten"),
      platform: z2.string().describe("Platform target"),
      count: z2.number().optional().describe("Jumlah hashtag (default 10)")
    }
  },
  {
    name: "trends",
    title: "Tren Google Indonesia",
    description: "Tren harian Google Indonesia.",
    scope: "ai:read",
    method: "GET",
    path: "/v1/trends",
    openWorld: true,
    params: { limit: z2.number().optional().describe("Jumlah tren (default 20)") }
  },
  {
    name: "list_automation",
    title: "Daftar Automation",
    description: "Daftar aturan automation organisasi.",
    scope: "automation:read",
    method: "GET",
    path: "/v1/automation"
  },
  {
    name: "webhook_deliveries",
    title: "Riwayat Pengiriman Webhook",
    description: "Audit pengiriman webhook keluar organisasi.",
    scope: "webhooks:read",
    method: "GET",
    path: "/v1/webhooks/deliveries"
  }
];
function visibleTools(scopes) {
  return MCP_TOOLS.filter((tool) => !tool.scope || scopes.includes(tool.scope));
}
function toolAnnotations(tool) {
  const readOnly = tool.scope === "" || tool.scope.endsWith(":read");
  return {
    title: tool.title,
    readOnlyHint: readOnly,
    destructiveHint: !readOnly && (tool.method === "DELETE" || tool.method === "PATCH"),
    idempotentHint: readOnly,
    openWorldHint: tool.openWorld ?? false
  };
}
function assertToolScope(tool, scopes) {
  if (tool.scope && !scopes.includes(tool.scope)) {
    throw new Error(`Token tidak punya scope "${tool.scope}" — buat key dengan scope tersebut di Settings → API.`);
  }
}
function buildToolRequest(tool, args = {}) {
  let path = tool.path;
  const query = [];
  const pathParams = new Set;
  const useBody = tool.mode === "body" || tool.method !== "GET";
  for (const [key, value] of Object.entries(args)) {
    if (value === undefined)
      continue;
    if (path.includes(`{${key}}`)) {
      path = path.replace(`{${key}}`, encodeURIComponent(String(value)));
      pathParams.add(key);
    } else if (!useBody) {
      query.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  }
  if (query.length)
    path += `?${query.join("&")}`;
  const isBody = useBody && tool.method !== "DELETE";
  const body = isBody ? Object.fromEntries(Object.entries(args).filter(([key, value]) => !pathParams.has(key) && value !== undefined)) : undefined;
  return body ? { path, body } : { path };
}

// src/index.ts
import { z as z3 } from "zod";
var SERVER_URL = process.env.SERVER_URL ?? "http://localhost:3000";
var API_KEY = process.env.SAHABATKREATOR_API_KEY ?? process.argv[2];
if (!API_KEY) {
  console.error("SAHABATKREATOR_API_KEY belum diset (env atau arg pertama). Buat key di Settings → API.");
  process.exit(1);
}
async function callV1(tool, args, scopes) {
  assertToolScope(tool, scopes);
  const { path, body } = buildToolRequest(tool, args);
  const res = await fetch(`${SERVER_URL}${path}`, {
    method: tool.method,
    headers: {
      authorization: `Bearer ${API_KEY}`,
      ...body ? { "content-type": "application/json" } : {}
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`${tool.method} ${path} → ${res.status}: ${text.slice(0, 200)}`);
  }
  if (!res.ok) {
    const message = json.message;
    throw new Error(`${tool.method} ${path} → ${res.status}: ${message ?? text.slice(0, 200)}`);
  }
  return json;
}
async function main() {
  let scopes = [];
  try {
    const pingTool = MCP_TOOLS.find((t) => t.name === "ping");
    if (!pingTool)
      throw new Error("tool ping tidak ditemukan di MCP_TOOLS");
    const ping = await callV1(pingTool, {}, []);
    scopes = ping.key?.scopes ?? [];
  } catch (e) {
    console.error("Gagal memverifikasi token:", e.message);
    process.exit(1);
  }
  const server = new McpServer({
    name: "sahabatkreator",
    version: "1.0.0"
  });
  const tools = visibleTools(scopes);
  for (const tool of tools) {
    const schema = tool.params ? z3.object(tool.params) : z3.object({}).describe("tanpa parameter");
    server.registerTool(tool.name, {
      title: tool.title,
      description: tool.description,
      inputSchema: schema.shape,
      annotations: toolAnnotations(tool)
    }, async (args) => {
      try {
        const result = await callV1(tool, args, scopes);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2)
            }
          ]
        };
      } catch (e) {
        return {
          content: [{ type: "text", text: `Error: ${e.message}` }],
          isError: true
        };
      }
    });
  }
  const transport = new StdioServerTransport;
  await server.connect(transport);
  console.error(`[mcp] Sahabat Kreator MCP server berjalan (${tools.length} tool, scope token: ${scopes.join(", ") || "none"})`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
