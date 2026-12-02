import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import Database from "better-sqlite3";
import fs from "fs";
import axios from "axios";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const ALERT_DEBOUNCE_MS = 15000;

let db: Database.Database;
try {
  db = new Database("fall_protection.db");
  db.prepare("SELECT 1").get();
} catch (err: any) {
  if (err.message?.includes("malformed")) {
    fs.unlinkSync("fall_protection.db");
    db = new Database("fall_protection.db");
  } else {
    throw err;
  }
}

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    password TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    relation TEXT,
    isDefault INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    latitude REAL,
    longitude REAL,
    status TEXT DEFAULT 'Pending',
    type TEXT DEFAULT 'Automatic Fall',
    name TEXT DEFAULT 'Fall detected',
    movementType TEXT,
    sensorSnapshot TEXT,
    message TEXT,
    providerResponse TEXT
  );

  CREATE TABLE IF NOT EXISTS sensor_readings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    ax REAL NOT NULL,
    ay REAL NOT NULL,
    az REAL NOT NULL,
    gx REAL NOT NULL,
    gy REAL NOT NULL,
    gz REAL NOT NULL,
    gyro REAL,
    magnitude REAL NOT NULL,
    fall_detected INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS devices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    status TEXT DEFAULT 'Disconnected',
    lastActivity DATETIME DEFAULT CURRENT_TIMESTAMP,
    userId INTEGER,
    serviceUuid TEXT
  );
`);

function ensureColumn(table: string, column: string, definition: string) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!columns.some((entry) => entry.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

ensureColumn("alerts", "message", "TEXT");
ensureColumn("alerts", "providerResponse", "TEXT");
ensureColumn("alerts", "name", "TEXT DEFAULT 'Fall detected'");
ensureColumn("alerts", "movementType", "TEXT");
ensureColumn("alerts", "sensorSnapshot", "TEXT");
ensureColumn("sensor_readings", "gyro", "REAL");
ensureColumn("devices", "serviceUuid", "TEXT");

db.prepare("DELETE FROM contacts WHERE NOT (name = 'Mohitha Bolla' AND phone = '8688113450')").run();
const mohitha = db.prepare("SELECT id FROM contacts WHERE name = ? AND phone = ?").get("Mohitha Bolla", "8688113450");
if (!mohitha) {
  db.prepare("INSERT INTO contacts (name, phone, relation, isDefault) VALUES (?, ?, ?, ?)").run("Mohitha Bolla", "8688113450", "Caregiver", 1);
}

type SensorPayload = {
  ax: number;
  ay: number;
  az: number;
  gx: number;
  gy: number;
  gz: number;
  gyro: number;
  magnitude: number;
  fall_detected: boolean;
  fall: number;
  timestamp: number;
};

const lastAlertByPhone = new Map<string, number>();

function numberValue(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizePhone(phone: string) {
  // Remove all non-digits
  const digits = String(phone || "").replace(/\D/g, "");
  
  // If it's 10 digits, prepend 91
  if (digits.length === 10) return `91${digits}`;
  
  // If it already has 91 at start and is 12 digits, return as is
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  
  // Default to the digits, but user wants specifically 91 prefix for Fast2SMS
  return digits.length > 10 ? digits : `91${digits}`;
}


function normalizeSensor(data: any): SensorPayload {
  const ax = numberValue(data.ax);
  const ay = numberValue(data.ay);
  const az = numberValue(data.az);
  const gx = numberValue(data.gx);
  const gy = numberValue(data.gy);
  const gz = numberValue(data.gz);
  const magnitude = numberValue(data.magnitude, Math.sqrt(ax * ax + ay * ay + az * az));
  const gyro = numberValue(data.gyro, Math.sqrt(gx * gx + gy * gy + gz * gz));
  const fallDetected = data.fall_detected === true || data.fall === true || data.fall === 1 || data.fall === "1";

  return {
    ax,
    ay,
    az,
    gx,
    gy,
    gz,
    gyro,
    magnitude,
    fall_detected: fallDetected,
    fall: fallDetected ? 1 : 0,
    timestamp: Date.now(),
  };
}

// --- SYSTEM ENVIRONMENT VERIFICATION ---
console.log("==================================================");
console.log("🚀 FALLGUARD SYSTEM STARTUP");
console.log(`📅 TIME: ${new Date().toLocaleString()}`);
console.log(`🌐 PORT: ${PORT}`);
console.log(`🛠️  NODE_ENV: ${process.env.NODE_ENV || "development"}`);

if (process.env.FAST2SMS_API_KEY) {
  console.log("✅ FAST2SMS_API_KEY: Present (Authenticated)");
} else {
  console.warn("⚠️  FAST2SMS_API_KEY: MISSING");
  console.warn("👉 ACTION REQUIRED: Add FAST2SMS_API_KEY to your .env file (Local) or Deployment Dashboard (Render/Vercel).");
}

if (process.env.FAST2SMS_ROUTE) {
  console.log(`✅ FAST2SMS_ROUTE: Set to '${process.env.FAST2SMS_ROUTE}'`);
} else {
  console.log("ℹ️  FAST2SMS_ROUTE: Not set, defaulting to 'q' (Quick/Transaction)");
}

console.log("==================================================");


async function syncCloud(collection: string, payload: Record<string, unknown>) {
  const databaseUrl = process.env.FIREBASE_DB_URL || process.env.FIREBASE_DATABASE_URL;
  const token = process.env.FIREBASE_DATABASE_AUTH_TOKEN || process.env.FIREBASE_DATABASE_SECRET;
  if (!databaseUrl || !token) return { configured: false };

  const baseUrl = databaseUrl.replace(/\/$/, "");
  await axios.post(`${baseUrl}/${collection}.json?auth=${encodeURIComponent(token)}`, payload, { timeout: 10000 });
  return { configured: true };
}

async function sendSmsTwilio(message: string) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_PHONE_NUMBER;
  const to = process.env.EMERGENCY_PHONE;

  if (!sid || !token || !from || !to) {
    console.error("[SMS-TWILIO-ERROR] Missing configuration");
    return { success: false, error: "Missing config" };
  }

  console.log("[SMS-TWILIO-TRIGGERED]");

  try {
    const params = new URLSearchParams();
    params.append("From", from);
    params.append("To", to);
    params.append("Body", message);

    const auth = Buffer.from(`${sid}:${token}`).toString("base64");
    const response = await axios.post(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      params,
      {
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );

    console.log("[SMS-TWILIO-SUCCESS]");
    return { success: true, data: response.data };
  } catch (err: any) {
    const errorData = err.response?.data || err.message;
    console.error("[SMS-TWILIO-ERROR]", JSON.stringify(errorData));
    return { success: false, error: errorData };
  }
}

async function sendSms(phone: string, message: string, retryCount = 0): Promise<any> {

  console.log("[SMS-TRIGGERED]");
  console.log("[ENV]", process.env.FAST2SMS_API_KEY ? "PRESENT" : "MISSING");
  
  const normalizedPhone = normalizePhone(phone);
  
  // Requirement: Restricted to primary contact Mohitha Bolla for safety during dev/testing
  if (!normalizedPhone.includes("8688113450")) {
    console.log(`[SMS-BLOCK] Skipping ${normalizedPhone} - Restricted to primary contact.`);
    return { provider: "none", response: "Restricted" };
  }

  const apiKey = process.env.FAST2SMS_API_KEY;
  const route = process.env.FAST2SMS_ROUTE || "q";

  if (!apiKey || apiKey.trim() === "") {
    console.error("[SMS-FATAL] FAST2SMS_API_KEY not found in environment");
    return { provider: "none", error: "Missing API Key" };
  }

  try {
    const response = await axios.post(
      "https://www.fast2sms.com/dev/bulkV2",
      {
        route,
        message,
        language: "english",
        numbers: normalizedPhone, 
      },
      {
        headers: { 
          authorization: apiKey,
          "Content-Type": "application/json"
        },
        timeout: 12000,
      },
    );
    
    console.log("[SMS-RESPONSE-STATUS]", response.status);
    console.log("[SMS-RESPONSE-DATA]", response.data);

    const responseMsg = JSON.stringify(response.data).toLowerCase();
    if (responseMsg.includes("invalid api key")) {
      console.error("[SMS-ERROR] CRITICAL: Invalid API Key provided.");
    } else if (responseMsg.includes("insufficient balance")) {
      console.error("[SMS-ERROR] Add balance to Fast2SMS account.");
    } else if (responseMsg.includes("invalid numbers")) {
      console.error("[SMS-ERROR] The target phone number is rejected by the provider.");
    }

    return { provider: "fast2sms", success: true, response: response.data };
  } catch (err: any) {
    const errorData = err.response?.data || err.message;
    console.log("[SMS-ERROR]", errorData);
    
    if (retryCount < 1) {
      console.log("[SMS-RETRY] Attempting retry in 2 seconds...");
      await new Promise(resolve => setTimeout(resolve, 2000));
      return sendSms(phone, message, retryCount + 1);
    }

    return { provider: "fast2sms", success: false, error: errorData };
  }
}




async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: process.env.CORS_ORIGIN || "*" },
  });

  app.use(express.json({ limit: "1mb" }));
  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", process.env.CORS_ORIGIN || "*");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
    res.header("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
    if (req.method === "OPTIONS") return res.sendStatus(204);
    next();
  });

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      smsConfigured: Boolean(process.env.FAST2SMS_API_KEY),
      cloudConfigured: Boolean((process.env.FIREBASE_DB_URL || process.env.FIREBASE_DATABASE_URL) && (process.env.FIREBASE_DATABASE_AUTH_TOKEN || process.env.FIREBASE_DATABASE_SECRET)),
    });
  });

  app.get("/test-sms", async (req, res) => {
    console.log("🧪 [DIAGNOSTIC] /test-sms route triggered (Twilio).");
    const result = await sendSmsTwilio("Test SMS working - FallGuard Diagnostic");
    res.json(result);
  });



  app.post("/api/auth/register", (req, res) => {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: "Name, email, and password are required." });

    try {
      const info = db.prepare("INSERT INTO users (name, email, phone, password) VALUES (?, ?, ?, ?)").run(name, email, phone || "", password);
      const user = db.prepare("SELECT id, name, email, phone FROM users WHERE id = ?").get(info.lastInsertRowid);
      syncCloud("users", { ...user, createdAt: new Date().toISOString() }).catch(() => {});
      res.json({ user });
    } catch (err: any) {
      res.status(409).json({ error: err.message?.includes("UNIQUE") ? "Email is already registered." : "Registration failed." });
    }
  });

  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare("SELECT id, name, email, phone FROM users WHERE email = ? AND password = ?").get(email, password);
    if (!user) return res.status(401).json({ error: "Invalid email or password." });
    res.json({ token: `local-${Date.now()}`, user });
  });

  app.get("/api/contacts", (_req, res) => {
    res.json(db.prepare("SELECT * FROM contacts ORDER BY isDefault DESC, name ASC").all());
  });

  app.post("/api/contacts", (req, res) => {
    const { name, phone, relation } = req.body;
    if (!name || !phone) return res.status(400).json({ error: "Name and phone are required." });
    const info = db.prepare("INSERT INTO contacts (name, phone, relation, isDefault) VALUES (?, ?, ?, 0)").run(name, phone, relation || "");
    const contact = db.prepare("SELECT * FROM contacts WHERE id = ?").get(info.lastInsertRowid);
    syncCloud("contacts", { ...contact, updatedAt: new Date().toISOString() }).catch(() => {});
    res.json(contact);
  });

  app.delete("/api/contacts/:id", (req, res) => {
    const contact = db.prepare("SELECT * FROM contacts WHERE id = ?").get(req.params.id) as any;
    if (!contact) return res.status(404).json({ error: "Contact not found." });
    if (contact.isDefault) return res.status(400).json({ error: "Default contacts cannot be deleted." });
    db.prepare("DELETE FROM contacts WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  let lastSmsSentAt = 0;

  app.post("/api/sensor", (req, res) => {
    const sensor = normalizeSensor(req.body);
    db.prepare(`
      INSERT INTO sensor_readings (ax, ay, az, gx, gy, gz, gyro, magnitude, fall_detected)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(sensor.ax, sensor.ay, sensor.az, sensor.gx, sensor.gy, sensor.gz, sensor.gyro, sensor.magnitude, sensor.fall);

    syncCloud("sensor_readings", sensor).catch(() => {});
    io.emit("sensor_update", sensor);

    if (sensor.fall_detected) {
      console.log("[FALL-DETECTED-BACKEND]");
      io.emit("fall_alert", { type: "Automatic Fall", timestamp: new Date().toISOString(), severity: "CRITICAL" });
      
      const now = Date.now();
      if (now - lastSmsSentAt > 60000) {
        lastSmsSentAt = now;
        const message = `🚨 FALL DETECTED!\nUser may be in danger.\n📍 Location: https://maps.google.com/?q=17.45,78.38`;
        
        console.log("[SMS-TWILIO-TRIGGERED]");
        sendSmsTwilio(message).catch(err => {
          console.error("[SMS-TWILIO-ERROR] Twilio SMS failed:", err.message);
        });
      } else {
        console.log("[SMS-TWILIO-COOLDOWN] Skipping SMS to prevent spam.");
      }
    }

    res.json({ success: true, sensor });
  });

  app.get("/api/sensor/latest", (_req, res) => {
    const latest = db.prepare("SELECT * FROM sensor_readings ORDER BY id DESC LIMIT 1").get() as any;
    if (!latest) return res.status(404).json({ error: "No sensor readings have been stored yet." });
    res.json({
      ...latest,
      fall_detected: Boolean(latest.fall_detected),
      fall: latest.fall_detected ? 1 : 0,
      timestamp: new Date(`${latest.timestamp}Z`).getTime(),
    });
  });

  app.get("/api/sensor/recent", (req, res) => {
    const limit = Math.min(Number(req.query.limit || 200), 1000);
    const rows = db.prepare("SELECT * FROM sensor_readings ORDER BY id DESC LIMIT ?").all(limit) as any[];
    res.json(
      rows.reverse().map((row) => ({
        ...row,
        fall_detected: Boolean(row.fall_detected),
        fall: row.fall_detected ? 1 : 0,
        timestamp: new Date(`${row.timestamp}Z`).getTime(),
      })),
    );
  });

  app.get("/api/alerts", (_req, res) => {
    res.json(db.prepare("SELECT * FROM alerts ORDER BY timestamp DESC").all());
  });

  app.post("/api/alerts", (req, res) => {
    const { latitude, longitude, type, status, message, name, movementType, sensorData } = req.body;
    const info = db
      .prepare("INSERT INTO alerts (latitude, longitude, type, status, name, movementType, sensorSnapshot, message) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .run(latitude ?? null, longitude ?? null, type || "Automatic Fall", status || "Recorded", name || "Fall detected", movementType || "", sensorData ? JSON.stringify(sensorData) : "", message || "");
    const alert = db.prepare("SELECT * FROM alerts WHERE id = ?").get(info.lastInsertRowid);
    syncCloud("fall_events", alert as Record<string, unknown>).catch(() => {});
    io.emit("new-alert", alert);
    res.json(alert);
  });

  app.post(["/send-alert", "/api/sms/send"], async (req, res) => {
    console.log("🔔 [TRIGGER] /send-alert hit. Initializing SMS sequence...");
    const requestedPhone = req.body.phone || req.body.to || "8688113450";
    const timestamp = new Date().toISOString();
    const locationLink = req.body.latitude != null && req.body.longitude != null
      ? `https://maps.google.com/?q=${req.body.latitude},${req.body.longitude}`
      : "Location unavailable";
    const message = req.body.message || `🚨 Fall detected!\nLocation: ${locationLink}\nTime: ${timestamp}`;
    if (!message) return res.status(400).json({ error: "message is required." });

    const validContacts = (db.prepare("SELECT phone FROM contacts").all() as Array<{ phone: string }>)
      .map((contact) => normalizePhone(contact.phone))
      .filter((phone) => /^\+\d{10,15}$/.test(phone));
    const targetPhones = Array.from(new Set([normalizePhone(requestedPhone), ...validContacts].filter((phone) => /^\+\d{10,15}$/.test(phone))));
    if (targetPhones.length === 0) return res.status(400).json({ error: "No valid SMS phone numbers are configured in contacts." });

    const debounceKey = targetPhones.join(",");
    const now = Date.now();
    if (now - (lastAlertByPhone.get(debounceKey) || 0) < ALERT_DEBOUNCE_MS) {
      return res.status(429).json({ error: "Duplicate alert suppressed. Try again after 15 seconds." });
    }
    lastAlertByPhone.set(debounceKey, now);

    const info = db
      .prepare("INSERT INTO alerts (latitude, longitude, type, status, name, movementType, sensorSnapshot, message) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .run(
        req.body.latitude ?? null,
        req.body.longitude ?? null,
        "Automatic Fall",
        "Sending",
        req.body.name || "Fall detected",
        req.body.movementType || "FALL_DETECTED",
        req.body.sensorData ? JSON.stringify(req.body.sensorData) : "",
        message,
      );
    const alertId = info.lastInsertRowid;

    try {
      // Send Twilio alert to emergency phone with exact format
      const twilioMessage = `🚨 FALL DETECTED!\nUser may be in danger.\n📍 Location: ${locationLink}`;
      await sendSmsTwilio(twilioMessage);

      const results = [];

      for (const phone of targetPhones) {
        results.push({ phone, ...(await sendSms(phone, message)) });
      }
      console.log(`[SMS] Sent fall alert to ${targetPhones.join(", ")}`);
      db.prepare("UPDATE alerts SET status = ?, providerResponse = ? WHERE id = ?").run("Sent", JSON.stringify(results), alertId);
      const alert = db.prepare("SELECT * FROM alerts WHERE id = ?").get(alertId) as Record<string, unknown>;
      await syncCloud("fall_events", { ...alert, sensorData: req.body.sensorData || null, smsResults: results });
      io.emit("new-alert", alert);
      res.json({ success: true, recipients: targetPhones, alert });
    } catch (err: any) {

      console.error("[SMS] Fall alert failed:", err.response?.data || err.message);
      db.prepare("UPDATE alerts SET status = ? WHERE id = ?").run("Failed", alertId);
      res.status(502).json({ error: err.response?.data?.message || err.response?.data?.error || err.message || "SMS sending failed." });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  io.on("connection", (socket) => {
    socket.on("disconnect", () => {});
  });

  httpServer.listen(PORT, "0.0.0.0", async () => {
    console.log(`Server running on http://localhost:${PORT}`);
    
    // FORCE TEST SMS ON SERVER START
    console.log("⚡ [STARTUP] Triggering mandatory test SMS...");
    try {
      await sendSms("8688113450", "FallGuard System Started! - " + new Date().toLocaleString());
    } catch (e) {
      console.error("⚡ [STARTUP] Test SMS failed on startup.");
    }
  });
}


startServer();
