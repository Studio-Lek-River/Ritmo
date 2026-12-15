# Deploy — host, routing en de Outlook-OAuth-callback

Dit runbook beschrijft hoe Ritmo gehost wordt, welke env-vars waar moeten staan, hoe je een
deploy test, en wat je nodig hebt om de koppelingen met Outlook, Trello en GitHub weer aan te
zetten. Die koppelingen staan voorlopig uit (zie §7), dus de testchecklist hieronder gaat over de
planner zonder bronnen, de feedbackfunctie en het verbreken van een bestaande koppeling. Twee
paden: Pad A (productie-deploy, de voorkeur) en Pad B (preview-deploy vanaf de CLI).

## 1. Host & routing

- **Host: Vercel.** De `api/`-handlers zijn geschreven in Vercel-stijl
  (`export default function handler(req, res) { ... }`), `@vercel/analytics` wordt al
  geïmporteerd in `src/main.jsx`.
- **Preset: Vite.** Vercel detecteert het Vite-project automatisch (build command `npm run
  build`, output-map `dist`). Geen handmatige buildconfig nodig.
- **API-routing: zero-config.** Elk bestand onder `api/**.js` wordt automatisch gerouteerd naar
  `/api/...` (bv. `api/connections/disconnect.js` → `POST /api/connections/disconnect`). Er is
  geen `vercel.json` nodig en er hoeft er ook geen toegevoegd te worden, tenzij een deploy
  onverhoopt faalt.
- **Maximaal 12 functions.** Op het Hobby-plan is elk bestand in `api/` één serverless function,
  met maximaal 12 per deployment; daarboven faalt de deploy. `npm run check:functions` telt ze en
  draait ook in de pre-commit-hook. Zie §7.
- **Onderstreepte bestanden worden niet gerouteerd.** Een bestand of map in `api/` dat met een `_`
  begint, is alleen importeerbaar door de andere handlers, geen eigen publieke route en geen
  function. Zo werkt `api/connections/outlook/_shared.js`, en zo staan sinds #169 ook de handlers
  van de uitgezette koppelingen opgeborgen (`_start.js`, `_callback.js`, enzovoort).
- **Wat nu gerouteerd wordt (4 functions):** `api/feedback.js` (feedback naar een GitHub-issue),
  `api/plan.js` (planner-AI), `api/connections/disconnect.js` (een bestaande koppeling verbreken)
  en `api/connections/outlook/cleanup.js` (Ritmo-blokken uit Outlook verwijderen).
- **Callback-route (alleen als de koppelingen weer aan staan):**
  `GET /api/connections/outlook/callback` — dit is de URL die je in Azure als redirect-URI
  registreert (zie §5). Zolang de handler `_callback.js` heet, bestaat deze route niet.

## 2. Env-var-tabel

Alle server-only vars worden uitsluitend in het Vercel-dashboard gezet (Project → Settings →
Environment Variables), nooit in een `VITE_`-var en nooit in de client-bundel. De canonieke lijst
voor de Outlook-koppeling staat in `api/connections/outlook/_shared.js`
(`REQUIRED_OUTLOOK_ENV`) — als je daar een var aan toevoegt, werk deze tabel bij.

Zolang de koppelingen uit staan (§7) gebruiken alleen `api/feedback.js` (`GITHUB_TOKEN`),
`api/connections/disconnect.js` en `api/connections/outlook/cleanup.js` (de Supabase-vars en de
Microsoft-vars voor het opruimen) nog env-vars. Zet de overige niet weg, zodat terugzetten geen
nieuwe instellingen vraagt.

| Naam | Waar | Voorbeeld | Gebruikt door |
|---|---|---|---|
| `MS_CLIENT_ID` | Vercel-dashboard, server-only | `11111111-2222-3333-4444-555555555555` | `api/connections/outlook/start.js`, `callback.js`, `events.js` (OAuth-client-id) |
| `MS_CLIENT_SECRET` | Vercel-dashboard, server-only | `abc~DEFghi.jklMNO_pqrSTU` | `api/connections/outlook/callback.js`, `events.js` (token-exchange/refresh) |
| `MS_OAUTH_REDIRECT_URI` | Vercel-dashboard, server-only | `https://ritmo.vercel.app/api/connections/outlook/callback` | `api/connections/outlook/start.js`, `callback.js` (moet byte-identiek zijn aan de Azure redirect-URI) |
| `OAUTH_STATE_SECRET` | Vercel-dashboard, server-only | een lange willekeurige string (bv. `openssl rand -hex 32`) | `api/connections/outlook/_shared.js` (HMAC-ondertekening van de OAuth-`state`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel-dashboard, server-only | `eyJhbGciOi...` (service-role JWT uit Supabase) | `api/connections/disconnect.js`, `api/connections/outlook/*.js` (service-role-toegang tot Vault-RPC's) |
| `GITHUB_TOKEN` | Vercel-dashboard, server-only | `ghp_xxx...` (fine-grained PAT met Issues: write) | `api/feedback.js` (feedback → GitHub-issue) |
| `TRELLO_API_KEY` | Vercel-dashboard, server-only | een Power-Up-API-key van https://trello.com/power-ups/admin | `api/connections/trello/*.js` (authorize-URL, tokenvalidatie, borden/kaarten ophalen) |
| `VITE_SUPABASE_URL` | Vercel-dashboard, Production + Preview (client, mag zichtbaar zijn) | `https://xxxx.supabase.co` | client (`src/`) én server (`api/connections/outlook/_shared.js` gebruikt hem ook voor de service-role-client) |
| `VITE_SUPABASE_ANON_KEY` | Vercel-dashboard, Production + Preview (client, mag zichtbaar zijn) | `eyJhbGciOi...` (anon-key uit Supabase) | client (`src/`) |

## 3. Pad A — Productie-deploy + test (primair)

1. Importeer de repo in Vercel (New Project → Import Git Repository). De Vite-preset wordt
   automatisch gedetecteerd; laat build command en output-map op de defaults staan.
2. Zet alle server-vars uit de tabel hierboven in Vercel (Settings → Environment Variables), voor
   zowel **Production** als **Preview**. `MS_OAUTH_REDIRECT_URI` zet je pas definitief in stap 4,
   nadat je de host-URL kent.
3. Deploy een eerste keer en noteer de toegewezen host-URL (bv. `ritmo.vercel.app` of een custom
   domain).
4. Ga naar de Azure-app-registratie en voeg de productie-redirect-URI toe:
   `https://<host>/api/connections/outlook/callback`. Zet `MS_OAUTH_REDIRECT_URI` in Vercel
   **byte-identiek** aan die URL (zelfde schema, host, pad, geen trailing slash-verschil).
5. Trigger een nieuwe deploy zodat de env-vars actief zijn.
6. Open de live site en doorloop de testchecklist in §4.

## 4. Pad B — Preview-deploy testen vóór de push

**Harde regel: server-secrets staan uitsluitend in het Vercel-dashboard, nooit op een lokale schijf.**
Dat geldt voor alle server-only vars uit de tabel in §2 — `SUPABASE_SERVICE_ROLE_KEY`, `MS_CLIENT_SECRET`,
`TRELLO_API_KEY`, `GITHUB_TOKEN`, `OAUTH_STATE_SECRET`. Daarom gebruiken we **`vercel env pull` en
`vercel dev` niet**: die schrijven precies die secrets naar `.env.local`. Het lokale `.env.local` bevat
alleen de twee publieke `VITE_`-vars, die sowieso in de client-bundel belanden.

Wil je een `api/`-wijziging testen vóórdat hij naar `main` gaat (Poort 2), gebruik dan een
preview-deploy vanaf de CLI:

1. `npx vercel link` — eenmalig; koppelt de map aan het Vercel-project. Schrijft alleen een project- en
   org-id naar `.vercel/` (geen secrets, en `.vercel` staat in `.gitignore`).
2. `npx vercel` — uploadt de lokale werkmap, bouwt hem op Vercel met de **Preview**-env-vars, en geeft
   een preview-URL terug. Geen git-push nodig, geen secrets lokaal.
3. Doorloop de testchecklist hieronder op die preview-URL.
4. Na goedkeuring: pushen naar `main` (semantic-release + productie-deploy volgen automatisch), of
   `npx vercel --prod` voor een directe productie-deploy.

Voor Outlook heeft een preview-URL een eigen host, dus de OAuth-redirect werkt daar alleen als je die
host óók als redirect-URI in Azure registreert en `MS_OAUTH_REDIRECT_URI` erop zet. Trello heeft dat
probleem niet: de key+token-flow kent geen redirect-URI, dus die werkt op elke preview-URL meteen.

**Waarschuwing:** een kale `npm run dev` (Vite-dev-server op poort 5173) serveert `api/` niet. Een
"Verbinden"-knop geeft dan een 404 op `/api/connections/...`. Voor alles wat de `api/`-laag raakt is een
preview- of productie-deploy verplicht; `npm run dev` blijft prima voor puur front-end werk.

## Testchecklist (end-to-end)

Met de koppelingen uit (de huidige stand, §7):

1. Open https://ritmonl.vercel.app (of de preview-URL) en controleer dat de nieuwe versie draait.
2. Planner openen → geen bronnenpaneel, geen bronfilters in de feed en geen "Zet in agenda". In het
   netwerkvenster van de browser gaan geen aanvragen naar `/api/connections/*`.
3. Eigen taken en projecten toevoegen en afronden, en "Deel mijn dag in" gebruiken → werkt als voorheen.
4. Instellingen → Account → zonder bestaande koppeling is er geen onderdeel Koppelingen. Met een
   bestaande koppeling staat er alleen die koppeling met "Verbreken", zonder knoppen om te verbinden.
5. Een bestaande Outlook-koppeling verbreken → je krijgt eerst de vraag of de Ritmo-blokken in Outlook
   opgeruimd moeten worden; daarna is de koppeling weg. Instellingen toont de opruimknop zolang
   Outlook verbonden is.
6. Feedbackmenu → een testmelding sturen → er komt een GitHub-issue.

Alleen nadat de koppelingen terug zijn gezet (§7), de oorspronkelijke end-to-end-test van Outlook
(zie ook `docs/slices/S07-outlook-lezen.md`):

1. Account-scherm openen → tabblad Koppelingen.
2. Bij Outlook op "Verbinden" klikken → volledige redirect naar de Microsoft-consent-pagina.
3. Consent geven → terug in Ritmo (Account-scherm), status toont "Verbonden" + een toast.
4. Planner openen → de afspraken uit Outlook verschijnen als read-only agenda-blokken.
5. "Deel mijn dag in" gebruiken → geplande taken komen in de gaten tussen de agenda-blokken,
   nooit erover­heen.
6. Verbreken → status wordt "Niet verbonden", het secret in Vault is gewist, de agenda-blokken
   verdwijnen uit de Planner.

## 5. Azure app-registratie-checklist

- **Authority: `consumers`.** Verplicht voor persoonlijke Microsoft-accounts; met de verkeerde
  authority (bv. `common` of `organizations`) sneuvelt de refresh-token na ongeveer een uur.
- **Scope:** `Calendars.Read offline_access openid` (exact zoals in `_shared.js`
  `OUTLOOK_SCOPES`).
- **Client secret:** aangemaakt en de waarde (niet de secret-ID) opgeslagen als
  `MS_CLIENT_SECRET`.
- **Redirect-URI's:** beide toegevoegd zodra ze bekend zijn:
  - Productie: `https://<host>/api/connections/outlook/callback`
  - Lokaal (Pad B): `http://localhost:3000/api/connections/outlook/callback`

## 6. Troubleshooting

| Symptoom | Oorzaak | Oplossing |
|---|---|---|
| Redirect naar `?outlook=error&reason=server_config` | Eén of meer vars uit `REQUIRED_OUTLOOK_ENV` ontbreken op de host | Controleer de env-var-tabel in §2, zet de ontbrekende var(s) in Vercel en her-deploy |
| Redirect naar `?outlook=error&reason=invalid_state` | De HMAC-`state` klopt niet meer of is verlopen | Controleer dat `OAUTH_STATE_SECRET` niet net gewijzigd is tussen start en callback, dat de serverklok correct staat, en dat de consent-flow niet te lang heeft geduurd (state-TTL is kort, zie `_shared.js`) |
| Microsoft geeft `redirect_uri_mismatch` | De redirect-URI in Azure en `MS_OAUTH_REDIRECT_URI` verschillen | Zet beide byte-identiek (zelfde schema/host/pad, geen trailing slash-verschil) |
| Je landt op de callback-URL en ziet Ritmo, zonder toast en zonder koppeling | De service worker vangt de navigatie naar `/api/**` af en beantwoordt hem uit de cache met `index.html`, waardoor de callback-function nooit draait | Zorg dat `navigateFallbackDenylist: [/^\/api\//]` in het `workbox`-blok van `vite.config.js` staat. Controleer met `curl -sS -D - https://<host>/api/connections/outlook/callback` (moet 302 geven, niet HTML) — curl omzeilt de service worker, dus een verschil tussen curl en de browser wijst hierop. Ververs daarna in de browser eenmalig de service worker (DevTools → Application → Service Workers → Unregister) |
| Token-refresh werkt de eerste keer, maar sterft na ongeveer een uur | Azure-app-registratie gebruikt de verkeerde authority (bv. `common`/`organizations` in plaats van `consumers`) | Authority in Azure op `consumers` zetten (zie §5); een bestaande koppeling moet dan opnieuw verbonden worden |

## 7. Koppelingen uit en de limiet van 12 functions

Sinds #169 staan de koppelingen met Outlook, Trello en GitHub voorlopig uit, omdat Vercel Hobby
maximaal 12 serverless functions per deployment toestaat en Ritmo er 16 had. Zolang de limiet
overschreden werd, faalde elke deploy.

- De schakelaar is `CONNECTIONS_ENABLED` in `src/sync/connections.js` (nu `false`).
- Twaalf handlers hebben een `_`-prefix gekregen en zijn dus geen function meer: `start`,
  `callback`, `events` en `write` van Outlook, `start`, `callback`, `issues` en `repos` van
  GitHub, en `start`, `token`, `boards` en `cards` van Trello. De inhoud is ongewijzigd.
- Bewust niet hernoemd: `disconnect.js` en `outlook/cleanup.js`. Anders zouden er tokens en
  agendablokken blijven staan die niemand vanuit de app nog kan opruimen.
- Lokale voorkeuren, caches en databaserijen worden niet gewist door het uitzetten.

**Terugzetten** vraagt meer dan `CONNECTIONS_ENABLED` op `true` zetten en de prefix weghalen: dat
geeft weer 16 functions en dus een falende deploy. Maak eerst per provider één route
(bijvoorbeeld `api/connections/outlook.js` die op een `action`-veld de juiste handler aanroept),
zodat het totaal onder de 12 blijft, of kies een ander Vercel-plan. Controleer dat met
`npm run check:functions`.

## Referenties

- `api/connections/outlook/_shared.js` — `REQUIRED_OUTLOOK_ENV`, MS-URL-constanten, scopes,
  state-signing.
- `docs/slices/S07-outlook-lezen.md` — Prerequisites-blok en Testchecklist (bron voor dit
  runbook).
- `api/feedback.js` — voorbeeld van het bestaande `GITHUB_TOKEN`/`process.env`-patroon.
- `.env.local.example` — lokaal voorbeeldbestand, inclusief het server-only-blok.
