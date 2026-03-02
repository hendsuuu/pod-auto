# POD Automation System

> Production-ready Print-on-Demand automation system with Next.js, Neon PostgreSQL, Etsy, and Printify.

## 🏗️ Architecture

```
References → StyleKit → Concepts → Designs → Mockups → Listings → Publish
         ↓               ↓            ↓           ↓            ↓
     Cloudflare R2    Inngest      Inngest     Inngest   Etsy + Printify
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- [Neon PostgreSQL](https://neon.tech) account
- [Cloudflare R2](https://developers.cloudflare.com/r2/) bucket
- [Inngest](https://inngest.com) account
- [Etsy Developer](https://www.etsy.com/developers/) account
- [Printify](https://printify.com) account

### 1. Clone & Install

```bash
git clone <your-repo>
cd pod_automation
npm install
```

### 2. Environment Setup

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

| Variable               | Description                        |
| ---------------------- | ---------------------------------- |
| `DATABASE_URL`         | Neon PostgreSQL connection string  |
| `R2_ACCOUNT_ID`        | Cloudflare account ID              |
| `R2_ACCESS_KEY_ID`     | R2 access key                      |
| `R2_SECRET_ACCESS_KEY` | R2 secret key                      |
| `R2_BUCKET_NAME`       | R2 bucket name                     |
| `R2_PUBLIC_URL`        | R2 public URL                      |
| `ETSY_API_KEY`         | Etsy API keystring                 |
| `ETSY_SHARED_SECRET`   | Etsy shared secret                 |
| `ETSY_REDIRECT_URI`    | OAuth callback URL                 |
| `PRINTIFY_API_KEY`     | Printify API key                   |
| `PRINTIFY_SHOP_ID`     | Printify shop ID                   |
| `INNGEST_EVENT_KEY`    | Inngest event key                  |
| `INNGEST_SIGNING_KEY`  | Inngest signing key                |
| `ADMIN_PASSWORD`       | Dashboard login password           |
| `AUTH_SECRET`          | Session encryption key (32+ chars) |

### 3. Database Setup (Neon)

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init

# Seed mockup templates
npx prisma db seed
```

### 4. Run Development

```bash
# Start Next.js
npm run dev

# In another terminal - start Inngest dev server
npx inngest-cli@latest dev
```

Visit `http://localhost:3000` → Enter your admin password → Dashboard.

## 📁 Project Structure

```
├── prisma/
│   ├── schema.prisma        # 10 models, enums, indexes
│   └── seed.ts              # Mockup template seeds
├── src/
│   ├── app/
│   │   ├── api/              # REST API routes
│   │   │   ├── auth/         # Login/logout
│   │   │   ├── connect/      # Etsy OAuth, Printify
│   │   │   ├── designs/      # Approve/reject
│   │   │   ├── inngest/      # Inngest serve
│   │   │   ├── listings/     # Drafts, publish
│   │   │   ├── mockups/      # Templates CRUD
│   │   │   └── references/   # Upload, run pipeline
│   │   ├── dashboard/        # 8 dashboard pages
│   │   └── login/            # Auth login page
│   ├── components/
│   │   ├── brutal/           # Neo Brutalism components
│   │   └── ui/               # Layout components
│   ├── lib/
│   │   ├── auth/             # Session management
│   │   ├── etsy/             # OAuth + API client
│   │   ├── generation/       # Concept + listing builder
│   │   ├── prisma/           # DB client singleton
│   │   ├── printify/         # API client
│   │   ├── render/           # Mockup + design composer
│   │   └── storage/          # R2 client
│   └── workflows/            # Inngest functions
└── .env.example
```

## 🔧 NPM Scripts

| Script        | Command                      |
| ------------- | ---------------------------- |
| `dev`         | `next dev`                   |
| `build`       | `next build`                 |
| `start`       | `next start`                 |
| `lint`        | `next lint`                  |
| `db:migrate`  | `npx prisma migrate dev`     |
| `db:seed`     | `npx prisma db seed`         |
| `db:studio`   | `npx prisma studio`          |
| `inngest:dev` | `npx inngest-cli@latest dev` |

## 🌐 Deployment

### Vercel

```bash
npm i -g vercel
vercel
```

Set all environment variables in Vercel dashboard.

### Neon

1. Create a project at [neon.tech](https://neon.tech)
2. Copy the connection string to `DATABASE_URL`
3. Run `npx prisma migrate deploy` in production

### Cloudflare R2

1. Create a bucket in Cloudflare dashboard
2. Generate R2 API tokens (Object Read & Write)
3. Configure public access or signed URLs

### Inngest

#### Development (Local) — Tanpa Deploy

Inngest berjalan secara lokal menggunakan dev server. **Event key tidak diperlukan** saat development.

**Step 1:** Jalankan Next.js dan Inngest dev server secara bersamaan:

```bash
# Terminal 1 — Next.js
npm run dev

# Terminal 2 — Inngest dev server
npm run inngest:dev
```

Atau gunakan satu perintah shortcut:

```bash
npx concurrently "npm run dev" "npm run inngest:dev"
```

**Step 2:** Buka Inngest dashboard lokal di `http://localhost:8288`

**Step 3:** Inngest dev server akan otomatis mendeteksi functions di endpoint `http://localhost:3000/api/inngest`.
Klik **Sync** jika functions belum terdaftar.

**Step 4:** Trigger pipeline dari dashboard → References → klik **Run Pipeline**.
Monitor setiap step di `http://localhost:8288`.

> **Catatan:** Saat `NODE_ENV=development`, Inngest SDK otomatis route events ke `http://localhost:8288` — tidak perlu `INNGEST_EVENT_KEY`.

#### Production

1. Sign up di [inngest.com](https://inngest.com)
2. Buat app baru → **Manage** → **Event Keys** → copy key
3. Set environment variables di Vercel/server:
   ```
   INNGEST_EVENT_KEY=evt_xxxxxxxxxxxxxxxxxxxx
   INNGEST_SIGNING_KEY=signkey-prod-xxxxxxxxxx
   ```
4. Setelah deploy, daftarkan endpoint di Inngest Cloud:
   - Buka [app.inngest.com](https://app.inngest.com)
   - **Apps** → **Sync New App**
   - URL: `https://your-domain.com/api/inngest`
5. Inngest Cloud akan otomatis menemukan semua functions di project

### Etsy OAuth

1. Create an app at [etsy.com/developers](https://www.etsy.com/developers/)
2. Set redirect URI to `https://your-domain.com/api/connect/etsy/callback`
3. Request required scopes: `listings_r listings_w listings_d shops_r shops_w`

### Printify

1. Get API key from [printify.com](https://printify.com) → Settings → Developer
2. Note your Shop ID from the Printify dashboard URL

## 📋 API Endpoints

### References

- `POST /api/references` — Upload reference image
- `GET /api/references` — List references
- `GET /api/references/[id]` — Get reference detail
- `POST /api/references/[id]/run` — Trigger pipeline
- `PATCH /api/references/[id]/style` — Update StyleKit

### Designs

- `GET /api/designs` — List designs
- `POST /api/designs/[id]/approve` — Approve design
- `POST /api/designs/[id]/reject` — Reject design

### Mockup Templates

- `POST /api/mockups/templates` — Create template
- `GET /api/mockups/templates` — List templates
- `PATCH /api/mockups/templates/[id]` — Update template
- `POST /api/mockups/templates/[id]/preview` — Preview render

### Listings

- `POST /api/listings/drafts` — Create draft
- `GET /api/listings/drafts` — List drafts
- `POST /api/listings/[id]/approve` — Approve listing draft
- `POST /api/listings/[id]/publish` — Publish listing

### Stats

- `GET /api/stats` — Dashboard statistics (counts)

### Connections

- `GET /api/connect/etsy/start` — Start Etsy OAuth
- `GET /api/connect/etsy/callback` — OAuth callback
- `POST /api/connect/printify` — Save Printify key
- `GET /api/connect/status` — Connection statuses

## 🎨 Design System (Neo Brutalism)

| Token      | Value      |
| ---------- | ---------- |
| Brand      | `#FA6868`  |
| Secondary  | `#5A9CB5`  |
| Accent 1   | `#FACE68`  |
| Accent 2   | `#FAAC68`  |
| Background | `#FFF6E8`  |
| Text       | `#111111`  |
| Border     | 3px solid  |
| Shadow     | 4px offset |
| Radius     | 8–14px     |

## � Pipeline Flow — Step by Step

Berikut alur lengkap pipeline dari awal sampai akhir. Setiap step dijelaskan beserta apa yang terjadi di balik layar dan apa yang harus dilakukan user.

### Diagram Alur

```
┌─────────────┐     ┌──────────────┐     ┌────────────────┐     ┌──────────────────┐
│  1. Upload   │────▶│ 2. Configure │────▶│ 3. Run         │────▶│ 4. Generate      │
│  Reference   │     │   StyleKit   │     │   Pipeline     │     │   Concepts       │
│  (Manual)    │     │   (Manual)   │     │   (Manual)     │     │   (Inngest Auto) │
└─────────────┘     └──────────────┘     └────────────────┘     └──────────────────┘
                                                                         │
                    ┌──────────────────────────────────────────────────────┘
                    ▼
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐     ┌────────────────┐
│ 5. Compose       │────▶│ 6. Review &      │────▶│ 7. Render        │────▶│ 8. Build       │
│   Print Files    │     │   Approve Design │     │   Mockups        │     │   Listing Draft│
│   (Inngest Auto) │     │   (Manual)       │     │   (Inngest Auto) │     │   (Inngest Auto)│
└──────────────────┘     └──────────────────┘     └──────────────────┘     └────────────────┘
                                                                                    │
                    ┌───────────────────────────────────────────────────────────────┘
                    ▼
┌──────────────────┐     ┌──────────────────┐
│ 9. Approve Draft │────▶│ 10. Publish      │
│   (Manual)       │     │   to Etsy/       │
│                  │     │   Printify       │
└──────────────────┘     └──────────────────┘
```

### Step 1: Upload Reference Image

- **Halaman:** Dashboard → References
- **Aksi:** Klik "Upload Reference", pilih gambar (JPG/PNG), beri nama
- **Yang terjadi:** Gambar diupload ke Cloudflare R2, record `Reference` + `StyleKit` kosong dibuat di database
- **API:** `POST /api/references`

### Step 2: Configure StyleKit

- **Halaman:** Dashboard → References
- **Aksi:** Klik tombol "⚙️ Style" pada reference card
- **Yang harus diisi:**
  - **Keywords** (wajib) — kata kunci untuk generate quote, misal: `motivational, gym, fitness, hustle`
  - **Mood** — suasana desain: bold, chill, funny, dark, sarcastic, inspirational, vintage, minimal
  - **Style** — gaya visual: modern, retro, grunge, clean, hand-drawn, typography, pop-art, streetwear
  - **Colors** — warna primer dan sekunder untuk desain
  - **Font** — jenis font untuk teks pada desain
- **API:** `PATCH /api/references/[id]/style`
- **Catatan:** Pipeline tidak akan jalan jika keywords kosong

### Step 3: Run Pipeline

- **Halaman:** Dashboard → References
- **Aksi:** Klik "▶ Run" pada reference card
- **Yang terjadi:** Mengirim event `pod/reference.uploaded` ke Inngest
- **API:** `POST /api/references/[id]/run`
- **Monitor:** Buka `http://localhost:8288` untuk melihat progress di Inngest dev server

### Step 4: Generate Concepts (Otomatis via Inngest)

- **Trigger:** Event `pod/reference.uploaded`
- **Function:** `generate-concepts`
- **Yang terjadi:**
  1. Load reference + StyleKit dari database
  2. Generate quotes berdasarkan keywords, mood, dan style (placeholder — nanti diganti AI API)
  3. Generate visual prompts untuk setiap quote
  4. Generate SEO keywords
  5. Filter trademarked terms
  6. Simpan sebagai record `Concept`
  7. Fire event `pod/concepts.generated`
- **Output:** 40 quotes, 14 visual prompts, SEO keywords

### Step 5: Compose Print Files (Otomatis via Inngest)

- **Trigger:** Event `pod/concepts.generated`
- **Function:** `compose-print-files`
- **Yang terjadi:**
  1. Load concept dari database
  2. Ambil 5 top quotes
  3. Untuk setiap quote × 6 product types (T-Shirt, Hoodie, Crewneck, Sticker, Mug, Tote Bag):
     - Render print-ready PNG menggunakan Sharp (SVG text compositing)
     - Upload ke R2
     - Buat record `Design` dengan status `PENDING_REVIEW`
  4. Total: sampai 30 desain per concept (5 quotes × 6 products)
- **Output:** Designs muncul di halaman "Designs" dengan status "Pending Review"

### Step 6: Review & Approve Designs (Manual)

- **Halaman:** Dashboard → Designs
- **Aksi:** Klik pada design card → Review di modal → klik "✅ Approve" atau "❌ Reject"
- **Yang terjadi saat Approve:**
  1. Status design berubah ke `APPROVED`
  2. Fire event `pod/design.approved` ke Inngest
  3. Otomatis memicu mockup rendering (Step 7)
- **Yang terjadi saat Reject:**
  1. Status design berubah ke `REJECTED`
  2. Design tidak diproses lebih lanjut
- **API:** `POST /api/designs/[id]/approve` atau `POST /api/designs/[id]/reject`
- **Tips:** Gunakan filter tabs untuk memfilter berdasarkan status

### Step 7: Render Mockups (Otomatis via Inngest)

- **Trigger:** Event `pod/design.approved`
- **Function:** `render-mockups`
- **Yang terjadi:**
  1. Load design dan active mockup templates dari database
  2. Untuk setiap template yang cocok (matching productType):
     - Download base template image + print file
     - Composite print file ke mockup template (position, scale, shadow)
     - Upload hasil ke R2
     - Buat record `Asset` (type: MOCKUP)
  3. Fire event `pod/mockups.rendered`
- **Prasyarat:** Harus ada mockup templates di database! Jalankan `npx prisma db seed` untuk seed default templates.
- **Output:** Mockups muncul di halaman "Mockups"

### Step 8: Build Listing Draft (Otomatis via Inngest)

- **Trigger:** Event `pod/mockups.rendered`
- **Function:** `build-listing-draft`
- **Yang terjadi:**
  1. Load design + concept
  2. Generate listing content:
     - **Title** (max 140 chars) — quote + product type + keywords
     - **Description** — hook text, product details, care instructions, shipping info
     - **Tags** (max 13) — SEO-optimized tags untuk Etsy
     - **Price** — berdasarkan product type (T-Shirt $24.99, Hoodie $44.99, dll)
  3. Simpan sebagai `ListingDraft`
- **Output:** Drafts muncul di halaman "Listing Drafts"

### Step 9: Approve Listing Draft (Manual)

- **Halaman:** Dashboard → Listing Drafts
- **Aksi:** Review draft → klik "✅ Approve"
- **API:** `POST /api/listings/[id]/approve`
- **Catatan:** Publish juga bisa langsung tanpa approve terlebih dahulu (auto-approve)

### Step 10: Publish (Manual)

- **Halaman:** Dashboard → Listing Drafts
- **Aksi:** Klik "🚀 Publish" pada draft
- **Yang terjadi:**
  1. Fire event `pod/listing.publish` ke Inngest
  2. Inngest function `publish-listing`:
     - Upload print file ke Printify → buat product
     - Jika Etsy connected: buat Etsy listing + upload mockup images
     - Buat record `PublishJob` dengan status tracking
  3. Monitor di halaman "Publish"
- **API:** `POST /api/listings/[id]/publish`
- **Prasyarat:** Printify API key harus sudah dikonfigurasi di Connections

### Troubleshooting Pipeline

| Masalah                                          | Solusi                                                                                                    |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| "Pipeline triggered" tapi tidak ada yang terjadi | Pastikan Inngest dev server berjalan (`npx inngest-cli@latest dev`)                                       |
| "StyleKit not configured"                        | Klik "⚙️ Style" dan isi minimal keywords                                                                  |
| Designs tidak muncul                             | Cek Inngest dashboard `http://localhost:8288` untuk error di step compose                                 |
| Mockups tidak muncul                             | Cek apakah mockup templates sudah di-seed (`npx prisma db seed`)                                          |
| Drafts tidak muncul                              | Pastikan ada design yang di-approve terlebih dahulu                                                       |
| Publish gagal                                    | Cek Printify/Etsy API key di Connections                                                                  |
| Gambar reference tidak tampil                    | Pastikan `R2_PUBLIC_URL` menggunakan URL publik (format: `https://pub-xxx.r2.dev`), bukan S3 API endpoint |

## �📄 License

Private — Personal use only.
