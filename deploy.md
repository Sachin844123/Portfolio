# Deploy Sachin Singh’s portfolio

This repository contains a server-rendered Next.js application. The Control Room, contact form, session cookies, sitemap, and résumé download use server routes. Deploy it with a Next.js runtime so those routes remain available. The source is on the `master` branch of [Sachin844123/Portfolio](https://github.com/Sachin844123/Portfolio).

Your GitHub repository and Firebase project already exist. Complete the [shared Firebase setup](#1-prepare-firebase-once), follow the steps for one host, then run the [live checks](#5-verify-the-live-deployment).

| Platform | Use this path                                                                                                                                                              |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vercel   | Start here for the simplest setup with this repository. The app already uses Vercel’s forwarded network identity for rate limiting.                                        |
| Firebase | Use Firebase App Hosting for a full-stack rollout. It requires Blaze billing. Check the framework support schedule before using the current Next.js version in production. |
| Netlify  | Import the Git repository and let the Next.js adapter build and serve the app.                                                                                             |

## 1. Prepare Firebase once

The same Firebase Authentication and Realtime Database setup works with all three hosts.

1. **Enable sign-in and create your administrator.** In the Firebase console, open `sachin-portfolio-64446` and go to **Authentication → Sign-in method**. Enable **Email/Password**. Then go to **Users → Add user**, enter the email and password you want to use for the Control Room, and copy the user’s **UID** into `ADMIN_UID`. If your account already exists, copy its UID from the Users list. [Firebase email/password setup](https://firebase.google.com/docs/auth/web/password-auth)
2. **Publish the database rules.** Under **Realtime Database**, confirm that you are working with the instance at `https://sachin-portfolio-64446-default-rtdb.asia-southeast1.firebasedatabase.app`. Back up any existing data and review the current rules before replacing them with [database.rules.json](database.rules.json). In PowerShell, open the portfolio folder and run these commands. The final command deploys rules to the default instance of the specified Firebase project. [Firebase rules deployment](https://firebase.google.com/docs/rules/manage-deploy)

   ```powershell
   npm ci
   npx firebase-tools login
   npx firebase-tools deploy --only database --project sachin-portfolio-64446
   ```

3. **Get the server credentials.** In **Project settings → Service accounts → Firebase Admin SDK**, select **Generate new private key**, or use a credential your project administrator provides. Open the downloaded JSON locally. Use its `client_email` for `FIREBASE_CLIENT_EMAIL` and its `private_key` for `FIREBASE_PRIVATE_KEY`. Store the key in the hosting platform’s secret settings. The service account needs access to Firebase Authentication and Realtime Database. [Firebase Admin SDK setup](https://firebase.google.com/docs/admin/setup/)
4. **Collect the remaining values.** Use the Firebase Web API key from your local `.env` or your Firebase web app settings. Run the command under the table below to generate `RATE_LIMIT_SECRET`. Fill in the hosting URL after your chosen platform assigns one.

### Production environment variables

Use Node.js **24.12 or later within the 24.x series** for this setup. The locked Firebase database packages declare 24.12 as their minimum. The ignored local `.env` contains the Firebase project and web settings already supplied for this repository. Enter the values below in your chosen platform’s production environment.

| Variable                | Value                                                                                                                                                                            |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`  | Your primary HTTPS origin, such as `https://your-portfolio.vercel.app`. Use the host visitors will actually open, without a path. Make this available at build time and runtime. |
| `FIREBASE_PROJECT_ID`   | `sachin-portfolio-64446`                                                                                                                                                         |
| `FIREBASE_DATABASE_URL` | `https://sachin-portfolio-64446-default-rtdb.asia-southeast1.firebasedatabase.app`                                                                                               |
| `FIREBASE_WEB_API_KEY`  | The Firebase Web API key. The app can also read `NEXT_PUBLIC_FIREBASE_API_KEY` when `FIREBASE_WEB_API_KEY` is unset.                                                             |
| `FIREBASE_CLIENT_EMAIL` | The service account’s `client_email`.                                                                                                                                            |
| `FIREBASE_PRIVATE_KEY`  | The service account’s `private_key` as a secret. The app accepts actual line breaks or literal `\n` escapes.                                                                     |
| `ADMIN_UID`             | The Firebase Authentication UID of the administrator. For multiple administrators, use a comma-separated list of UIDs.                                                           |
| `RATE_LIMIT_SECRET`     | A random secret of at least 32 characters.                                                                                                                                       |

Generate the rate-limit secret locally and save the output in the platform’s secret settings.

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Keep `.env` and the service-account JSON out of Git. Use the production values above when configuring the host. The emulator host variables and `SEED_ADMIN_*` settings in [`.env.example`](.env.example) are for local development. Give deploy previews a separate Firebase project if they need to write data.

You can supply the complete service-account JSON as the `FIREBASE_SERVICE_ACCOUNT_KEY` production secret. When set, it takes precedence over `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY`, and its `project_id` must match `FIREBASE_PROJECT_ID`.

### Step 5. Seed the live database

Before your first live test, fill in `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` in the ignored `.env`. Confirm that its project ID and database URL match the live project above. Run the command below from the repository root. `Published baseline seeded.` confirms the initial content was created. `Portfolio already initialized.` means the existing content was preserved.

```powershell
node --env-file=.env scripts/seed.mjs --production
```

## 2. Deploy to Vercel

1. **Import the repository.** Sign in to Vercel, choose **Add New → Project**, connect GitHub, and import `Sachin844123/Portfolio`. Select the **Next.js** preset and leave the root and output directories at their defaults. Use `npm run build` if you set the build command explicitly. Confirm `master` is the Production Branch. [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) · [Vercel Git deployments](https://vercel.com/docs/git)
2. **Get your site URL.** Select **Deploy** to create the project and make the first build. Copy the stable `.vercel.app` URL listed under the project’s domains. Set the Node.js version to **24.x** in **Settings → Build and Deployment**. [Vercel setup](https://vercel.com/docs/getting-started-with-vercel) · [Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
3. **Configure Production.** In **Settings → Environment Variables**, add each entry from the table above and select the **Production** environment. Set `NEXT_PUBLIC_SITE_URL` to the URL from step 2, including `https://`. [Environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables)
4. **Redeploy with Firebase enabled.** Open **Deployments**, select the latest production deployment, and choose **Redeploy** from its menu. When the deployment is ready, open the stable project URL and run the [live checks](#5-verify-the-live-deployment). [Managing deployments](https://vercel.com/docs/deployments/managing-deployments)
5. **Add a custom domain if you have one.** Open **Settings → Domains**, add the domain, and follow Vercel’s DNS instructions. Once HTTPS is ready, set `NEXT_PUBLIC_SITE_URL` to the new origin, redeploy, and repeat the live checks there. [Vercel domains](https://vercel.com/docs/domains)

## 3. Deploy to Firebase App Hosting

Firebase App Hosting requires a **Blaze** billing account. The published framework support schedule does not list the repository’s locked Next.js **16.4.6** as an active or LTS release. Validate a rollout on the generated URL before attaching a production domain. If the adapter rejects the version, use Vercel or Netlify with the same Firebase backend. [App Hosting costs](https://firebase.google.com/docs/app-hosting/costs) · [Framework support schedule](https://firebase.google.com/docs/app-hosting/frameworks-tooling)

1. In the Firebase console, open **Hosting & Serverless → App Hosting** and create a backend in `sachin-portfolio-64446`. Connect `Sachin844123/Portfolio`, set the app root to `/`, select `master` as the live branch, and choose a Node.js **24.x** runtime. Keep the repository’s `npm run build` script. [Create an App Hosting backend](https://firebase.google.com/docs/app-hosting/get-started)
2. Add the standard variables during setup or under **Settings → Environment**. Store `FIREBASE_PRIVATE_KEY` and `RATE_LIMIT_SECRET` in **Secret Manager** and attach them under **Secrets**. This repository initializes Firebase Admin from the explicit service-account values in the table. Set `NEXT_PUBLIC_SITE_URL` to the generated App Hosting URL after it is assigned and create a rollout with the final environment. [App Hosting environment and secrets](https://firebase.google.com/docs/app-hosting/configure)
3. Test the generated URL. If you add a custom domain, follow the App Hosting DNS wizard, wait for HTTPS, update the site URL, and roll out again. [App Hosting custom domains](https://firebase.google.com/docs/app-hosting/custom-domain)

Use the App Hosting URL or its custom domain for the complete application. A static upload to classic Firebase Hosting serves assets only. Classic Hosting rewrites to Cloud Run or Cloud Functions also forward only the `__session` cookie, while this application uses `ss_admin` outside Vercel. [Firebase Hosting quickstart](https://firebase.google.com/docs/hosting/quickstart) · [Classic Hosting cookie behavior](https://firebase.google.com/docs/hosting/manage-cache)

## 4. Deploy to Netlify

1. In Netlify, choose **Add new project → Import an existing project**, connect GitHub, and select `Sachin844123/Portfolio`. Use `master` as the production branch and the repository root as the base. Use `npm run build` for the build command and `.next` for the publish directory. Let Netlify detect Next.js and install its OpenNext adapter. [Import a project](https://docs.netlify.com/manage/projects/add-new-project/) · [Next.js on Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)
2. **Get your site URL.** Create the project to get its stable `.netlify.app` URL. Copy that URL for `NEXT_PUBLIC_SITE_URL`.
3. **Configure Production.** Under **Project configuration → Environment variables**, set `NODE_VERSION=24` and add the production variables. Give `NEXT_PUBLIC_SITE_URL` build and runtime access. Give the Firebase server variables, administrator UID, and rate-limit secret access to **Functions** if the dashboard offers scope selection. Netlify typically uses the build’s Node.js major for its functions. [Node.js setup](https://docs.netlify.com/build/configure-builds/manage-dependencies/) · [Environment variables and scopes](https://docs.netlify.com/build/environment-variables/overview/)
4. **Deploy and test.** Trigger a production deploy after saving the variables and run the [live checks](#5-verify-the-live-deployment) at the stable URL. For a custom domain, add it in **Domain management**, configure DNS, and redeploy with the new HTTPS origin. [Netlify domains](https://docs.netlify.com/manage/domains/get-started-with-domains/)

## 5. Verify the live deployment

- Open `/` and `/sitemap.xml`. Check that the sitemap uses the primary HTTPS hostname.
- Open `/api/resume/download`. With the bundled résumé selected, it should download `Sachin-Singh-Resume.pdf`.
- Open `/user/who/admin` in a private window. Confirm it shows sign-in and that `/api/admin/inbox` returns `401` without a session. Sign in with the allowlisted account, open the inbox, and confirm the session survives a refresh.
- Submit a test inquiry from the live contact form. Confirm it appears in the Control Room, then delete the test record. If you use password resets, add the live hostname under Firebase Authentication’s **Authorized domains** and verify the reset link.
- Check Firebase Realtime Database rules after deployment. Anonymous clients can read `portfolio/content/public`. Reads of drafts and private records and anonymous database writes should be denied.

| Symptom                                            | First check                                                                                                                                                                                                                        |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Homepage loads but sign-in or contact fails        | Check function or rollout logs. Confirm the deployed runtime has the Firebase Admin values and `RATE_LIMIT_SECRET`, and that the database URL and credentials belong to the same project.                                          |
| Sign-in is rejected or returns to the login screen | Verify Email/Password is enabled, the web API key matches the project, `ADMIN_UID` holds the correct UID, and the browser is using the primary HTTPS URL.                                                                          |
| Form or sign-in returns `403`                      | Check the request origin against `NEXT_PUBLIC_SITE_URL`. Redeploy after a domain change.                                                                                                                                           |
| API returns `429` for several visitors             | Outside Vercel, the app currently shares a network rate-limit bucket across visitors. Per-email limits also apply. On a busy site, configure provider-side rate limiting or adapt the app to that host’s trusted request identity. |
| The PDF link fails on the host                     | Verify the bundled file is available to the résumé route. The Control Room also supports a reviewed public HTTPS PDF URL.                                                                                                          |
