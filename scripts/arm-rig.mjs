const ARM_NAME = /(arm|hand|finger|thumb|wrist|carpal|metacarp|phalanx|humerus|radius|ulna|brachial|antebrachial|deltoid|biceps|triceps|brachialis|brachioradialis|coracobrachialis|anconeus|pronator|supinator|flexor|extensor|palmar|interosse|lumbrical|thenar|hypothenar|scapular|axillary|radial|ulnar|cephalic|basilic|artery|vein|vascular|nerve|tendon|ligament|elbow|forearm|shoulder)/i;
const TRUNK_MUSCLE = /(pectoralis|intercostal|abdominal|rectus abdominis|external oblique|internal oblique|latissimus|trapezius|serratus anterior)/i;
const SUPPORTED_SYSTEMS = new Set(["muscular", "arterial", "venous", "skeletal", "connective", "nervous", "lymphatic"]);

const ARM_PATHS = {
  left: [
    { joint: "shoulder", a: [0.17, 1.39], b: [0.205, 1.10], radius: 0.105 },
    { joint: "elbow", a: [0.205, 1.10], b: [0.25, 0.875], radius: 0.09 },
    { joint: "wrist", a: [0.25, 0.875], b: [0.32, 0.76], radius: 0.10 },
  ],
  right: [
    { joint: "shoulder", a: [-0.17, 1.39], b: [-0.205, 1.10], radius: 0.105 },
    { joint: "elbow", a: [-0.205, 1.10], b: [-0.25, 0.875], radius: 0.09 },
    { joint: "wrist", a: [-0.25, 0.875], b: [-0.32, 0.76], radius: 0.10 },
  ],
};

function pointSegmentDistance(point, start, end) {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared
    ? Math.max(0, Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / lengthSquared))
    : 0;
  return Math.hypot(point[0] - (start[0] + t * dx), point[1] - (start[1] + t * dy));
}

/**
 * Returns the joint pivot that should carry an anatomical part during arm motion.
 * Atlas bounds are world-space [min, max] pairs: [[minX,minY,minZ],[maxX,maxY,maxZ]].
 */
export function resolveArmRigTarget(part, side) {
  if (!part || !["left", "right"].includes(side) || !SUPPORTED_SYSTEMS.has(part.system)) return null;
  const name = String(part.name || "");
  if (TRUNK_MUSCLE.test(name) && part.system === "muscular") return null;

  const sideLabel = name.match(/\b(left|right)\b/i)?.[1]?.toLowerCase();
  if (sideLabel && sideLabel !== side) return null;

  const bounds = part.bounds;
  if (!Array.isArray(bounds) || bounds.length !== 2 || bounds.some((row) => !Array.isArray(row) || row.length < 2)) return null;
  const minX = Number(bounds[0][0]), minY = Number(bounds[0][1]);
  const maxX = Number(bounds[1][0]), maxY = Number(bounds[1][1]);
  if (![minX, minY, maxX, maxY].every(Number.isFinite) || maxX < minX || maxY < minY) return null;

  const center = [(minX + maxX) / 2, (minY + maxY) / 2];
  if ((side === "left" && center[0] <= 0.08) || (side === "right" && center[0] >= -0.08)) return null;

  const armNamed = ARM_NAME.test(name);
  if (!armNamed && part.system !== "muscular" && part.system !== "arterial" && part.system !== "venous") return null;
  if (part.system === "muscular" && !armNamed && Math.abs(center[0]) < 0.145) return null;

  // Larger anatomical parts get a modest tolerance so their bounds can cross a joint.
  const extent = Math.min(0.055, Math.hypot(maxX - minX, maxY - minY) * 0.25);
  const candidates = ARM_PATHS[side].map((segment) => ({
    joint: segment.joint,
    distance: pointSegmentDistance(center, segment.a, segment.b),
    limit: segment.radius + extent,
  })).filter((candidate) => candidate.distance <= candidate.limit);

  if (!candidates.length) return null;
  candidates.sort((a, b) => a.distance - b.distance);
  return candidates[0].joint;
}
