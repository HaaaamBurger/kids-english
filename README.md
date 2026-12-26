This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:5555](http://localhost:5555) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Backend

All data lives in the Spring backend [yapi-go-be](../yapi-go-be); the app doesn't work without it. The browser reaches it through this app's `/be/*` rewrite, so the backend's HttpOnly session cookies are first-party. Node 20+ is required (Next 16).

| Variable | Where | Value |
|---|---|---|
| `BACKEND_URL` | server (the `/be` rewrite) | default `http://localhost:8080` |

The backend then needs `AUTH_COOKIE_PATH_PREFIX=/be`, this app's origin in `CORS_ALLOWED_ORIGINS`, and `AUTH_COOKIE_SECURE=false` for plain-http local dev.

Teachers sign up with email and password and confirm the email by a link (`/account/verify-email`); a forgotten password is reset by a link (`/account/reset-password`). Both pages sit outside `/teacher`, which asks to sign in first. «Продовжити з Google» is a plain link to `/be/auth/google/start`: the backend takes the browser to Google and back to `/teacher`; the button shows only when the backend says Google is configured (`/be/auth/providers`).

AI helpers (lesson draft, book scan, translation, Мішелька…), word photos, the dictionary and YouTube thumbnails all go through the backend (`/be/assistant/*`, `/be/lookup/*`); the frontend holds no API keys and calls no third-party API. The only outside content left is the YouTube player itself (embedded videos).

The live-lesson room goes over a WebSocket to `/be/live/<groupId>`, which the same rewrite proxies.

Uploaded pictures, homework photos, video and audio go to the backend's file storage (`/be/files`); nothing is kept in the browser.

Not on the backend yet: the shared video base (other teachers' published videos).

## Docker

Both composes join the external `yapigo` network, where the backend answers as `yapi-go-be:8080`. Create the network once per host (`docker network create yapigo`), start the backend, then:

```bash
docker compose up --build
```

`BACKEND_URL` is a build argument (default `http://yapi-go-be:8080`): Next writes the `/be/*` rewrite into the build, so changing it means rebuilding the image. For a local http run the backend needs `FRONTEND_URL=http://localhost:5555`, `CORS_ALLOWED_ORIGINS=http://localhost:5555`, `AUTH_COOKIE_PATH_PREFIX=/be` and `AUTH_COOKIE_SECURE=false`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
