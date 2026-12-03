#!/usr/bin/env node
// src/index.ts
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

// ../../packages/api/src/mcp/tools.ts
import { createHash } from "node:crypto";

// ../../packages/db/src/automation-reply.ts
var AUTOMATION_REPLY_LIMITS = {
  maxButtons: 3,
  maxButtonTitle: 20,
  maxButtonText: 640,
  maxMessage: 1000,
  maxElements: 10,
  maxElementTitle: 80,
  maxElementSubtitle: 80,
  maxButtonsPerElement: 3,
  maxPostbackPayload: 200
};

// ../../packages/api/src/mcp/tools.ts
import { z as z2 } from "zod";

// ../../packages/api/src/public-api/platform-settings.ts
var PLATFORM_SETTINGS_DESCRIPTION = [
  "Pengaturan khusus platform. Key yang tidak dikenal diabaikan, jadi aman mengirim objek kosong.",
  "",
  '- **tiktok** — `privacy` (wajib **kecuali** saat `postMode` = `"inbox"`; ' + "**nilai yang sah berbeda per akun**, jadi baca daftarnya lewat " + "`GET /v1/accounts/{id}/platform-options` — tool MCP `get_platform_options` — " + "jangan menebak), " + "`allowComment`, " + "`allowDuet`, `allowStitch` (boolean), `isAigc` (label konten dibuat/diedit AI), " + "`title` (maks 90), `autoAddMusic` " + "(**hanya post foto**; post video tidak bisa memakai musik dari API — pilih `postMode` " + '`"inbox"` dan atur musiknya di app TikTok), ' + "`disclosure` + `brandOrganic` / `brandContent` (konten komersial). " + "`musicConsent` juga diterima, tapi ia hanya **deklarasi audit** — disimpan di " + "`platform_settings` dan TIDAK dikirim ke TikTok, karena Content Posting API tidak " + "punya field tersebut. Isinya tidak mengubah hasil publish.",
  '  - `postMode`: `"direct"` (bawaan) atau `"inbox"`. Dengan `"inbox"`, konten ' + "dikirim ke inbox akun TikTok itu dan **user yang mempostingnya di app TikTok** — " + "bukan kita. Di app, konten itu **dibuka lewat notifikasi di tab Kotak Masuk " + "(Inbox)**; TikTok mensyaratkan user mengetuk notifikasi itu untuk masuk ke " + "editornya, jadi sampaikan letaknya ke user Anda — tanpa itu ia akan mengira " + "kontennya hilang. Notifikasi itu juga bisa **tertunda** (terpantau sampai " + "sekitar 1,5 jam meski status TikTok sudah final), jadi beri tahu user untuk " + "**menunggu, bukan mengirim ulang** — kuota 5 draft menunggu per 24 jam mudah " + "habis kalau ia mengulang. Jalur ini untuk alur **kirim cepat dari dashboard, " + "selesaikan di " + "app**: musik, efek, cover, dan stiker tidak bisa diatur lewat API, jadi kalau " + "kontenmu butuh itu, `inbox` lebih tepat daripada `direct`. Post seperti ini " + "berstatus `inbox` — **bukan** " + "`published` — dan `platformPostUrl` tetap `null` karena belum ada post yang bisa " + "ditautkan. Batas TikTok: 5 draft menunggu per 24 jam per akun. Berlaku untuk **video " + "maupun foto**, tapi konsekuensinya berbeda dan jangan disamakan: pada **video**, " + "endpoint inbox tidak punya `post_info` sama sekali sehingga `privacy`, `allow*`, " + "`disclosure`, `isAigc`, `autoAddMusic`, dan **caption tidak dikirim** — user menulis " + "captionnya lagi " + "di app; pada **foto**, TikTok mendukung `title`/`description` di jalur upload sehingga " + "**caption ikut terkirim**, sedangkan `privacy`, `allow*`, `disclosure`, dan " + "`autoAddMusic` tidak. Nilai mentah TikTok (`DIRECT_POST` / `MEDIA_UPLOAD`) juga " + "diterima.",
  '- **instagram**, **instagram_standalone** — `postType`: `"story"` untuk story.',
  "- **youtube** — `title`, `privacyStatus`, `categoryId`, `madeForKids`, " + "`containsSyntheticMedia` (label konten sintetis/AI). Semua punya nilai bawaan yang " + "aman, jadi boleh dikosongkan.",
  "- **pinterest** — `boardId` (ID board angka, **wajib**) dan `link` (URL tujuan). Sejak " + "2 Des 2026 satu akun Pinterest dihubungkan sekali (bukan satu baris per board), jadi " + "board tujuan dipilih per Pin. Adapter juga membaca `title` (default: potongan `content`) " + "dan `coverImageUrl` (khusus video) bila Anda mengirimnya. Akun yang dihubungkan SEBELUM " + "perubahan itu masih punya board bawaan, sehingga `boardId` boleh dikosongkan di sana. " + "Nilai non-angka ditolak `pinterest_invalid_board`; tanpa board sama sekali publish " + "gagal `pinterest_no_board`.",
  '- **google_business** — `topicType` (default `"STANDARD"`) dan `scheduledAt`. ' + "**Lokasi tidak diatur di sini** — ia melekat pada akun dan harus dipilih di dashboard; " + "tanpa itu publish gagal `gbp_location_required`.",
  "- **facebook** — `link` (URL), `mentions` (array ID Page).",
  "- **threads** — `crossreshareToIg` (boolean), `locationId`, `locationName` " + "(label lokasi — hanya dipakai UI saat post dibuka lagi untuk diedit; " + "adapter publish memakai `locationId`)."
].join(`
`);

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
var AiPlatformEnum = z.enum([
  "instagram",
  "facebook",
  "tiktok",
  "youtube",
  "linkedin",
  "linkedin_org",
  "pinterest",
  "threads",
  "x"
]);
var TrendIdeaPlatformEnum = z.enum([
  "instagram",
  "facebook",
  "tiktok",
  "youtube",
  "linkedin",
  "pinterest",
  "threads",
  "x"
]);

// ../../packages/api/src/mcp/tools.ts
var automationActionParam = z2.discriminatedUnion("type", [
  z2.object({
    type: z2.literal("reply"),
    message: z2.string().max(AUTOMATION_REPLY_LIMITS.maxMessage).describe("Teks balasan tetap. Boleh memakai placeholder {{username}}, {{name}}, " + "dan {{keyword}}. Wajib diisi, kecuali bila memakai rich.kind " + '"carousel" yang isinya sudah ada di kartu.'),
    rich: z2.discriminatedUnion("kind", [
      z2.object({
        kind: z2.literal("button"),
        buttons: z2.array(z2.discriminatedUnion("type", [
          z2.object({
            type: z2.literal("web_url"),
            title: z2.string().max(AUTOMATION_REPLY_LIMITS.maxButtonTitle),
            url: z2.string().describe("Wajib diawali https://")
          }),
          z2.object({
            type: z2.literal("postback"),
            title: z2.string().max(AUTOMATION_REPLY_LIMITS.maxButtonTitle),
            payload: z2.string().max(AUTOMATION_REPLY_LIMITS.maxPostbackPayload).describe("Nilai yang dikirim balik ke webhook Anda sebagai event " + "messaging_postbacks saat tombol ditekan. Bukan teks yang " + "dibaca pelanggan — pakai kunci yang bisa Anda cocokkan " + "sendiri, mis. harga-paket-b.")
          })
        ])).min(1).max(AUTOMATION_REPLY_LIMITS.maxButtons).describe(`Maksimal ${AUTOMATION_REPLY_LIMITS.maxButtons} tombol`)
      }),
      z2.object({
        kind: z2.literal("carousel"),
        elements: z2.array(z2.object({
          title: z2.string().max(AUTOMATION_REPLY_LIMITS.maxElementTitle),
          subtitle: z2.string().max(AUTOMATION_REPLY_LIMITS.maxElementSubtitle).optional(),
          imageUrl: z2.string().optional().describe("URL gambar kartu; boleh URL eksternal, wajib https://"),
          buttons: z2.array(z2.discriminatedUnion("type", [
            z2.object({
              type: z2.literal("web_url"),
              title: z2.string().max(AUTOMATION_REPLY_LIMITS.maxButtonTitle),
              url: z2.string()
            }),
            z2.object({
              type: z2.literal("postback"),
              title: z2.string().max(AUTOMATION_REPLY_LIMITS.maxButtonTitle),
              payload: z2.string().max(AUTOMATION_REPLY_LIMITS.maxPostbackPayload)
            })
          ])).min(1).max(AUTOMATION_REPLY_LIMITS.maxButtonsPerElement).optional()
        })).min(1).max(AUTOMATION_REPLY_LIMITS.maxElements).describe(`Maksimal ${AUTOMATION_REPLY_LIMITS.maxElements} kartu. Satu kartu = ` + 'bentuk "gambar + tombol" di Instagram.')
      })
    ]).optional().describe('Tombol atau kartu pada balasan. HANYA untuk source: "dm" — balasan ' + 'komentar hanya bisa teks, jadi source: "comment" + rich ditolak 400.')
  }),
  z2.object({
    type: z2.literal("ai_reply"),
    tone: z2.enum(["ramah", "profesional", "lucu"]).optional().describe("Default ramah"),
    delayMinutes: z2.number().min(0).max(30).optional().describe("Jeda sebelum membalas (default 2). Jeda bukan sekadar sopan: ia memberi " + "jendela untuk membatalkan bila pelanggan sudah dibalas manual."),
    dryRun: z2.boolean().optional().describe("true = hanya membuat draf balasan tanpa mengirim. Pakai ini lebih dulu " + "untuk memeriksa mutu balasan sebelum aturan benar-benar mengirim.")
  }),
  z2.object({
    type: z2.literal("comment_to_dm"),
    message: z2.string().max(2000).describe("Teks DM yang dikirim ke penulis komentar. Hanya sah untuk source: " + '"comment" — server menolak pasangan lain.')
  }),
  z2.object({
    type: z2.literal("enroll_sequence"),
    sequenceId: z2.string().min(1).describe("ID sequence tujuan (dari list_sequences). Sequence harus berjalan di kanal " + "yang berpasangan dengan akun aturan ini.")
  }),
  z2.object({
    type: z2.literal("award_points"),
    points: z2.number().int().min(1).max(1e6).describe("Jumlah poin yang diberikan")
  })
]).describe("Aksi yang dijalankan saat pemicu cocok");
var MCP_TOOLS = [
  {
    name: "ping",
    title: "Cek Koneksi & Token",
    description: "Cek sambungan & validitas token: membuktikan key hidup, menyebut kemampuannya " + "(`scopes`), dan mengembalikan waktu server. Ini uji sambungan — bukan cara tahu " + `sedang terhubung sebagai siapa.

` + "Untuk identitas (nama/email user, organisasi, logo, role) pakai `get_me`.",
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
    name: "get_account",
    title: "Detail Satu Akun Sosial",
    description: "Satu akun sosial — bentuknya sama persis dengan item di `list_accounts`. Pakai ini saat " + "sudah memegang satu `accountId` (mis. dari `create_post`): membaca seluruh daftar hanya " + `untuk satu baris membuat jawabannya jauh lebih besar daripada yang dibutuhkan.

` + "Berguna untuk memeriksa `isConnected`/`needsReconnect` sebelum menjadwalkan post: akun " + "yang tokennya dicabut tetap ada di daftar, tetapi publish-nya akan gagal.",
    scope: "accounts:read",
    method: "GET",
    path: "/v1/accounts/{id}",
    params: { id: z2.string().describe("ID akun dari `list_accounts`") }
  },
  {
    name: "get_me",
    title: "Identitas Token",
    description: "Siapa yang sedang terhubung: user pembuat API key (nama, email, avatar), organisasi " + "yang diwakilinya (nama, slug, logo, role), dan scope key itu. Tanpa scope — sama seperti " + "`ping` — karena ini identitas token itu sendiri, bukan data organisasi. `ping` sengaja " + `TIDAK memuat user; jangan dipakai untuk pertanyaan ini.

` + "Pakai untuk memastikan key yang dipasang memang milik organisasi yang dimaksud sebelum " + 'melakukan tindakan destruktif, dan untuk menampilkan "terhubung sebagai …" ke pengguna.',
    scope: "",
    method: "GET",
    path: "/v1/me"
  },
  {
    name: "account_statistic",
    title: "Statistik Akun",
    description: "Statistik agregat satu akun yang terhubung lewat bridge (follower, jumlah post, " + "jumlah pesan). Dua jawaban yang bukan kegagalan: akun yang tidak terhubung lewat " + "bridge dijawab 400, dan platform yang tidak menyediakan statistik (Page Facebook, " + "channel YouTube) menjawab `unsupported: true` dengan `statistic: null`. Jangan " + "mengulangnya.",
    scope: "accounts:read",
    method: "GET",
    path: "/v1/accounts/{id}/statistic",
    openWorld: true,
    params: { id: z2.string().describe("ID akun dari `list_accounts`") }
  },
  {
    name: "get_platform_options",
    title: "Pengaturan Platform per Akun",
    description: "Nilai pengaturan yang SAH untuk satu akun — terutama `privacy` TikTok, yang " + "daftar opsinya berbeda per akun dan tidak bisa ditebak. Panggil tool ini SEBELUM " + "`create_post` untuk akun TikTok: tanpa nilai privacy yang sah, publish ditolak " + "`privacy_level_option_mismatch` (dan untuk post terjadwal baru ketahuan saat " + "jadwalnya menyala).",
    scope: "accounts:read",
    method: "GET",
    path: "/v1/accounts/{id}/platform-options",
    openWorld: true,
    params: { id: z2.string().describe("ID akun dari `list_accounts`") }
  },
  {
    name: "disconnect_account",
    title: "Putuskan Akun Sosial Media",
    description: "Memutus satu akun sosial dari organisasi. Tindakan INI TIDAK BISA DIBATALKAN: " + "semua post akun ini ikut terhapus (cascade), post_group yang jadi kosong dibersihkan, " + "aturan automation yang menyasar akun ini dinonaktifkan, dan akun bridge dicabut dari " + "Repliz. Butuh scope `accounts:disconnect` DAN permission organisasi " + "`accounts.disconnect`; scope API tidak menggantikan izin org.\n\n" + "Wajib kirim `confirmUsername` sama persis dengan `username` dari `list_accounts`. " + "Salah ketik ditolak 400 sebelum ada yang dihapus. Untuk berhenti sementara tanpa " + `menghapus post, matikan jadwal/post akun itu lewat tool post — jangan memutus akunnya.

` + "AMAN DIULANG: memanggil ulang untuk akun yang sudah diputus menjawab `ok` dengan " + "`alreadyDisconnected: true`, bukan `404`. Retry setelah timeout tidak berubah jadi " + "kegagalan palsu; `404` hanya untuk id yang tidak pernah diputus di organisasi ini.",
    scope: "accounts:disconnect",
    method: "DELETE",
    path: "/v1/accounts/{id}",
    mode: "body",
    destructive: true,
    openWorld: true,
    params: {
      id: z2.string().describe("ID akun dari `list_accounts`"),
      confirmUsername: z2.string().min(1).describe("Username akun persis seperti yang tampil di `list_accounts`")
    }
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
    name: "analytics_timeseries",
    title: "Deret Waktu Performa",
    description: "Snapshot metrik per hari (chart pertumbuhan) untuk satu rentang. Saring per platform " + "atau per akun bila ingin deret yang bersih; tanpa filter, hasilnya gabungan.",
    scope: "analytics:read",
    method: "GET",
    path: "/v1/analytics/timeseries",
    params: {
      days: z2.number().int().min(1).max(365).optional().describe("Jumlah hari ke belakang (default 30, maks 365)"),
      platform: z2.string().optional().describe("Saring satu platform, mis. instagram"),
      accountId: z2.string().optional().describe("Saring satu akun dari `list_accounts`")
    }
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
    name: "create_carousel",
    title: "Buat Karusel",
    description: "Membuat job render karusel (3–10 slide). Job berjalan async: respons berisi " + "`jobId`, lalu poll `get_carousel` sampai selesai. Tanpa `slides`, outline dibuat " + "AI dan memakai kredit AI. Butuh konfigurasi server; bila belum, jawabannya `503` " + "fitur belum tersedia — bukan kegagalan permintaan.",
    scope: "renders:write",
    method: "POST",
    path: "/v1/carousel",
    mode: "body",
    idempotent: true,
    openWorld: true,
    params: {
      topic: z2.string().min(3).max(300).describe("Topik karusel"),
      slides: z2.array(z2.object({
        title: z2.string().min(1).max(80),
        body: z2.string().max(600).optional(),
        backgroundMediaId: z2.string().nullable().optional().describe("Media library untuk background (dipakai mode library)")
      })).min(1).max(11).optional().describe("Slide manual. Kosongkan agar outline dibuat AI"),
      caption: z2.string().max(3000).optional().describe("Caption final; kosong = dibuat AI"),
      settings: z2.object({
        style: z2.enum(["outline", "box", "box_title_content", "plain"]).optional().describe("Default box"),
        format: z2.enum(["portrait", "portrait4_5", "square"]).optional().describe("Default portrait4_5"),
        slideCount: z2.number().int().min(3).max(10).optional().describe("Default 6"),
        boxOpacity: z2.number().int().min(0).max(255).optional().describe("Default 235"),
        titleFontFamily: z2.string().optional(),
        contentFontFamily: z2.string().optional(),
        backgroundMode: z2.enum(["library", "stock", "solid"]).optional().describe("Default solid"),
        backgroundQuery: z2.string().max(200).optional().describe('Kata kunci wajib bila `backgroundMode: "stock"`'),
        aiLayout: z2.object({ enabled: z2.boolean().optional() }).optional()
      }).default({}).describe("Semua sub-field opsional; objek kosong memakai default server")
    }
  },
  {
    name: "get_carousel",
    title: "Status Karusel",
    description: "Status job karusel beserta slide yang sudah dirender (URL, ukuran, layout). " + "Poll berkala; `errorCode`/`errorMessage` menjelaskan kegagalan tanpa perlu menebak.",
    scope: "renders:write",
    method: "GET",
    path: "/v1/carousel/{id}",
    params: { id: z2.string().describe("Job ID dari `create_carousel`") }
  },
  {
    name: "create_video",
    title: "Buat Video",
    description: "Merender video dari media library: video dasar dipotong/dirangkai, opsional " + "voiceover, BGM, transkrip caption, dan headline. Async — poll `get_video`. " + "Media harus sudah diunggah lebih dulu (`import_media`).",
    scope: "renders:write",
    method: "POST",
    path: "/v1/video",
    mode: "body",
    idempotent: true,
    openWorld: true,
    params: {
      baseVideoMediaId: z2.string().min(1).describe("Media video dasar (dari `list_media`)"),
      clipMediaIds: z2.array(z2.string()).optional().describe("Klip tambahan yang dirangkai"),
      voiceoverMediaId: z2.string().nullable().optional().describe("Media audio voiceover"),
      bgmAudioTrackId: z2.string().nullable().optional().describe("ID track BGM dari library"),
      publishToGallery: z2.boolean().optional().describe("Salin hasil ke galeri org bila selesai (default false)"),
      settings: z2.object({
        orientation: z2.enum(["portrait", "landscape", "square"]).optional().describe("Default portrait"),
        resolution: z2.enum(["720p", "1080p"]).optional().describe("Default 1080p"),
        removeOriginalAudio: z2.boolean().optional().describe("Default true"),
        voiceVolume: z2.number().min(0).max(1).optional().describe("Default 1"),
        bgmVolume: z2.number().min(0).max(1).optional().describe("Default 0.3"),
        montage: z2.object({
          minSegmentSeconds: z2.number().min(0.5).max(30).optional(),
          maxSegmentSeconds: z2.number().min(0.5).max(60).optional()
        }).nullable().optional(),
        caption: z2.object({
          enabled: z2.boolean().optional(),
          language: z2.enum(["id", "en", "auto"]).optional(),
          model: z2.enum(["tiny", "base", "small", "medium"]).optional(),
          fontSize: z2.number().int().min(12).max(72).optional(),
          fontColor: z2.string().optional(),
          position: z2.enum(["bottom", "top", "center"]).optional(),
          wordHighlight: z2.boolean().optional()
        }).optional(),
        headline: z2.object({
          text: z2.string().min(1).max(120).describe("Wajib bila objek headline diisi"),
          fontSize: z2.number().int().min(16).max(120).optional(),
          fontColor: z2.string().optional(),
          positionY: z2.number().min(0).max(1).optional()
        }).nullable().optional(),
        videoProcessing: z2.object({
          trimStart: z2.number().min(0).optional().describe("Detik awal yang dipotong"),
          trimEnd: z2.number().min(0).optional().describe("Detik akhir yang dipotong"),
          mirror: z2.boolean().optional(),
          speed: z2.number().min(0.25).max(4).optional(),
          loopMode: z2.enum(["sequential", "random", "reverse"]).optional(),
          overlay: z2.object({
            url: z2.string().url().describe("URL gambar overlay (PNG transparan)"),
            position: z2.enum([
              "top-left",
              "top-right",
              "bottom-left",
              "bottom-right",
              "center",
              "random"
            ]).optional().describe("Default top-right"),
            scale: z2.number().min(0.05).max(0.5).optional().describe("Default 0.15"),
            opacity: z2.number().min(0).max(1).optional().describe("Default 1")
          }).optional().describe("Logo/watermark")
        }).optional().describe("Pemrosesan video; field yang kosong dilewati")
      }).optional().describe("Pengaturan render; sub-field yang kosong memakai default server")
    }
  },
  {
    name: "get_video",
    title: "Status Video",
    description: "Status job render video beserta hasil/kesalahannya. Poll berkala.",
    scope: "renders:write",
    method: "GET",
    path: "/v1/video/{id}",
    params: { id: z2.string().describe("Job ID dari `create_video`") }
  },
  {
    name: "create_auto_clip",
    title: "Buat Auto-Clip",
    description: "Menganalisis video panjang lalu mengusulkan klip pendek (hook, transkrip, " + "caption). Kirim TEPAT SATU dari `sourceUrl` (tautan) atau `baseVideoMediaId` " + "(media library). Async — poll `get_auto_clip`, lalu pilih segmen dengan " + "`select_auto_clip` untuk dirender. Butuh konfigurasi clipper; bila belum, `503`.",
    scope: "renders:write",
    method: "POST",
    path: "/v1/auto-clip",
    mode: "body",
    idempotent: true,
    openWorld: true,
    params: {
      sourceUrl: z2.string().url().max(2000).optional().describe("Tautan video sumber; alternatif `baseVideoMediaId`"),
      sourceTier: z2.enum(["t1", "t2"]).optional().describe("Default t1"),
      baseVideoMediaId: z2.string().nullable().optional().describe("Media library sumber; alternatif `sourceUrl`"),
      clipSettings: z2.object({
        targetClipCount: z2.number().int().min(1).max(20).optional(),
        minDurationSec: z2.number().min(5).max(600).optional(),
        maxDurationSec: z2.number().min(10).max(1800).optional(),
        orientation: z2.enum(["portrait", "landscape", "square"]).optional(),
        outputLanguage: z2.string().min(2).max(20).optional(),
        userDirection: z2.string().max(1000).nullable().optional().describe("Arahan gaya, mis. 'fokus ke tips praktis'"),
        captionEnabled: z2.boolean().optional()
      }).default({}).describe("Pengaturan analisis; kosong = default server"),
      renderSettings: z2.object({
        resolution: z2.enum(["720p", "1080p"]).optional(),
        removeOriginalAudio: z2.boolean().optional(),
        bgmVolume: z2.number().min(0).max(1).optional()
      }).optional()
    }
  },
  {
    name: "get_auto_clip",
    title: "Status Auto-Clip",
    description: "Status job auto-clip beserta segmen kandidat (durasi, skor, transkrip). " + "Pilih `segmentIds` yang diinginkan lalu panggil `select_auto_clip`.",
    scope: "renders:write",
    method: "GET",
    path: "/v1/auto-clip/{id}",
    params: { id: z2.string().describe("Job ID dari `create_auto_clip`") }
  },
  {
    name: "select_auto_clip",
    title: "Render Klip Pilihan",
    description: "Menyatakan segmen hasil analisis mana yang dirender menjadi klip final (maks 20). " + "Memanggil ulang dengan pilihan sama tidak menggandakan hasil karena kuncinya " + "idempoten; pilihan BERBEDA membuat job render baru.",
    scope: "renders:write",
    method: "POST",
    path: "/v1/auto-clip/{id}/select",
    mode: "body",
    idempotent: true,
    params: {
      id: z2.string().describe("Job ID dari `create_auto_clip`"),
      segmentIds: z2.array(z2.string().min(1)).min(1).max(20).describe("ID segmen dari `get_auto_clip`")
    }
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
      platform: AiPlatformEnum.describe("Platform target"),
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
      platform: AiPlatformEnum.describe("Platform target"),
      count: z2.number().int().min(1).max(30).optional().describe("Jumlah hashtag; server tetap membatasi ke rekomendasi platform")
    }
  },
  {
    name: "ai_rewrite",
    title: "Tulis Ulang Teks AI",
    description: "Menulis ulang teks yang sudah ada dengan gaya tertentu (mengonsumsi kredit AI). " + "Berguna untuk menyesuaikan caption lama ke platform lain atau membuat hook yang " + "lebih kuat. Isi `text`, bukan `prompt`.",
    scope: "ai:write",
    method: "POST",
    path: "/v1/ai/rewrite",
    mode: "body",
    openWorld: true,
    params: {
      text: z2.string().min(10).max(3000).describe("Teks asli yang akan ditulis ulang"),
      platform: AiPlatformEnum.describe("Platform target"),
      style: z2.enum(["lebih-santai", "lebih-formal", "lebih-pendek", "lebih-panjang", "hook-kuat", "seo"]).optional().describe("Gaya penulisan ulang (default lebih-santai)")
    }
  },
  {
    name: "ai_repurpose",
    title: "Ubah Konten ke Platform Lain",
    description: "Mengubah satu konten menjadi versi untuk platform target dengan konvensi platform " + "itu (mengonsumsi kredit AI). Panggil sekali per platform tujuan.",
    scope: "ai:write",
    method: "POST",
    path: "/v1/ai/repurpose",
    mode: "body",
    openWorld: true,
    params: {
      content: z2.string().min(10).max(6000).describe("Konten sumber"),
      targetPlatform: AiPlatformEnum.describe("Platform tujuan"),
      tone: z2.string().max(40).optional().describe("Nada tambahan, mis. 'hangat dan ringkas'")
    }
  },
  {
    name: "ai_usage",
    title: "Sisa Kredit AI",
    description: "Sisa kredit AI bulan ini beserta batas plan (`used`, `limit`, `period`). Pakai " + "SEBELUM memanggil generator AI dalam jumlah banyak — kredit yang habis membuat " + "panggilan berikutnya gagal. `configured: false` berarti org ini belum punya " + "konfigurasi AI: generator akan menjawab fitur belum tersedia, bukan kehabisan kredit.",
    scope: "ai:read",
    method: "GET",
    path: "/v1/ai/usage"
  },
  {
    name: "ai_usage_history",
    title: "Riwayat Pemakaian AI",
    description: "Riwayat pemakaian kredit AI organisasi (caption, hashtag, rewrite, carousel, alt-text, " + "predict-score, reply, trend_ideas). Bisa disaring per action, platform, dan rentang tanggal. " + "Termasuk ringkasan total kredit per filter dan kuota bulan berjalan.",
    scope: "ai:read",
    method: "GET",
    path: "/v1/ai/usage/history",
    params: {
      page: z2.number().int().min(1).optional().describe("Halaman (default 1)"),
      perPage: z2.number().int().min(1).max(200).optional().describe("Item per halaman (default 50, max 200)"),
      action: z2.string().optional().describe("Saring action: caption|hashtag|rewrite|repurpose|carousel|alt-text|predict-score|reply|trend_ideas"),
      platform: z2.string().optional().describe("Saring platform"),
      from: z2.string().optional().describe("Dari tanggal (ISO 8601, inklusif)"),
      to: z2.string().optional().describe("Sampai tanggal (ISO 8601, inklusif)")
    }
  },
  {
    name: "ai_carousel",
    title: "Generate Outline Karusel AI",
    description: "Menghasilkan outline karusel (judul + isi per slide) dari topik. Mengonsumsi kredit AI. " + "Hasilnya bisa dipakai langsung di `create_carousel` (field `slides`).",
    scope: "ai:write",
    method: "POST",
    path: "/v1/ai/carousel",
    mode: "body",
    idempotent: true,
    openWorld: true,
    params: {
      topic: z2.string().min(3).max(300).describe("Topik karusel"),
      slideCount: z2.number().int().min(4).max(10).describe("Jumlah slide (4-10)"),
      style: z2.enum(["edukasi", "promosi", "storytelling"]).default("edukasi").describe("Gaya karusel"),
      platform: AiPlatformEnum.default("instagram").describe("Platform target")
    }
  },
  {
    name: "ai_alt_text",
    title: "Generate Alt Text AI",
    description: "Menghasilkan alt text deskriptif untuk aksesibilitas (screen reader) dari media library. " + "Mengonsumsi kredit AI. Hasilnya 1 kalimat Bahasa Indonesia, maks 125 karakter.",
    scope: "ai:write",
    method: "POST",
    path: "/v1/ai/alt-text",
    mode: "body",
    idempotent: true,
    openWorld: true,
    params: {
      mediaId: z2.string().min(1).describe("Media ID dari `list_media`")
    }
  },
  {
    name: "ai_predict_score",
    title: "Prediksi Skor Engagement",
    description: "Memrediksi skor engagement post berdasarkan rule-based (gratis, tidak pakai kredit AI). " + "Input: platform, tipe konten, panjang caption, jumlah hashtag, ada media/video, jam tayang. " + "Output: skor 0-100, level, dan saran perbaikan.",
    scope: "ai:read",
    method: "POST",
    path: "/v1/ai/predict-score",
    mode: "body",
    params: {
      platform: AiPlatformEnum.describe("Platform target"),
      contentType: z2.enum(["image", "video", "carousel", "text"]).describe("Tipe konten"),
      captionLength: z2.number().int().min(0).describe("Panjang caption (karakter)"),
      hashtagCount: z2.number().int().min(0).describe("Jumlah hashtag"),
      hasMedia: z2.boolean().describe("Ada media gambar/video"),
      isVideo: z2.boolean().describe("Konten berupa video"),
      scheduledHour: z2.number().int().min(0).max(23).optional().describe("Jam tayang (0-23, WIB)")
    }
  },
  {
    name: "ai_reply",
    title: "Saran Balasan Komentar AI",
    description: "Menghasilkan saran balasan untuk komentar/mention. Mengonsumsi kredit AI. " + "Maksimal 2-3 kalimat, Bahasa Indonesia, gaya ramah/profesional/lucu.",
    scope: "ai:write",
    method: "POST",
    path: "/v1/ai/reply",
    mode: "body",
    idempotent: true,
    openWorld: true,
    params: {
      comment: z2.string().min(1).max(1000).describe("Teks komentar yang dibalas"),
      platform: AiPlatformEnum.describe("Platform asal komentar"),
      tone: z2.enum(["ramah", "profesional", "lucu"]).default("ramah").describe("Gaya balasan")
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
    name: "trend_ideas",
    title: "Ide Konten dari Tren AI",
    description: "Membuat 3 ide konten dari satu tren untuk platform tertentu (mengonsumsi kredit AI). " + "Hasilnya sudah berisi judul, sudut pandang, caption, dan hashtag siap pakai. " + "Ambil nilai tren dari tool `trends` lebih dulu.",
    scope: "ai:write",
    method: "POST",
    path: "/v1/trends/ideas",
    mode: "body",
    openWorld: true,
    params: {
      trend: z2.string().min(2).max(200).describe("Teks tren, mis. dari tool `trends`"),
      platform: TrendIdeaPlatformEnum.describe("Platform target ide"),
      niche: z2.string().max(120).optional().describe("Bidang usaha, mis. 'kue kering rumahan'")
    }
  },
  {
    name: "trends_music",
    title: "Chart Lagu Indonesia",
    description: "Chart lagu populer Indonesia (Apple Music Top 100 ID). Berguna untuk memilih musik " + "TikTok/IG Reels. Tidak mengonsumsi kredit AI.",
    scope: "ai:read",
    method: "GET",
    path: "/v1/trends/music",
    openWorld: true,
    params: {
      limit: z2.number().int().min(1).max(100).optional().describe("Jumlah lagu (default 25, maks 100)")
    }
  },
  {
    name: "trends_youtube",
    title: "Video Populer YouTube Indonesia",
    description: "Video populer YouTube Indonesia (YouTube mostPopular ID). Butuh akun YouTube " + "organisasi terhubung. Jika belum ada → `available: false`. Tidak mengonsumsi kredit AI.",
    scope: "ai:read",
    method: "GET",
    path: "/v1/trends/youtube",
    openWorld: true,
    params: {
      limit: z2.number().int().min(1).max(50).optional().describe("Jumlah video (default 12, maks 50)")
    }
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
    name: "list_webhook_events",
    title: "Daftar Event Webhook",
    description: "Event yang bisa dilanggan sebuah endpoint webhook. Ambil nama eventnya dari sini " + "sebelum memanggil `create_webhook_endpoint` atau `update_webhook_endpoint` — " + "event yang tidak ada di daftar ini akan ditolak.",
    scope: "webhooks:read",
    method: "GET",
    path: "/v1/webhooks/events"
  },
  {
    name: "list_webhook_endpoints",
    title: "Daftar Endpoint Webhook",
    description: "Daftar endpoint webhook keluar organisasi (tanpa secret), beserta event yang " + "dilanggan dan status aktifnya.",
    scope: "webhooks:read",
    method: "GET",
    path: "/v1/webhooks/endpoints"
  },
  {
    name: "create_webhook_endpoint",
    title: "Buat Endpoint Webhook",
    description: "Daftarkan URL HTTPS untuk menerima event webhook. URL divalidasi terhadap SSRF " + "dan secret HMAC dipakai klien untuk memverifikasi tanda tangan. Simpan secret " + "sendiri — tidak bisa dibaca ulang dari server.",
    scope: "webhooks:write",
    method: "POST",
    path: "/v1/webhooks/endpoints",
    mode: "body",
    idempotent: true,
    openWorld: true,
    params: {
      name: z2.string().min(1).max(100).describe("Label endpoint, mis. 'Zapier odds'"),
      url: z2.string().url().max(2048).describe("URL HTTPS tujuan"),
      secret: z2.string().min(16).max(256).describe("Secret HMAC minimal 16 karakter"),
      events: z2.array(z2.string().min(1)).min(1).max(20).describe("Event dari daftar /v1/webhooks/events")
    }
  },
  {
    name: "update_webhook_endpoint",
    title: "Ubah Endpoint Webhook",
    description: "Ubah nama, URL, secret, langganan event, atau status aktif endpoint. Kirim " + "`isActive: false` untuk menjeda tanpa menghapus. Endpoint yang dicabut tidak " + "bisa diaktifkan lagi.",
    scope: "webhooks:write",
    method: "PATCH",
    path: "/v1/webhooks/endpoints/{id}",
    idempotent: true,
    destructive: false,
    openWorld: true,
    params: {
      id: z2.string().describe("ID endpoint"),
      name: z2.string().min(1).max(100).optional().describe("Label baru"),
      url: z2.string().url().max(2048).optional().describe("URL tujuan baru"),
      secret: z2.string().min(16).max(256).optional().describe("Rotasi secret HMAC"),
      events: z2.array(z2.string().min(1)).min(1).max(20).optional().describe("Langganan event baru"),
      isActive: z2.boolean().optional().describe("false untuk menjeda sementara")
    }
  },
  {
    name: "delete_webhook_endpoint",
    title: "Cabut Endpoint Webhook",
    description: "Hentikan pengiriman ke endpoint (soft delete). Konfigurasi tetap ada untuk " + "audit; endpoint baru harus dibuat bila ingin menerima kembali.",
    scope: "webhooks:write",
    method: "DELETE",
    path: "/v1/webhooks/endpoints/{id}",
    destructive: true,
    openWorld: true,
    params: { id: z2.string().describe("ID endpoint") }
  },
  {
    name: "list_conversations",
    title: "Daftar Percakapan Inbox",
    description: "Daftar percakapan lintas kanal milik organisasi, terurut dari pesan terakhir. " + "`aiReplyGuard` mengikuti pengaman balasan AI organisasi. Saring satu kanal dengan " + "`channelAccountId` (id dari `list_channels`).",
    scope: "conversations:read",
    method: "GET",
    path: "/v1/conversations",
    params: {
      status: z2.enum(["open", "pending", "closed"]).optional().describe("Saring status percakapan"),
      assignment: z2.enum(["mine", "unassigned"]).optional().describe("Saring penugasan: punya saya atau belum ditugaskan"),
      q: z2.string().max(120).optional().describe("Cari nama/telepon kontak"),
      channelAccountId: z2.string().optional().describe("Saring satu akun kanal — id dari list_channels")
    }
  },
  {
    name: "list_conversation_messages",
    title: "Riwayat Pesan Percakapan",
    description: "Pesan satu percakapan kronologis menaik. Gunakan `before` (id pesan tertua " + "yang sudah tampil) dan `hasMore` untuk halaman berikutnya. Membuka thread " + "tanpa `before` menandai percakapan terbaca.",
    scope: "conversations:read",
    method: "GET",
    path: "/v1/conversations/{id}/messages",
    params: {
      id: z2.string().describe("ID percakapan"),
      limit: z2.number().int().min(1).max(200).optional().describe("Jumlah pesan (default 50)"),
      before: z2.string().optional().describe("Id pesan tertua yang sudah tampil")
    }
  },
  {
    name: "send_conversation_message",
    title: "Balas Percakapan",
    description: "Antrekan balasan ke satu percakapan. Teks wajib bila tidak mengirim `mediaIds`; " + "tiap media menjadi satu pesan. Pesan yang sudah dikirim tidak bisa diedit atau " + "ditarik, jadi periksa target sebelum memanggil.",
    scope: "conversations:write",
    method: "POST",
    path: "/v1/conversations/{id}/messages",
    mode: "body",
    idempotent: true,
    destructive: true,
    openWorld: true,
    params: {
      id: z2.string().describe("ID percakapan"),
      contentText: z2.string().max(4096).optional().describe("Isi pesan teks"),
      replyToMessageId: z2.string().optional().describe("Id pesan yang dibalas"),
      mediaIds: z2.array(z2.string()).max(10).optional().describe("Id media dari library; kosongkan untuk pesan teks")
    }
  },
  {
    name: "assign_conversation",
    title: "Tugaskan Percakapan",
    description: "Tetapkan agen yang memegang percakapan, atau lepaskan penugasan dengan " + "`assigneeUserId: null`. Penerima harus anggota organisasi yang sama. " + "Aksi ini bisa dibatalkan, jadi tidak ditandai destruktif.",
    scope: "conversations:write",
    method: "PATCH",
    path: "/v1/conversations/{id}/assignee",
    idempotent: true,
    destructive: false,
    params: {
      id: z2.string().describe("ID percakapan"),
      assigneeUserId: z2.string().nullable().describe("ID user anggota organisasi, atau null untuk melepaskan penugasan")
    }
  },
  {
    name: "list_channels",
    title: "Daftar Kanal Percakapan",
    description: "Akun kanal yang terhubung (WhatsApp, Instagram DM, Messenger, Telegram, webchat). " + "Pakai `id` sebagai `channelAccountId` saat menyaring percakapan atau membuat broadcast. " + "Token provider tidak pernah disertakan.",
    scope: "channels:read",
    method: "GET",
    path: "/v1/channels"
  },
  {
    name: "connect_telegram_channel",
    title: "Hubungkan Bot Telegram",
    description: "Menghubungkan bot Telegram dengan token BotFather. Satu panggilan, tanpa OAuth: token " + "diperiksa, webhook didaftarkan, lalu kanal disimpan. Bot Telegram hanya punya SATU " + "webhook global, jadi bot yang masih terhubung di workspace LAIN ditolak 409 " + "TELEGRAM_BOT_TAKEN — putuskan dulu di sana. Memutus kanal tidak tersedia lewat tool ini.",
    scope: "channels:write",
    method: "POST",
    path: "/v1/channels/telegram",
    mode: "body",
    idempotent: true,
    destructive: false,
    openWorld: true,
    params: {
      botToken: z2.string().min(10).describe("Token bot dari @BotFather"),
      displayName: z2.string().max(120).optional().describe("Nama tampilan kanal; default nama bot di Telegram")
    }
  },
  {
    name: "list_conversation_templates",
    title: "Template WhatsApp Percakapan",
    description: "Template berstatus APPROVED untuk kanal percakapan ini. Kanal selain WhatsApp " + "menjawab daftar kosong. Ambil `id` dari sini untuk `send_whatsapp_template`.",
    scope: "conversations:read",
    method: "GET",
    path: "/v1/conversations/{id}/templates",
    params: {
      id: z2.string().describe("ID percakapan")
    }
  },
  {
    name: "send_whatsapp_template",
    title: "Kirim Template WhatsApp",
    description: "Satu-satunya jalan keluar saat jendela 24 jam WhatsApp tertutup — `send_conversation_message` " + "menjawab 409 MESSAGING_WINDOW_CLOSED dan tidak ada cara lain membukanya. Template harus " + "APPROVED. BERBAYAR: Meta menagih per pesan template sesuai kategori (marketing/utility/" + "authentication) ke akun WhatsApp Business pemilik workspace — bukan gratis seperti balasan " + "di dalam jendela 24 jam. Pesan yang terkirim tidak bisa ditarik, jadi periksa penerima dan " + "parameter sebelum memanggil, dan jangan mengulang panggilan yang sudah sukses hanya karena " + "timeout.",
    scope: "conversations:write",
    method: "POST",
    path: "/v1/conversations/{id}/template",
    mode: "body",
    idempotent: true,
    destructive: true,
    openWorld: true,
    params: {
      id: z2.string().describe("ID percakapan"),
      templateId: z2.string().describe("ID template dari list_conversation_templates"),
      bodyParams: z2.array(z2.string()).optional().describe("Nilai untuk {{1}}, {{2}}, … pada body template, berurutan"),
      headerParams: z2.array(z2.string()).optional().describe("Nilai variabel header teks"),
      buttonParams: z2.array(z2.object({ index: z2.number().int().min(0), text: z2.string() })).optional().describe("Nilai variabel tombol dinamis"),
      headerMediaId: z2.string().optional().describe("ID media library untuk header berkas")
    }
  },
  {
    name: "list_conversation_notes",
    title: "Catatan Internal Percakapan",
    description: "Catatan internal satu percakapan, terbaru lebih dulu. Catatan TIDAK pernah sampai ke " + "pelanggan — ini konteks untuk agen manusia (handoff, janji, permintaan khusus).",
    scope: "conversations:read",
    method: "GET",
    path: "/v1/conversations/{id}/notes",
    params: {
      id: z2.string().describe("ID percakapan")
    }
  },
  {
    name: "add_conversation_note",
    title: "Tulis Catatan Percakapan",
    description: "Menambahkan catatan internal ke percakapan tanpa mengirim apa pun ke pelanggan. " + "Pakai ini untuk menyerahkan konteks ke agen manusia sebelum menutup percakapan. " + "Maksimal 4000 karakter.",
    scope: "conversations:write",
    method: "POST",
    path: "/v1/conversations/{id}/notes",
    mode: "body",
    idempotent: true,
    destructive: false,
    params: {
      id: z2.string().describe("ID percakapan"),
      body: z2.string().min(1).max(4000).describe("Isi catatan (teks biasa)")
    }
  },
  {
    name: "delete_conversation_note",
    title: "Hapus Catatan Percakapan",
    description: "Menghapus satu catatan internal. Catatan lain di percakapan itu tidak terpengaruh; " + "tindakan ini tidak bisa dibatalkan.",
    scope: "conversations:write",
    method: "DELETE",
    path: "/v1/conversations/{id}/notes/{noteId}",
    params: {
      id: z2.string().describe("ID percakapan"),
      noteId: z2.string().describe("ID catatan (dari `list_conversation_notes`)")
    }
  },
  {
    name: "list_contacts",
    title: "Daftar Kontak",
    description: "Daftar kontak CRM organisasi. Saring dengan kata kunci (nama/email/telepon), " + "satu tag persis, atau tahap pipeline.",
    scope: "contacts:read",
    method: "GET",
    path: "/v1/contacts",
    params: {
      q: z2.string().optional().describe("Cari nama/email/telepon"),
      tag: z2.string().optional().describe("Saring satu tag persis"),
      stage: z2.string().optional().describe("Saring tahap pipeline (teks bebas, bawaan `new`)"),
      page: z2.number().optional().describe("Halaman (default 1)"),
      perPage: z2.number().optional().describe("Item per halaman (default 25, max 100)")
    }
  },
  {
    name: "get_contact",
    title: "Detail Kontak",
    description: "Detail satu kontak: identitas kanal, ringkasan percakapan, definisi field kustom, " + "dan ringkasan poin gamifikasinya.",
    scope: "contacts:read",
    method: "GET",
    path: "/v1/contacts/{id}",
    params: { id: z2.string().describe("ID kontak") }
  },
  {
    name: "list_contact_fields",
    title: "Definisi Field Kontak",
    description: "Definisi field kustom organisasi (kunci, label, tipe, dan pilihan `select`). " + "Mengembalikan skemanya, bukan nilai per kontak.",
    scope: "contacts:read",
    method: "GET",
    path: "/v1/contacts/fields"
  },
  {
    name: "list_contact_segments",
    title: "Daftar Segmen Kontak",
    description: "Segmen tersimpan beserta definisinya (tag dan kondisi field). Anggota segmen " + "dihitung segar dari definisi, bukan daftar statis.",
    scope: "contacts:read",
    method: "GET",
    path: "/v1/contacts/segments"
  },
  {
    name: "list_contact_segment_members",
    title: "Anggota Segmen Kontak",
    description: "Kontak yang cocok dengan definisi segmen, dihitung saat tool dipanggil.",
    scope: "contacts:read",
    method: "GET",
    path: "/v1/contacts/segments/{segmentId}/members",
    params: {
      segmentId: z2.string().describe("ID segmen"),
      page: z2.number().optional().describe("Halaman (default 1)"),
      perPage: z2.number().optional().describe("Item per halaman (default 25, max 100)")
    }
  },
  {
    name: "list_contact_notes",
    title: "Catatan Kontak",
    description: "Catatan internal tim untuk satu kontak, terbaru lebih dulu. Catatan ini tidak " + "pernah dikirim ke kontak.",
    scope: "contacts:read",
    method: "GET",
    path: "/v1/contacts/{id}/notes",
    params: { id: z2.string().describe("ID kontak") }
  },
  {
    name: "list_deals",
    title: "Daftar Deal",
    description: "Daftar deal pada pipeline penjualan, beserta stage dan kontaknya.",
    scope: "deals:read",
    method: "GET",
    path: "/v1/deals",
    params: {
      stageId: z2.string().optional().describe("Saring satu stage pipeline"),
      contactId: z2.string().optional().describe("Saring deal milik satu kontak")
    }
  },
  {
    name: "list_products",
    title: "Daftar Produk",
    description: "Katalog produk commerce organisasi (bawaan hanya yang aktif).",
    scope: "products:read",
    method: "GET",
    path: "/v1/commerce/products",
    params: {
      q: z2.string().optional().describe("Cari nama produk"),
      all: z2.boolean().optional().describe("true = sertakan produk nonaktif (bawaan hanya yang aktif)")
    }
  },
  {
    name: "list_appointments",
    title: "Daftar Janji Temu",
    description: "Daftar booking janji temu beserta nama layanan dan kontaknya. Saring dengan " + "rentang waktu (ISO 8601) dan/atau status.",
    scope: "appointments:read",
    method: "GET",
    path: "/v1/appointments/bookings",
    params: {
      from: z2.string().optional().describe("Mulai rentang (ISO 8601)"),
      to: z2.string().optional().describe("Akhir rentang (ISO 8601)"),
      status: z2.enum(["booked", "cancelled", "completed", "no_show"]).optional().describe("Saring status booking"),
      serviceId: z2.string().optional().describe("Saring satu layanan"),
      contactId: z2.string().optional().describe("Saring booking satu kontak")
    }
  },
  {
    name: "list_flows",
    title: "Daftar Flow",
    description: "Daftar alur otomasi percakapan organisasi. Tiap flow mencakup pemicu, " + "status, dan apakah token webhooknya aktif (hash token tidak pernah dikirim).",
    scope: "flows:read",
    method: "GET",
    path: "/v1/flows"
  },
  {
    name: "get_flow",
    title: "Detail Flow",
    description: "Detail satu flow: ringkasan versi, versi yang sedang terbit, dan graph " + "versi itu sebagai objek JSON.",
    scope: "flows:read",
    method: "GET",
    path: "/v1/flows/{id}",
    params: { id: z2.string().describe("ID flow") }
  },
  {
    name: "list_flow_runs",
    title: "Riwayat Jalannya Flow",
    description: "Maksimal 50 run terakhir dari sebuah flow, terurut dari yang terbaru. " + "Saring dengan contactId untuk melihat riwayat satu kontak.",
    scope: "flows:read",
    method: "GET",
    path: "/v1/flows/{id}/runs",
    params: {
      id: z2.string().describe("ID flow"),
      contactId: z2.string().optional().describe("Saring run satu kontak")
    }
  },
  {
    name: "list_sequences",
    title: "Daftar Sequence",
    description: "Daftar rangkaian pesan terjadwal beserta jumlah langkah dan jumlah " + "peserta aktifnya.",
    scope: "sequences:read",
    method: "GET",
    path: "/v1/sequences"
  },
  {
    name: "get_sequence",
    title: "Detail Sequence",
    description: "Detail satu sequence: langkah terurut dan ringkasan jumlah peserta " + "per status (active/completed/cancelled).",
    scope: "sequences:read",
    method: "GET",
    path: "/v1/sequences/{id}",
    params: { id: z2.string().describe("ID sequence") }
  },
  {
    name: "list_sequence_enrollments",
    title: "Peserta Sequence",
    description: "Daftar kontak yang terdaftar dalam sebuah sequence, dengan paginasi " + "dan filter status.",
    scope: "sequences:read",
    method: "GET",
    path: "/v1/sequences/{id}/enrollments",
    params: {
      id: z2.string().describe("ID sequence"),
      status: z2.enum(["active", "completed", "cancelled"]).optional().describe("Saring status peserta"),
      page: z2.number().optional().describe("Halaman (default 1)"),
      perPage: z2.number().optional().describe("Item per halaman (default 25, max 100)")
    }
  },
  {
    name: "list_chat_links",
    title: "Daftar Tautan Pemicu",
    description: "Daftar tautan m.me/ig.me yang menjalankan flow, sequence, atau tag. " + "`arrivalCount` menghitung kedatangan referral, bukan klik.",
    scope: "chatlinks:read",
    method: "GET",
    path: "/v1/chat-links"
  },
  {
    name: "get_chat_link",
    title: "Detail Tautan Pemicu",
    description: "Detail satu tautan pemicu beserta URL resmi, akun kanal, dan jumlah " + "kedatangan/pemicuan.",
    scope: "chatlinks:read",
    method: "GET",
    path: "/v1/chat-links/{id}",
    params: { id: z2.string().describe("ID tautan") }
  },
  {
    name: "create_flow",
    title: "Buat Flow",
    description: "Membuat flow baru berstatus draft. Flow draft belum bereaksi pada pesan apa pun " + "sampai graph disimpan (`save_flow_version`) dan diterbitkan (`publish_flow`).\n\n" + "Pemicu `webhook` mengembalikan `webhookToken` SEKALI di respons — simpan saat itu, " + "karena hanya hash yang disimpan dan tokennya tidak bisa dibaca lagi.",
    scope: "flows:write",
    method: "POST",
    path: "/v1/flows",
    mode: "body",
    idempotent: true,
    params: {
      name: z2.string().min(1).max(120),
      description: z2.string().max(500).optional(),
      triggerType: z2.enum(["keyword", "postback", "quick_reply", "welcome", "any_message", "webhook"]).describe("Pemicu flow"),
      triggerConfig: z2.object({
        keywords: z2.array(z2.string()).max(20).optional().describe("Untuk pemicu `keyword`"),
        payload: z2.string().max(200).optional().describe("Untuk pemicu `postback`")
      }).optional(),
      channelAccountId: z2.string().nullable().optional().describe("Batasi ke satu kanal")
    }
  },
  {
    name: "update_flow",
    title: "Ubah Flow",
    description: "Mengubah nama, deskripsi, pemicu, kanal, atau status flow. TIDAK mengubah graph — " + "untuk itu pakai `save_flow_version`. `status: active` ditolak bila flow belum punya " + "versi terbit. Beralih ke pemicu webhook tanpa token akan membuat token baru " + "(dikembalikan sekali).",
    scope: "flows:write",
    method: "PATCH",
    path: "/v1/flows/{id}",
    mode: "body",
    idempotent: true,
    params: {
      id: z2.string().describe("ID flow"),
      name: z2.string().min(1).max(120).optional(),
      description: z2.string().max(500).nullable().optional(),
      triggerType: z2.enum(["keyword", "postback", "quick_reply", "welcome", "any_message", "webhook"]).optional(),
      triggerConfig: z2.object({
        keywords: z2.array(z2.string()).max(20).optional(),
        payload: z2.string().max(200).optional()
      }).optional(),
      channelAccountId: z2.string().nullable().optional(),
      status: z2.enum(["draft", "active", "disabled"]).optional()
    }
  },
  {
    name: "delete_flow",
    title: "Hapus Flow",
    description: "Menghapus flow beserta seluruh versi dan riwayat jalannya. Tidak bisa dibatalkan. " + "Pertimbangkan `status: disabled` lebih dulu bila hanya ingin menghentikannya.",
    scope: "flows:write",
    method: "DELETE",
    path: "/v1/flows/{id}",
    destructive: true,
    params: { id: z2.string().describe("ID flow") }
  },
  {
    name: "save_flow_version",
    title: "Simpan Versi Graph Flow",
    description: "Menyimpan graph sebagai versi BARU (append-only). Versi lama tidak pernah diubah, dan " + "versi terbit tetap dipakai bot sampai `publish_flow` menunjuk versi lain. Graph " + "divalidasi; galat validasi dikembalikan 400 beserta `details`.",
    scope: "flows:write",
    method: "POST",
    path: "/v1/flows/{id}/versions",
    mode: "body",
    idempotent: true,
    params: {
      id: z2.string().describe("ID flow"),
      graph: z2.object({
        nodes: z2.array(z2.record(z2.string(), z2.unknown())),
        edges: z2.array(z2.record(z2.string(), z2.unknown())),
        layout: z2.record(z2.string(), z2.object({ x: z2.number(), y: z2.number() })).optional().describe("Posisi node di editor (kosmetik)")
      }).describe("Graph flow"),
      note: z2.string().max(300).optional().describe("Catatan versi")
    }
  },
  {
    name: "publish_flow",
    title: "Terbitkan Flow",
    description: "Menunjuk satu versi sebagai versi terbit dan mengaktifkan flow — sejak titik ini bot " + "menjawab pelanggan dengan graph tersebut. Tanpa `versionId`, versi kerja saat ini yang " + "diterbitkan.",
    scope: "flows:write",
    method: "POST",
    path: "/v1/flows/{id}/publish",
    mode: "body",
    idempotent: true,
    openWorld: true,
    params: {
      id: z2.string().describe("ID flow"),
      versionId: z2.string().optional().describe("Versi yang diterbitkan; kosong = versi kerja")
    }
  },
  {
    name: "restore_flow_version",
    title: "Pulihkan Versi Flow",
    description: "Membuat versi BARU berisi salinan graph versi lama, lalu menunjuknya sebagai versi " + "kerja. Versi lama tidak dihapus — riwayat tetap utuh.",
    scope: "flows:write",
    method: "POST",
    path: "/v1/flows/{id}/restore",
    mode: "body",
    idempotent: true,
    params: {
      id: z2.string().describe("ID flow"),
      versionId: z2.string().describe("Versi lama yang isinya disalin")
    }
  },
  {
    name: "rotate_flow_webhook_token",
    title: "Putar Token Webhook Flow",
    description: "Membuat token pemicu webhook baru dan MEMATIKAN yang lama seketika. Token mentah hanya " + "muncul di respons ini. Hanya berlaku untuk flow berpemicu `webhook`.",
    scope: "flows:write",
    method: "POST",
    path: "/v1/flows/{id}/webhook-token/rotate",
    destructive: true,
    params: { id: z2.string().describe("ID flow") }
  },
  {
    name: "create_sequence",
    title: "Buat Sequence",
    description: "Membuat sequence baru berstatus draft TANPA langkah. Tambahkan langkah lewat " + "`replace_sequence_steps`, lalu aktifkan dengan `update_sequence` (`status: active`).",
    scope: "sequences:write",
    method: "POST",
    path: "/v1/sequences",
    mode: "body",
    idempotent: true,
    params: {
      name: z2.string().min(1).max(120),
      channelAccountId: z2.string().nullable().optional().describe("Kanal pengirim"),
      timezone: z2.string().max(60).optional().describe("Default Asia/Jakarta"),
      autoEnrollTags: z2.array(z2.string().max(50)).max(20).optional().describe("Kontak dengan tag ini otomatis didaftarkan")
    }
  },
  {
    name: "update_sequence",
    title: "Ubah Sequence",
    description: "Mengubah nama, kanal, zona waktu, tag auto-enroll, atau status. `status: active` " + "ditolak bila sequence belum punya langkah atau kanal tujuan — peserta yang mendaftar " + "tanpa keduanya tidak akan pernah menerima pesan.",
    scope: "sequences:write",
    method: "PATCH",
    path: "/v1/sequences/{id}",
    mode: "body",
    idempotent: true,
    params: {
      id: z2.string().describe("ID sequence"),
      name: z2.string().min(1).max(120).optional(),
      channelAccountId: z2.string().nullable().optional(),
      timezone: z2.string().max(60).optional(),
      autoEnrollTags: z2.array(z2.string().max(50)).max(20).optional(),
      status: z2.enum(["draft", "active", "disabled"]).optional()
    }
  },
  {
    name: "delete_sequence",
    title: "Hapus Sequence",
    description: "Menghapus sequence beserta langkah dan riwayat enrollment. Pesan yang sudah terkirim " + "tidak bisa ditarik. Untuk berhenti sementara, pakai `status: disabled`.",
    scope: "sequences:write",
    method: "DELETE",
    path: "/v1/sequences/{id}",
    destructive: true,
    params: { id: z2.string().describe("ID sequence") }
  },
  {
    name: "replace_sequence_steps",
    title: "Ganti Langkah Sequence",
    description: "Mengganti SELURUH langkah sekaligus (bukan menambah satu). Urutan array adalah urutan " + "pengiriman; array kosong menghapus semua langkah. Setiap langkah wajib berisi teks, " + "media, atau template — langkah kosong ditolak.",
    scope: "sequences:write",
    method: "PUT",
    path: "/v1/sequences/{id}/steps",
    mode: "body",
    idempotent: true,
    destructive: true,
    params: {
      id: z2.string().describe("ID sequence"),
      steps: z2.array(z2.object({
        dayOffset: z2.number().int().min(0).max(365).describe("Hari ke berapa pesan dikirim"),
        timeOfDay: z2.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable().optional().describe("Jam kirim HH:MM"),
        text: z2.string().max(4000).nullable().optional(),
        mediaId: z2.string().nullable().optional(),
        buttons: z2.array(z2.record(z2.string(), z2.unknown())).max(3).optional().describe("Tombol: {type: web_url|postback|call, title, url|payload|phone}"),
        template: z2.record(z2.string(), z2.unknown()).nullable().optional().describe("Template WhatsApp {name, languageCode, bodyParams}; tidak boleh digabung teks/media")
      })).max(50)
    }
  },
  {
    name: "enroll_sequence_contacts",
    title: "Daftarkan Peserta Sequence",
    description: "Mendaftarkan kontak ke sequence: tepat SATU sumber (`contactIds`, `segmentId`, atau " + "`tag`). Kontak yang sudah terdaftar atau memilih berhenti tidak didaftarkan ulang; " + "hasil per status dirinci di `outcomes`. Maksimal 1000 kontak per panggilan.",
    scope: "sequences:write",
    method: "POST",
    path: "/v1/sequences/{id}/enroll",
    mode: "body",
    idempotent: false,
    destructive: true,
    openWorld: true,
    params: {
      id: z2.string().describe("ID sequence"),
      contactIds: z2.array(z2.string()).max(1000).optional(),
      segmentId: z2.string().optional(),
      tag: z2.string().max(50).optional()
    }
  },
  {
    name: "cancel_sequence_enrollment",
    title: "Batalkan Peserta Sequence",
    description: "Membatalkan satu enrollment yang masih aktif. Pesan yang sudah terkirim tidak bisa " + "ditarik; sisanya tidak akan dikirim.",
    scope: "sequences:write",
    method: "POST",
    path: "/v1/sequences/{id}/enrollments/{enrollmentId}/cancel",
    idempotent: true,
    params: {
      id: z2.string().describe("ID sequence"),
      enrollmentId: z2.string().describe("ID enrollment (dari `list_sequence_enrollments`)")
    }
  },
  {
    name: "create_chat_link",
    title: "Buat Tautan Pemicu",
    description: "Membuat tautan m.me/ig.me yang memicu flow, sequence, atau menandai kontak dengan tag. " + "URL dibangun server dari identitas akun — jangan mengirim URL. Akun selain " + "Messenger/Instagram ditolak 400 `channel_not_eligible`.",
    scope: "chatlinks:write",
    method: "POST",
    path: "/v1/chat-links",
    mode: "body",
    idempotent: true,
    params: {
      channelAccountId: z2.string().describe("Akun Messenger/Instagram yang terhubung"),
      name: z2.string().describe("Label internal tautan"),
      targetType: z2.enum(["flow", "sequence", "tag"]),
      targetId: z2.string().nullable().optional().describe("ID flow/sequence"),
      tag: z2.string().nullable().optional().describe("Tag kontak untuk target `tag`"),
      isActive: z2.boolean().optional()
    }
  },
  {
    name: "update_chat_link",
    title: "Ubah Tautan Pemicu",
    description: "Mengganti isi tautan (akun, nama, target, tag, aktif/tidak). Kode `ref` TIDAK berubah, " + "jadi URL yang sudah tersebar tetap berlaku.",
    scope: "chatlinks:write",
    method: "PUT",
    path: "/v1/chat-links/{id}",
    mode: "body",
    idempotent: true,
    params: {
      id: z2.string().describe("ID tautan"),
      channelAccountId: z2.string(),
      name: z2.string(),
      targetType: z2.enum(["flow", "sequence", "tag"]),
      targetId: z2.string().nullable().optional(),
      tag: z2.string().nullable().optional(),
      isActive: z2.boolean().optional()
    }
  },
  {
    name: "delete_chat_link",
    title: "Hapus Tautan Pemicu",
    description: "Menghapus tautan. URL yang sudah tersebar berhenti memicu apa pun.",
    scope: "chatlinks:write",
    method: "DELETE",
    path: "/v1/chat-links/{id}",
    destructive: true,
    params: { id: z2.string().describe("ID tautan") }
  },
  {
    name: "regenerate_chat_link_ref",
    title: "Buat Ulang Kode Tautan",
    description: "Membuat kode `ref` baru. URL LAMA langsung berhenti berlaku — pakai bila tautan " + "tersebar ke pihak yang tidak seharusnya.",
    scope: "chatlinks:write",
    method: "POST",
    path: "/v1/chat-links/{id}/regenerate-ref",
    destructive: true,
    params: { id: z2.string().describe("ID tautan") }
  },
  {
    name: "get_deal",
    title: "Detail Deal",
    description: "Detail satu deal beserta stage, kontak, dan riwayat aktivitasnya " + "(termasuk perubahan stage).",
    scope: "deals:read",
    method: "GET",
    path: "/v1/deals/{id}",
    params: { id: z2.string().describe("ID deal") }
  },
  {
    name: "contact_points",
    title: "Poin Satu Kontak",
    description: "Saldo poin kontak saat ini beserta levelnya. Pakai ini untuk satu kontak; " + "`list_point_ledger` untuk riwayat perubahannya.",
    scope: "points:read",
    method: "GET",
    path: "/v1/points/contacts/{contactId}",
    params: { contactId: z2.string().describe("ID kontak") }
  },
  {
    name: "list_point_ledger",
    title: "Riwayat Poin Kontak",
    description: "Riwayat perubahan poin satu kontak, terbaru lebih dulu. Tiap entri " + "memuat delta bertanda dan saldo sesudah perubahan itu berlaku.",
    scope: "points:read",
    method: "GET",
    path: "/v1/points/contacts/{contactId}/ledger",
    params: {
      contactId: z2.string().describe("ID kontak"),
      page: z2.number().optional().describe("Halaman (default 1)"),
      perPage: z2.number().optional().describe("Item per halaman (default 25, max 100)")
    }
  },
  {
    name: "point_leaderboard",
    title: "Papan Peringkat Poin",
    description: "Peringkat kontak berdasarkan saldo (`all`) atau perolehan positif 30 hari " + "terakhir (`30d`). Pembelanjaan poin tidak menurunkan peringkat 30d.",
    scope: "points:read",
    method: "GET",
    path: "/v1/points/leaderboard",
    params: {
      period: z2.enum(["all", "30d"]).optional().describe("Periode peringkat (default `all`)"),
      page: z2.number().optional().describe("Halaman (default 1)"),
      perPage: z2.number().optional().describe("Item per halaman (default 25, max 100)")
    }
  },
  {
    name: "list_orders",
    title: "Daftar Order",
    description: "Daftar order commerce terbaru beserta status efektifnya. Token checkout " + "mentah tidak pernah dikirim — hanya penanda `hasCheckoutToken`.",
    scope: "orders:read",
    method: "GET",
    path: "/v1/commerce/orders",
    params: {
      status: z2.enum(["draft", "pending_payment", "paid", "cancelled", "expired", "refunded"]).optional().describe("Saring satu status order"),
      contactId: z2.string().optional().describe("Saring order satu kontak")
    }
  },
  {
    name: "get_order",
    title: "Detail Order",
    description: "Satu order beserta rincian itemnya (snapshot judul & harga saat order " + "dibuat) dan URL pembayaran dari gateway tenant.",
    scope: "orders:read",
    method: "GET",
    path: "/v1/commerce/orders/{id}",
    params: { id: z2.string().describe("ID order") }
  },
  {
    name: "get_contact_timeline",
    title: "Linimasa Kontak",
    description: "Gabungan pesan dan catatan internal untuk satu kontak. Isinya bisa sensitif — " + "berikan `contacts:read` hanya pada key yang memang boleh melihat percakapan.",
    scope: "contacts:read",
    method: "GET",
    path: "/v1/contacts/{id}/timeline",
    params: { id: z2.string().describe("ID kontak") }
  },
  {
    name: "list_deal_stages",
    title: "Daftar Stage Deal",
    description: "Stage pipeline beserta tipe (`open`/`won`/`lost`) dan urutannya.",
    scope: "deals:read",
    method: "GET",
    path: "/v1/deals/stages"
  },
  {
    name: "get_deal_board",
    title: "Papan Deal",
    description: "Deal dikelompokkan per stage. Gunakan `contactId` untuk satu kontak saja.",
    scope: "deals:read",
    method: "GET",
    path: "/v1/deals/board",
    params: { contactId: z2.string().optional().describe("Saring satu kontak") }
  },
  {
    name: "list_contact_deals",
    title: "Deal Satu Kontak",
    description: "Semua deal milik satu kontak beserta stage dan nilainya. Isinya sama dengan " + "`get_deal_board` yang disaring `contactId`; pakai yang mana pun, jangan keduanya.",
    scope: "deals:read",
    method: "GET",
    path: "/v1/deals/by-contact/{contactId}",
    params: { contactId: z2.string().describe("ID kontak") }
  },
  {
    name: "list_appointment_services",
    title: "Daftar Layanan Janji Temu",
    description: "Layanan yang bisa dipakai saat membuat booking.",
    scope: "appointments:read",
    method: "GET",
    path: "/v1/appointments/services"
  },
  {
    name: "get_appointment_settings",
    title: "Pengaturan Janji Temu",
    description: "Zona waktu, jeda minimum, jam kerja, dan status sinkronisasi Google Calendar.",
    scope: "appointments:read",
    method: "GET",
    path: "/v1/appointments/settings"
  },
  {
    name: "find_appointment_slots",
    title: "Cari Slot Janji Temu",
    description: "Slot kosong untuk satu layanan dalam 1–30 hari ke depan.",
    scope: "appointments:read",
    method: "GET",
    path: "/v1/appointments/slots",
    params: {
      serviceId: z2.string().describe("ID layanan"),
      days: z2.number().int().min(1).max(30).optional().describe("Jumlah hari (default 7)")
    }
  },
  {
    name: "get_point_settings",
    title: "Pengaturan Poin",
    description: "Level poin, aturan poin order, dan poin deal yang dimenangkan.",
    scope: "points:read",
    method: "GET",
    path: "/v1/points/settings"
  },
  {
    name: "list_discount_codes",
    title: "Daftar Kode Diskon",
    description: "Kode diskon beserta jumlah pemakaian dan masa berlakunya.",
    scope: "discounts:read",
    method: "GET",
    path: "/v1/commerce/discount-codes"
  },
  {
    name: "list_broadcasts",
    title: "Daftar Broadcast",
    description: "Broadcast beserta status dan jadwalnya.",
    scope: "broadcasts:read",
    method: "GET",
    path: "/v1/broadcasts"
  },
  {
    name: "get_broadcast_meta",
    title: "Pilihan Kanal & Segmen Broadcast",
    description: "Kanal aktif dan segmen yang bisa dipakai saat membuat broadcast. Ambil ID dari sini, " + "jangan menebak.",
    scope: "broadcasts:read",
    method: "GET",
    path: "/v1/broadcasts/meta"
  },
  {
    name: "get_broadcast",
    title: "Detail Broadcast",
    description: "Satu broadcast beserta agregat hasil pengiriman per penerima.",
    scope: "broadcasts:read",
    method: "GET",
    path: "/v1/broadcasts/{id}",
    params: { id: z2.string().describe("ID broadcast") }
  },
  {
    name: "list_broadcast_recipients",
    title: "Daftar Penerima Broadcast",
    description: "Penerima broadcast per status, bisa dibuka per halaman.",
    scope: "broadcasts:read",
    method: "GET",
    path: "/v1/broadcasts/{id}/recipients",
    params: {
      id: z2.string().describe("ID broadcast"),
      status: z2.string().optional().describe("Saring status penerima"),
      page: z2.number().optional().describe("Halaman"),
      perPage: z2.number().optional().describe("Item per halaman")
    }
  },
  {
    name: "get_conversion_settings",
    title: "Pengaturan Konversi",
    description: "Flag pelaporan konversi dan ID terkait. Token kredensial tidak pernah dikembalikan.",
    scope: "conversions:read",
    method: "GET",
    path: "/v1/conversions/settings"
  },
  {
    name: "list_conversion_log",
    title: "Riwayat Konversi",
    description: "Riwayat pelaporan konversi ke Meta CAPI / Google Ads (maks 100 terakhir).",
    scope: "conversions:read",
    method: "GET",
    path: "/v1/conversions/log",
    params: { limit: z2.number().int().min(1).max(100).optional().describe("Jumlah entri") }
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
      folderId: z2.string().nullable().optional().describe("ID folder media, bila ingin dirapikan"),
      thumbnailBase64: z2.string().optional().describe("Thumbnail video (frame JPEG, base64 TANPA prefix `data:`, maks 4 MB). Cara " + "membuatnya: capture frame video di browser/klien via canvas → JPEG → base64. " + "Dianjurkan untuk video: poster mengisi `thumbnailUrl`, dan publish video " + "Pinterest WAJIB punya cover — tanpa poster gagal `pinterest_no_cover`.")
    }
  },
  {
    name: "delete_media",
    title: "Hapus Media",
    description: "Menghapus media dari library organisasi DAN dari storage R2 (file utama + thumbnail). " + "Butuh permission `media.delete` di organisasi. Object R2 dihapus lebih dulu, baru " + "baris database — supaya kegagalan storage tidak meninggalkan file yatim permanen. " + "Tindakan ini tidak bisa dibatalkan.",
    scope: "media:write",
    method: "DELETE",
    path: "/v1/media/{id}",
    destructive: true,
    openWorld: true,
    params: { id: z2.string().describe("Media ID dari `list_media`") }
  },
  {
    name: "create_post",
    title: "Buat / Jadwalkan Post",
    description: "Membuat post untuk satu atau beberapa akun sosial sekaligus. Tanpa `scheduledAt` " + "hasilnya DRAF (tidak tayang sampai diterbitkan); dengan `scheduledAt` post terjadwal " + "dan akan tayang sendiri. Mengembalikan `postGroupId`.\n\n" + "PENTING: teks yang benar-benar tayang ada di `items[].content`, BUKAN di `content` " + "tingkat atas — yang terakhir hanya ringkasan untuk daftar post. Setiap item mewakili " + `satu akun sosial, jadi caption bisa berbeda per platform.

` + "Untuk TikTok, `items[].platformSettings.privacy` WAJIB dan nilainya berbeda per akun: " + "ambil daftarnya dengan tool `get_platform_options` lebih dulu, jangan menebak.",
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
        platformSettings: z2.record(z2.string(), z2.unknown()).optional().describe(PLATFORM_SETTINGS_DESCRIPTION)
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
    description: "Membuat aturan automation: satu atau beberapa pemicu kata pada DM atau komentar, dan " + "aksi yang dijalankan saat pemicu cocok. Butuh fitur plan `automation`.\n\n" + "Aksi yang tersedia: `reply` (teks tetap, boleh bertombol/berkarusel), `ai_reply` " + "(dibalas AI setelah jeda), `comment_to_dm` (komentar memicu DM), " + "`enroll_sequence` (masukkan penulis ke sequence), dan `award_points` (beri poin).\n\n" + 'Balasan teks tetap boleh membawa tombol (`rich.kind: "button"`) atau kartu ' + 'bergambar (`rich.kind: "carousel"`) — hanya untuk DM, karena balasan komentar ' + `dikirim lewat endpoint yang hanya menerima teks.

` + "Perhatikan: dua aturan dengan pemicu sama akan membalas DUA KALI, jadi periksa " + "`list_automation` lebih dulu sebelum menambah. Aturan dibuat aktif secara default; " + "kirim `isActive: false` untuk menyiapkannya tanpa menjalankannya.",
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
      action: automationActionParam,
      isActive: z2.boolean().optional().describe("Default true")
    }
  },
  {
    name: "update_automation",
    title: "Ubah Automation",
    description: "Mengubah sebagian aturan automation yang sudah ada. Kirim hanya field yang berubah; " + `field yang tidak dikirim tetap seperti semula.

` + "Cara termudah menjeda aturan adalah `isActive: false` — tidak perlu menghapusnya. " + "Mengubah `triggers` atau `action` bisa membuat aturan yang semula jinak ikut membalas, " + "jadi periksa `list_automation` lebih dulu.\n\n" + 'Server memvalidasi keadaan AKHIR, bukan hanya body: `source: "comment"` dengan ' + "`rich` (tombol/kartu) tetap ditolak walau `action` tidak ikut dikirim.",
    scope: "automation:write",
    method: "PATCH",
    path: "/v1/automation/{id}",
    idempotent: true,
    destructive: false,
    openWorld: true,
    params: {
      id: z2.string().describe("ID aturan automation"),
      name: z2.string().min(1).max(100).optional().describe("Nama baru"),
      description: z2.string().max(500).optional(),
      source: z2.enum(["dm", "comment"]).optional().describe("Sumber pemicu baru"),
      socialAccountId: z2.string().nullable().optional().describe("Batasi ke satu akun, atau null untuk semua akun"),
      triggers: z2.array(z2.string().min(1).max(50)).min(1).max(20).optional(),
      action: automationActionParam.optional(),
      isActive: z2.boolean().optional().describe("false untuk menjeda aturan")
    }
  },
  {
    name: "delete_automation",
    title: "Hapus Automation",
    description: "Menghapus aturan automation dengan permanen. Log eksekusi yang sudah tercatat tetap " + "ada untuk audit. Untuk berhenti sementara, pakai `update_automation` dengan " + "`isActive: false` — jauh lebih mudah dibatalkan.",
    scope: "automation:write",
    method: "DELETE",
    path: "/v1/automation/{id}",
    destructive: true,
    params: { id: z2.string().describe("ID aturan automation") }
  },
  {
    name: "create_contact",
    title: "Buat Kontak",
    description: "Buat kontak CRM beserta tag dan field kustom. ID yang sama tidak dibuat dua kali.",
    scope: "contacts:write",
    method: "POST",
    path: "/v1/contacts",
    mode: "body",
    idempotent: true,
    params: {
      name: z2.string().min(1).describe("Nama kontak"),
      email: z2.string().nullable().optional().describe("Email"),
      phone: z2.string().nullable().optional().describe("Telepon"),
      tags: z2.array(z2.string()).optional().describe("Tag kontak"),
      pipelineStage: z2.string().optional().describe("Tahap pipeline (default `new`)"),
      optInStatus: z2.enum(["unknown", "opted_in", "opted_out"]).optional().describe("Status opt-in"),
      customFields: z2.record(z2.string(), z2.unknown()).optional().describe("Nilai field kustom")
    }
  },
  {
    name: "update_contact",
    title: "Ubah Kontak",
    description: "Patch kontak. Kirim `null` pada nilai `customFields` untuk menghapus kunci tersebut.",
    scope: "contacts:write",
    method: "PATCH",
    path: "/v1/contacts/{id}",
    idempotent: true,
    destructive: false,
    params: {
      id: z2.string().describe("ID kontak"),
      name: z2.string().min(1).optional().describe("Nama baru"),
      email: z2.string().nullable().optional().describe("Email baru"),
      phone: z2.string().nullable().optional().describe("Telepon baru"),
      tags: z2.array(z2.string()).optional().describe("Tag pengganti"),
      pipelineStage: z2.string().optional().describe("Tahap pipeline"),
      optInStatus: z2.enum(["unknown", "opted_in", "opted_out"]).optional().describe("Status opt-in"),
      customFields: z2.record(z2.string(), z2.unknown()).optional().describe("Field kustom")
    }
  },
  {
    name: "delete_contact",
    title: "Hapus Kontak",
    description: "Hapus kontak beserta percakapan, pesan, dan catatannya. Tidak bisa dibatalkan.",
    scope: "contacts:write",
    method: "DELETE",
    path: "/v1/contacts/{id}",
    destructive: true,
    params: { id: z2.string().describe("ID kontak") }
  },
  {
    name: "add_contact_note",
    title: "Tambah Catatan Kontak",
    description: "Catatan internal tim; tidak pernah dikirim ke kontak.",
    scope: "contacts:write",
    method: "POST",
    path: "/v1/contacts/{id}/notes",
    mode: "body",
    idempotent: true,
    params: {
      id: z2.string().describe("ID kontak"),
      body: z2.string().min(1).max(4000).describe("Isi catatan")
    }
  },
  {
    name: "delete_contact_note",
    title: "Hapus Catatan Kontak",
    description: "Menghapus satu catatan internal kontak. Catatan lain tidak terpengaruh; " + "tindakan ini tidak bisa dibatalkan.",
    scope: "contacts:write",
    method: "DELETE",
    path: "/v1/contacts/{id}/notes/{noteId}",
    params: {
      id: z2.string().describe("ID kontak"),
      noteId: z2.string().describe("ID catatan (dari `list_contact_notes`)")
    }
  },
  {
    name: "create_contact_field",
    title: "Buat Field Kontak",
    description: "Definisi field kustom. `key` tidak bisa diubah setelah dibuat; tipe `select` butuh opsi.",
    scope: "contacts:write",
    method: "POST",
    path: "/v1/contacts/fields",
    mode: "body",
    idempotent: true,
    params: {
      key: z2.string().regex(/^[a-z][a-z0-9_]{0,49}$/).describe("Kunci field"),
      label: z2.string().min(1).max(100).describe("Label tampilan"),
      type: z2.enum(["text", "number", "date", "select", "boolean"]).describe("Tipe field"),
      options: z2.array(z2.string()).optional().describe("Opsi untuk tipe select"),
      required: z2.boolean().optional().describe("Wajib diisi"),
      sortOrder: z2.number().int().optional().describe("Urutan tampilan")
    }
  },
  {
    name: "update_contact_field",
    title: "Ubah Field Kontak",
    description: "Mengubah definisi field kustom. `key` sengaja tidak bisa diubah — mengubahnya " + "akan memutus nilai yang sudah tersimpan di kontak. Kirim hanya field yang berubah; " + "tipe `select` wajib punya minimal satu opsi (kirim `options` bila mengubah `type`).",
    scope: "contacts:write",
    method: "PATCH",
    path: "/v1/contacts/fields/{fieldId}",
    idempotent: true,
    destructive: false,
    params: {
      fieldId: z2.string().describe("ID definisi field (dari `list_contact_fields`)"),
      label: z2.string().min(1).max(100).optional().describe("Label tampilan baru"),
      type: z2.enum(["text", "number", "date", "select", "boolean"]).optional().describe("Tipe baru; mengganti tipe tidak mengonversi nilai lama"),
      options: z2.array(z2.string().min(1).max(100)).max(100).optional().describe("Opsi select"),
      required: z2.boolean().optional(),
      sortOrder: z2.number().int().min(0).max(1e4).optional()
    }
  },
  {
    name: "delete_contact_field",
    title: "Hapus Field Kontak",
    description: "Menghapus definisi field kustom beserta nilai field itu pada semua kontak. " + "Tidak bisa dibatalkan — pastikan field ini tidak dipakai automation/segment.",
    scope: "contacts:write",
    method: "DELETE",
    path: "/v1/contacts/fields/{fieldId}",
    params: { fieldId: z2.string().describe("ID definisi field") }
  },
  {
    name: "create_contact_segment",
    title: "Buat Segmen Kontak",
    description: "Segmen dinamis dari definisi filter; definisi divalidasi server.",
    scope: "contacts:write",
    method: "POST",
    path: "/v1/contacts/segments",
    mode: "body",
    idempotent: true,
    params: {
      name: z2.string().min(1).max(100).describe("Nama segmen"),
      description: z2.string().nullable().optional().describe("Deskripsi"),
      definition: z2.record(z2.string(), z2.unknown()).describe("Definisi filter segmen")
    }
  },
  {
    name: "delete_contact_segment",
    title: "Hapus Segmen Kontak",
    description: "Menghapus definisi segmen. Kontak anggotanya TIDAK dihapus — hanya segmennya " + "yang hilang, dan kontak itu tetap ada tanpa label segmen tersebut.",
    scope: "contacts:write",
    method: "DELETE",
    path: "/v1/contacts/segments/{segmentId}",
    params: { segmentId: z2.string().describe("ID segmen (dari `list_contact_segments`)") }
  },
  {
    name: "import_contacts",
    title: "Impor Kontak CSV",
    description: "Maksimal 1000 baris. Header wajib memuat `name`. Strategi `merge` memperbarui yang sudah ada.",
    scope: "contacts:write",
    method: "POST",
    path: "/v1/contacts/import",
    mode: "body",
    idempotent: true,
    params: {
      csv: z2.string().min(1).max(2000000).describe("Seluruh isi CSV"),
      strategy: z2.enum(["merge", "skip"]).optional().describe("Default `merge`")
    }
  },
  {
    name: "promote_contacts",
    title: "Promosikan Commenter",
    description: "Buat kontak dari commenter sosial yang dipilih (maksimal 200).",
    scope: "contacts:write",
    method: "POST",
    path: "/v1/contacts/promote",
    mode: "body",
    idempotent: true,
    params: {
      items: z2.array(z2.object({ socialAccountId: z2.string(), platformAuthorId: z2.string() })).min(1).max(200).describe("Pasangan akun dan ID author platform")
    }
  },
  {
    name: "scan_promotable_contacts",
    title: "Pindai Commenter yang Bisa Dipromosikan",
    description: "Memindai commenter yang belum menjadi kontak dan mengembalikan kandidat untuk " + "`promote_contacts` — jadi alurnya pindai dulu, lalu promosikan yang dipilih. " + "Tidak membuat kontak apa pun.",
    scope: "contacts:write",
    method: "POST",
    path: "/v1/contacts/promote-scan",
    idempotent: true
  },
  {
    name: "create_deal",
    title: "Buat Deal",
    description: "Deal di stage `won` memberi poin dan melaporkan konversi ke platform iklan bila aktif.",
    scope: "deals:write",
    method: "POST",
    path: "/v1/deals",
    mode: "body",
    idempotent: true,
    openWorld: true,
    params: {
      contactId: z2.string().min(1).describe("ID kontak"),
      title: z2.string().min(1).max(200).describe("Judul deal"),
      amountMinor: z2.number().int().min(0).describe("Nominal dalam satuan terkecil"),
      currency: z2.string().length(3).optional().describe("Mata uang (default IDR)"),
      expectedCloseAt: z2.string().nullable().optional().describe("Perkiraan tutup (ISO 8601)"),
      stageId: z2.string().nullable().optional().describe("Stage awal"),
      note: z2.string().nullable().optional().describe("Catatan")
    }
  },
  {
    name: "update_deal",
    title: "Ubah Deal",
    description: "Patch deal. Hanya field yang berubah yang ditulis ke riwayat aktivitas.",
    scope: "deals:write",
    method: "PATCH",
    path: "/v1/deals/{id}",
    idempotent: true,
    destructive: false,
    params: {
      id: z2.string().describe("ID deal"),
      title: z2.string().min(1).optional().describe("Judul baru"),
      amountMinor: z2.number().int().min(0).optional().describe("Nominal baru"),
      stageId: z2.string().nullable().optional().describe("Stage baru"),
      expectedCloseAt: z2.string().nullable().optional().describe("Perkiraan tutup"),
      note: z2.string().nullable().optional().describe("Catatan")
    }
  },
  {
    name: "move_deal",
    title: "Pindahkan Deal",
    description: "Pindah stage. Transisi pertama ke `won` memberi poin dan melaporkan konversi ke iklan.",
    scope: "deals:write",
    method: "POST",
    path: "/v1/deals/{id}/move",
    mode: "body",
    idempotent: true,
    destructive: true,
    openWorld: true,
    params: {
      id: z2.string().describe("ID deal"),
      stageId: z2.string().min(1).describe("Stage tujuan")
    }
  },
  {
    name: "delete_deal",
    title: "Hapus Deal",
    description: "Hapus deal beserta riwayat aktivitasnya.",
    scope: "deals:write",
    method: "DELETE",
    path: "/v1/deals/{id}",
    params: { id: z2.string().describe("ID deal") }
  },
  {
    name: "create_deal_stage",
    title: "Buat Stage Deal",
    description: "Stage baru ditaruh di urutan terakhir.",
    scope: "deals:write",
    method: "POST",
    path: "/v1/deals/stages",
    mode: "body",
    idempotent: true,
    params: {
      name: z2.string().min(1).max(80).describe("Nama stage"),
      type: z2.enum(["open", "won", "lost"]).optional().describe("Default `open`"),
      color: z2.string().nullable().optional().describe("Warna hex #RRGGBB")
    }
  },
  {
    name: "reorder_deal_stages",
    title: "Urutkan Stage Deal",
    description: "Daftar harus berisi SEMUA stage organisasi tanpa duplikat.",
    scope: "deals:write",
    method: "PATCH",
    path: "/v1/deals/stages/reorder",
    idempotent: true,
    destructive: false,
    params: {
      stageIds: z2.array(z2.string()).min(1).max(100).describe("Semua ID stage dalam urutan baru")
    }
  },
  {
    name: "update_deal_stage",
    title: "Ubah Stage Deal",
    description: "Mengubah tipe stage menuliskan ulang `closedAt` pada deal di dalamnya.",
    scope: "deals:write",
    method: "PATCH",
    path: "/v1/deals/stages/{id}",
    idempotent: true,
    destructive: false,
    params: {
      id: z2.string().describe("ID stage"),
      name: z2.string().min(1).optional().describe("Nama baru"),
      color: z2.string().nullable().optional().describe("Warna baru")
    }
  },
  {
    name: "delete_deal_stage",
    title: "Hapus Stage Deal",
    description: "Menghapus satu stage pipeline. Bila masih ada deal di dalamnya, server menolak " + "`400` KECUALI `moveToStageId` diisi — deal dipindahkan ke stage itu lebih dulu, " + "lalu stage lama dihapus.",
    scope: "deals:write",
    method: "DELETE",
    path: "/v1/deals/stages/{id}",
    params: {
      id: z2.string().describe("ID stage yang dihapus"),
      moveToStageId: z2.string().optional().describe("Stage tujuan untuk deal yang masih ada; wajib bila stage tidak kosong")
    }
  },
  {
    name: "create_product",
    title: "Buat Produk",
    description: "Tambah produk ke katalog commerce.",
    scope: "products:write",
    method: "POST",
    path: "/v1/commerce/products",
    mode: "body",
    idempotent: true,
    params: {
      name: z2.string().min(1).max(200).describe("Nama produk"),
      price: z2.number().min(0).describe("Harga"),
      description: z2.string().nullable().optional().describe("Deskripsi"),
      currency: z2.string().length(3).optional().describe("Mata uang (default IDR)"),
      imageUrl: z2.string().nullable().optional().describe("URL gambar"),
      productUrl: z2.string().nullable().optional().describe("URL produk"),
      isActive: z2.boolean().optional().describe("Aktif (default true)")
    }
  },
  {
    name: "update_product",
    title: "Ubah Produk",
    description: "Patch produk. Kirim setidaknya satu field.",
    scope: "products:write",
    method: "PATCH",
    path: "/v1/commerce/products/{id}",
    idempotent: true,
    destructive: false,
    params: {
      id: z2.string().describe("ID produk"),
      name: z2.string().min(1).optional().describe("Nama baru"),
      price: z2.number().min(0).optional().describe("Harga baru"),
      isActive: z2.boolean().optional().describe("Aktif / nonaktif"),
      description: z2.string().nullable().optional().describe("Deskripsi")
    }
  },
  {
    name: "delete_product",
    title: "Hapus Produk",
    description: "Hapus permanen dari katalog; snapshot pada order lama tetap ada.",
    scope: "products:write",
    method: "DELETE",
    path: "/v1/commerce/products/{id}",
    params: { id: z2.string().describe("ID produk") }
  },
  {
    name: "create_order",
    title: "Buat Order",
    description: "Order dibuat atomik dengan klaim diskon. `checkoutUrl` dikembalikan sekali saja.",
    scope: "orders:write",
    method: "POST",
    path: "/v1/commerce/orders",
    mode: "body",
    idempotent: true,
    openWorld: true,
    params: {
      items: z2.array(z2.object({ productId: z2.string(), qty: z2.number().int().min(1).max(999) })).min(1).max(50).describe("Item order"),
      contactId: z2.string().nullable().optional().describe("ID kontak pembeli"),
      channelAccountId: z2.string().nullable().optional().describe("ID kanal asal"),
      discountCode: z2.string().nullable().optional().describe("Kode diskon"),
      gateway: z2.enum(["midtrans", "xendit"]).nullable().optional().describe("Gateway")
    }
  },
  {
    name: "cancel_order",
    title: "Batalkan Order",
    description: "Klaim diskon dilepaskan. Order yang sudah terminal ditolak 409.",
    scope: "orders:write",
    method: "POST",
    path: "/v1/commerce/orders/{id}/cancel",
    idempotent: true,
    destructive: true,
    params: { id: z2.string().describe("ID order") }
  },
  {
    name: "refresh_checkout_link",
    title: "Perbarui Tautan Checkout",
    description: "Tautan lama langsung mati. Hanya untuk order draft / menunggu pembayaran.",
    scope: "orders:write",
    method: "POST",
    path: "/v1/commerce/orders/{id}/checkout-link",
    idempotent: true,
    openWorld: true,
    params: { id: z2.string().describe("ID order") }
  },
  {
    name: "create_discount_code",
    title: "Buat Kode Diskon",
    description: "Kode dinormalisasi kapital; diskon persen maksimal 100.",
    scope: "discounts:write",
    method: "POST",
    path: "/v1/commerce/discount-codes",
    mode: "body",
    idempotent: true,
    params: {
      code: z2.string().min(3).max(32).describe("Kode diskon"),
      kind: z2.enum(["percent", "fixed"]).describe("Jenis diskon"),
      value: z2.number().int().min(1).describe("Nilai diskon"),
      maxUses: z2.number().int().nullable().optional().describe("Batas pemakaian"),
      expiresAt: z2.string().nullable().optional().describe("Kedaluwarsa (ISO 8601)"),
      active: z2.boolean().optional().describe("Aktif (default true)")
    }
  },
  {
    name: "update_discount_code",
    title: "Ubah Kode Diskon",
    description: "`maxUses` tidak boleh diturunkan di bawah pemakaian saat ini.",
    scope: "discounts:write",
    method: "PATCH",
    path: "/v1/commerce/discount-codes/{id}",
    idempotent: true,
    destructive: false,
    params: {
      id: z2.string().describe("ID kode diskon"),
      value: z2.number().int().min(1).optional().describe("Nilai baru"),
      maxUses: z2.number().int().nullable().optional().describe("Batas baru"),
      active: z2.boolean().optional().describe("Aktif / nonaktif")
    }
  },
  {
    name: "delete_discount_code",
    title: "Hapus Kode Diskon",
    description: "Kode yang sudah dipakai tidak bisa dihapus (409).",
    scope: "discounts:write",
    method: "DELETE",
    path: "/v1/commerce/discount-codes/{id}",
    params: { id: z2.string().describe("ID kode diskon") }
  },
  {
    name: "create_appointment_service",
    title: "Buat Layanan Janji Temu",
    description: "Layanan baru dengan durasi dan harga dalam satuan terkecil mata uang.",
    scope: "appointments:write",
    method: "POST",
    path: "/v1/appointments/services",
    mode: "body",
    idempotent: true,
    params: {
      name: z2.string().min(1).describe("Nama layanan"),
      durationMinutes: z2.number().int().min(1).max(1440).describe("Durasi menit"),
      priceMinor: z2.number().int().nullable().optional().describe("Harga"),
      currency: z2.string().nullable().optional().describe("Mata uang 3 huruf"),
      description: z2.string().nullable().optional().describe("Deskripsi"),
      isActive: z2.boolean().describe("Aktif atau tidak")
    }
  },
  {
    name: "update_appointment_service",
    title: "Ubah Layanan Janji Temu",
    description: "Nonaktifkan dengan `isActive: false` — tidak ada endpoint DELETE.",
    scope: "appointments:write",
    method: "PUT",
    path: "/v1/appointments/services/{id}",
    idempotent: true,
    destructive: false,
    params: {
      id: z2.string().describe("ID layanan"),
      name: z2.string().min(1).describe("Nama layanan"),
      durationMinutes: z2.number().int().min(1).max(1440).describe("Durasi menit"),
      priceMinor: z2.number().int().nullable().optional().describe("Harga"),
      currency: z2.string().nullable().optional().describe("Mata uang"),
      description: z2.string().nullable().optional().describe("Deskripsi"),
      isActive: z2.boolean().describe("Aktif atau tidak")
    }
  },
  {
    name: "update_appointment_settings",
    title: "Ubah Pengaturan Janji Temu",
    description: "Membutuhkan peran admin/owner organisasi pembuat key.",
    scope: "appointments:write",
    method: "PUT",
    path: "/v1/appointments/settings",
    idempotent: true,
    destructive: false,
    params: {
      timezone: z2.string().describe("Zona waktu IANA, mis. Asia/Jakarta"),
      minLeadMinutes: z2.number().int().min(0).describe("Jeda minimum"),
      weeklyHours: z2.array(z2.object({ enabled: z2.boolean(), start: z2.string(), end: z2.string() })).describe("Jam kerja mingguan"),
      googleSyncEnabled: z2.boolean().describe("Sinkronkan ke Google Calendar"),
      googleCalendarId: z2.string().describe("ID kalender Google")
    }
  },
  {
    name: "create_booking",
    title: "Buat Booking",
    description: "Slot yang sudah dipakai ditolak 409. Bila sinkron Google aktif, acara ditulis sebelum respons.",
    scope: "appointments:write",
    method: "POST",
    path: "/v1/appointments/bookings",
    mode: "body",
    idempotent: true,
    openWorld: true,
    params: {
      contactId: z2.string().describe("ID kontak"),
      serviceId: z2.string().describe("ID layanan"),
      startsAt: z2.string().describe("Waktu mulai (ISO 8601)"),
      note: z2.string().nullable().optional().describe("Catatan booking")
    }
  },
  {
    name: "update_booking_status",
    title: "Ubah Status Booking",
    description: "Transisi divalidasi dan disinkronkan ke Google Calendar.",
    scope: "appointments:write",
    method: "PATCH",
    path: "/v1/appointments/bookings/{id}/status",
    idempotent: true,
    destructive: false,
    openWorld: true,
    params: {
      id: z2.string().describe("ID booking"),
      status: z2.enum(["booked", "cancelled", "completed", "no_show"]).describe("Status baru")
    }
  },
  {
    name: "resync_booking",
    title: "Sinkron Ulang Booking",
    description: "Tarik ulang status booking dari Google Calendar.",
    scope: "appointments:write",
    method: "POST",
    path: "/v1/appointments/bookings/{id}/google-resync",
    idempotent: true,
    openWorld: true,
    params: { id: z2.string().describe("ID booking") }
  },
  {
    name: "update_point_settings",
    title: "Ubah Pengaturan Poin",
    description: "Level harus mencakup 0 dan ambang unik. Membutuhkan admin/owner organisasi.",
    scope: "points:write",
    method: "PUT",
    path: "/v1/points/settings",
    idempotent: true,
    destructive: false,
    params: {
      levels: z2.array(z2.object({ name: z2.string(), minPoints: z2.number().int() })).min(1).describe("Level poin"),
      orderPointsEnabled: z2.boolean().describe("Poin dari order aktif"),
      orderPointsPerAmount: z2.number().int().describe("Poin per satuan nominal"),
      orderAmountUnitMinor: z2.number().int().describe("Satuan nominal"),
      dealPointsEnabled: z2.boolean().describe("Poin deal aktif"),
      dealWonPoints: z2.number().int().describe("Poin deal menang")
    }
  },
  {
    name: "adjust_contact_points",
    title: "Sesuaikan Poin Kontak",
    description: "`award`/`redeem` butuh angka positif; `adjust` menerima angka bertanda. " + "Kunci idempotensi mencegah poin dobel.",
    scope: "points:write",
    method: "POST",
    path: "/v1/points/contacts/{contactId}/adjust",
    mode: "body",
    idempotent: true,
    params: {
      contactId: z2.string().describe("ID kontak"),
      kind: z2.enum(["award", "redeem", "adjust"]).describe("Jenis perubahan"),
      points: z2.number().describe("Jumlah poin"),
      note: z2.string().optional().describe("Catatan ledger")
    }
  },
  {
    name: "create_broadcast",
    title: "Buat Broadcast",
    description: "Buat draft broadcast. Ambil ID kanal/segmen dari `get_broadcast_meta`, jangan menebak.",
    scope: "broadcasts:write",
    method: "POST",
    path: "/v1/broadcasts",
    mode: "body",
    idempotent: true,
    params: {
      name: z2.string().min(1).max(120).describe("Nama broadcast"),
      channelAccountId: z2.string().nullable().optional().describe("ID kanal"),
      segmentId: z2.string().nullable().optional().describe("ID segmen"),
      targetDefinition: z2.record(z2.string(), z2.unknown()).optional().describe("Filter penerima"),
      content: z2.record(z2.string(), z2.unknown()).describe("Teks/media/tombol pesan"),
      timezone: z2.string().optional().describe("Zona waktu penjadwalan"),
      schedule: z2.record(z2.string(), z2.unknown()).optional().describe("Jadwal")
    }
  },
  {
    name: "preview_broadcast",
    title: "Pratinjau Penerima Broadcast",
    description: "Hanya menghitung jumlah penerima — TIDAK mengirim atau menulis data.",
    scope: "broadcasts:write",
    method: "POST",
    path: "/v1/broadcasts/{id}/preview",
    params: { id: z2.string().describe("ID broadcast") }
  },
  {
    name: "schedule_broadcast",
    title: "Jadwalkan Broadcast",
    description: "Worker akan mematerialisasi penerima dan mengantrekan pesan ke tiap kanal.",
    scope: "broadcasts:write",
    method: "POST",
    path: "/v1/broadcasts/{id}/schedule",
    idempotent: true,
    destructive: true,
    openWorld: true,
    params: { id: z2.string().describe("ID broadcast") }
  },
  {
    name: "cancel_broadcast",
    title: "Batalkan Broadcast",
    description: "Hanya broadcast yang belum terminal yang bisa dibatalkan.",
    scope: "broadcasts:write",
    method: "POST",
    path: "/v1/broadcasts/{id}/cancel",
    idempotent: true,
    openWorld: true,
    params: { id: z2.string().describe("ID broadcast") }
  },
  {
    name: "delete_broadcast",
    title: "Hapus Broadcast",
    description: "Hapus broadcast beserta daftar penerimanya.",
    scope: "broadcasts:write",
    method: "DELETE",
    path: "/v1/broadcasts/{id}",
    params: { id: z2.string().describe("ID broadcast") }
  },
  {
    name: "update_conversion_settings",
    title: "Ubah Pengaturan Konversi",
    description: "Simpan kredensial Meta CAPI / Google Ads terenkripsi. `null` menghapus, " + "undefined mempertahankan nilai lama. Membutuhkan admin/owner.",
    scope: "conversions:write",
    method: "PUT",
    path: "/v1/conversions/settings",
    idempotent: true,
    destructive: false,
    openWorld: true,
    params: {
      metaEnabled: z2.boolean().describe("Aktifkan Meta CAPI"),
      metaPixelId: z2.string().nullable().optional().describe("Pixel ID"),
      metaAccessToken: z2.string().nullable().optional().describe("Token Meta"),
      metaTestEventCode: z2.string().nullable().optional().describe("Kode uji Meta"),
      googleEnabled: z2.boolean().describe("Aktifkan Google Ads"),
      googleCustomerId: z2.string().nullable().optional().describe("Customer ID"),
      googleLoginCustomerId: z2.string().nullable().optional().describe("Login customer ID"),
      googleConversionActionId: z2.string().nullable().optional().describe("Conversion action ID"),
      googleRefreshToken: z2.string().nullable().optional().describe("Refresh token"),
      autoOrderEnabled: z2.boolean().describe("Lapor otomatis order berbayar"),
      autoOrderEventName: z2.string().min(1).describe("Nama event order"),
      autoDealEnabled: z2.boolean().describe("Lapor otomatis deal menang"),
      autoDealEventName: z2.string().min(1).describe("Nama event deal")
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
    idempotentHint: readOnly || tool.method === "GET" || tool.idempotent === true,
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
  const queryOnly = tool.method === "GET" || tool.method === "DELETE" && tool.mode !== "body";
  for (const [key, value] of Object.entries(args)) {
    if (value === undefined)
      continue;
    if (CLIENT_ONLY_PARAMS.has(key))
      continue;
    if (path.includes(`{${key}}`)) {
      path = path.replace(`{${key}}`, encodeURIComponent(String(value)));
      pathParams.add(key);
    } else if (queryOnly) {
      query.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  }
  if (query.length)
    path += `?${query.join("&")}`;
  const isBody = useBody && (tool.method !== "DELETE" || tool.mode === "body");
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
