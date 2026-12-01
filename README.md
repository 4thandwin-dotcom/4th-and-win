# 4th & Win · Octo (standalone website)

The tester version of the app, running on its own website. Visitors don't need a Claude account: the AI runs through **your** Anthropic API key, kept secret on the server.

```
index.html      the app (all screens), plus a small adapter that sends Octo's requests to /api/sample
api/sample.js   server function: checks the tester code, calls the Claude API, returns JSON
vercel.json     gives the function up to 60 seconds
```

## One-time setup (about 30 minutes)

Use a brand email (e.g. a new 4thandwin Gmail) for every account so you stay anonymous.

1. **GitHub** (github.com): create an account and a new **private** repository called `4th-and-win`. Upload these files to it ("Add file" → "Upload files"), keeping the `api` folder.
2. **Anthropic API** (console.anthropic.com): create an account, add a payment method, and create an API key. Under limits, **set a monthly spend limit** (e.g. $20) so a bug or abuse can never cost more than that.
3. **Vercel** (vercel.com): sign up with your GitHub account → "Add New Project" → import `4th-and-win` → before deploying, add these Environment Variables:
   - `ANTHROPIC_API_KEY` = your key from step 2 (never paste it anywhere else)
   - `ACCESS_CODES` = tester codes, comma-separated, e.g. `octo-mike,octo-sam,octo-jen` (one per tester lets you switch off one person later)
   - optional `OCTO_MODEL` (default `claude-sonnet-5-5`), `OCTO_VISION_MODEL` (e.g. `claude-haiku-5-5` for cheaper screenshot reading), `MAX_CALLS_PER_HOUR` (default 40 per tester)
4. Click **Deploy**. You get a link like `4th-and-win.vercel.app` (you can add your own domain later in Vercel → Domains).

Testers open the link, enter their code once, and set up their league with screenshots.

## Updating the site

Every change you push to GitHub goes live automatically in about a minute.
- Easiest: connect GitHub in claude.ai settings and give Claude access to the repo; then ask for a change and Claude pushes it.
- Or edit a file on github.com (pencil icon → Commit changes).

Change tester codes any time in Vercel → Settings → Environment Variables, then Redeploy.

## Costs and safety

- You pay for the AI per use: roughly $0.30 a week per active league on Sonnet, less with Haiku for screenshots. Check real usage in the Anthropic console.
- The spend limit in step 2 is your safety net. Tester codes and the hourly limit stop strangers from using your key.
- Never put the API key in `index.html`: it would be visible to anyone.
