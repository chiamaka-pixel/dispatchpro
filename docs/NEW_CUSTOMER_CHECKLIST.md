# New customer checklist

Use this for every real delivery company. Practised on 2026-11-22 with "Practice Express Ltd".

Never paste passwords, invitation links, the Neon connection string or any key into chat, git or screenshots.

## Before you start
- [ ] You know the company name and a support phone number (customers will see it on the tracking page).
- [ ] You know the real email of the person who will be the company admin.
- [ ] The company understands this is an early service on free hosting (first page load can be slow).
- [ ] You told them what data is stored (see /privacy).

## 1. Create the company (online Django admin)
- [ ] Open the online backend /admin/ and sign in as the platform owner.
- [ ] Companies > Add company: name, phone, Is active ticked. Save.
- [ ] Note the company id (the number in the address after you save).

## 2. Invite the company admin (Neon terminal)
- [ ] Open ONE terminal with (.venv) in the backend folder. Set DATABASE_URL to the Neon string (type it yourself).
- [ ] Run the invite block. Check it prints "using Neon: True".
- [ ] Run: python manage.py invite_admin --company-id N --email THEIR-EMAIL
- [ ] Send the printed link to the admin privately (for example WhatsApp). It works once and expires in 3 days.
- [ ] Clean up: Remove-Item Env:DATABASE_URL, check it prints nothing, close the terminal.
- [ ] If the connection drops, the free database was asleep. Press Ctrl+C and run it again.

## 3. The admin accepts
- [ ] The admin opens the link, chooses a name, phone and password, then signs in.
- [ ] They see the Team link in the menu.

## 4. The admin builds the team
- [ ] Team > Invite a person: dispatchers and drivers. Copy the link and send it privately.
- [ ] Lost link? Team > Invitations waiting > New link (the old link stops working).
- [ ] Someone leaves? Team > Deactivate (never delete: job history stays). A driver with a job in progress must be reassigned first.

## 5. First real job together
- [ ] Dispatcher creates a job and assigns a driver. The driver finishes it on a phone.
- [ ] Open /track, type the code: status and company name show, no names or addresses.
- [ ] Give customers the /track link and their tracking code.

## 6. If someone forgets their password
- [ ] Reset emails only reach you for now (no own domain yet). Do not promise email reset.
- [ ] In the Neon terminal: python manage.py changepassword THEIR-EMAIL (you type a temporary password), then tell them privately.
- [ ] Planned: an admin "reset link" button on the Team page.

## 7. Every week
- [ ] Read the contact-form emails and the Django admin Contact messages.
- [ ] Check the uptime monitor shows Up.
- [ ] Ask the company if anything was slow or confusing, and write it in PROGRESS.md.

## Limits to say out loud
- Free hosting: not for guaranteed uptime. Pilot only.
- Backups: the owner makes a manual database backup (see docs/MAINTENANCE.md). The free database provider only keeps about 6 hours of history. A restore was tested on 2026-12-03.
- Privacy notice is a starting point and needs a lawyer's check before wide promotion.