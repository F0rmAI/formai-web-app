# MEMORY.md - FormAI Web App

Inter-session project memory. Keep this file concise (about 50 lines); never store credentials.

## Current status (2026-11-28)
- Branch `feature/machine-catalog-and-recognition`; local only, no commit/push/deployment. Only this repo was changed; no backup copies.
- Previous catalog, assignments and supervision remain covered. TF web now adds administrator shell, machine catalog/registration/review/publication/retirement, recognition settings/versions/accuracy, trainer usage and owned-exercise linking.
- Read Phase B (web only), DESIGN_BRIEF and all 13 exported web PNGs in `formai/validation/2026-11-01-tf-recognition/figma`.
- Scope reduction WEB implemented against the full `validation/2026-11-03-scope-reduction/CONTRACT.md`, independently of the in-progress backend. Routine templates contain sets/reps/rest only; assignment loads belong to client + session + exercise.
- 2026-11-28: assignment is the page wizard `/routines/:id/assign` (AssignRoutinePage: Clientes, Calendario, Cargas, Revisar) with the `Stepper` primitive. AssignRoutineModal and its client x exercise grid were removed. Entry from routine detail and from the client header "Asignar rutina" (ChooseRoutineModal, then `?clientId=` preselects).
- Cargas step edits one client at a time through the shared `LoadsEditor` (also used by EditLoadsModal); prefill comes from the latest assignment loads (`getLatestLoads`, `useClientLoadDefaults`, `loadsToDrafts`), plus "Aplicar a todos" and "Copiar ... desde". API contract unchanged. 396 tests in 64 files, typecheck, oxlint and build pass; no tokens or dependencies changed.
- Published admin machines offer global-exercise linking through the existing exercise service; global names are displayed in the catalog and refreshed after linking/retirement. Three muscle groups come from /muscle-groups; legacy exercise groups remain readable.
- Exact-resource integration tests cover upload → draft → supervised review → publication, 503 manual recovery and draft discard. HTTP is simulated; phase C owns real backend E2E.
- Live-API browser check (2026-11-28, Playwright) against the local API: the wizard was verified with 2 clients with different loads, apply-to-all, prefill from the latest assignment, entry from the client header and edit loads; 375 px without horizontal overflow.
- Stepper check icon uses text-content-on-primary; the prefill callout uses the history icon. CI workflow added (`.github/workflows/ci.yml`, Node 22: npm ci, lint, test, build).
- Live-API E2E display fixes: review badge is compact inside the warning header; numbers use decimal commas and correct count nouns; desktop sidebar is sticky h-screen inside a full-page painted column. Mobile drawer behavior is preserved.
- Resource shapes now match the authoritative Exact JSON resources appended to DESIGN_BRIEF: referencePhotoUrls; animationUrl/animationSeconds/reviewed/reviewedAt nested in usageGuide; string-only draft steps; nullable lifecycle fields; recognizable-machine stability.

## Decisions
- Pages → Hooks → Services → apiClient; components receive props, use tokens and carry no network/context dependencies. Exported APIs use English TSDoc; UI copy is Spanish.
- ADMINISTRATOR takes precedence over TRAINER; role guards redirect direct links to the proper shell. Trainer reports never request administrator accuracy.
- apiClient.postForm sends FormData with no explicit Content-Type, preserving cookies, shared refresh and one retry with the same body.
- Catalog loads PUBLISHED, IN_REVIEW and RETIRED explicitly; no invented ALL filter. Trainer linking uses recognizable-machines on owned exercises; administrator linking selects GLOBAL exercises; retired links show unavailable when the published list cannot resolve them.
- AI generation during registration first creates the machine, then uses its ID for guide-drafts; 503 opens review with a friendly callout and manual editing. A saved ID prevents duplicate registration on retry.
- Draft text becomes editable steps with requiresSupervision=false; the admin explicitly marks supervision. Registration permits empty guide arrays for draft generation; publication validates 1–4 nonblank steps, at most 2 mistakes and saves reviewed content before publishing. Failed saves preserve edits and prevent publication.
- Usage intervals are inclusive local dates (7/28/84 days); active-client caption counts the full existing active portfolio through pagination, not scan-participant counts.
- Number display uses Intl.NumberFormat(es-PE) with explicit comma decimals and spaced thousands (ICU defaults can use a decimal point); fixed-precision legacy rounding stays unchanged. Count labels use formatCount.
- Confidence accepts a complete decimal comma/dot value in [0,1]. Version registration uses measured percentages and the entered training timestamp; activation eligibility stays server-authoritative.
- Media previews revoke object URLs on replacement/unmount; measured duration rounds up to integer seconds after validation (positive, at most 30 seconds). Services resolve /media paths on the API origin, not the SPA origin; writes pick only contract fields.
- VITE_API_URL overrides services/config.ts; development defaults to localhost:8080/api/v1. VITE_* values are public; no secrets or tracked .env files.

## Existing pitfalls
- Tokens must remain byte-identical to mobile; do not edit them in only this repo. React 19.3.0 and Tailwind 4.3.3 stay pinned.
- Catalog origin/routineCount and standard muscle groups come from the backend. Global exercises remain read-only; zero routineCount never guarantees deletion (409 is authoritative).
- Assignment notes max 500 characters. `loads` replaces `adjustments`; each item requires nonnegative targetLoadKg. Zero is explicit; an omitted pair is free load. Rest belongs only to the routine. LoadsEditor accepts decimal comma; field labels are `<session> · <exercise> (kg)` and restore buttons `Restaurar carga libre de <exercise>`. Failed routine reads preserve loads and expose retry.
- Clients register with name only; mobile activation is required. Assignment training days match routine sessions; prescriptions use integer repetitions.
- Never reuse browser storage after refresh rotation: stale refresh cookies revoke sessions. Use fresh sign-in contexts for E2E.
- Backend ProblemDetail text is English and never shown; services map it to Spanish. Retried 403 keeps a valid session; failed refresh blocks cookie reuse until sign-in.
- No single-workout trainer endpoint: read client workout-sessions. Trainer name is absent at sign-in; email prefix is the fallback. Real recovery-mail E2E requires a configured sender.

## Next verification
- Recheck the four reported visual/count cases in the live browser at 1280 and 375 px; local regression coverage includes badge containment, sticky-column structure, preserved mobile navigation, decimal percentages, and 0/1/2 counts.
