# TasteTwin | Database-wide discovery

A private Next.js app for students. TasteTwin searches all eligible saved profiles in the connected PostgreSQL database. People sign in with Clerk, answer eight food questions and decide whether to share. PostgreSQL keeps the results in sync. There are no pre-filled partners or buttons that answer for someone else.

## If your four migrations are already applied

Stop the server with Ctrl+C. Extract TasteTwin-Fix.zip and copy the contents into your existing project folder beside package.json. Merge folders and replace files with matching names. Your .env, .git, installed packages, Prisma schema and database stay in place. The full TasteTwin-Live.zip includes this fix too. Use one download.

Run these commands from the app folder.

```bat
npm run build
npm start
```

Open http://localhost:3000/twins using the host account. In another browser, sign in with the second existing account. Open **Privacy → Enable discovery** for each saved account with discovery off. You can also opt in at the end of the December recap. After up to 10 seconds, both see an 8/8 card when the eight specific answers match and both profiles are available. The connection request is optional. It unlocks names and the shared plan after acceptance. No campus link, common inviter or prior Blend is required.

If the second account only has a Clerk login, save the quiz in the same database first. A quiz draft in a browser stays in that tab. On localhost with APP_ORIGIN unset, a signed-in host who has enabled discovery gets a diagnostic if a second adult profile has the same eight answers but discovery is off for that season. It returns only a yes/no duplicate indicator. Regular members and Vercel deployments cannot access that hint. Keep the test database private, as even a duplicate indicator can identify a person in a small group.

## Full setup on Windows

1. Stop the running server with Ctrl+C. Save any uncommitted work in a private backup. Keep your existing .env and .git where they are.
2. Extract TasteTwin-Live.zip. Open the inner TasteTwin folder. Copy its **contents** into your existing app folder with package.json and prisma.config.ts. Choose **Replace the files in the destination**. The archive includes .env.example with empty placeholders. Leave your real .env in place. You can leave the previous case and video documents outside the deployment.
3. Open Command Prompt from the existing project folder. Run each line separately and stop if one fails. Use Node.js 24 as tested.

```bat
cd /d "C:\Users\prita\OneDrive\Desktop\TasteTwin\tastetwin"
npm ci
npx prisma migrate status
npx prisma migrate deploy
npx prisma migrate status
npm run build
npm start
```

On the first status check, a pending migration is expected and the command may return a nonzero exit code. For a database that already has three migrations, the only pending one should be 20261222053000_invited_members. It adds two optional fields and one index. Continue with migrate deploy after checking the database and branch. If there is a failed migration, missing history or an unexpected database, stop and check your settings. Never run migrate reset on the deployed database.

After deploy you should see “Database schema is up to date!” The install generates Prisma Client. If your npm setup skipped lifecycle scripts, run `npx prisma generate` before building. Open http://localhost:3000 and select **Open TasteTwin**. For editing, stop the server and use `npm run dev`.

## Configuration

Keep the existing .env for local use. Put the following names in your hosting provider’s private environment settings for the deployed app. Use the same Clerk instance for both keys and a matching host user ID. Restart or rebuild after configuration changes.

| Name | What to use |
| --- | --- |
| DATABASE_URL | The pooled Neon PostgreSQL URL used by the app |
| DIRECT_URL | Direct PostgreSQL URL on that same branch and database for Prisma migrations. It only needs to be available where migrations run. |
| NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY | The publishable key for this Clerk instance, available at build time |
| CLERK_SECRET_KEY | The matching private server key |
| PILOT_USER_IDS | Your trusted host’s Clerk user ID, beginning with user_. Separate multiple trusted hosts with commas. Every ID here can invite new members. |
| APP_ORIGIN | Leave empty on localhost. On the host set the exact HTTPS origin, for example https://taste.example.org without a path or trailing slash. Use this same address for sign-in and links. |
| ENABLE_LOCAL_DINEOUT | Leave at 0 for deployment |

Each participant needs a distinct Clerk account with a verified primary email. Enable email sign-up in Clerk. Google is optional. A host can invite a new person without looking up their ID. Other members can invite existing members to Blend. Age 18+ and KIIT affiliation are self-declared. An invitation is a bearer link, so share it privately with one intended recipient.

For existing approved users, keep their IDs in PILOT_USER_IDS if you want them to remain hosts. Existing saved adult profiles remain eligible regardless of which hosts are listed. Removing a host ID removes its first-time invitation privilege. It does not revoke an existing profile. Use site access controls or Clerk for account restrictions. Deleting the host’s own TasteTwin profile removes their connections. It does not remove their ID from your settings.

## Deploy privately

This competition requires prior Swiggy approval for public sharing. Keep your repository and preview restricted. The landing page and quiz can be viewed without Clerk. A no-index tag and invitation checks alone cannot make an entire site private.

1. Use an access-controlled Next.js host. On Vercel, select the folder with this package.json, the Next.js preset, Node.js 24, install command npm ci and build command npm run build. No static export. If you use deployment protection, check coverage of the exact URL you share, including the production domain. Grant access only to intended testers.
2. Use a separate test database branch for previews. Set the variables in the correct hosting environment, then run migrate deploy from a trusted machine pointed at that database before switching traffic. The build does not modify the database.
3. For production, configure your Clerk production instance and domain. Development users do not automatically appear there. Create or sign up the host, copy the user ID from **Clerk → Users** in the same instance, set PILOT_USER_IDS and redeploy with the production keys. The first host can sign up through /pilot even before the ID is configured. Development and production identities have separate profiles.
4. Verify access from a signed-out browser. Your host’s access control should protect the pages. Once admitted to the site, a new non-host without an invitation can sign in but cannot create a first profile until invited. Returning users with saved adult profiles can sign in directly.
5. Generate a fresh invitation on that HTTPS address. A localhost link only works on your own computer. If an in-app browser loses the link during sign-in, copy the complete link including the part after #, sign in in a normal browser, then open it again in that browser.

Reference guides • [Clerk production setup](https://clerk.com/docs/guides/development/deployment/production) and [Vercel deployment protection](https://vercel.com/docs/deployment-protection).

## Try it with one friend

- Use two different accounts in separate browsers or devices. On one computer use a regular window and a private window. A new tab in the same window usually shares your login.
- As host, save your quiz, then open **Taste Blend → Create friend invite → Copy link**. Your friend opens it, signs in, takes the quiz in that tab and chooses **Save & join Blend**. A returning user joins using an existing profile. Your dashboard refreshes while visible every 10 seconds, on focus, or when you tap Refresh. No email or push notification is sent.
- Enter two different favourite restaurants for the same dish. Save your friend’s pick, reload and check Food DNA. Each saved list is private. Change or clear a nickname in Privacy.
- Open **TasteTwin** in December on both accounts. Finish the recap and opt in separately. Only two matching specific profiles can connect. When all eight answers are identical, one person sends a request and the other accepts. A pending request, an expired link or seven matching answers cannot produce a Twin. No campus invitation is needed. A host can send a Blend link to admit a new tester if they have no profile yet.
- For a controlled QA check, use the same eight answers, avoiding Other. With only spice one step apart you should instead see a 95% Blend and no exact Twin. Changing any answer removes existing links and discovery consent. Use test accounts for this check.
- After mutual acceptance, a Twin may suggest a public restaurant, a future time in India and an estimated cost. Only their partner can agree. A plan is coordination between the two users. The app does not reserve a table, take payment or place an order.

## How it works

- /blend and /twins open the appropriate signed-in tab. /demo redirects to /pilot. The older offline HTML and the previously recorded demo stay separate from this release.
- Blend scores seven factors. Dish carries 25 points, cuisine 20, budget 15, spice 10, time 10, experience 10 and exploration 10. Adjacent budget or spice choices earn half credit. Diet stays separate. A 100% Blend can still have different diets.
- TasteTwin requires all eight specific answers including diet. Discovery and recap run in December in India. Discovery requires fresh consent each year. Accepted connections persist until disconnected or answers change. The recap uses questionnaire data. There is no invented order history, ML model or live Swiggy order import.
- Single-use friend links expire after 24 hours. Legacy campus links are redeemable until their original expiry within December. New campus invites are retired. Pending Twin requests also require the season to remain open. The server serialises writes in a database transaction. The URL fragment is held in session storage through the quiz and sign-in. Previewing an invite does not consume it. A participant can cancel a pending link or delete a profile. A saved copy of a recommendation can remain in the other person’s private list.
- The browser sends actions to /api/taste-profile. The server takes identity from Clerk and returns a participant-specific view. Deleting in Privacy removes TasteTwin data and connections for that profile. The separate Clerk login remains. Delete the profile before deleting the Clerk user.
- This is a small, invite-only campus pilot. PostgreSQL filters on the eight JSON answer fields, adult status and active discovery for the December season. No host, campus or inviter comparison is involved in selecting candidates. The server excludes the caller, declined pairs and busy matches. Writes use a single advisory lock. For a larger rollout, add indexed opt-in matching, scoped reads, rate limits, abuse reporting, verified campus membership and Clerk user-deletion synchronisation. Validate those changes under load before opening access broadly.

## Testing and optional search

Run `npm run lint`, `npm test` and `npm run build`. The optional `npm run db:check` creates temporary records and deletes them after verification. Use an empty disposable local PostgreSQL database with the migrations already applied. See docs/TESTS.txt for the checks performed on this release.

Dineout MCP search is an optional local integration. Use a dedicated test browser and set ENABLE_LOCAL_DINEOUT=1 on localhost only. Restart with `npm run dev -- --hostname localhost`. After connecting to an exact Twin, open **Explore a Twin Table → Optional local Dineout search → Check live places**. Connect Swiggy only if authorised. Return to the app and repeat the search. The search uses the existing local Patia-area integration. The local access cookie expires after 15 minutes. Disable the flag and clear that browser’s site data after testing. Live Swiggy authorisation and results have not been verified here.
