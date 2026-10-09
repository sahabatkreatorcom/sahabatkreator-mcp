# Sahabat Kreator MCP Server

Server [MCP](https://modelcontextprotocol.io) **stdio** untuk
[Sahabat Kreator](https://sahabatkreator.com). Memberi agen AI — Claude Desktop,
Cursor, Windsurf, dan klien MCP lain — akses terkendali ke data organisasi Anda,
**tanpa** menyerahkan cookie sesi.

Adapter tipis di atas Public API `/v1`: setiap tool MCP = satu endpoint `/v1`.
Tidak ada logika bisnis di sini.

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
[mcp] Sahabat Kreator MCP server berjalan (9 tool, scope token: accounts:read, posts:read)
```

Kalau muncul `scope token: none`, tokennya valid tapi belum diberi scope apa pun —
hanya `ping` yang akan tersedia.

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
| `ping` | — (selalu tersedia) |
| `list_accounts` | `accounts:read` |
| `list_posts`, `get_post` | `posts:read` |
| `analytics_overview`, `analytics_top_posts` | `analytics:read` |
| `report_summary` | `reports:read` |
| `list_media` | `media:read` |
| `render_manifest` | `renders:read` |
| `list_automation` | `automation:read` |
| `webhook_deliveries` | `webhooks:read` |
| `trends` | `ai:read` |
| `ai_caption`, `ai_hashtag` | `ai:write` |

`ai_caption` dan `ai_hashtag` **mengonsumsi kredit AI** — tarifnya sama dengan
pemakaian lewat UI.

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
| `Gagal memverifikasi token: ... 401` | Token salah/dicabut/kedaluwarsa, atau `SERVER_URL` salah |
| `Gagal memverifikasi token: ... 402` | Plan organisasi tidak punya `api_access` |
| Tool tulis tidak muncul di klien | Token tidak punya scope `*:write` — buat key baru |
| `Token tidak punya scope "..."` | Tool dipanggil padahal scope-nya tidak ada di token |
| `429` | Rate limit `/v1` — 60 permintaan/menit **per key** |
| `403` | Key tidak punya scope untuk endpoint itu |

**Key mati otomatis** bila pembuatnya dikeluarkan dari organisasi (role
di-resolve live dari tabel `member`). Kalau tiba-tiba 401 padahal token baru,
periksa keanggotaan organisasi pembuat key.

---

## Lisensi

[MIT](LICENSE). Pakai, ubah, dan sebarkan bebas — termasuk secara komersial.

Dokumentasi API lengkapnya ada di <https://sahabatkreator.com/developers>.
