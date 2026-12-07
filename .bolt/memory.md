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

## Decisions, constraints & rationale

- Location/region access control: users restricted to a subset of locations (e.g. Kevin Rombout → Utrecht + Arnhem + Services; Patrick & Stefano → Leerdam-adjacent set including Utrecht, Arnhem, Service).
- Location filter selector is locked per user to allowed regions; "Alles" and disallowed locations are not offered.
- Absence/sick-leave and personeelsbeheer person lists respect each user's allowed region.
- Productieplanning follows the location filter; past bug: users without a selector defaulted to "Alles".
- "Buitenklussen" filtered so disallowed-location people don't appear via cross-location assignments.
- Utrecht location option bundles Leerdam and Service.
- Personeelsbeheer access is role-gated: full-control roles include Annemieke, Sylvia Guth, and Kevin Rombout.
- Syntess export column order (user-specified, exact): Type, Datum, Dag, Taak, Aantal, Project, Bestekparagraaf, Omschrijving, Tarief, Begintijd, Eindtijd, Tariefsoort, Bedrag, Ksoort, Werkbon, Werkbonparagraaf, Kplaats.
- Removed from old Syntess export per new spec: "Taak omschrijving" (merged into Omschrijving), "Opbrengst" (always "Nee"), "Taak tarief code" (F001/F003 codes) — the latter pending user confirmation whether it's needed and where.
- Bestekparagraaf column contains kastnaam data.

## Open questions & assumptions

- Whether Syntess still needs the "Taak tarief code" (F001/F003); if yes, its position is undefined.
- New Syntess column order not yet verified with a downloaded test file.
- Kevin's location-filter behavior untested while logged in as him; needs verification.
- Whether "Download PDF" on Help page should open the manual directly (offered, not yet implemented).
- Exact region mapping for users beyond Kevin, Patrick, Stefano not documented.