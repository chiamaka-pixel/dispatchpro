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