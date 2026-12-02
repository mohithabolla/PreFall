#include <Wire.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <math.h>

// ================= MPU6050 =================
#define MPU_ADDR 0x68

int16_t AcX, AcY, AcZ;
int16_t GyX, GyY, GyZ;

float ax, ay, az;
float gx, gy, gz;

// ================= CO2 SYSTEM =================
#define CO2_PIN 5

bool co2Active = false;
unsigned long co2StartTime = 0;
const unsigned long CO2_PULSE_MS = 800;

// ================= BLE =================
#define SERVICE_UUID        "4fafc201-1fb5-459e-8fcc-c5c9c331914b"
#define CHARACTERISTIC_UUID "beb5483e-36e1-4688-b7f5-ea07361b26a8"

BLECharacteristic *pCharacteristic;
bool deviceConnected = false;

// ================= FALL DETECTION STATE =================
bool freeFallDetected = false;
unsigned long freeFallTime = 0;
unsigned long lastFallTime = 0;

// ================= CALLBACK =================
class ServerCallbacks : public BLEServerCallbacks {
  void onConnect(BLEServer* pServer) {
    deviceConnected = true;
    Serial.println("📱 BLE Connected");
  }

  void onDisconnect(BLEServer* pServer) {
    deviceConnected = false;
    Serial.println("📴 BLE Disconnected");
    BLEDevice::startAdvertising();
  }
};

// ================= MPU INIT =================
void initMPU() {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x6B);
  Wire.write(0);
  Wire.endTransmission(true);
}

// ================= SENSOR READ =================
void readMPU(float &accMag, float &gyroMag) {

  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3B);
  Wire.endTransmission(false);
  Wire.requestFrom(MPU_ADDR, 14, true);

  AcX = Wire.read() << 8 | Wire.read();
  AcY = Wire.read() << 8 | Wire.read();
  AcZ = Wire.read() << 8 | Wire.read();

  Wire.read(); Wire.read(); // skip temp

  GyX = Wire.read() << 8 | Wire.read();
  GyY = Wire.read() << 8 | Wire.read();
  GyZ = Wire.read() << 8 | Wire.read();

  // acceleration
  ax = AcX / 16384.0;
  ay = AcY / 16384.0;
  az = AcZ / 16384.0;

  // gyro
  gx = GyX / 131.0;
  gy = GyY / 131.0;
  gz = GyZ / 131.0;

  accMag = sqrt(ax * ax + ay * ay + az * az);
  gyroMag = sqrt(gx * gx + gy * gy + gz * gz);
}

// ================= JSON BUILD =================
String buildJSON(float accMag, float gyroMag, bool fall) {

  char buffer[256];
  snprintf(buffer, sizeof(buffer),
           "{\"ax\":%.3f,\"ay\":%.3f,\"az\":%.3f,\"gx\":%.3f,\"gy\":%.3f,\"gz\":%.3f,\"magnitude\":%.3f,\"gyro\":%.3f,\"fall_detected\":%s}\n",
           ax, ay, az, gx, gy, gz, accMag, gyroMag, fall ? "true" : "false");

  return String(buffer);
}

// ================= CO2 =================
void triggerCO2() {
  if (co2Active) return;

  Serial.println("🚨 FALL DETECTED → CO₂ ACTIVATED");

  digitalWrite(CO2_PIN, HIGH);
  co2StartTime = millis();
  co2Active = true;
}

// ================= SETUP =================
void setup() {
  Serial.begin(115200);
  Wire.begin();

  pinMode(CO2_PIN, OUTPUT);
  digitalWrite(CO2_PIN, LOW);

  initMPU();

  // BLE INIT
  BLEDevice::init("FallGuard-ESP32");

  BLEServer *server = BLEDevice::createServer();
  server->setCallbacks(new ServerCallbacks());

  BLEService *service = server->createService(SERVICE_UUID);

  pCharacteristic = service->createCharacteristic(
    CHARACTERISTIC_UUID,
    BLECharacteristic::PROPERTY_READ |
    BLECharacteristic::PROPERTY_NOTIFY
  );

  pCharacteristic->addDescriptor(new BLE2902());

  service->start();

  BLEAdvertising *adv = BLEDevice::getAdvertising();
  adv->addServiceUUID(SERVICE_UUID);
  adv->setScanResponse(true);

  BLEDevice::startAdvertising();

  Serial.println("🚀 FallGuard BLE Ready");
}

// ================= LOOP =================
void loop() {

  float accMag, gyroMag;
  readMPU(accMag, gyroMag);

  bool fall = false;

  // ===== STEP 1: Detect Free Fall =====
  if (accMag < 0.75) {
    freeFallDetected = true;
    freeFallTime = millis();
  }

  // ===== STEP 2: Detect Impact AFTER Free Fall =====
  if (freeFallDetected && (millis() - freeFallTime < 500)) {
    if (accMag > 1.8 && gyroMag > 3.5) {
      
      // Cooldown to avoid repeated triggers
      if (millis() - lastFallTime > 3000) {
        fall = true;
        lastFallTime = millis();
        triggerCO2();
      }

      freeFallDetected = false;
    }
  }

  // Reset if no impact
  if (millis() - freeFallTime > 500) {
    freeFallDetected = false;
  }

  String data = buildJSON(accMag, gyroMag, fall);

  Serial.println(data);

  if (deviceConnected) {
    pCharacteristic->setValue(data.c_str());
    pCharacteristic->notify();
  }

  // CO2 auto OFF
  if (co2Active && millis() - co2StartTime > CO2_PULSE_MS) {
    digitalWrite(CO2_PIN, LOW);
    co2Active = false;
    Serial.println("✅ CO₂ OFF");
  }

  delay(50);
}
