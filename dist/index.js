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
    description: "Daftar percakapan lintas kanal milik organisasi, terurut dari pesan terakhir. " + "`aiReplyGuard` mengikuti pengaman balasan AI organisasi.",
    scope: "conversations:read",
    method: "GET",
    path: "/v1/conversations",
    params: {
      status: z2.enum(["open", "pending", "closed"]).optional().describe("Saring status percakapan"),
      assignment: z2.enum(["mine", "unassigned"]).optional().describe("Saring penugasan: punya saya atau belum ditugaskan"),
      q: z2.string().max(120).optional().describe("Cari nama/telepon kontak")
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
    name: "get_deal",
    title: "Detail Deal",
    description: "Detail satu deal beserta stage, kontak, dan riwayat aktivitasnya " + "(termasuk perubahan stage).",
    scope: "deals:read",
    method: "GET",
    path: "/v1/deals/{id}",
    params: { id: z2.string().describe("ID deal") }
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
    description: "Membuat aturan automation: satu atau beberapa pemicu kata pada DM atau komentar, dan " + "aksi balasan (teks tetap atau balasan AI). Butuh fitur plan `automation`.\n\n" + 'Balasan teks tetap boleh membawa tombol (`rich.kind: "button"`) atau kartu ' + 'bergambar (`rich.kind: "carousel"`) — hanya untuk DM, karena balasan komentar ' + `dikirim lewat endpoint yang hanya menerima teks.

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
      action: z2.discriminatedUnion("type", [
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
        })
      ]).describe("Aksi yang dijalankan saat pemicu cocok"),
      isActive: z2.boolean().optional().describe("Default true")
    }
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
