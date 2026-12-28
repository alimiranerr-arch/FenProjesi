// Dual-quaternion skin blending for the continuous anatomy surface.
// Rotation and translation are blended together, avoiding the rubbery
// deformation caused by independently averaging joint rotations and offsets.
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
    jointTotal += Math.max(0, Number.isFinite(jointWeights[weightOffset + i])
      ? jointWeights[weightOffset + i] : 0);
  }
  const safeHeadWeight = Math.max(0, Number.isFinite(headWeight) ? headWeight : 0);
  const baseWeight = Math.max(0, 1 - jointTotal - safeHeadWeight);
  const totalWeight = baseWeight + jointTotal + safeHeadWeight;
  if (totalWeight <= 1e-10) {
    out[0] = x; out[1] = y; out[2] = z;
    return out;
  }

  // Use the largest influence as the quaternion hemisphere reference.
  // Real and dual parts must receive the same sign correction.
  let referenceIndex = 0;
  let referenceWeight = baseWeight;
  for (let i = 0; i < jointCount; i++) {
    const weight = Math.max(0, Number.isFinite(jointWeights[weightOffset + i])
      ? jointWeights[weightOffset + i] : 0);
    if (weight > referenceWeight) {
      referenceWeight = weight;
      referenceIndex = i + 1;
    }
  }
  if (safeHeadWeight > referenceWeight) referenceIndex = headPoseIndex;
  const referenceOffset = referenceIndex * 7;
  const referenceX = poses[referenceOffset];
  const referenceY = poses[referenceOffset + 1];
  const referenceZ = poses[referenceOffset + 2];
  const referenceW = poses[referenceOffset + 3];

  let realX = 0, realY = 0, realZ = 0, realW = 0;
  let dualX = 0, dualY = 0, dualZ = 0, dualW = 0;

  for (let poseIndex = 0; poseIndex <= headPoseIndex; poseIndex++) {
    let weight;
    if (poseIndex === 0) weight = baseWeight;
    else if (poseIndex === headPoseIndex) weight = safeHeadWeight;
    else {
      const sourceWeight = jointWeights[weightOffset + poseIndex - 1];
      weight = Math.max(0, Number.isFinite(sourceWeight) ? sourceWeight : 0);
    }
    if (weight <= 1e-10) continue;

    const offset = poseIndex * 7;
    const qx = poses[offset], qy = poses[offset + 1];
    const qz = poses[offset + 2], qw = poses[offset + 3];
    const tx = poses[offset + 4], ty = poses[offset + 5], tz = poses[offset + 6];
    const dot = qx * referenceX + qy * referenceY
      + qz * referenceZ + qw * referenceW;
    const signedWeight = weight * (dot < 0 ? -1 : 1);

    // Dual quaternion: qDual = 0.5 * translationQuaternion * qReal.
    const poseDualX = .5 * (tx * qw + ty * qz - tz * qy);
    const poseDualY = .5 * (-tx * qz + ty * qw + tz * qx);
    const poseDualZ = .5 * (tx * qy - ty * qx + tz * qw);
    const poseDualW = .5 * (-tx * qx - ty * qy - tz * qz);

    realX += qx * signedWeight;
    realY += qy * signedWeight;
    realZ += qz * signedWeight;
    realW += qw * signedWeight;
    dualX += poseDualX * signedWeight;
    dualY += poseDualY * signedWeight;
    dualZ += poseDualZ * signedWeight;
    dualW += poseDualW * signedWeight;
  }

  const realLength = Math.hypot(realX, realY, realZ, realW);
  if (realLength <= 1e-10) {
    out[0] = x; out[1] = y; out[2] = z;
    return out;
  }

  // Normalize the complete dual quaternion and enforce real·dual = 0.
  realX /= realLength; realY /= realLength;
  realZ /= realLength; realW /= realLength;
  dualX /= realLength; dualY /= realLength;
  dualZ /= realLength; dualW /= realLength;
  const orthogonalPart = realX * dualX + realY * dualY
    + realZ * dualZ + realW * dualW;
  dualX -= realX * orthogonalPart;
  dualY -= realY * orthogonalPart;
  dualZ -= realZ * orthogonalPart;
  dualW -= realW * orthogonalPart;

  // Recover the blended translation: 2 * qDual * conjugate(qReal).
  const tx = 2 * (dualX * realW - dualY * realZ
    + dualZ * realY - dualW * realX);
  const ty = 2 * (-dualX * realZ + dualY * realW
    - dualZ * realX - dualW * realY);
  const tz = 2 * (-dualX * realY + dualY * realX
    + dualZ * realW - dualW * realZ);

  // Rotate the rest point rigidly, then apply the coupled translation.
  const vx = 2 * (realY * z - realZ * y);
  const vy = 2 * (realZ * x - realX * z);
  const vz = 2 * (realX * y - realY * x);
  out[0] = x + realW * vx + (realY * vz - realZ * vy) + tx;
  out[1] = y + realW * vy + (realZ * vx - realX * vz) + ty;
  out[2] = z + realW * vz + (realX * vy - realY * vx) + tz;
  return out;
}
