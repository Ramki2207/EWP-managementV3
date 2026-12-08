# Project memory

## Product intent & audience

- Production planning and workforce management app for an organization with multiple regional locations.
- Users are staff/admins who plan projects, track people, and register absence/sick leave.
- Dutch-language UI (greetings, labels, domain terms like "Productieplanning", "buitenklussen", "Locatie Filter", "Personeelsbeheer").

## Brand personality & voice

- Practical, operational tone suited to planning staff.
- Dutch is the primary UI language.

## Visual design & UX direction

- Top header shows personalized greeting with user role, welcome message, and current date; location filter selector placed in the header near the greeting.
- Pages: start/dashboard, productieplanning, projects overview, absence/sick-leave registration, personeelsbeheer, help page.
- Personeelsbeheer includes: agenda, weekstaten, verlof, vakantie, Syntess export.
- Help page references a downloadable manual (PDF/Word) stored in `docs/handleiding`.
- Productieplanning project pop-up: Kevin Rombout sees a green "Naar Historie" button (visible only to him); confirmation shown before executing.
- Weekstaat: **Omschrijving field removed from the form**; on the printed weekstaat that column now shows the project number. Required project number shows red field with "Verplicht"; non-project activities show "n.v.t." (read-only, cleared if set). Error message lists which lines are missing a project number.

## Decisions, constraints & rationale

- Location/region access control: users restricted to a subset of locations (Kevin Rombout → Utrecht + Arnhem + Services; Patrick & Stefano → Leerdam-adjacent set including Utrecht, Arnhem, Service). Filter is locked per user; "Alles" and disallowed locations not offered.
- Absence/sick-leave and personeelsbeheer lists respect each user's allowed region; productieplanning follows the location filter (past bug: users without a selector defaulted to "Alles").
- "Buitenklussen" filtered so disallowed-location people don't appear via cross-location assignments.
- Utrecht location option bundles Leerdam and Service.
- Personeelsbeheer access is role-gated: full-control roles include Annemieke, Sylvia Guth, and Kevin Rombout.
- **Kevin-only shortcut:** "Naar Historie" in project pop-up sets project and all verdelers to Opgeleverd, closes pop-up, refreshes planning. No undo.
- **Syntess export columns (exact titles & order):** Aantal, Bedrag, Bestekparagraaf, Datum, Kostenplaats, Kostensoort, Medewerker, Omschrijving, Project, Taak, Tarief, Tariefsoort, Werkbon, Werkbonparagraaf, Referentie.
- Removed vs old export: Type, Dag, Begintijd, Eindtijd; "Opbrengst" dropped.
- **Weekstaat activities now use the client's activity table** (was: hardcoded list). New activities: 01E Arbeid Intern < 630A (Extra), 16 HR gesprek, 17 Teamoverleg, 18 Vergadering, 23 ZorgVerlof (betaald 70%), 85 Bedrijfsbus, 99 Uitleen vestiging.
- **Project-number rule now driven by urensoort 1 in the client's table** (includes 14 Intern transport Projecten and 01E). 15 Arbeid Werk Leren BBL no longer requires one and cannot link to a project. Non-project activities clear project numbers on switch/save.
- **Syntess export fields per client table:** Omschrijving from activity table (e.g. 01 → "Arbeid Intern < 630A (bouwtijd)"); Tarief filled with the table's code (F001, F003, …) — client decision, reversible if it should stay empty; Tariefsoort follows table exactly (blank where blank, previously almost all STD); Kostensoort 5510 (project hours) / 5550 (other) now based on urensoort column.
- Korte naam and Type columns from client table are unused (no matching export column).
- Draft saves allowed without project number (with reminder); submit blocks until filled and saves latest edits first. Existing submitted weekstaten without a number stay untouched.
- Export of multiple employees produces one file per person; option to combine into one file offered.
- **Employee display names — two contexts:**
  - **Syntess export Medewerker field uses custom display names** (not account names): Marco → "Kokshoorn M.L." (both accounts), Roy Krieg → "Krieg R.M.", Stefan Vink → "Vink S.", Firat → "Chasan F.", Perry → "Soest P  van" (double space intentional), Peter Visser → "Visser P.F.", Ronald → "Hoogenraad R.", Ricardo → "Bolleboom R.", Raja → "1BM09". Scheffers (1BM41) has no matching account.
  - **Productieplanning widget uses friendly full names** (rows and person dropdown): Firat Chasan, Marco Kokshoorn, Raja Qasem, Perry van Soest. Marco has two accounts ("Marco" and "Marco Kokshoorn"); planning shows the "Marco" one — if a verdeler is ever assigned to the other account, Marco Kokshoorn would appear twice (would need merging).

## Open questions & assumptions

- Tarief column filled from client table — confirm with client it should not stay empty.
- New Syntess column order and content not yet verified with a downloaded test file.
- Whether to combine per-employee exports into a single file.
- Kevin's location-filter behavior and "Naar Historie" button untested while logged in as him.
- Project-number-required weekstaat validation (now table-driven) untested with a real weekstaat; also verify that 15 BBL correctly allows saving without a project number.
- Whether "Download PDF" on Help page should open the manual directly (offered, not implemented).
- Exact region mapping for users beyond Kevin, Patrick, Stefano not documented.
- Employee display-name mapping may be incomplete — other employees may need custom names (both export and planning contexts).
- Verify planning display names render correctly on the live start page.