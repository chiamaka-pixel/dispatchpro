# Maintenance

Small jobs to do by hand while DispatchPro runs on free hosting.

## Once a month: clean expired login tickets

Why: every login ticket is saved in the database. Expired ones (older than 7 days) are useless, so we delete them. Tickets that are still valid are not touched.

1. Open ONE new PowerShell, activate the venv, go to `backend`.
2. Set the Neon string by hand: `$env:DATABASE_URL = '...'`
3. Check it prints `using Neon: True` (the check command is in docs/NEW_CUSTOMER_CHECKLIST.md or PROGRESS.md).
4. Run: `python manage.py flushexpiredtokens`
5. Remove the variable: `Remove-Item Env:DATABASE_URL`, check `$env:DATABASE_URL` prints nothing, close the window.

Never run pytest, runserver or seed in the Neon window.

## Every week (see the new customer checklist)

- Look at the contact messages in the online admin.
- Check that the uptime monitor is green.
- Open the website once and sign in, to be sure it works.

## How to restore a backup

Proven on 2026-12-03: the backup of 2026-11-26 was restored into a throwaway local database and all 19 tables came back with the right row counts (companies 2, users 9, jobs 5, job events 35).

Why a plain restore fails locally: a Neon backup contains a Neon-only setting on some columns (`SET (pg_attver=...)`). Normal local PostgreSQL does not know it and refuses to create those tables. Fix: turn the backup into a text file, remove only those lines, then load it.

1. Make a NEW empty database: `createdb -U postgres dispatchpro_restore_test`
2. Turn the backup into text: `pg_restore --no-owner --no-privileges -f restore-raw.sql <backup.dump>`
3. Remove every line that matches `^ALTER TABLE ONLY \S+ ALTER COLUMN \S+ SET \(pg_attver=\d+\);$` and save as `restore-clean.sql` (UTF-8, no BOM, LF line endings, so COPY data is not damaged). About 27 lines were removed last time.
4. Load it and stop at the first error: `psql -U postgres -d dispatchpro_restore_test -v ON_ERROR_STOP=1 -q -f restore-clean.sql`
5. Count rows in every table and compare with the real data.
6. Delete `restore-raw.sql` and `restore-clean.sql` right away. They contain personal data. Never put them in the repo.
7. When finished, delete the test database: `dropdb -U postgres dispatchpro_restore_test`

Rules: never restore on top of the real Neon database without asking first. Restoring into Neon itself should not need the line removal, but that was not tested. Test a restore again after any big change to the database.