#!/usr/bin/env node
// src/index.ts
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

// ../../packages/api/src/mcp/tools.ts
import { createHash } from "node:crypto";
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
  },
  {
    name: "import_media",
    title: "Impor Media dari URL",
    description: "Mengunduh berkas dari URL publik ke media library organisasi, lalu mengembalikan " + "`media.id` yang bisa dipakai di `create_post`. Inilah cara memasukkan gambar atau " + "video yang dihasilkan alat lain (mis. video hasil generator) — server yang mengunduh, " + "jadi ukuran berkas tidak dibatasi oleh badan request. Batas: 100 MB, tipe gambar/video/" + "audio yang didukung, dan isi berkas diverifikasi lewat magic bytes (bukan sekadar " + "Content-Type yang diklaim). URL harus bisa diakses publik dan tidak boleh mengarah ke " + "jaringan internal.",
    scope: "media:write",
    method: "POST",
    path: "/v1/media/import",
    mode: "body",
    idempotent: true,
    openWorld: true,
    params: {
      url: z2.string().url().max(2048).describe("URL publik berkas gambar/video/audio"),
      name: z2.string().max(200).optional().describe("Nama berkas; default diambil dari URL"),
      folderId: z2.string().nullable().optional().describe("ID folder media, bila ingin dirapikan"),
      idempotencyKey: z2.string().max(255).optional().describe("Opsional. Isi hanya bila memang ingin mengimpor berkas yang sama dua kali dalam 24 jam.")
    }
  },
  {
    name: "create_upload_url",
    title: "URL Unggah Berkas (langkah 1)",
    description: "Mengembalikan URL bertanda tangan untuk menaruh satu berkas LANGSUNG ke storage " + "(langkah 1 dari 2). Pakai ini bila berkasnya ada di mesin Anda dan tidak punya URL " + "publik — mis. video di folder kerja. Setelah menerima responsnya, kirim berkasnya " + "dengan `PUT` ke `uploadUrl` beserta header `Content-Type` yang sama, lalu panggil " + "`confirm_upload` dengan `storageKey`-nya (langkah 2).\n\n" + "Berkas TIDAK lewat Sahabat Kreator, jadi ukurannya boleh besar (hingga 100 MB). URL " + "berlaku 15 menit. `storageKey` ditentukan server di dalam folder organisasi Anda — " + `jangan mengarang kunci sendiri, karena akan ditolak.

` + "Kalau berkasnya sudah punya URL publik, `import_media` lebih sederhana: satu langkah, " + "tanpa perlu menyentuh storage.",
    scope: "media:write",
    method: "POST",
    path: "/v1/media/upload-url",
    mode: "body",
    params: {
      name: z2.string().min(1).max(200).describe("Nama berkas beserta ekstensinya, mis. `nastar.mp4` — dipakai untuk ekstensi kunci"),
      mimeType: z2.string().min(1).max(120).describe("Tipe MIME berkas. Wajib sama dengan `Content-Type` yang Anda kirim saat PUT. " + "Contoh: video/mp4, video/quicktime, image/jpeg, image/png, image/webp."),
      sizeBytes: z2.number().int().positive().optional().describe("Ukuran berkas dalam byte, bila sudah diketahui — ditolak lebih awal bila >100 MB")
    }
  },
  {
    name: "confirm_upload",
    title: "Konfirmasi Unggahan (langkah 2)",
    description: "Mendaftarkan berkas yang sudah Anda taruh di storage sebagai media, dan mengembalikan " + "`media.id` yang bisa dipakai di `create_post` (langkah 2 dari 2).\n\n" + "Server memeriksa ulang berkasnya di storage: ukuran, tipe, dan isi aslinya (magic " + "bytes). Gambar dinormalkan otomatis. Kalau pemeriksaan gagal, tidak ada baris media " + "yang dibuat — jadi `confirm_upload` yang gagal aman untuk diulang setelah berkasnya " + "diperbaiki dan diunggah ulang ke URL yang sama.",
    scope: "media:write",
    method: "POST",
    path: "/v1/media/upload-confirm",
    mode: "body",
    idempotent: true,
    params: {
      storageKey: z2.string().min(1).max(512).describe("Nilai `storageKey` dari respons `create_upload_url` — jangan diubah"),
      name: z2.string().min(1).max(200).describe("Nama tampilan berkas di media library"),
      altText: z2.string().max(1000).nullable().optional().describe("Teks alternatif"),
      durationSeconds: z2.number().int().positive().optional().describe("Durasi video dalam detik. Dipakai validasi batas durasi platform, jadi isi bila tahu."),
      folderId: z2.string().nullable().optional().describe("ID folder media, bila ingin dirapikan")
    }
  },
  {
    name: "create_post",
    title: "Buat / Jadwalkan Post",
    description: "Membuat post untuk satu atau beberapa akun sosial sekaligus. Tanpa `scheduledAt` " + "hasilnya DRAF (tidak tayang sampai diterbitkan); dengan `scheduledAt` post terjadwal " + "dan akan tayang sendiri. Mengembalikan `postGroupId`.\n\n" + "PENTING: teks yang benar-benar tayang ada di `items[].content`, BUKAN di `content` " + "tingkat atas — yang terakhir hanya ringkasan untuk daftar post. Setiap item mewakili " + `satu akun sosial, jadi caption bisa berbeda per platform.

` + "Untuk TikTok, `items[].platformSettings.privacy` WAJIB dan nilainya berbeda per akun: " + "baca daftarnya dari `GET /v1/accounts/{id}/platform-options` lebih dulu, jangan menebak.",
    scope: "posts:write",
    method: "POST",
    path: "/v1/posts",
    mode: "body",
    idempotent: true,
    params: {
      content: z2.string().optional().describe("Ringkasan grup untuk daftar post. Bukan teks yang tayang."),
      scheduledAt: z2.string().nullable().optional().describe("Waktu tayang, ISO 8601 DENGAN offset (mis. 2026-10-11T09:00:00+07:00). " + "Kosongkan untuk draf. Mengisi ini membutuhkan izin organisasi `posts.publish`."),
      timezone: z2.string().optional().describe("Default Asia/Jakarta"),
      productIds: z2.array(z2.string()).optional().describe("ID produk katalog yang ditandai pada post ini"),
      items: z2.array(z2.object({
        socialAccountId: z2.string().describe("ID akun tujuan (dari `list_accounts`)"),
        content: z2.string().optional().describe("Teks yang benar-benar tayang di akun ini"),
        hashtags: z2.array(z2.string()).optional(),
        firstComment: z2.string().nullable().optional().describe("Komentar pertama; tidak semua platform mendukung"),
        mediaIds: z2.array(z2.string()).optional().describe("ID media dari `list_media`, `import_media`, atau `create_upload_url`"),
        platformSettings: z2.record(z2.string(), z2.unknown()).optional().describe("Pengaturan khusus platform. Key yang tidak dikenal diabaikan. " + "TikTok: `privacy` (wajib, per-akun). Instagram: `postType` (`story`). " + "YouTube: `title`, `privacyStatus`, `categoryId` (semua punya default aman). " + "Pinterest: `link` (board melekat pada akun). " + "Facebook: `link`. Threads: `crossreshareToIg`.")
      })).min(1).describe("Satu entri per akun sosial tujuan"),
      idempotencyKey: z2.string().max(255).optional().describe("Opsional. Isi hanya bila memang ingin membuat dua post dengan isi identik " + "dalam 24 jam — tanpa ini, panggilan kedua dianggap ulangan yang pertama.")
    }
  },
  {
    name: "publish_post",
    title: "Terbitkan Post Sekarang",
    description: "Menerbitkan post group SEKARANG ke semua akun tujuannya yang masih bisa diterbitkan " + "(status draf/terjadwal/gagal). Ini aksi yang TIDAK BISA DITARIK: begitu tayang di akun " + `sosial yang sungguhan, membatalkannya harus dilakukan manual di platform itu.

` + "Post yang sudah tayang tidak diproses ulang — memanggil tool ini dua kali aman dan " + "panggilan kedua menjawab bahwa tidak ada post yang bisa diterbitkan. Balasannya berisi " + "hitungan `queued`, `published`, `processing`, `deferred`, dan `failed`; `deferred` " + "berarti post tertahan batas harian platform dan akan tayang sendiri, jadi JANGAN " + "menganggapnya gagal.",
    scope: "posts:publish",
    method: "POST",
    path: "/v1/posts/{id}/publish",
    idempotent: true,
    destructive: true,
    openWorld: true,
    params: { id: z2.string().describe("Post group ID dari `create_post`") }
  },
  {
    name: "retry_post",
    title: "Ulangi Publish yang Gagal",
    description: "Mengantrekan ulang post yang gagal tayang. Hanya berlaku untuk post yang gagal di " + "pipeline jembatan (memiliki `platformPostId`); post dengan status lain ditolak. " + "Seperti `publish_post`, ini menerbitkan konten yang sungguhan.",
    scope: "posts:publish",
    method: "POST",
    path: "/v1/posts/{id}/retry",
    idempotent: true,
    destructive: true,
    openWorld: true,
    params: { id: z2.string().describe("Post group ID") }
  },
  {
    name: "delete_post",
    title: "Hapus Post",
    description: "Menghapus post group dari Sahabat Kreator, membatalkan jadwal publish yang masih " + `tertunda, dan membatalkan jadwal di pipeline platform bila post sudah masuk ke sana.

` + "Tidak menghapus konten yang SUDAH tayang di platform — untuk itu hapus manual di " + "platformnya. Tindakan ini tidak bisa dibatalkan dari sini.",
    scope: "posts:write",
    method: "DELETE",
    path: "/v1/posts/{id}",
    openWorld: true,
    params: { id: z2.string().describe("Post group ID") }
  },
  {
    name: "create_automation",
    title: "Buat Automation",
    description: "Membuat aturan automation: satu atau beberapa pemicu kata pada DM atau komentar, dan " + "aksi balasan (teks tetap atau balasan AI). Butuh fitur plan `automation`.\n\n" + "Perhatikan: dua aturan dengan pemicu sama akan membalas DUA KALI, jadi periksa " + "`list_automation` lebih dulu sebelum menambah. Aturan dibuat aktif secara default; " + "kirim `isActive: false` untuk menyiapkannya tanpa menjalankannya.",
    scope: "automation:write",
    method: "POST",
    path: "/v1/automation",
    mode: "body",
    idempotent: true,
    openWorld: true,
    params: {
      name: z2.string().min(1).max(100).describe("Nama aturan"),
      description: z2.string().max(500).optional(),
      source: z2.enum(["dm", "comment"]).describe("Dari mana pemicunya dibaca"),
      socialAccountId: z2.string().nullable().optional().describe("Batasi ke satu akun; kosongkan untuk semua akun"),
      triggers: z2.array(z2.string().min(1).max(50)).min(1).max(20).describe("Kata pemicu (dicocokkan setelah di-trim dan di-lowercase)"),
      action: z2.discriminatedUnion("type", [
        z2.object({
          type: z2.literal("reply"),
          message: z2.string().min(1).max(1000).describe("Teks balasan tetap")
        }),
        z2.object({
          type: z2.literal("ai_reply"),
          tone: z2.enum(["ramah", "profesional", "lucu"]).optional().describe("Default ramah"),
          delayMinutes: z2.number().min(0).max(30).optional().describe("Jeda sebelum membalas (default 2). Jeda bukan sekadar sopan: ia memberi " + "jendela untuk membatalkan bila pelanggan sudah dibalas manual."),
          dryRun: z2.boolean().optional().describe("true = hanya membuat draf balasan tanpa mengirim. Pakai ini lebih dulu " + "untuk memeriksa mutu balasan sebelum aturan benar-benar mengirim.")
        })
      ]).describe("Aksi yang dijalankan saat pemicu cocok"),
      isActive: z2.boolean().optional().describe("Default true")
    }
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
    destructiveHint: !readOnly && (tool.destructive ?? (tool.method === "DELETE" || tool.method === "PATCH")),
    idempotentHint: readOnly || tool.idempotent === true,
    openWorldHint: tool.openWorld ?? false
  };
}
function assertToolScope(tool, scopes) {
  if (tool.scope && !scopes.includes(tool.scope)) {
    throw new Error(`Token tidak punya scope "${tool.scope}" — buat key dengan scope tersebut di Settings → API.`);
  }
}
function canonicalJson(value) {
  if (value === null)
    return "null";
  if (Array.isArray(value))
    return `[${value.map(canonicalJson).join(",")}]`;
  if (typeof value === "object") {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}
function deriveIdempotencyKey(toolName, args) {
  return createHash("sha256").update(`${toolName}
${canonicalJson(args)}`, "utf8").digest("hex");
}
var IDEMPOTENCY_HEADER = "idempotency-key";
var CLIENT_ONLY_PARAMS = new Set(["idempotencyKey"]);
function buildToolRequest(tool, args = {}) {
  let path = tool.path;
  const query = [];
  const pathParams = new Set;
  const useBody = tool.mode === "body" || tool.method !== "GET";
  for (const [key, value] of Object.entries(args)) {
    if (value === undefined)
      continue;
    if (CLIENT_ONLY_PARAMS.has(key))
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
  const bodyEntries = isBody ? Object.entries(args).filter(([key, value]) => !pathParams.has(key) && !CLIENT_ONLY_PARAMS.has(key) && value !== undefined) : undefined;
  const body = bodyEntries && bodyEntries.length > 0 ? Object.fromEntries(bodyEntries) : undefined;
  const headers = tool.idempotent ? idempotencyHeaders(tool, args) : undefined;
  return {
    path,
    ...body ? { body } : {},
    ...headers ? { headers } : {}
  };
}
function idempotencyHeaders(tool, args) {
  const forced = args.idempotencyKey;
  const key = typeof forced === "string" && forced.trim().length > 0 ? forced.trim().slice(0, 255) : deriveIdempotencyKey(tool.name, args);
  return { [IDEMPOTENCY_HEADER]: key };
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
  const { path, body, headers } = buildToolRequest(tool, args);
  const res = await fetch(`${SERVER_URL}${path}`, {
    method: tool.method,
    headers: {
      authorization: `Bearer ${API_KEY}`,
      ...body ? { "content-type": "application/json" } : {},
      ...headers ?? {}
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
function findToolOrThrow(name) {
  const tool = MCP_TOOLS.find((t) => t.name === name);
  if (!tool)
    throw new Error(`MCP_TOOLS tidak punya tool ${name}`);
  return tool;
}
var PING_TOOL = findToolOrThrow("ping");
async function fetchScopes() {
  const ping = await callV1(PING_TOOL, {}, []);
  return ping.key?.scopes ?? [];
}
var SCOPE_REFRESH_MS = 30000;
async function main() {
  const server = new McpServer({
    name: "sahabatkreator",
    version: "1.1.0"
  });
  const registered = new Set;
  let scopes = null;
  let lastFetch = 0;
  function registerTool(tool) {
    if (registered.has(tool.name))
      return;
    registered.add(tool.name);
    const schema = tool.params ? z3.object(tool.params) : z3.object({}).describe("tanpa parameter");
    server.registerTool(tool.name, {
      title: tool.title,
      description: tool.description,
      inputSchema: schema.shape,
      annotations: toolAnnotations(tool)
    }, async (args) => {
      try {
        const current = await refreshScopes();
        const result = await callV1(tool, args, current);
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
  async function refreshScopes() {
    if (scopes && Date.now() - lastFetch < SCOPE_REFRESH_MS)
      return scopes;
    const fresh = await fetchScopes();
    lastFetch = Date.now();
    scopes = fresh;
    let added = false;
    for (const tool of visibleTools(fresh)) {
      if (registered.has(tool.name))
        continue;
      registerTool(tool);
      added = true;
    }
    if (added && registered.size > 1)
      server.sendToolListChanged();
    return fresh;
  }
  let initialScopes = [];
  try {
    initialScopes = await refreshScopes();
  } catch (e) {
    console.error(`[mcp] Token belum bisa diverifikasi: ${e.message}
` + "[mcp] Tool akan muncul begitu verifikasi berhasil — periksa SAHABATKREATOR_API_KEY dan SERVER_URL.");
  }
  registerTool(PING_TOOL);
  const transport = new StdioServerTransport;
  await server.connect(transport);
  const timer = setInterval(() => {
    refreshScopes().catch(() => {});
  }, SCOPE_REFRESH_MS);
  timer.unref();
  console.error(`[mcp] Sahabat Kreator MCP server berjalan (${registered.size} tool, scope token: ${initialScopes.join(", ") || "belum terverifikasi"})`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
