const ARM_NAME = /(arm|hand|finger|thumb|wrist|carpal|metacarp|phalanx|humerus|radius|ulna|brachial|antebrachial|deltoid|biceps|triceps|brachialis|brachioradialis|coracobrachialis|anconeus|pronator|supinator|flexor|extensor|palmar|interosse|lumbrical|thenar|hypothenar|scapul|clavicl|axillary|radial|ulnar|cephalic|basilic|subclavian|artery|vein|vascular|nerve|tendon|ligament|elbow|forearm|shoulder|infraspinatus|supraspinatus|subscapularis|teres (major|minor)|capitate|hamate|lunate|pisiform|scaphoid|trapez|triquetr|acromial|coracoid)/i;
const TRUNK_MUSCLE = /(pectoralis|intercostal|abdominal|rectus abdominis|external oblique|internal oblique|latissimus|trapezius|serratus anterior)/i;
const NON_ARM_PART = /(renal|thoracic|intercostal|hepatic|mesenteric|pulmonary|carotid|cerebral|occipital|temporal|ciliary|ophthalmic|calcaneal|tibial|femoral|popliteal|peroneal|plantar|sural|saphenous|penile|rectal|iliolumbar|coronary|ventricular)/i;
const SUPPORTED_SYSTEMS = new Set(["muscular", "arterial", "venous", "skeletal", "connective", "nervous", "lymphatic"]);

const ARM_PATHS = {
  left: [
    { joint: "shoulder", a: [0.17, 1.39, -0.02], b: [0.205, 1.10, -0.015], radius: 0.135 },
    { joint: "elbow", a: [0.205, 1.10, -0.015], b: [0.25, 0.875, 0.035], radius: 0.12 },
    { joint: "wrist", a: [0.25, 0.875, 0.035], b: [0.32, 0.76, 0.075], radius: 0.16 },
  ],
  right: [
    { joint: "shoulder", a: [-0.17, 1.39, -0.02], b: [-0.205, 1.10, -0.015], radius: 0.135 },
    { joint: "elbow", a: [-0.205, 1.10, -0.015], b: [-0.25, 0.875, 0.035], radius: 0.12 },
    { joint: "wrist", a: [-0.25, 0.875, 0.035], b: [-0.32, 0.76, 0.075], radius: 0.16 },
  ],
};

function distanceToSegment(point, start, end) {
  const delta = end.map((value, index) => value - start[index]);
  const lengthSquared = delta.reduce((sum, value) => sum + value * value, 0);
  const t = lengthSquared > 1e-12
    ? Math.max(0, Math.min(1, point.reduce((sum, value, index) => sum + (value - start[index]) * delta[index], 0) / lengthSquared))
    : 0;
  return Math.hypot(...point.map((value, index) => value - (start[index] + delta[index] * t)));
}

/**
 * Resolve an arm mesh to its shoulder, elbow, or wrist pivot.
 * Atlas bounds are world-space [[minX,minY,minZ],[maxX,maxY,maxZ]].
 * Spatial side wins over a contradictory atlas side label so the mesh stays
 * attached to the limb on which the geometry is actually placed.
 */
export function resolveArmRigTarget(part, side) {
  if (!part || !["left", "right"].includes(side) || !SUPPORTED_SYSTEMS.has(part.system)) return null;
  const name = String(part.name || "");
  if ((TRUNK_MUSCLE.test(name) && part.system === "muscular") || NON_ARM_PART.test(name)) return null;

  const bounds = part.bounds;
  if (!Array.isArray(bounds) || bounds.length !== 2 ||
      bounds.some((row) => !Array.isArray(row) || row.length < 3)) return null;
  const min = bounds[0].slice(0, 3).map(Number);
  const max = bounds[1].slice(0, 3).map(Number);
  if (![...min, ...max].every(Number.isFinite) || max.some((value, index) => value < min[index])) return null;

  const center = min.map((value, index) => (value + max[index]) / 2);
  if ((side === "left" && center[0] <= 0.08) || (side === "right" && center[0] >= -0.08)) return null;

  const armNamed = ARM_NAME.test(name);
  if (!armNamed && !["muscular", "arterial", "venous"].includes(part.system)) return null;
  if (part.system === "muscular" && !armNamed && Math.abs(center[0]) < 0.14) return null;

  const extent = Math.min(0.06, Math.hypot(...max.map((value, index) => value - min[index])) * 0.25);
  const candidates = ARM_PATHS[side].map((segment) => ({
    joint: segment.joint,
    distance: distanceToSegment(center, segment.a, segment.b),
    limit: segment.radius + extent,
  })).filter((candidate) => candidate.distance <= candidate.limit);

  if (!candidates.length) return null;
  const distalOrder = { shoulder: 0, elbow: 1, wrist: 2 };
  candidates.sort((a, b) => {
    const difference = a.distance - b.distance;
    return Math.abs(difference) < 0.002
      ? distalOrder[b.joint] - distalOrder[a.joint]
      : difference;
  });
  return candidates[0].joint;
}
