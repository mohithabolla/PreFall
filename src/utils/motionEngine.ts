export type MotionState = 'IDLE' | 'WALKING' | 'RUNNING' | 'RANDOM_MOVEMENT' | 'FREE_FALL' | 'FALL_DETECTED';

export interface MotionSample {
  magnitude: number;
  gyro: number;
  fall_detected?: boolean;
  fall?: number;
  timestamp?: number;
}

export interface ClassificationResult {
  state: MotionState;
  fallDetected: boolean;
  candidateImpactAt: number | null;
}

export function variance(values: number[]) {
  if (values.length === 0) return 0;
  const avg = values.reduce((sum, value) => sum + value, 0) / values.length;
  return values.reduce((sum, value) => sum + Math.pow(value - avg, 2), 0) / values.length;
}

function isRhythmic(values: number[]) {
  if (values.length < 6) return false;
  const deltas = values.slice(1).map((value, index) => Math.abs(value - values[index]));
  const deltaVariance = variance(deltas);
  return deltaVariance > 0.0005 && deltaVariance < 0.08;
}

export function classifyMovement(
  data: MotionSample,
  history: MotionSample[] = [],
  previousCandidateImpactAt: number | null = null,
): ClassificationResult {
  const now = data.timestamp || Date.now();
  const magnitude = Number(data.magnitude || 0);
  const gyro = Number(data.gyro || 0);
  const firmwareFall = data.fall_detected === true || data.fall === 1;

  if (firmwareFall) {
    return { state: 'FALL_DETECTED', fallDetected: true, candidateImpactAt: null };
  }

  const magnitudes = history.map((sample) => sample.magnitude).concat(magnitude).slice(-12);
  const gyros = history.map((sample) => sample.gyro).concat(gyro).slice(-12);
  const magnitudeVariance = variance(magnitudes);
  const gyroVariance = variance(gyros);
  const previousMagnitude = history.at(-1)?.magnitude ?? magnitude;
  const jerk = Math.abs(magnitude - previousMagnitude);

  let candidateImpactAt = previousCandidateImpactAt;
  if (magnitude > 2.5 && jerk > 0.75) {
    candidateImpactAt = now;
  }

  if (candidateImpactAt) {
    const elapsed = now - candidateImpactAt;
    const recentStillnessWindow = history.filter((sample) => now - (sample.timestamp || now) <= 1500).concat(data);
    const stillMagnitudes = recentStillnessWindow.map((sample) => sample.magnitude);
    const stillGyros = recentStillnessWindow.map((sample) => sample.gyro);
    const lowVariance = stillMagnitudes.length >= 8 && variance(stillMagnitudes) < 0.015 && variance(stillGyros) < 35;
    const nearRest = magnitude >= 0.85 && magnitude <= 1.15 && gyro < 18;

    if (elapsed >= 1000 && elapsed <= 2000 && lowVariance && nearRest) {
      return { state: 'FALL_DETECTED', fallDetected: true, candidateImpactAt: null };
    }
    if (elapsed > 2000) candidateImpactAt = null;
  }

  if (magnitude >= 0.95 && magnitude <= 1.05 && gyro < 10) {
    return { state: 'IDLE', fallDetected: false, candidateImpactAt };
  }

  if (magnitude >= 1.05 && magnitude <= 1.4 && gyro >= 10 && gyro <= 80 && isRhythmic(magnitudes)) {
    return { state: 'WALKING', fallDetected: false, candidateImpactAt };
  }

  if (magnitude >= 1.4 && magnitude <= 2.2 && gyro >= 80 && gyro <= 200) {
    return { state: 'RUNNING', fallDetected: false, candidateImpactAt };
  }

  if (magnitude >= 1.2 && magnitude <= 2.5 && (magnitudeVariance > 0.06 || gyroVariance > 1200)) {
    return { state: 'RANDOM_MOVEMENT', fallDetected: false, candidateImpactAt };
  }

  return { state: 'IDLE', fallDetected: false, candidateImpactAt };
}
