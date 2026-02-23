# PixelForge AI — Multi-API Image Generation

App React + Vite per generare immagini AI tramite **getimg.ai**, **Dezgo** e **Prodia**.

Backend: **Vercel Serverless Functions** (cartella `/api/`) — nessuna dipendenza da Supabase.

## 🚀 Deploy su Vercel

### 1. Push su GitHub
```bash
git add .
git commit -m "Migrate to Vercel serverless functions"
git push origin main
```

### 2. Collega a Vercel
- Vai su [vercel.com](https://vercel.com) → **New Project**
- Importa il repo `artistic-engine-room`
- Framework: **Vite** (auto-detected)

### 3. Configura le Environment Variables
In Vercel Dashboard → **Settings** → **Environment Variables**, aggiungi:

| Variable | Valore |
|----------|--------|
| `GETIMG_API_KEY` | La tua chiave getimg.ai |
| `DEZGO_API_KEY` | La tua chiave Dezgo |
| `PRODIA_API_KEY` | La tua chiave Prodia |

### 4. Deploy!
Vercel farà automaticamente `npm run build` e deployerà.

## 🏗 Architettura

```
├── api/                          # Vercel Serverless Functions
│   ├── generate-image.js         # getimg.ai + Prodia (modelli principali)
│   ├── generate-image-dezgo.js   # Dezgo (tutti i modelli SD1/SDXL/Flux)
│   └── generate-image-prodia.js  # Prodia v2 (job types avanzati)
├── src/
│   ├── pages/Index.tsx           # Pagina principale con getimg.ai + Prodia
│   ├── components/
│   │   ├── DezgoGenerator.tsx    # Generatore dedicato Dezgo
│   │   └── ProdiaGenerator.tsx   # Generatore dedicato Prodia v2
│   └── lib/api.ts                # Client API (fetch → /api/*)
├── vercel.json                   # Config Vercel
└── .env.example                  # Template variabili d'ambiente
```

## 💻 Sviluppo Locale

```bash
npm install

# Crea .env.local con le chiavi API
cp .env.example .env.local

# Per testare le serverless functions in locale usa Vercel CLI:
npx vercel dev
```

> **Nota**: `npm run dev` (Vite) non esegue le serverless functions.
> Usa `npx vercel dev` per testare tutto insieme.

## 🔑 API Providers

| Provider | Modelli | Dashboard |
|----------|---------|-----------|
| getimg.ai | Flux, SDXL, SD1.5, Essential, Seedream | [dashboard.getimg.ai](https://dashboard.getimg.ai) |
| Dezgo | 100+ modelli SD1/SDXL/Flux/Lightning | [dezgo.com/account](https://dezgo.com/account) |
| Prodia | Flux, SDXL, SD1.5, Recraft, Seedream | [app.prodia.com/api](https://app.prodia.com/api) |
