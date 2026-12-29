# Architecture decisions

Each entry records a decision already made for the choir app.

## ADR 1: Google Sheet in Drive is the database

Context: The choir already keeps praise, songs, and member rows in a Google Sheet, and Drive already holds the storage for this work.

Decision: The spreadsheet is the source of truth. Sheet music and practice files stay on Google Drive. The app stores links and opens those files; it does not host the files.

Consequence: Editors change choir data in the sheet. The app reads those tabs. A missing or renamed tab changes what the app can show.

## ADR 2: The server holds the service account

Context: The sheet is private. A browser app should not carry Google credentials, and Sheets is not queried like a SQL database.

Decision: `apps/api` and the hosted Worker read and write the sheet with a service account. The web app calls `/api`. Locally the key is a file. On Cloudflare the key is a Worker secret. Viewer access is enough to read. Profile saves need Editor access.

Consequence: Local development runs the API beside Vite. A host that cannot keep the service account secret cannot show the private sheet data.

## ADR 3: No password login or logout

Superseded by ADR 10.

Context: Members need a first screen that records who they are. They do not need accounts, passwords, or a logout control.

Decision: The first visit asks for first name, last name, gender, and part. That profile is the identity for this view. There is no password and no logout.

Consequence: Reloading the page starts the visit again. Later notifications can use the Role row, once that feature exists.

## ADR 4: Profile data is written to the sheet

Context: A later notice should reach a person. Browser storage would stay on one device and would not be visible to the choir editors.

Decision: Continue upserts the Role tab. The app does not write the profile to `localStorage` or another browser store.

Consequence: The service account needs Editor access before the form can save. The hosted Worker can perform this write when that access and the Worker secrets are in place.

## ADR 5: Parts follow gender

Context: The choir parts used on the form are split by Sister and Brother.

Decision: Sister may choose Soprano or Alto. Brother may choose Bass or Tenor. Changing gender clears a part that is no longer allowed.

Consequence: The form only offers the two parts for the chosen gender. The hymn card does not filter orchestra hymns by part.

## ADR 6: Home uses the London Sunday window

Context: Choir and orchestra rows are dated for the service. Members should see the coming service through that day.

Decision: Home shows the first choir date and the first orchestra date on or after today in `Europe/London`. Those entries stay up through that date and move on the following day.

Consequence: On Sunday the current Sunday still shows. On Monday the next dated row shows. A date with no year uses the year closest to today in London. The home date line reads `Today`, `Tomorrow`, or `This Sunday`.

## ADR 9: Choir hymns join Songs by song_id

Context: The hymn card needs the choir song's sheet music, parts, and lyrics. Matching by title breaks when the Choir name and the Songs name differ. Orchestra hymns are a separate congregational list.

Decision: Songs and Choir use `song_id`. The hymn card takes the hymn name, number, and materials from the matched Songs row. Orchestra hymns stay on the Orchestra tab and are not looked up in Songs. Until a Choir row has `song_id`, the card may still match by hymn name.

Consequence: Editors keep one Songs row per choir song and point the Choir row at that id. Hymn names and numbers live on Songs. Orchestra titles stay on the Orchestra tab.

## ADR 7: Hosting should stay free for about 30 members

Context: The choir is about 30 people. Members need to open the app and follow Drive links. Free hosting was preferred where it can do the job.

Decision: Cloudflare can publish the web app. The Worker serves the built assets and reads the private sheet with the service account stored as Worker secrets. The hosted `/api` returns the same sheet data as local development.

Consequence: Hosted home, songs, orchestra, notices, and the sheet inspector can show live sheet data after the Worker secrets are set. Drive links still open the files stored in Drive.

## ADR 8: Skip the welcome form until Role writes work

Superseded by ADR 10.

Context: Saving a profile failed while the service account could not edit the sheet.

Decision: `SKIP_PROFILE` stays on, so a visit opens home as guest `there`. The welcome form remains in the app and can be turned back on after Editor access works.

Consequence: Home is reachable without writing a Role row. Names are not recorded until the skip is turned off and a save succeeds.

## ADR 10: Google sign-in with roles from the Role tab

Context: Notices and screens should differ by role, so the app has to know who is using it across visits. Members may hold several roles. About 30 people use the app, and most have Google accounts.

Decision: Members sign in with Google. The API verifies the Google ID token and finds the Role row by email. A first sign-in opens the profile form and appends a Role row with `role` `MEMBER` that an admin has to approve. Admins grant `ADMIN`, `PART_LEADER`, or `ACCOUNTANT` by editing the comma-separated `role` cell. The API keeps the member signed in with an HMAC-signed `HttpOnly` cookie and rereads the Role row on every request. Members without Google sign in with first name, last name, and a personal PIN stored as a peppered PBKDF2 hash, see [011-auth-code.md](specs/011-auth-code.md).

Consequence: Data routes need a session, and the sheet inspector needs `ADMIN`. Each environment needs `SESSION_SECRET`, `GOOGLE_CLIENT_ID`, and `PIN_PEPPER`. A role change in the sheet takes effect within the cache time. Admins approve each new member by hand, which suits a choir of about 30.
