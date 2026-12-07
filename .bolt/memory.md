# Project memory

## Product intent & audience

- Production planning and workforce management app for an organization with multiple regional locations.
- Users are staff/admins who plan projects, track people, and register absence/sick leave.
- Dutch-language UI (greetings, labels, domain terms like "Productieplanning", "buitenklussen", "Locatie Filter", "Personeelsbeheer").

## Brand personality & voice

- Practical, operational tone suited to planning staff.
- Dutch is the primary UI language.

## Visual design & UX direction

- Top header shows personalized greeting with user role, welcome message, and current date.
- Location filter selector placed in the header area, near the greeting.
- Pages include: start/dashboard, productieplanning, projects overview, absence/sick-leave registration, personeelsbeheer, help page.
- Personeelsbeheer includes: agenda, weekstaten, verlof, vakantie, Syntess export.
- Help page references a downloadable manual (PDF/Word) stored in `docs/handleiding`.
- Productieplanning project pop-up: Kevin Rombout sees a green "Naar Historie" button (visible only to him); confirmation shown in the pop-up before executing.
- Weekstaat (urenstaat page): required project number shows red field with "Verplicht"; non-project activities show "n.v.t." (read-only, cleared if set). Error message lists which lines are missing a project number.

## Decisions, constraints & rationale

- Location/region access control: users restricted to a subset of locations (e.g. Kevin Rombout → Utrecht + Arnhem + Services; Patrick & Stefano → Leerdam-adjacent set including Utrecht, Arnhem, Service).
- Location filter selector is locked per user to allowed regions; "Alles" and disallowed locations are not offered.
- Absence/sick-leave and personeelsbeheer person lists respect each user's allowed region.
- Productieplanning follows the location filter; past bug: users without a selector defaulted to "Alles".
- "Buitenklussen" filtered so disallowed-location people don't appear via cross-location assignments.
- Utrecht location option bundles Leerdam and Service.
- Personeelsbeheer access is role-gated: full-control roles include Annemieke, Sylvia Guth, and Kevin Rombout.
- **Kevin-only shortcut:** "Naar Historie" button in the project pop-up of the Productieplanning on his start page. Confirmed action sets project and all its verdelers to Opgeleverd, closes the pop-up, refreshes planning. No undo exists.
- **Syntess export columns (exact titles & order):** Aantal, Bedrag, Bestekparagraaf, Datum, Kostenplaats, Kostensoort, Medewerker, Omschrijving, Project, Taak, Tarief, Tariefsoort, Werkbon, Werkbonparagraaf, Referentie.
- Removed vs old export: Type, Dag, Begintijd, Eindtijd; "Taak omschrijving" merged into Omschrijving; "Opbrengst" dropped.
- Kostensoort keeps old 5510/5550 values; Bestekparagraaf holds kastnaam; Kostenplaats, Bedrag, Tarief, Werkbon, Werkbonparagraaf, Referentie currently left empty.
- **Medewerker field uses custom display names** (not account names): Marco → "Kokshoorn M.L." (both Marco accounts), Roy Krieg → "Krieg R.M.", Stefan Vink → "Vink S.", Firat → "Chasan F.", Perry → "Soest P  van" (double space intentional), Peter Visser → "Visser P.F.", Ronald → "Hoogenraad R.", Ricardo → "Bolleboom R.", Raja → "1BM09". Scheffers (1BM41) still has no matching account.
- **Weekstaat project number rule (new):** project number is mandatory when a project activity is chosen (activities 01, 02, 04, 05, 06, 07, 08, 10, 15, 50, 60, 70 — list derived from Syntess export project-hours activities). Non-project activities (Ziek, Dokter, Verlof, Kantoor, etc.) cannot be linked to a project; numbers on such lines are cleared on switch/save.
- Draft saves still allowed without project number (with reminder); submit blocks until filled. Existing submitted weekstaten without a number stay untouched. Submit now saves latest edits first.
- Export of multiple employees produces one file per person; offered option to combine into one file now that rows include employee names.

## Open questions & assumptions

- New Syntess column order not yet verified with a downloaded test file.
- Whether to combine per-employee exports into a single file.
- Kevin's location-filter behavior and the new "Naar Historie" button untested while logged in as him; needs verification.
- Project-number-required weekstaat validation built but untested with a real weekstaat.
- Project-activity list to verify: intern transport (09) and intern transport projecten (14) currently excluded from requiring a project number.
- Whether "Download PDF" on Help page should open the manual directly (offered, not yet implemented).
- Exact region mapping for users beyond Kevin, Patrick, Stefano not documented.
- Employee display-name mapping may be incomplete — other employees may need custom names.