# Que Platform: Deployment & Operations Guide

This guide details the production deployment, orchestration, environment configuration, database management, and operational runbooks for the Que platform.

---

## 1. System Architecture

```
                                  Internet
                                      │
                                      ▼
                        ┌───────────────────────────┐
                        │  Nginx / Reverse Proxy     │ (Port 80 / 443 TLS)
                        │  (SSL Termination & gzip)  │
                        └─────────────┬─────────────┘
                                      │
            ┌─────────────────────────┼─────────────────────────┐
            │                         │                         │
            ▼                         ▼                         ▼
   ┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
   │ Client (SPA)    │       │ Express API     │       │ Socket.IO       │
   │ Static Assets   │       │ /api/v1/*       │       │ /socket.io/*    │
   │ (Nginx :80)     │       │ (Node :5000)    │       │ (Node :5000)    │
   └─────────────────┘       └────────┬────────┘       └────────┬────────┘
                                      │                         │
                                      ├─────────────────────────┘
                                      ▼
                      ┌───────────────────────────────┐
                      │ MongoDB 7.0 (Replica Set)     │
                      │ Port 27017                    │
                      └───────────────▲───────────────┘
                                      │
                                      ▼
                      ┌───────────────────────────────┐
                      │ FastAPI ML Wait Estimator     │
                      │ Port 8000                     │
                      └───────────────────────────────┘
```

---

## 2. Docker Compose Deployment (Recommended)

The easiest path to run the full stack in an isolated container network is using the bundled `docker-compose.yml`.

### 2.1 Prerequisites
- Docker Engine $\ge$ 24.0
- Docker Compose $\ge$ 2.20

### 2.2 Quickstart
1. Clone the repository:
   ```bash
   git clone https://github.com/your-org/que-platform.git
   cd que-platform
   ```
2. Create your `.env` file from the sample table below:
   ```bash
   cp .env.example .env
   ```
3. Build and launch all services:
   ```bash
   docker compose up -d --build
   ```
4. Verify running containers:
   ```bash
   docker compose ps
   ```
   You should see:
   - `que-mongodb` (healthy on port `27017`)
   - `que-ml-service` (healthy on port `8000`)
   - `que-server` (up on port `5000`)
   - `que-client` (up on port `80`)

5. Seed demo businesses, staff accounts, and queue data:
   ```bash
   docker compose exec server npm run seed
   ```
6. Access the application:
   - Web Client: `http://localhost`
   - API Health Check: `http://localhost:5000/api/v1/health`
   - ML Health Check: `http://localhost:8000/health`

---

## 3. Environment Variables Reference

### 3.1 Backend Server (`server/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `5000` | HTTP port for the Node.js Express server |
| `NODE_ENV` | Yes | `development` | Set to `production` in live environments |
| `MONGODB_URI` | Yes | - | MongoDB connection string (e.g. `mongodb://localhost:27017/que`) |
| `CLIENT_ORIGIN` | Yes | `http://localhost:5173` | Comma-delimited list of allowed CORS origins |
| `JWT_ACCESS_SECRET` | Yes | - | High-entropy string ($\ge$ 32 chars) for signing access tokens |
| `JWT_REFRESH_SECRET`| Yes | - | High-entropy string ($\ge$ 32 chars) for signing refresh tokens |
| `ACCESS_TOKEN_LIFETIME` | No | `15m` | Lifetime of short-lived JWT access tokens |
| `REFRESH_TOKEN_LIFETIME`| No | `7d` | Lifetime of rotating refresh tokens |
| `RATE_LIMIT_WINDOW_MS` | No | `900000` | Sliding rate limit window (15 mins) |
| `RATE_LIMIT_MAX` | No | `100` | Max requests per IP within the rate limit window |
| `ML_SERVICE_URL` | No | `http://localhost:8000` | URL of the Python ML wait time estimator |
| `SMTP_HOST` | No | - | SMTP server hostname for email alerts |
| `SMTP_PORT` | No | `587` | SMTP port |
| `SMTP_USER` | No | - | SMTP username |
| `SMTP_PASS` | No | - | SMTP password |
| `EMAIL_FROM` | No | `noreply@que.local` | Sender email address for notifications |
| `COOKIE_SECURE` | No | `false` | Set to `true` when behind HTTPS |

### 3.2 Frontend Client (`client/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_URL` | No | `http://localhost:5000/api/v1` | Base URL for REST API endpoints |
| `VITE_SOCKET_URL` | No | `http://localhost:5000` | Base URL for Socket.IO server |

### 3.3 ML Service (`ml-service/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `8000` | FastAPI server port |
| `MODEL_PATH` | No | `models/wait_time_model.json` | Path to trained gradient boost / linear weights |

---

## 4. Bare-Metal / Cloud VM Deployment (systemd + PM2)

If deploying to Ubuntu 22.04 / 24.04 LTS:

### 4.1 Node.js API with PM2
1. Install Node.js 20 LTS and PM2:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt-get install -y nodejs
   sudo npm install -g pm2
   ```
2. Start the Express API:
   ```bash
   cd /var/www/que/server
   npm ci --production
   pm2 start src/index.js --name que-server -i max
   pm2 save
   pm2 startup
   ```

### 4.2 Python ML Service with systemd
Create `/etc/systemd/system/que-ml.service`:
```ini
[Unit]
Description=Que ML Wait Time Estimation Service
After=network.target

[Service]
User=www-data
WorkingDirectory=/var/www/que/ml-service
ExecStart=/var/www/que/ml-service/.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2
Restart=always

[Install]
WantedBy=multi-user.target
```
Enable and start:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now que-ml
```

### 4.3 Client Build & Nginx Reverse Proxy
1. Build the React SPA:
   ```bash
   cd /var/www/que/client
   npm ci
   npm run build
   ```
2. Configure Nginx (`/etc/nginx/sites-available/que.conf`):
   ```nginx
   server {
       listen 80;
       server_name app.que.example.com;

       root /var/www/que/client/dist;
       index index.html;

       location / {
           try_files $uri $uri/ /index.html;
       }

       # Backend API proxy
       location /api/ {
           proxy_pass http://127.0.0.1:5000;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }

       # Socket.IO WebSocket proxy
       location /socket.io/ {
           proxy_pass http://127.0.0.1:5000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection "upgrade";
           proxy_set_header Host $host;
           proxy_read_timeout 86400;
       }
   }
   ```
3. Test and reload:
   ```bash
   sudo nginx -t && sudo systemctl reload nginx
   ```
4. Obtain free TLS certificates via Certbot:
   ```bash
   sudo certbot --nginx -d app.que.example.com
   ```

---

## 5. Health Checks & Monitoring

The backend exposes dedicated zero-overhead monitoring endpoints:

- **Liveness probe**: `GET /api/v1/health`
  - Validates process responsiveness and MongoDB connection state (`readyState: 1`).
  - Returns `200 OK` with JSON timestamp and environment.
- **Readiness probe**: `GET /api/v1/ready`
  - Validates that the database connection pool is active and ready to accept queries.
  - Returns `503 Service Unavailable` during startup or network disconnection.

---

## 6. Backup & Disaster Recovery

### 6.1 Database Automated Backups
Schedule daily compressed MongoDB dumps via cron:
```bash
#!/bin/bash
BACKUP_DIR="/backups/mongodb"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
mkdir -p "$BACKUP_DIR"

mongodump --uri="mongodb://localhost:27017/que" --gzip --archive="$BACKUP_DIR/que_$TIMESTAMP.gz"

# Retain 30 days of archives
find "$BACKUP_DIR" -type f -mtime +30 -delete
```

### 6.2 Restoration Runbook
To restore a point-in-time database snapshot:
```bash
mongorestore --uri="mongodb://localhost:27017/que" --drop --gzip --archive=/backups/mongodb/que_20261021_000000.gz
```
