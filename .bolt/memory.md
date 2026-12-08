# Project memory

## Product intent & audience

- Production planning and workforce management app for an organization with multiple regional locations.
- Users are staff/admins who plan projects, track people, and register absence/sick leave; there are also special-purpose accounts (e.g. monteur accounts, workplace accounts).
- Dutch-language UI (greetings, labels, domain terms like "Productieplanning", "buitenklussen", "Locatie Filter", "Personeelsbeheer").

## Brand personality & voice

- Practical, operational tone suited to planning staff.
- Dutch is the primary UI language.

## Visual design & UX direction

- Top header shows personalized greeting with user role, welcome message, current date; location filter selector placed in the header near the greeting.
- Pages: start/dashboard, productieplanning, projects overview, absence/sick-leave registration, personeelsbeheer, help page.
- Personeelsbeheer includes: agenda, weekstaten, verlof, vakantie, Syntess export.
- Help page references a downloadable manual (PDF/Word) stored in `docs/handleiding`.
- Productieplanning project pop-up: Kevin Rombout sees a green "Naar Historie" button (visible only to him); confirmation shown before executing.
- Weekstaat: Omschrijving field removed; on the printed weekstaat that column now shows the project number. Required project number shows red field with "Verplicht"; non-project activities show "n.v.t." (read-only, cleared if set). Error message lists which lines are missing a project number.
- Navigation menu is built per-user (desktop and mobile both check menu visibility — changes must be applied to both).

## Decisions, constraints & rationale

- Location/region access control: users restricted to a subset of locations (Kevin Rombout → Utrecht + Arnhem + Services; Patrick & Stefano → Leerdam-adjacent set including Utrecht, Arnhem, Service). Filter is locked per user; "Alles" and disallowed locations not offered.
- Absence/sick-leave and personeelsbeheer lists respect each user's allowed region; productieplanning follows the location filter (past bug: users without a selector defaulted to "Alles").
- "Buitenklussen" filtered so disallowed-location people don't appear via cross-location assignments.
- Utrecht location option bundles Leerdam and Service.
- Personeelsbeheer access is role-gated: full-control roles include Annemieke, Sylvia Guth, and Kevin Rombout.
- Kevin-only shortcut: "Naar Historie" in project pop-up sets project and all verdelers to Opgeleverd, closes pop-up, refreshes planning. No undo.
- **Werkplaats Rotterdam account:** a workplace account (initially set up as monteur type) that must see all Rotterdam projects — Rotterdam, Rotterdam (2P), Rotterdam (PR) (~85 projects) on start page, Projecten and Verdelers pages. Monteur accounts by default only see projects where a verdeler is assigned to them by name; a workplace-account exception was added so location filtering alone decides visibility.
- **Werkplaats Rotterdam menu:** "Urenstaat & Verlof" and "Inzichten" hidden (menu items only hidden; pages still reachable by direct URL — blocking not implemented).
- Syntess export columns (exact titles & order): Aantal, Bedrag, Bestekparagraaf, Datum, Kostenplaats, Kostensoort, Medewerker, Omschrijving, Project, Taak, Tarief, Tariefsoort, Werkbon, Werkbonparagraaf, Referentie. Removed vs old export: Type, Dag, Begintijd, Eindtijd; "Opbrengst" dropped.
- Weekstaat activities use the client's activity table (was: hardcoded list). New activities: 01E Arbeid Intern < 630A (Extra), 16 HR gesprek, 17 Teamoverleg, 18 Vergadering, 23 ZorgVerlof (betaald 70%), 85 Bedrijfsbus, 99 Uitleen vestiging.
- Project-number rule driven by urensoort 1 in the client's table (includes 14 Intern transport Projecten and 01E). 15 Arbeid Werk Leren BBL no longer requires one and cannot link to a project. Non-project activities clear project numbers on switch/save.
- Syntess export fields per client table: Omschrijving from activity table (e.g. 01 → "Arbeid Intern < 630A (bouwtijd)"); Tarief filled with the table's code (F001, F003, …) — client decision, reversible; Tariefsoort follows table exactly (blank where blank); Kostensoort 5510 (project hours) / 5550 (other) based on urensoort column. Korte naam and Type columns unused.
- Draft saves allowed without project number (with reminder); submit blocks until filled and saves latest edits first. Existing submitted weekstaten without a number stay untouched.
- Export of multiple employees produces one file per person; option to combine into one file offered.
- **Employee display names — two contexts:**
  - Syntess export Medewerker uses custom display names: Marco → "Kokshoorn M.L." (both accounts), Roy Krieg → "Krieg R.M.", Stefan Vink → "Vink S.", Firat → "Chasan F.", Perry → "Soest P  van" (double space intentional), Peter Visser → "Visser P.F.", Ronald → "Hoogenraad R.", Ricardo → "Bolleboom R.", Raja → "1BM09". Scheffers (1BM41) has no matching account.
  - Productieplanning widget uses friendly full names: Firat Chasan, Marco Kokshoorn, Raja Qasem, Perry van Soest. Marco has two accounts ("Marco" and "Marco Kokshoorn"); planning shows the "Marco" one — merging needed if a verdeler is ever assigned to the other.

## Open questions & assumptions

- Werkplaats Rotterdam project visibility and menu changes untested while logged in as that user; direct-URL access to Inzichten not blocked — confirm whether needed.
- Tarief column filled from client table — confirm with client it should not stay empty.
- New Syntess column order and content not yet verified with a downloaded test file.
- Whether to combine per-employee exports into a single file.
- Kevin's location-filter behavior and "Naar Historie" button untested while logged in as him.
- Project-number-required weekstaat validation (table-driven) untested with a real weekstaat; verify 15 BBL allows saving without a project number.
- Whether "Download PDF" on Help page should open the manual directly (offered, not implemented).
- Exact region mapping for users beyond Kevin, Patrick, Stefano not documented.
- Employee display-name mapping may be incomplete — other employees may need custom names (export and planning contexts).
- Verify planning display names render correctly on the live start page.