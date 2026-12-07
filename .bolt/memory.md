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

## Decisions, constraints & rationale

- Location/region access control: users restricted to a subset of locations (e.g. Kevin Rombout → Utrecht + Arnhem + Services; Patrick & Stefano → Leerdam-adjacent set including Utrecht, Arnhem, Service).
- Location filter selector is locked per user to allowed regions; "Alles" and disallowed locations are not offered.
- Absence/sick-leave and personeelsbeheer person lists respect each user's allowed region.
- Productieplanning follows the location filter; past bug: users without a selector defaulted to "Alles".
- "Buitenklussen" filtered so disallowed-location people don't appear via cross-location assignments.
- Utrecht location option bundles Leerdam and Service.
- Personeelsbeheer access is role-gated: full-control roles include Annemieke, Sylvia Guth, and Kevin Rombout.
- **Kevin-only shortcut:** "Naar Historie" button in the project pop-up of the Productieplanning on his start page, so he can move projects to Historie without going through the projecten page. Confirmed action sets project and all its verdelers to Opgeleverd, closes the pop-up, and refreshes the planning. No undo exists.
- **Syntess export columns (exact titles & order):** Aantal, Bedrag, Bestekparagraaf, Datum, Kostenplaats, Kostensoort, Medewerker, Omschrijving, Project, Taak, Tarief, Tariefsoort, Werkbon, Werkbonparagraaf, Referentie.
- Removed vs old export: Type, Dag, Begintijd, Eindtijd; "Taak omschrijving" merged into Omschrijving; "Opbrengst" dropped.
- Kostensoort keeps old 5510/5550 values; Bestekparagraaf holds kastnaam; Kostenplaats, Bedrag, Tarief, Werkbon, Werkbonparagraaf, Referentie currently left empty.
- **Medewerker field uses custom display names** (not account names): Marco → "Kokshoorn M.L." (both Marco accounts), Roy Krieg → "Krieg R.M.", Stefan Vink → "Vink S.", Firat → "Chasan F.", Perry → "Soest P  van" (double space intentional), Peter Visser → "Visser P.F.", Ronald → "Hoogenraad R.", Ricardo → "Bolleboom R.".
- Export of multiple employees produces one file per person; offered option to combine into one file now that rows include employee names.
- Old export details (tarief codes F001/F003, "Opbrengst") superseded by the new spec.

## Open questions & assumptions

- New Syntess column order not yet verified with a downloaded test file.
- Whether to combine per-employee exports into a single file.
- Kevin's location-filter behavior and the new "Naar Historie" button untested while logged in as him; needs verification.
- Whether "Download PDF" on Help page should open the manual directly (offered, not yet implemented).
- Exact region mapping for users beyond Kevin, Patrick, Stefano not documented.
- Mapping for employee display names may be incomplete — other employees may need similar custom names.