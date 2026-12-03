# Sahabat Kreator MCP Server

Server [MCP](https://modelcontextprotocol.io) **stdio** untuk
[Sahabat Kreator](https://sahabatkreator.com). Memberi agen AI — Claude Desktop,
Cursor, Windsurf, dan klien MCP lain — akses terkendali ke data organisasi Anda,
**tanpa** menyerahkan cookie sesi.

Agen bisa membaca data, menyiapkan caption, **dan menerbitkan post** — termasuk
mengimpor video/gambar hasil generator AI beserta caption dan hashtag-nya. Semua
tetap dibatasi scope token Anda: tool yang scope-nya tidak Anda miliki tidak
pernah dikirimkan ke klien.

Adapter tipis di atas Public API `/v1`: setiap tool MCP = satu endpoint `/v1`.
Tidak ada logika bisnis di sini, dan otorisasi tetap diperiksa ulang oleh `/v1`
pada setiap panggilan.

---

## Menjalankan

```bash
# Tanpa instalasi — npm mengambil repo ini, memasang dua dependensinya, lalu jalan
npx -y github:sahabatkreatorcom/sahabatkreator-mcp

# Atau: clone lalu jalankan
git clone https://github.com/sahabatkreatorcom/sahabatkreator-mcp.git
cd sahabatkreator-mcp && npm install && node dist/index.js
```

API key bisa lewat env atau argumen pertama:

```bash
SAHABATKREATOR_API_KEY=sk_api_... npx -y github:sahabatkreatorcom/sahabatkreator-mcp
npx -y github:sahabatkreatorcom/sahabatkreator-mcp sk_api_...
```

| Env | Default | Keterangan |
|---|---|---|
| `SAHABATKREATOR_API_KEY` | — (wajib) | Token `sk_api_...` dari **Settings → API** |
| `SERVER_URL` | `http://localhost:3000` | Origin API, **tanpa** trailing slash |

Untuk produksi, `SERVER_URL` **wajib** diisi `https://sahabatkreator.com` —
defaultnya localhost.

Saat boot, server memanggil `GET /v1/ping` sekali untuk memverifikasi token dan
membaca scope-nya, lalu menulis ringkasan ke stderr:

```
[mcp] Sahabat Kreator MCP server berjalan (4 tool, scope token: accounts:read, posts:read)
```

Kalau muncul `scope token: belum terverifikasi`, tokennya belum bisa dipastikan —
biasanya `SERVER_URL` atau API key salah. Server **tidak** keluar: kegagalannya
dilaporkan apa adanya dan dicoba lagi saat tool dipanggil, supaya gangguan
jaringan sesaat tidak membuat klien melaporkan "server gagal start".

Daftar scope disegarkan setiap 30 detik. Kalau Anda menambah scope pada key yang
sama, tool baru muncul tanpa perlu menjalankan ulang proses ini — klien yang
mendukung `tools/list_changed` akan diberi tahu langsung. Yang perlu diketahui:
tool yang **dicabut** scope-nya tidak dilepas dari daftar sampai proses ini
dimulai ulang, tapi panggilannya tetap ditolak `403` oleh `/v1`.

---

## Konfigurasi klien

### Claude Desktop

`claude_desktop_config.json`
(Windows: `%APPDATA%\Claude\` · macOS: `~/Library/Application Support/Claude/`)

```json
{
  "mcpServers": {
    "sahabatkreator": {
      "command": "npx",
      "args": ["-y", "github:sahabatkreatorcom/sahabatkreator-mcp"],
      "env": {
        "SAHABATKREATOR_API_KEY": "sk_api_...",
        "SERVER_URL": "https://sahabatkreator.com"
      }
    }
  }
}
```

### Cursor / Windsurf / klien lain

Sama: command `npx`, argumen `-y github:sahabatkreatorcom/sahabatkreator-mcp`,
plus dua env di atas. Protokolnya stdio — **bukan** HTTP/SSE.

> Butuh klien yang mendukung HTTP dan tidak ingin memasang apa pun? Pakai
> **MCP remote** di `POST https://sahabatkreator.com/mcp` — cukup URL + API key,
> tanpa proses lokal. Kemampuannya sama, karena tabel tool-nya satu sumber.
> Panduan: <https://sahabatkreator.com/developers/resep>.

---

## Scope menentukan tool yang muncul

Tool MCP **mengikuti scope token** — token read-only tidak akan pernah melihat
tool tulis. Pilih scope saat membuat key di **Settings → API**.

| Tool | Scope |
|---|---|
| `ping`, `get_me` | — (selalu tersedia) |
| `list_accounts`, `get_account`, `account_statistic`, `get_platform_options` | `accounts:read` |
| `list_posts`, `get_post` | `posts:read` |
| `analytics_overview`, `analytics_top_posts`, `analytics_timeseries` | `analytics:read` |
| `report_summary` | `reports:read` |
| `list_media` | `media:read` |
| `render_manifest` | `renders:read` |
| `list_automation` | `automation:read` |
| `webhook_deliveries`, `list_webhook_endpoints`, `list_webhook_events` | `webhooks:read` |
| `list_conversations`, `list_conversation_messages`, `list_conversation_templates`, `list_conversation_notes` | `conversations:read` |
| `list_channels` | `channels:read` |
| `connect_telegram_channel` | `channels:write` |
| `list_contacts`, `get_contact`, `get_contact_timeline`, `list_contact_fields`, `list_contact_segments`, `list_contact_segment_members`, `list_contact_notes` | `contacts:read` |
| `list_deals`, `get_deal`, `list_deal_stages`, `get_deal_board`, `list_contact_deals` | `deals:read` |
| `list_products` | `products:read` |
| `list_appointments`, `list_appointment_services`, `get_appointment_settings`, `find_appointment_slots` | `appointments:read` |
| `list_point_ledger`, `point_leaderboard`, `get_point_settings`, `contact_points` | `points:read` |
| `list_orders`, `get_order` | `orders:read` |
| `list_discount_codes` | `discounts:read` |
| `list_broadcasts`, `get_broadcast_meta`, `get_broadcast`, `list_broadcast_recipients` | `broadcasts:read` |
| `get_conversion_settings`, `list_conversion_log` | `conversions:read` |
| `list_flows`, `get_flow`, `list_flow_runs` | `flows:read` |
| `list_sequences`, `get_sequence`, `list_sequence_enrollments` | `sequences:read` |
| `list_chat_links`, `get_chat_link` | `chatlinks:read` |
| `trends`, `ai_usage` | `ai:read` |
| `ai_caption`, `ai_hashtag`, `ai_rewrite`, `ai_repurpose`, `trend_ideas` | `ai:write` |
| `import_media` | `media:write` |
| `create_upload_url`, `confirm_upload` | `media:write` |
| `create_post`, `delete_post` | `posts:write` |
| `publish_post`, `retry_post` | `posts:publish` |
| `create_carousel`, `get_carousel`, `create_video`, `get_video`, `create_auto_clip`, `get_auto_clip`, `select_auto_clip` | `renders:write` |
| `create_automation`, `update_automation`, `delete_automation` | `automation:write` |
| `send_conversation_message`, `assign_conversation`, `send_whatsapp_template`, `add_conversation_note`, `delete_conversation_note` | `conversations:write` |
| `disconnect_account` | `accounts:disconnect` |
| `create_webhook_endpoint`, `update_webhook_endpoint`, `delete_webhook_endpoint` | `webhooks:write` |
| `create_contact`, `update_contact`, `delete_contact`, `add_contact_note`, `delete_contact_note`, `create_contact_field`, `update_contact_field`, `delete_contact_field`, `create_contact_segment`, `delete_contact_segment`, `import_contacts`, `scan_promotable_contacts`, `promote_contacts` | `contacts:write` |
| `create_deal`, `update_deal`, `move_deal`, `delete_deal`, `create_deal_stage`, `reorder_deal_stages`, `update_deal_stage`, `delete_deal_stage` | `deals:write` |
| `create_product`, `update_product`, `delete_product` | `products:write` |
| `create_order`, `cancel_order`, `refresh_checkout_link` | `orders:write` |
| `create_discount_code`, `update_discount_code`, `delete_discount_code` | `discounts:write` |
| `create_appointment_service`, `update_appointment_service`, `update_appointment_settings`, `create_booking`, `update_booking_status`, `resync_booking` | `appointments:write` |
| `update_point_settings`, `adjust_contact_points` | `points:write` |
| `create_broadcast`, `preview_broadcast`, `schedule_broadcast`, `cancel_broadcast`, `delete_broadcast` | `broadcasts:write` |
| `update_conversion_settings` | `conversions:write` |
| `create_flow`, `update_flow`, `delete_flow`, `save_flow_version`, `publish_flow`, `restore_flow_version`, `rotate_flow_webhook_token` | `flows:write` |
| `create_sequence`, `update_sequence`, `delete_sequence`, `replace_sequence_steps`, `enroll_sequence_contacts`, `cancel_sequence_enrollment` | `sequences:write` |
| `create_chat_link`, `update_chat_link`, `delete_chat_link`, `regenerate_chat_link_ref` | `chatlinks:write` |

Katalog lengkapnya **164 tool** (67 baca + 97 tulis). `orders:read` dipisah dari `products:read` karena
order memuat pembeli dan nominal; `discounts:read`, `broadcasts:read`, dan
`conversions:read` juga terpisah. Scope tulis yang baru tidak masuk consent OAuth
default — kunci lama harus dibuat ulang untuk melihatnya. `automation:read` tidak
membuka flow/sequence/tautan pemicu, dan ketiga scope tulis otomasi terpisah satu
sama lain — `flows:write` tidak membuka tulis sequence maupun tautan pemicu;
`conversations:read` tidak pernah membuka
balasan; `webhooks:read` tidak pernah mengubah tujuan webhook; dan
`broadcasts:read` tidak bisa menjadwalkan siaran.

`ai_caption`, `ai_hashtag`, `ai_rewrite`, `ai_repurpose`, dan `trend_ideas`
**mengonsumsi kredit AI** — tarifnya sama dengan pemakaian lewat UI.
`get_platform_options` wajib dipanggil sebelum `create_post` ke akun TikTok:
daftar `privacy` yang sah berbeda per akun dan tidak bisa ditebak.

`disconnect_account` memakai scope `accounts:disconnect`, bukan `accounts:write`.
Ia menghapus semua post akun itu lewat cascade dan menonaktifkan aturan automation
yang menyasar akun tersebut; kirim `confirmUsername` persis seperti di
`list_accounts` dan pastikan pembuat key punya permission `accounts.disconnect`.

### Menerbitkan post tidak bisa dibatalkan

`publish_post` menayangkan konten ke akun sosial yang sungguhan, dan setelah
tayang pembatalannya harus manual di platform tersebut. Karena itu scope-nya
**dipisah** dari `posts:write`: key dengan `posts:write` bisa membuat draf dan
menjadwalkan, tapi tidak bisa menayangkan. Tool ini juga ditandai
`destructiveHint: true` supaya klien yang mendukung konfirmasi akan menanyakannya
lebih dulu. `send_conversation_message` juga demikian: pesan yang terkirim tidak
bisa diedit atau ditarik. `assign_conversation` bisa dibatalkan, jadi tidak
memakai anotasi destruktif.

Secret endpoint webhook hanya dikirim saat membuat/mengganti dan tidak pernah
dikembalikan server — simpan sendiri bila Anda perlu memverifikasi HMAC.

### Retry tidak menggandakan resource

Tool tulis mengirim `Idempotency-Key` yang diturunkan dari nama tool + argumennya,
jadi panggilan yang diulang setelah timeout mengembalikan hasil panggilan pertama
alih-alih membuat post kedua. Konsekuensinya, dua panggilan dengan isi identik
dalam 24 jam dianggap satu. Kalau memang ingin membuat dua resource yang isinya
sama, kirim parameter `idempotencyKey` berisi nilai berbeda pada tool yang
mendukungnya.

### Mengirim gambar atau video

Argumen MCP adalah JSON — tidak ada tipe biner, dan model tidak memegang berkasnya.
Jadi berkasnya harus punya alamat:

- `import_media` — kalau berkasnya sudah punya URL publik, server yang
  mengunduhnya. Satu langkah, dan cara paling praktis untuk agen berbasis obrolan.
- `create_upload_url` → `confirm_upload` — kalau Anda ingin mengunggah dari mesin
  sendiri: minta URL bertanda tangan, `PUT` berkasnya ke sana, lalu konfirmasi.
  Berkas tidak lewat server aplikasi, jadi ukurannya boleh sampai 100 MB.

Di kedua jalur, ukuran, tipe, dan **isi aslinya** diverifikasi ulang di server —
bukan sekadar `Content-Type` yang diklaim.

---

## Isi repo ini

| Berkas | Keterangan |
|---|---|
| `dist/index.js` | **Artefak hasil build.** Berisi hanya kode Sahabat Kreator, tanpa dependensi yang dilipat — jadi bisa Anda baca sebelum mempercayakannya dengan API key |
| `package.json` | Dua dependensi: `zod` dan `@modelcontextprotocol/sdk` |
| `README.md` | Dokumen ini |
| `LICENSE` | MIT |

Repo ini **dihasilkan** dari repositori utama Sahabat Kreator dan tidak menerima
patch langsung: tabel tool dan seluruh keputusan hidup di satu tempat di sana,
supaya transport stdio ini dan transport HTTP (`POST /mcp`) tidak pernah berbeda
diam-diam. Perubahan dikirim lewat repositori utama lalu di-generate ulang.

Dua dependensinya sengaja **tidak** dilipat ke dalam bundel, supaya yang tersisa
di `dist/index.js` benar-benar hanya kode kami — proses ini menerima API key Anda,
jadi ia harus bisa diperiksa, bukan blob besar yang tidak terbaca.

---

## Troubleshooting

| Gejala | Sebab |
|---|---|
| `SAHABATKREATOR_API_KEY belum diset` | Env belum diisi dan tidak ada argumen pertama |
| `[mcp] Token belum bisa diverifikasi: ... 401` | Token salah/dicabut/kedaluwarsa, atau `SERVER_URL` salah. Prosesnya tetap jalan dan akan mencoba lagi |
| `[mcp] Token belum bisa diverifikasi: ... 402` | Plan organisasi tidak punya `api_access` |
| Tool tulis tidak muncul di klien | Token tidak punya scope yang cocok — `posts:write` untuk draf/jadwal, `posts:publish` untuk menerbitkan, `media:write` untuk berkas. Buat key baru, atau tunggu sampai 30 detik bila scope baru saja ditambahkan pada key yang sama |
| Tool yang baru diberi scope tetap tidak muncul | Klien menyimpan daftar tool sejak `tools/list` pertama dan belum tentu menghormati notifikasi `tools/list_changed`. Mulai ulang kliennya |
| `Token tidak punya scope "..."` | Tool dipanggil padahal scope-nya tidak ada di token |
| `429` | Rate limit `/v1` — 60 permintaan/menit **per key** |
| `403` | Key tidak punya scope untuk endpoint itu |
| `409` + `idempotency_in_flight` | Panggilan sebelumnya dengan isi yang sama masih berjalan — tunggu lalu ulangi |
| `422` + `idempotency_key_reused` | Anda mengirim `idempotencyKey` yang sama dengan isi berbeda. Pakai nilai baru untuk isi baru |

**Key mati otomatis** bila pembuatnya dikeluarkan dari organisasi (role
di-resolve live dari tabel `member`). Kalau tiba-tiba 401 padahal token baru,
periksa keanggotaan organisasi pembuat key.

---

## Lisensi

[MIT](LICENSE). Pakai, ubah, dan sebarkan bebas — termasuk secara komersial.

Dokumentasi API lengkapnya ada di <https://sahabatkreator.com/developers>.
