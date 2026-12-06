# CISF 27

Sito web statico della **XI Conferenza Italiana Studenti di Fisica**, realizzato con [Astro](https://astro.build) + [Svelte](https://svelte.dev/), stili con [Tailwind CSS](https://tailwindcss.com/) e [daisyUI](https://daisyui.com/). La compilazione del modulo contatti e delle candidature è gestita tramite **Google Apps Script**. Contenuti e traduzioni gestiti nativamente tramite **[PagesCMS](https://pagescms.org/)**.

**URL:** <https://ai-sf.it/cisf27>

---

## Quick Start

```sh
git clone git@github.com:ai-sf/cisf27.git
cd cisf27
pnpm install
```

1. **Configura ambiente** - copia `.env.example` in `.env` e imposta gli URL delle Web App Google Apps Script e la Site Key pubblica di Cloudflare Turnstile ([variabili d'ambiente](#variabili-dambiente)).
2. **Build** - `pnpm run build`. L'output statico è in `dist/`.
3. **Deploy** - carica `dist/` su GitHub Pages (tramite workflow automatico), Cloudflare Pages o Netlify, configurando le variabili `PUBLIC_*` sulla piattaforma.

---

## Stack

| Strato               | Tecnologia                                                                                |
| -------------------- | ----------------------------------------------------------------------------------------- |
| Framework            | [Astro 6](https://astro.build) + [Svelte 5](https://svelte.dev/)                          |
| Stili                | [Tailwind CSS 4](https://tailwindcss.com/) + [daisyUI 5](https://daisyui.com/)            |
| Icone                | [Lucide](https://lucide.dev/)                                                             |
| Font                 | Nunito, Playfair Display (via Fontsource)                                                 |
| Traduzioni / i18n    | [PagesCMS](https://pagescms.org/docs/configuration/localization/) (localizzazione nativa) |
| CMS                  | [PagesCMS](https://pagescms.org/) / file JSON (`src/data/cms/`)                           |
| Backend contatti     | Google Apps Script                                                                        |
| Package manager      | pnpm 11                                                                                   |
| Linguaggio           | TypeScript 6                                                                              |
| Linting / formatting | ESLint 10 + Prettier 3                                                                    |

---

## Struttura del progetto

```
/
├── .env                        # Variabili d'ambiente (gitignorato)
├── .env.example                # Template delle variabili d'ambiente
├── .pages.yml                  # Schema CMS & i18n PagesCMS (punta a src/data/cms/)
├── astro.config.mjs            # Configurazione Astro (routing i18n it/en)
├── svelte.config.js            # Configurazione Svelte
├── tsconfig.json               # Configurazione TypeScript
├── eslint.config.mjs           # ESLint flat config
├── prettier.config.mjs         # Prettier config
├── pnpm-workspace.yaml         # Pnpm workspace
├── package.json
│
├── docs/                       # Documentazione di dettaglio
│   └── pagescms-localization.md # Guida architettura e flusso traduzioni native PagesCMS
│
├── public/
│   ├── favicon.ico
│   └── robots.txt
│
├── scripts/
│   └── check-i18n.js           # Validazione parità chiavi, array nativi, sintassi JSON e .pages.yml
│
├── src/
│   ├── assets/
│   │   └── images/             # Immagini caricate via CMS
│   ├── components/             # Componenti Astro / Svelte
│   ├── config/
│   │   └── languages.json      # Configurazione lingue attive
│   ├── data/
│   │   ├── cms/                # Dati CMS sorgente e traduzioni (modificabili via PagesCMS)
│   │   │   ├── it/             # Lingua predefinita (Italiano)
│   │   │   ├── en/             # Traduzioni in lingua inglese
│   │   │   ├── colors/         # Opzioni tecniche colori
│   │   │   ├── icons/          # Opzioni tecniche icone Lucide
│   │   │   ├── history.json    # Catalogo canonico condiviso
│   │   │   ├── people.json     # Catalogo canonico condiviso
│   │   │   └── index.ts        # Loader unificato Astro/Vite
│   │   ├── pageLinks.ts
│   │   ├── partners.ts
│   │   ├── people.ts
│   │   ├── registrationData.ts
│   │   ├── stats.ts
│   │   └── structures.ts
│   ├── layouts/                # Layout Astro
│   ├── pages/                  # Route Astro (italiano e sub-route en/)
│   ├── styles/
│   ├── types/
│   └── utils/
│
├── .github/workflows/
│   ├── ci.yml                  # CI: validazione i18n, formato + lint + typecheck + build
│   └── deploy.yml              # Deployment automatico
│
└── dist/                       # Output di build (gitignorato)
```

---

## Prerequisiti

- **Node.js** ≥ 22.12.0
- **pnpm** 11 - installa con `npm i -g pnpm` o abilita tramite [Corepack](https://nodejs.org/api/corepack.html):

  ```sh
  corepack enable
  corepack prepare pnpm@11 --activate
  ```

---

## Comandi

Tutti i comandi vanno eseguiti dalla **root del progetto**.

| Comando                 | Azione                                                                              |
| ----------------------- | ----------------------------------------------------------------------------------- |
| `pnpm install`          | Installa le dipendenze del progetto                                                 |
| `pnpm run dev`          | Avvia il server di sviluppo su `localhost:4321`                                     |
| `pnpm run build`        | Compila il sito statico di produzione in `./dist/`                                  |
| `pnpm run preview`      | Anteprima locale della build di produzione                                          |
| `pnpm run astro`        | Esegue un comando Astro CLI (`astro add`, …)                                        |
| `pnpm run check:i18n`   | Controlla la validità JSON, i tipi nativi e la parità delle chiavi i18n (`it`/`en`) |
| `pnpm run typecheck`    | Controlla i tipi con `astro check` e `svelte-check`                                 |
| `pnpm run check`        | `check:i18n` + `format:check` + `lint` + `typecheck` (sola verifica)                |
| `pnpm run check:fix`    | `flint` + `check:i18n` + `typecheck` (corregge e poi verifica)                      |
| `pnpm run lint`         | Controlla il codice con ESLint                                                      |
| `pnpm run lint:fix`     | Corregge automaticamente i problemi ESLint                                          |
| `pnpm run format`       | Controlla la formattazione con Prettier                                             |
| `pnpm run format:write` | Formatta tutti i file con Prettier                                                  |
| `pnpm run flint`        | `format:write` + `lint:fix` in sequenza                                             |

---

## Localizzazione & Traduzioni (PagesCMS)

Tutti i testi dell'interfaccia e i contenuti della conferenza sono gestiti direttamente con la **localizzazione integrata di PagesCMS** (`scheme: files`, `type: folder`, `default: explicit`):

- `src/data/cms/it/`: lingua sorgente predefinita (Italiano), con schema JSON nativo (`list: true`, array completi, ID, icone, ecc.).
- `src/data/cms/en/`: traduzioni in lingua inglese speculari a `it/`, editabili direttamente dal selettore lingua di PagesCMS (incluso _"Copy from…"_).
- `src/data/cms/people.json` e `src/data/cms/history.json`: cataloghi canonici condivisi a livello root (`people.json` include `bio` e `bioEn`).

Per la guida completa sull'architettura, configurazione `.pages.yml` e aggiunta di nuove lingue, consulta [`docs/pagescms-localization.md`](./docs/pagescms-localization.md).

---

## Variabili d'ambiente

Il progetto utilizza le seguenti variabili d'ambiente esposte al client (vedi `.env.example`):

```sh
PUBLIC_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
PUBLIC_REGISTRATION_SCRIPT_URL=https://script.google.com/macros/s/YOUR_REGISTRATION_DEPLOYMENT_ID/exec
PUBLIC_TURNSTILE_SITE_KEY=YOUR_CLOUDFLARE_TURNSTILE_SITE_KEY
```

**Setup:**

```sh
cp .env.example .env
```

Modifica `.env` con gli URL dei deployment Google Apps Script e la Site Key pubblica di Cloudflare Turnstile.

> `.env` è gitignorato. In produzione imposta le variabili d'ambiente nelle impostazioni di GitHub Actions / piattaforma di hosting.

---

## Backend Serverless (Google Apps Script)

I backend serverless del **Modulo Contatti** (`PUBLIC_GOOGLE_SCRIPT_URL`) e del **Modulo Candidature** (`PUBLIC_REGISTRATION_SCRIPT_URL`), inclusa la verifica server-side **Cloudflare Turnstile** e il rate-limiting, sono gestiti e distribuiti tramite il repository dedicato del Comitato Organizzatore (`ai-sf/cisf27-backend`).

---

## CMS

I contenuti editoriali e le traduzioni sono gestiti tramite **PagesCMS**, configurato in `.pages.yml`.

- I dati risiedono in `src/data/cms/{it,en}/` (file JSON nativi editabili sia tramite interfaccia PagesCMS che a mano) oltre ai cataloghi canonici/tecnici nella root `src/data/cms/`.
- Ogni file o cartella JSON corrisponde a una collezione o catalogo:
  - Cataloghi principali di pagina (`it/` ed `en/`): `home.json`, `about.json`, `program.json`, `contacts.json`, `structures.json`, `criteria.json`, …
  - Sottocataloghi modulari (`it/` ed `en/`): `structures/` (alloggi e sedi), `partner-categories/`, `people-roles/`, `structure-categories/`.
  - Cataloghi condivisi (`src/data/cms/`): `people.json`, `history.json`, `colors/`, `icons/`.
- Le immagini caricate tramite CMS vengono salvate in `src/assets/images/` e ottimizzate in fase di build.

---

## Guida sviluppo

```sh
# 1. Clona il repository
git clone git@github.com:ai-sf/cisf27.git
cd cisf27

# 2. Installa le dipendenze
pnpm install

# 3. Prepara l'ambiente
cp .env.example .env

# 4. Avvia il dev server
pnpm run dev

# 5. Sviluppa - tutte le modifiche sono visibili in tempo reale su localhost:4321

# 6. Prima di ogni commit, esegui i controlli completi di qualità
pnpm run check
```

---

## Guida produzione

```sh
# Build statica per produzione
pnpm run build
```

L'output compilato è disponibile nella cartella `dist/`. Può essere ospitato su **qualsiasi provider statico**:

- **Cloudflare Pages** → collega il repository GitHub, build command: `pnpm run build`, output directory: `dist`
- **Netlify** → build command: `pnpm run build`, publish directory: `dist`
- **GitHub Pages** → distribuzione automatica della cartella `dist/` tramite GitHub Actions

Assicurati di configurare la variabile d'ambiente `PUBLIC_GOOGLE_SCRIPT_URL` nelle impostazioni della piattaforma di hosting.
