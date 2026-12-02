# Rudolf Klikh, personal site

React Router 8 (framework mode, `ssr: false` + prerender) · Tailwind v4 · three.js.
Output is plain static files in `build/client`, hosted on S3 + CloudFront.

Requires Node 22.22+ (`nvm use` picks it up from `.nvmrc`).

```sh
npm run dev        # local dev server
npm run build      # prerender the page into build/client
npm run preview    # serve the built site locally
npm run typecheck
```

## Where things live

- All the text (camps of the roadmap, gear, courses, the About page, links): `app/lib/site.ts`.
- Theme colours: CSS variables at the top of `app/app.css`. Day and night share every component.
- The 3D mountain: `app/components/ascent/scene.ts` (terrain, trail, camps, climber, camera) and
  `app/components/ascent/ascent.tsx` (the sticky section, scroll progress, cards and the altitude rail).
  three.js is loaded on demand, in its own chunk.
- The toolbox as a live contour map (2D canvas, marching squares): `app/components/gear-map.tsx`.
- Rudolf's figure in the hero is sculpted as one piece of clay: the modelling kit is `app/lib/sculpt.ts`, the
  figure and its pose `app/lib/seated-figure.ts`, the scene `app/components/hero-figure.ts`. The one that walks the
  mountain is moulded the same way, joint by joint, with a pack and the sunglasses on (`buildWalkingFigure`). `FIGURE_LAB=1 npm run dev` opens `/lab`, a bench
  that renders the figure large from three sides (`/lab?v=head` for the head, `/lab?v=walk` for the walker, `/lab?v=wave` for the wave); it is never built.
  After changing the figure, run `npm run posters`: it photographs the hero scene by day and by night into
  `public/hero-figure-*.webp`, which the hero shows while the live scene loads.
- Analytics is off until `VITE_GA_ID` is set at build time; the cookie question only shows when it is.
- The hero sky (sun and moon, wildlife, the title between the ridges): `app/components/hero-scene.tsx`; the courses
  on a line that draws itself as you scroll: `app/components/waymarks.tsx`; the things to play with on About: `app/components/off-route.tsx`.
- The terminal (press `~`): `app/components/terminal.tsx`, with its shell and file system in `app/lib/shell.ts`.
- The flat ridges in the hero and between sections: `app/lib/ridges.ts`.

Set `VITE_SITE_URL` at build time to the real domain; canonical links are built from it.

## Hosting (under $1/month)

The site lives at https://rudolfklikh.com: a private S3 bucket behind CloudFront, all in `infra/site.yml`
(stack `rudolf-site`, AWS account of the `rklikh` profile, region `eu-central-1`).

### Deploys

Every push to `main` runs `.github/workflows/deploy.yml`: typecheck, build, upload to S3, invalidate CloudFront.
It signs in to AWS with GitHub's OIDC token and a role that can only write this bucket and invalidate this
distribution, so no AWS keys are stored on GitHub. It can also be started by hand from the Actions tab.

Repository variables (Settings > Secrets and variables > Actions > Variables):

| Variable | Value |
| --- | --- |
| `AWS_ROLE_ARN` | `GitHubDeployRoleArn` stack output |
| `AWS_REGION` | `eu-central-1` |
| `S3_BUCKET` | `BucketName` stack output |
| `CLOUDFRONT_DISTRIBUTION_ID` | `DistributionId` stack output |
| `SITE_URL` | `https://rudolfklikh.com` |
| `GA_ID` | optional Google Analytics 4 measurement ID |

### Infrastructure

Create or update the stack (asks you to confirm the account first):

```sh
AWS_PROFILE=rklikh AWS_REGION=eu-central-1 npm run infra -- --parameter-overrides \
  DomainName=rudolfklikh.com \
  CertificateArn=arn:aws:acm:us-east-1:...:certificate/... \
  GitHubRepo=rudolfklikh/rudolfklikh \
  GitHubRepoId=rudolfklikh@40037775/rudolfklikh@756335308 \
  CreateGitHubOidcProvider=false
```

- The certificate must be issued in **us-east-1** (CloudFront only reads certificates from there).
- `CreateGitHubOidcProvider=false`: the account already has the `token.actions.githubusercontent.com` provider.
- DNS is the Route 53 zone of `rudolfklikh.com` in the same account: `A` and `AAAA` ALIAS records at the apex point
  at the `CloudFrontDomain` stack output.

A manual deploy from this machine still works: `AWS_PROFILE=rklikh AWS_REGION=eu-central-1 npm run deploy`.

What it costs: S3 storage for a few MB is fractions of a cent; CloudFront's always-free tier covers
1 TB of traffic, 10M requests and 2M function invocations a month; 1,000 invalidation paths a month are free.
The only fixed cost is the Route 53 hosted zone ($0.50/month).
