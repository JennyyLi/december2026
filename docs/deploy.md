# Putting the journal online (free tiers)

Everything here is free. You need accounts with **Supabase**, **Google Cloud** (for "Continue with Google"),
an **email service** with SMTP (for example Resend), and **Cloudflare Pages**. Allow about an hour.
Trade-offs of the free plans are in `specs/001-customisable-journal/research.md` §3.

## 1. Supabase project
1. Create a project at supabase.com (Free plan). Note the **Project URL** and the **anon (public) key** under Project Settings → API.
2. From this repository:
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push                          # creates tables, privacy rules and starter fields
   npx supabase functions deploy delete-account  # the "delete my account" server function
   ```
3. Authentication → URL Configuration: set **Site URL** to your website address (step 4), and add `https://<your-site>/**` to Redirect URLs.
4. Authentication → Providers → Email: enable, turn **off** "Confirm email" and leave passwords unused (the site only offers email links).
5. Authentication → Rate Limits: keep sign-in links at one per email per 60 seconds; set emails per hour to 60.

## 2. Sign-in emails (custom SMTP)
Supabase's built-in email sender allows only 2 emails an hour, which is too few for public sign-up.
1. Create a free account with an email service (for example Resend), verify a sending domain or use their test domain.
2. Supabase → Authentication → Emails → SMTP Settings: enter the host, port, user and password from the email service.

## 3. Google sign-in
1. Google Cloud Console → APIs & Services → Credentials → Create OAuth client ID (Web application).
2. Authorised redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`.
3. Supabase → Authentication → Providers → Google: enable and paste the client ID and secret.

## 4. Website on Cloudflare Pages
1. Cloudflare dashboard → Workers & Pages → Create → Pages → connect this GitHub repository.
2. Build settings: root directory `web`, build command `npm run build`, output directory `dist`.
3. Environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from step 1.
4. Deploy. The site is at `https://<name>.pages.dev` (a custom domain is optional).

## 5. Keep the free database awake
Free Supabase projects pause after 7 days without activity. In GitHub → Settings → Secrets and variables →
Actions → **Variables**, add `SUPABASE_URL` and `SUPABASE_ANON_KEY`. The daily `Keep Supabase awake` workflow
then pings the database once a day without reading any journal data.

## 6. Before inviting people
- Fill in `[OWNER NAME]` and `[CONTACT EMAIL]` in `web/public/privacy.html` and `web/public/terms.html`, and review the wording.
- Remember there are no automatic backups on the free plan: take an occasional `npx supabase db dump --data-only -f backup.sql` and keep it somewhere private.
