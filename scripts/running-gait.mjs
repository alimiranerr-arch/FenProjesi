const TWO_PI = Math.PI * 2;

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

function smoothStep(value) {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

/**
 * Pace 1 is a walking cadence; 2 and 3 transition to jog/run cadence.
 * Values are radians per second for a full left/right stride cycle.
 */
export function runningCadenceForPace(pace) {
  const safePace = Math.min(3, Math.max(1, Number.isFinite(pace) ? pace : 1));
  return 5.25 + (safePace - 1) * 1.65;
}

/**
 * Walking stride for the anatomy rig's local -Z forward direction.
 * Stance lasts 62% of the cycle so each foot has a clear grounded phase.
 */
export function sampleWalkingGait(phase) {
  const safePhase = Number.isFinite(phase) ? phase : 0;
  const wrapped = ((safePhase % TWO_PI) + TWO_PI) % TWO_PI;
  const stanceFraction = 0.62;
  let hip;
  let knee;
  let footLift;
  let toePitch;

  if (wrapped < TWO_PI * stanceFraction) {
    const progress = wrapped / (TWO_PI * stanceFraction);
    const toeOff = smoothStep((progress - 0.84) / 0.16);
    hip = 0.24 - 0.48 * smoothStep(progress);
    knee = -(0.025 + 0.055 * Math.sin(progress * Math.PI) + 0.06 * toeOff);
    footLift = 0.004 * toeOff;
    toePitch = 0.08 * toeOff;
  } else {
    const progress = (wrapped - TWO_PI * stanceFraction) / (TWO_PI * (1 - stanceFraction));
    const swingArc = Math.max(0, Math.sin(progress * Math.PI));
    hip = -0.24 + 0.48 * smoothStep(progress);
    knee = -(0.025 + 0.42 * swingArc);
    footLift = 0.038 * Math.pow(swingArc, 0.8);
    toePitch = -0.05 * swingArc;
  }

  const ankle = -(hip + knee) + toePitch;
  return { hip, knee, ankle, footLift, phase: wrapped };
}

/**
 * Running stride for the anatomy rig's local -Z forward direction.
 * First half is stance/push-off; second half is knee-drive/swing/landing.
 */
export function sampleRunningGait(phase) {
  const safePhase = Number.isFinite(phase) ? phase : 0;
  const wrapped = ((safePhase % TWO_PI) + TWO_PI) % TWO_PI;
  let hip;
  let knee;
  let footLift;
  let toePitch;

  if (wrapped < Math.PI) {
    const progress = wrapped / Math.PI;
    const toeOff = smoothStep((progress - 0.76) / 0.24);
    hip = 0.52 - 1.04 * smoothStep(progress);
    knee = -(0.10 + 0.12 * Math.sin(progress * Math.PI) + 0.16 * toeOff);
    footLift = 0.018 * toeOff;
    toePitch = 0.16 * toeOff;
  } else {
    const progress = (wrapped - Math.PI) / Math.PI;
    const swingArc = Math.max(0, Math.sin(progress * Math.PI));
    hip = -0.52 + 1.04 * smoothStep(progress);
    knee = -(0.10 + 0.88 * swingArc);
    footLift = 0.085 * Math.pow(swingArc, 0.85);
    toePitch = -0.08 * swingArc;
  }

  const ankle = -(hip + knee) + toePitch;
  return { hip, knee, ankle, footLift, phase: wrapped };
}

export function sampleGaitForPace(phase, pace) {
  return Number(pace) <= 1 ? sampleWalkingGait(phase) : sampleRunningGait(phase);
}
