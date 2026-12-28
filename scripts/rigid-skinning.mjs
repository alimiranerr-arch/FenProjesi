// Rigid quaternion blending for continuous anatomy skin surfaces.
// Each vertex blends rigid joint transforms (not already transformed positions),
// which avoids the rubber-like stretching caused by linear blend skinning.
export function blendRigidPoint(
  x, y, z, poses, jointWeights, weightOffset, jointCount, headWeight,
  out = new Float64Array(3)
) {
  if (!Number.isInteger(jointCount) || jointCount < 0) {
    throw new TypeError("jointCount must be a non-negative integer.");
  }
  const headPoseIndex = jointCount + 1;
  if (!poses || poses.length < (jointCount + 2) * 7) {
    throw new TypeError("Pose array is too small for the requested joints.");
  }
  if (!jointWeights || weightOffset < 0 ||
      (jointCount > 0 && weightOffset + jointCount > jointWeights.length)) {
    throw new TypeError("Joint weight array is too small for the requested joints.");
  }

  let jointTotal = 0;
  for (let i = 0; i < jointCount; i++) {
    jointTotal += Math.max(0, jointWeights[weightOffset + i]);
  }
  const baseWeight = Math.max(0, 1 - jointTotal - Math.max(0, headWeight));
  const safeHeadWeight = Math.max(0, headWeight);
  const total = baseWeight + jointTotal + safeHeadWeight;
  if (total <= 1e-10) {
    out[0] = x; out[1] = y; out[2] = z;
    return out;
  }

  // Choose the largest weight as quaternion hemisphere reference. This keeps
  // q and -q representations of the same rotation from cancelling out.
  let referenceIndex = 0;
  let referenceWeight = baseWeight;
  for (let i = 0; i < jointCount; i++) {
    const weight = Math.max(0, jointWeights[weightOffset + i]);
    if (weight > referenceWeight) {
      referenceWeight = weight;
      referenceIndex = i + 1;
    }
  }
  if (safeHeadWeight > referenceWeight) referenceIndex = headPoseIndex;
  const referenceOffset = referenceIndex * 7;
  const rx = poses[referenceOffset];
  const ry = poses[referenceOffset + 1];
  const rz = poses[referenceOffset + 2];
  const rw = poses[referenceOffset + 3];

  let qx = 0, qy = 0, qz = 0, qw = 0;
  let tx = 0, ty = 0, tz = 0;
  for (let poseIndex = 0; poseIndex <= headPoseIndex; poseIndex++) {
    let weight;
    if (poseIndex === 0) weight = baseWeight;
    else if (poseIndex === headPoseIndex) weight = safeHeadWeight;
    else weight = Math.max(0, jointWeights[weightOffset + poseIndex - 1]);
    if (weight <= 1e-10) continue;

    const offset = poseIndex * 7;
    const dot = poses[offset] * rx + poses[offset + 1] * ry
      + poses[offset + 2] * rz + poses[offset + 3] * rw;
    const sign = dot < 0 ? -1 : 1;
    qx += poses[offset] * weight * sign;
    qy += poses[offset + 1] * weight * sign;
    qz += poses[offset + 2] * weight * sign;
    qw += poses[offset + 3] * weight * sign;
    tx += poses[offset + 4] * weight;
    ty += poses[offset + 5] * weight;
    tz += poses[offset + 6] * weight;
  }

  const length = Math.hypot(qx, qy, qz, qw);
  if (length <= 1e-10) {
    qx = rx; qy = ry; qz = rz; qw = rw;
  } else {
    qx /= length; qy /= length; qz /= length; qw /= length;
  }
  tx /= total; ty /= total; tz /= total;

  // Apply the normalized blended quaternion to the rest point, then translate.
  const vx = 2 * (qy * z - qz * y);
  const vy = 2 * (qz * x - qx * z);
  const vz = 2 * (qx * y - qy * x);
  out[0] = x + qw * vx + (qy * vz - qz * vy) + tx;
  out[1] = y + qw * vy + (qz * vx - qx * vz) + ty;
  out[2] = z + qw * vz + (qx * vy - qy * vx) + tz;
  return out;
}
