# Choosing where your website is hosted

Prices and terms were checked on 5 December 2026. The providers charge in US dollars. Plans change, so confirm them in your own account before you add a payment method or change DNS.

Your website is a static site in your own GitHub repository. You choose where it is hosted, in your own account. We don't recommend a host. This page compares three common options so you can decide.

Unremarkable CMS saves each change as a commit to GitHub. Whether and when that change appears on your live site is up to your host and its settings. A save does not by itself publish anything.

For Netlify or Cloudflare Pages, use build command `npm run build`, output folder `dist`, set `SITE_URL` to your final public address and leave `BASE_PATH` unset. `SITE_URL` is read when the site is built to create canonical links and the contact form's `/thanks/` and `/message-not-sent/` addresses, so rebuild after changing it. The included GitHub Pages workflow reads the address and path from GitHub's Pages settings.

## The options

### Netlify

- **Cost:** Free plan, $0 a month with 300 credits a month. Each published production deploy uses 15 credits, bandwidth 20 credits per GB, and requests 2 credits per 10,000. Each save in the editor creates a commit, which can start a deploy, so about **20 saves a month uses all 300 credits before any visitors**. When a team runs out, Netlify pauses every project in it until the next billing cycle. The Personal plan is $9 a month for 1,000 credits. ([plans and credits](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/), [how credits work](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/))
- **Business use:** Netlify says its Free plan has no restriction on commercial use within its credit limit. Repositories owned by a personal GitHub account work on Free and Personal; private repositories owned by an organisation need Pro. ([commercial use](https://www.netlify.com/solutions/web-applications/), [pricing](https://www.netlify.com/pricing/))
- **Domains:** custom domains and HTTPS are included; `404.html` gives a not-found page and `_redirects` sets redirects.
- **Privacy:** Netlify, Inc. is US-based and publishes a [privacy statement](https://www.netlify.com/privacy/) and [DPA](https://www.netlify.com/pdf/netlify-dpa.pdf). Optional analytics and split testing may set cookies; leave them off unless you review your privacy page.
- **Saving often:** two ways round the credit limit, neither recommended over the other: lock publishing while you edit and publish once at the end (test this on your own project first), or pay for Personal.

### Cloudflare Pages

- **Cost:** Free plan, $0 a month, 500 builds a month, 100 projects per account. Static file requests are free and unlimited. ([limits](https://developers.cloudflare.com/pages/platform/limits/))
- **Business use:** Cloudflare describes Free as for "personal or hobby projects that aren't business-critical". Its wording doesn't settle whether a small-business brochure site qualifies, so ask Cloudflare before relying on it. ([plans](https://www.cloudflare.com/plans/))
- **Domains:** a `www` address can point at Cloudflare from your current DNS provider; a bare domain (no `www`) means moving your nameservers to Cloudflare.
- **Privacy:** Cloudflare is US-based and publishes a [privacy policy](https://www.cloudflare.com/privacypolicy/) and [DPA](https://www.cloudflare.com/en-gb/cloudflare-customer-dpa/). Security and bot features may set cookies such as `__cf_bm`.

### GitHub Pages

- **Cost:** free for public repositories. Private-repository Pages needs GitHub Pro ($4 a month) or Team ($4 per user a month). Published sites are limited to 1 GB with a soft limit of 100 GB of bandwidth a month. ([limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits))
- **Business use:** GitHub's terms say Pages is not intended for, or allowed to be used as, free hosting to run an online business. The wording doesn't settle whether a local business's information site counts; confirm with GitHub before choosing it.
- **Ready to go:** this repository already includes the workflow, so no other account is needed.
- **Privacy:** GitHub is US-based; it logs visitor IP addresses for security. ([privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement))

### Vercel

Vercel's Hobby plan is for personal, non-commercial use only, so it isn't a free option for a business site. Vercel Pro is $20 a month. ([terms](https://vercel.com/legal/terms), [pricing](https://vercel.com/pricing))

## Netlify setup

This setup assumes you already have a Netlify account and a registered domain. Use your existing DNS provider; do not move nameservers.

1. Before connecting Netlify, open the website repository on GitHub, open `.github/workflows/deploy.yml`, choose the delete-file action, and commit the deletion to `main`. This stops the included GitHub Pages workflow from also running or publishing a second copy after Netlify is connected.
2. Sign in to [Netlify](https://app.netlify.com/). Choose **Add new project → Import an existing project**, choose **GitHub**, approve access to the website repository only, then select it.
3. Set production branch to `main`; leave the base directory blank. Enter build command `npm run build` and publish directory `dist`. Add environment variable `SITE_URL` with the final address, such as `https://www.example.co.uk`; leave `BASE_PATH` unset. Save and deploy. The Astro build uses these values for canonical links and the `/thanks` address.
4. When the first deploy finishes, check that the home page and ordinary pages load at the `*.netlify.app` address. Do **not** test `/thanks` on that temporary address: `SITE_URL` already points to the final domain, so the form redirects there.
5. In the project, open **Domain management → Production domains → Add a domain** and add your domain. Set `www.example.co.uk` as the primary domain. Add the domain in Netlify before changing DNS.
6. At the existing DNS provider, add `www` as a CNAME to the project's `PROJECT.netlify.app` address. For the apex (`example.co.uk`), use an ALIAS/ANAME record to `apex-loadbalancer.netlify.com`; if the DNS provider does not support those record types, use A `75.2.60.5`. Keep existing nameservers and mail records unchanged. Netlify's [external DNS steps](https://docs.netlify.com/manage/domains/configure-domains/configure-external-dns/) explain the record fields.
7. Wait for DNS and Netlify HTTPS to become active. Confirm `SITE_URL` exactly matches the primary `www` address. If you change `SITE_URL`, redeploy because canonical links and the form's thank-you and message-not-sent addresses are generated at build time. After the custom domain works, check `/thanks` and test the contact form if you expect messages through it.
8. Make one low-risk edit in Unremarkable CMS and confirm it creates a GitHub commit and a Netlify production deploy. Check the team's credit usage. If choosing the lock-and-publish approach to reduce deploy charges, test that unpublished deploys do not consume the 15 credits and that the final deploy publishes as expected before relying on it.
9. Leave Netlify Analytics, Real User Monitoring, split testing and snippet injection off unless you choose them and update the site's privacy/cookie review.

Official Netlify steps: [deploy from a Git repository](https://docs.netlify.com/start/quickstarts/deploy-from-repository/), [build environment variables](https://docs.netlify.com/build/environment-variables/get-started/) and [external DNS](https://docs.netlify.com/manage/domains/configure-domains/configure-external-dns/).

## Cloudflare Pages setup

Check the Free-plan description against your needs before choosing it. If you want the bare domain as a custom domain, you must agree to move the domain's nameservers to Cloudflare. A `www` subdomain can use an external CNAME instead.

1. Before connecting Cloudflare, open the website repository on GitHub, open `.github/workflows/deploy.yml`, choose the delete-file action, and commit the deletion to `main`, so the GitHub Pages workflow does not also run.
2. Sign in to your [Cloudflare account](https://dash.cloudflare.com/), open **Workers & Pages**, choose **Create application**, continue to Pages, and choose **Import an existing Git repository**.
3. Connect GitHub and authorise the Cloudflare Workers & Pages App for the website repository only. Select the repository, choose production branch `main`, then choose the Astro preset or set build command `npm run build` and output directory `dist`.
4. Add build environment variable `SITE_URL` with the final public address, such as `https://www.example.co.uk`. Leave `BASE_PATH` unset. Save and deploy. Check ordinary pages at the temporary `PROJECT.pages.dev` address; don't test `/thanks` there, because `SITE_URL` already points to the final domain.
5. In project settings, open **Custom domains** and add the desired address. To use `www`, add the CNAME record at your existing DNS provider as shown in the Cloudflare dashboard, targeting `PROJECT.pages.dev`; keep the current nameservers and mail records. To use the bare domain, add the domain as a Cloudflare zone and switch nameservers to Cloudflare as instructed by the domain registrar. Do not do that without the domain owner's explicit agreement and a record of existing DNS settings.
6. Wait for DNS and HTTPS to become active. Ensure `SITE_URL` is the public address visitors will use; redeploy after changing it. Check the pages and then test the form's `/thanks` redirect.
7. A repository commit starts a build. Check the project's deployment history if the live site does not change. Keep optional Web Analytics, security and bot features off unless you choose them and review them for privacy/cookies.

Official Cloudflare steps: [connect a Git repository](https://developers.cloudflare.com/pages/get-started/git-integration/), [Astro build settings and variables](https://developers.cloudflare.com/pages/configuration/build-configuration/) and [custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/).

## GitHub Pages setup

This repository includes `.github/workflows/deploy.yml`. GitHub Free requires the repository to be public. Before selecting Pages, you must decide whether your site fits GitHub's business-use terms; this guide does not decide that question for you.

1. In your GitHub repository, open **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**. Save if GitHub asks.
3. Keep `.github/workflows/deploy.yml` in the repository. It runs on every push to `main`, installs dependencies, builds the Astro site and publishes the `dist` output.
4. After deployment completes, open the address shown in **Settings → Pages**. Check the home page, internal links and images. The workflow uses GitHub's Pages origin and base path values; do not set `BASE_PATH` manually for this workflow.
5. For a custom domain, enter it under **Settings → Pages → Custom domain** and follow GitHub's DNS instructions (GitHub's [custom domain steps](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) list the DNS records; keep your current nameservers and mail records). Wait for DNS and HTTPS to become active, then tick **Enforce HTTPS**. Setting the domain does not rebuild the site: open **Actions → Deploy to GitHub Pages → Run workflow** so canonical links and the `/thanks` address use the new domain. Then test the `/thanks` page and form.
6. Each save in Unremarkable CMS is a commit to `main`, which starts the workflow. Check **Actions** to see whether the build and deployment succeeded; a failed run means the live site has not changed. If you move to another host later, delete this workflow before connecting the new host.

Official GitHub steps: [configure GitHub Pages with Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/about-custom-domains-and-github-pages) and [HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https).

## News posts dated in the future

A news post with a date after today stays off the site (its page, the news lists, topic pages and `sitemap.xml`) until the site is **built** on or after that day, UK time. A save doesn't build the site on that day by itself, so a future post only appears after the next build that day or later.

- **GitHub Pages:** the included workflow has an optional daily build at 5:17 in the morning, UK time. It is off. To turn it on, open `.github/workflows/deploy.yml` and remove the `# ` from the start of the three `schedule` lines. GitHub may start scheduled builds late or skip them when it is busy, and it turns schedules off in a public repository after 60 days with no activity ([GitHub's schedule rules](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)). Any save also builds the site, so a late post appears at the latest with your next save.
- **Other hosts:** your host can give you a private "build hook" or "deploy hook" address that starts a build when something calls it. Set one up in your host's own settings and have it called once a day, for example by a scheduled job. Follow your host's guide: [Netlify build hooks](https://docs.netlify.com/build/configure-builds/build-hooks/), [Cloudflare Pages deploy hooks](https://developers.cloudflare.com/pages/configuration/deploy-hooks/), [Vercel deploy hooks](https://vercel.com/docs/deploy-hooks). Keep the hook address private, like a password: anyone who has it can start builds. We don't recommend one host over another.

If you never date posts in the future, you don't need any of this.

## Before you rely on any of this

- Plans, prices and dashboard labels change. Check the provider's current pages in your own account.
- Whether a free plan allows your kind of business site is between you and the provider.
- Connect only one host at a time. If you move hosts, delete the old host's workflow or project first.
