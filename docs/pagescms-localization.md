# Guida alla Localizzazione Nativa con PagesCMS

Questo repository utilizza la **localizzazione integrata di [PagesCMS](https://pagescms.org/docs/configuration/localization/)** per gestire tutti i contenuti multilingua (`it` ed `en`) direttamente all'interno di `src/data/cms/`, senza tool esterni di traduzione o script di sincronizzazione intermedi.

---

## 1. Architettura delle Directory

Tutti i file JSON editoriali risiedono in `src/data/cms/` e seguono direttamente lo schema definito in [`.pages.yml`](../.pages.yml):

```text
src/data/cms/
├── it/                         # Lingua predefinita (Italiano) — 58 file
│   ├── home.json               # Cataloghi di pagina (20 file singoli)
│   ├── conference.json
│   ├── ...
│   ├── partner-categories/     # Collezioni localizzate (38 voci in 4 cartelle)
│   ├── people-roles/
│   ├── structure-categories/
│   └── structures/
├── en/                         # Traduzione inglese (speculare a it/) — 58 file
│   ├── home.json
│   ├── conference.json
│   ├── ...
│   ├── partner-categories/
│   ├── people-roles/
│   ├── structure-categories/
│   └── structures/
├── people.json                 # Catalogo canonico condiviso (bio + bioEn nello stesso file)
├── history.json                # Catalogo canonico condiviso (storia delle edizioni)
├── colors/                     # Opzioni tecniche colori (non localizzate)
├── icons/                      # Opzioni tecniche icone Lucide (non localizzate)
└── index.ts                    # Loader unificato Astro/Vite con deep-merge e fallback su it/
```

---

## 2. Configurazione in `.pages.yml`

La localizzazione è configurata nativamente in [`.pages.yml`](../.pages.yml) con:

- **Blocco globale `i18n`:**

  ```yaml
  i18n:
    default: it
    locales:
      - code: it
        label: Italiano
      - code: en
        label: English
  ```

- **Cataloghi a file singolo (`type: file`, 20 voci):**

  ```yaml
  i18n:
    scheme: files
    path:
      type: folder
      position: parent
      default: explicit
  ```

  PagesCMS mappa ad esempio `src/data/cms/home.json` su `src/data/cms/it/home.json` e `src/data/cms/en/home.json`.

- **Collezioni (`type: collection`: `people-roles`, `structure-entries`, `partner-categories`, `structure-categories`):**

  ```yaml
  i18n:
    scheme: files
    path:
      type: folder
      position: custom
      after: src/data/cms
      default: explicit
  ```

  PagesCMS mappa le voci sotto `src/data/cms/it/<collezione>/<id>.json` e `src/data/cms/en/<collezione>/<id>.json`.

- **Cataloghi canonici e di sistema (non localizzati):**
  `people.json` (con `bio` e `bioEn`), `history.json`, `colors/` e `icons/` non hanno un blocco `i18n` e restano in un unico file condiviso.

---

## 3. Tradurre Contenuti su PagesCMS

Per modificare o aggiungere traduzioni tramite PagesCMS:

1. Apri qualsiasi sezione o voce di collezione su **PagesCMS**.
2. Usa il **selettore di lingua** nell'intestazione dell'editor per passare tra **Italiano (`it`)** ed **English (`en`)**; il menu segnala automaticamente le voci _Available_ o _Missing_.
3. Se una traduzione non esiste ancora (_Missing_), puoi partire da zero oppure usare **"Copy from…"** (sull'intera voce o su un singolo campo) per copiare il contenuto italiano come base di partenza.
4. Salva normalmente: ciascuna lingua corrisponde a un file JSON nativo separato (`it/` o `en/`) con bozza e commit Git indipendenti.

A runtime, il loader unificato in [`src/data/cms/index.ts`](../src/data/cms/index.ts) carica direttamente `src/data/cms/<locale>/...` e applica un `deepMerge` difensivo sull'italiano (`it/`), garantendo che eventuali campi tecnici o non ancora tradotti mantengano sempre un fallback valido.

> Nota sulle immagini: i percorsi relativi dei media (`../assets/images/...`) vengono risolti a build-time da [`src/utils/helpers.ts`](../src/utils/helpers.ts) e rimangono invariati tra `it/` ed `en/`.

---

## 4. Aggiungere una Nuova Lingua

Per aggiungere una nuova lingua (es. Spagnolo `es`):

1. **In [`.pages.yml`](../.pages.yml):** aggiungi la voce sotto il blocco radice `i18n.locales`:
   ```yaml
   i18n:
     default: it
     locales:
       - code: it
         label: Italiano
       - code: en
         label: English
       - code: es
         label: Español
   ```
2. **In [`src/config/languages.json`](../src/config/languages.json):** aggiungi i metadati UI e `htmlLang` per il selettore lingua e la sitemap:
   ```json
   {
     "code": "es",
     "name": "Español",
     "badge": "ES",
     "htmlLang": "es-ES"
   }
   ```
3. **Su PagesCMS (o in `src/data/cms/es/`):** crea almeno `conference.json`, `home.json` e tutti gli altri cataloghi speculari a `src/data/cms/it/`. Le route Astro (`/cisf27/es/...`), i loader CMS e la sitemap individueranno automaticamente la nuova lingua.

---

## 5. Validazione Locale e CI

Prima di effettuare commit o aprire una PR, esegui il controllo automatico dei cataloghi e della suite di qualità:

```bash
# Verifica la parità strutturale tra it/ e tutte le lingue target (+ sync con .pages.yml)
pnpm run check:i18n

# Esegue check:i18n, Prettier, ESLint, astro check e svelte-check
pnpm run check
```

Il workflow CI [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) esegue automaticamente `pnpm run check:i18n` ad ogni push e pull request.
