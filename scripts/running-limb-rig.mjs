const SUPPORTED_SYSTEMS = new Set(["muscular", "arterial", "venous", "skeletal", "connective", "nervous", "lymphatic"]);
const LEG_PART_NAME = /(glute|iliac|psoas|femur|femoral|thigh|quadriceps|hamstring|biceps femoris|sartorius|adductor|gracilis|obturator|piriformis|gemellus|pectineus|iliotibial|fascia lata|tensor fasciae latae|patella|knee|tibia|tibial|fibula|fibular|peroneal|gastrocnemius|soleus|calf|popliteal|sural|saphenous|crural|foot|tarsal|metatars|phalange|toe|plantar|calcane|hallucis|ankle|dorsalis pedis|genicular|lumbrical|interosseous)/i;
const ARM_PART_NAME = /(biceps brachii|triceps|deltoid|humerus|humeral|radius|radial|ulna|ulnar|brachial|brachioradial|forearm|arm|hand|finger|pollicis|carpal|metacarp|palmar|scapul|clavicl|acromial|subscapular|infraspinatus|supraspinatus|teres major|teres minor|axillary|cephalic|basilic)/i;
const TRUNK_PART_NAME = /(pectoralis|intercostal|abdominal|rectus abdominis|external oblique|internal oblique|latissimus|trapezius|serratus anterior|renal|hepatic|aortic|aorta|mesenteric|thoracic|pulmonary|carotid|cerebral|coronary|ventricular|sacral vein|rectal|penis|penile)/i;
const CORE_PART_NAME = /(hip bone|pelvis|sacrum|coccyx|pubis|ischium|pelvic floor|urinary bladder|prostate|rectum)/i;

function distanceToSegment(point, start, end) {
  const delta = end.map((value, index) => value - start[index]);
  const lengthSquared = delta.reduce((sum, value) => sum + value * value, 0);
  const t = lengthSquared > 1e-12
    ? Math.max(0, Math.min(1, point.reduce((sum, value, index) => sum + (value - start[index]) * delta[index], 0) / lengthSquared))
    : 0;
  return Math.hypot(...point.map((value, index) => value - (start[index] + delta[index] * t)));
}

/**
 * Find the real leg pivot for an atlas part using its 3D bounds.
 * The model geometry decides left/right if an atlas label disagrees with its
 * actual location. This prevents a mislabeled or mirrored vessel staying loose.
 */
export function resolveRunningLegTarget(part) {
  if (!part || !SUPPORTED_SYSTEMS.has(part.system)) return null;
  const name = String(part.name || "");
  if (ARM_PART_NAME.test(name) || TRUNK_PART_NAME.test(name) || CORE_PART_NAME.test(name)) return null;

  const bounds = part.bounds;
  if (!Array.isArray(bounds) || bounds.length !== 2 ||
      bounds.some((row) => !Array.isArray(row) || row.length < 3)) return null;
  const min = bounds[0].slice(0, 3).map(Number);
  const max = bounds[1].slice(0, 3).map(Number);
  if (![...min, ...max].every(Number.isFinite) || max.some((value, index) => value < min[index])) return null;

  const center = min.map((value, index) => (value + max[index]) / 2);
  const [x, y, z] = center;
  if (Math.abs(x) < 0.018 || Math.abs(x) > 0.245 || y < -0.015 || y > 1.08 || Math.abs(z) > 0.20) return null;

  const legNamed = LEG_PART_NAME.test(name);
  const vascularOrTendon = /(artery|vein|nerve|tendon|ligament)/i.test(name) &&
    ["arterial", "venous", "nervous", "connective"].includes(part.system);
  const muscleInLimbEnvelope = part.system === "muscular" && y <= 0.99;

  // Atlas labels are not always consistent. After excluding named arm, trunk,
  // and core structures above, allow a geometry-based limb candidate too.
  // The final joint-distance check prevents unrelated nearby anatomy from
  // being attached merely because its center is inside a broad box.
  const spatialLimbCandidate = Math.abs(x) >= 0.035 &&
    Math.abs(x) <= 0.205 && y >= 0.015 && y <= 1.02 &&
    Math.abs(z) <= 0.16;
  if (!legNamed && !vascularOrTendon && !muscleInLimbEnvelope && !spatialLimbCandidate) return null;

  const side = x > 0 ? "left" : "right";
  const sign = side === "left" ? 1 : -1;
  const route = [
    [sign * 0.085, 0.92, -0.012],
    [sign * 0.085, 0.46, -0.012],
    [sign * 0.085, 0.10, -0.012],
    [sign * 0.085, 0.035, 0.075],
  ];
  const candidates = [
    { joint: "hip", distance: distanceToSegment(center, route[0], route[1]), limit: 0.19 },
    { joint: "knee", distance: distanceToSegment(center, route[1], route[2]), limit: 0.16 },
    { joint: "ankle", distance: distanceToSegment(center, route[2], route[3]), limit: 0.20 },
  ].filter((candidate) => candidate.distance <= candidate.limit);

  if (!candidates.length) return null;
  candidates.sort((a, b) => a.distance - b.distance);
  return { side, joint: candidates[0].joint };
}
