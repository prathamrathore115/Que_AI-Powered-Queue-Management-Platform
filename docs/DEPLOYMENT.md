# Que deployment

## Free demo on Render and MongoDB Atlas

Push the repository including render.yaml to GitHub. Create a free Atlas cluster and a user with readWrite on que. Copy the Node driver URI and include /que before the query string. Keep credentials in Render secrets.

In Render create a Blueprint from the repository root. Confirm one Free web service and supply MONGODB_URI. The Blueprint generates private keys and uses the Render HTTPS origin. Open the service's Connect menu and copy its outbound IP ranges into Atlas Network Access. Retry deployment if the initial database connection timed out. Check /api/v1/ready, /login and a dashboard deep link.

The app serves the compiled frontend, API and Socket.IO together. After 30 qualifying records it evaluates the bundled development prediction model inside Node. No Python host or persistent disk is needed. Use only the free plans, leave payment methods unset and stop if a provider requires a purchase. Expect cold starts and interruptions at usage limits.

Email is disabled by default. For optional delivery via Brevo's HTTPS API set EMAIL_TRANSPORT=brevo, EMAIL_FROM to a verified sender email, and BREVO_API_KEY to your private key. Check delivery before relying on account recovery. Never enable the development mailbox publicly.

## Local development

Use Node 22.13+ and npm. Run these commands at the repository root.

```sh
npm run install:all
npm run dev
```

Setup creates server/.env with unique development keys if missing. The first launch downloads MongoDB 7.0.24 if port 27017 is free. Allow time for the download. Data stays in .local-data/mongo across restarts. If an instance is already listening, Que uses it. To use a managed database instead, set MONGODB_URI in server/.env to its application connection string and restart. Never point development or seeds at production.

- Open http://localhost:5173
- Check http://localhost:5000/api/v1/ready or http://localhost:5173/api/v1/ready for HTTP 200.
- Use http://localhost:5173/dev/mailbox to view development emails.

For local ML, create a Python 3.11 environment with `python -m venv ml-service/.venv`. Install with `ml-service/.venv/Scripts/python.exe -m pip install -r ml-service/requirements.txt` on Windows or `ml-service/.venv/bin/python -m pip install -r ml-service/requirements.txt` on Linux. Run `npm run dev:all` instead of `npm run dev`. Check http://localhost:8000/health. The API falls back to baseline estimates when ML is unavailable.

## Production on one Docker host

1. Create a private root .env from .env.example. This file is separate from server/.env. Use a single HTTPS origin without a trailing slash. Generate separate random values for each secret with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`. Configure a verified SMTP sender and credentials. Keep all values out of Git.
2. For MongoDB Atlas create a dedicated application user with readWrite on que and allow connections from the host's outbound IP. Copy the driver URI, set the database path to /que, and URL-encode the username and password. Example shape `mongodb+srv://USER:PASSWORD@HOST/que?retryWrites=true&w=majority`. Put the actual value in MONGODB_URI.
3. Alternatively enable the bundled database with `docker compose --profile local-db up -d mongodb`. Set separate random hex MONGO_ROOT_PASSWORD and QUE_DB_PASSWORD values first. Use `mongodb://queapp:APP_PASSWORD@mongodb:27017/que?authSource=que` with the actual QUE_DB_PASSWORD in place of APP_PASSWORD. Initialization runs only on an empty volume. Existing deployments must provision the user and migrate data before switching. Back up existing data and resolve duplicate active appointment start times per staff member before creating the unique index.
4. Run `docker compose config --quiet`, `docker compose up -d --build`, then `docker compose ps`. Include `--profile local-db` after `compose` for bundled MongoDB. Only the frontend binds a host port, 127.0.0.1:8080. The API and prediction service communicate on the private Compose network.
5. Terminate TLS on a trusted host reverse proxy. Forward the entire origin to http://127.0.0.1:8080 including WebSocket upgrades. Overwrite X-Forwarded-For with the actual client IP. Do not accept a client-supplied forwarding chain. Cookies require HTTPS. Keep the API at one replica until distributed event delivery and concurrency controls are tested.
6. Check /api/v1/ready through HTTPS. Verify registration, email delivery, login, refresh, booking, owner access, ticket calling and live display from separate browsers. Monitor API errors, SMTP failures and database health. Enable backups and test restoration before taking real customer data.

## Verification

Run `npm test`, `npm run smoke --prefix server`, `npm run build`, and `npm run lint`. The smoke script uses a temporary isolated MongoDB instance, never the configured database. Use the ML virtual environment to run `python -m unittest discover -s ml-service/tests -v`. Check container logs with `docker compose logs --tail=100 server ml-service client`. Never publish logs containing credentials or ticket links.
