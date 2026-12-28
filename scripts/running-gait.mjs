const TWO_PI = Math.PI * 2;

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

function smoothStep(value) {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

/**
 * Cadence in radians per second. At the default pace this produces about
 * 150-160 alternating foot contacts per minute across both legs.
 */
export function runningCadenceForPace(pace) {
  const safePace = Math.min(3, Math.max(0, Number.isFinite(pace) ? pace : 1));
  return 6.0 + safePace * 1.05;
}

/**
 * One complete stride for a single leg.
 * First half: stance / push-off. Second half: knee-drive / swing / landing.
 * The opposite leg samples the same curve with a PI phase offset.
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

    // Forward is +Z in the anatomy scene: reverse the old hip/knee signs,
    // which made the leg sweep backward during the propulsive phase.
    hip = -(0.52 - 1.04 * smoothStep(progress));
    knee = 0.10 + 0.16 * Math.sin(progress * Math.PI) + 0.22 * toeOff;
    footLift = 0.018 * toeOff;
    toePitch = -0.20 * toeOff;
  } else {
    const progress = (wrapped - Math.PI) / Math.PI;
    const swingArc = Math.max(0, Math.sin(progress * Math.PI));

    hip = -(-0.52 + 1.04 * smoothStep(progress));
    knee = 0.12 + 1.05 * swingArc;
    footLift = 0.085 * Math.pow(swingArc, 0.85);
    toePitch = 0.10 * swingArc;
  }

  // Keep the foot close to level while the hip and knee rotate through the stride.
  const ankle = -(hip + knee) + toePitch;

  return { hip, knee, ankle, footLift, phase: wrapped };
}
