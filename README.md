# FallGuard ESP32 Fall Detection

Real-time fall detection web app for the ESP32 BLE firmware in `sketch_apr2a.ino`.

## Local Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Web Bluetooth works on `localhost` and HTTPS origins in supported browsers such as Chrome.

## Required Environment

Copy `.env.example` to `.env` and configure real provider credentials before production use.

Use one SMS provider:

```bash
FAST2SMS_API_KEY=...
FAST2SMS_ROUTE=q
```

or:

```bash
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_PHONE_NUMBER=+...
```

Configure cloud storage:

```bash
FIREBASE_DB_URL=https://your-project-id-default-rtdb.firebaseio.com
FIREBASE_DATABASE_AUTH_TOKEN=...
JWT_SECRET=...
```

For split frontend/backend hosting, set this in Vercel:

```bash
VITE_API_BASE_URL=https://your-render-service.onrender.com
```

## Deployment

### ⚠️ IMPORTANT: Environment Variables
Local `.env` files are **NOT** used in production environments (Render, Vercel, etc.). You must manually add your environment variables in the deployment dashboard for the app to function.

**Required Backend Variables (Render):**
- `FAST2SMS_API_KEY`: Your real API key from Fast2SMS.
- `FAST2SMS_ROUTE`: Usually `q` or `v3`.
- `CORS_ORIGIN`: Your frontend URL (e.g., `https://your-app.vercel.app`).
- `FIREBASE_DB_URL`: For remote data logging.

**Required Frontend Variables (Vercel):**
- `VITE_API_BASE_URL`: Your Render backend URL.

### Backend on Render:

1. Create a new Render Web Service from this repo.
2. Use `render.yaml`, or set:
   - Build command: `npm install && npm run build`
   - Start command: `npm start`
3. **Add Environment Variables** in the Render "Environment" tab.
4. Set `CORS_ORIGIN` to the Vercel frontend URL.

### Frontend on Vercel:

1. Import the repo as a Vite project.
2. Set `VITE_API_BASE_URL` in the Vercel "Environment Variables" tab.
3. Deploy. The app must be opened over HTTPS for BLE access.

## ESP32 BLE Contract

Service UUID: `4fafc201-1fb5-459e-8fcc-c5c9c331914b`

Characteristic UUID: `beb5483e-36e1-4688-b7f5-ea07361b26a8`

Notification payload:

```json
{
  "ax": 0.0,
  "ay": 0.0,
  "az": 1.0,
  "gx": 0.0,
  "gy": 0.0,
  "gz": 0.0,
  "magnitude": 1.0,
  "gyro": 0.0,
  "fall_detected": false
}
```
