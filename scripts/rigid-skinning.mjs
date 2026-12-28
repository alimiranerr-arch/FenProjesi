// Rigid quaternion blending for continuous anatomy skin surfaces.
// It blends joint rotations as rotations (not vertex positions), avoiding the
// rubber-like stretching produced by linear blend skinning.
export function blendRigidPoint(x, y, z, poses, armWeights, armOffset, headWeight, out = new Float64Array(3)) {
  if (!poses || poses.length < 56) throw new TypeError("Expected eight rigid poses.");
  if (!armWeights || armOffset < 0 || armOffset + 5 >= armWeights.length) {
    throw new TypeError("Expected six arm weights for the vertex.");
  }

  let armTotal = 0;
  for (let i = 0; i < 6; i++) armTotal += Math.max(0, armWeights[armOffset + i]);
  const w0 = Math.max(0, 1 - armTotal - Math.max(0, headWeight));
  const w1 = Math.max(0, armWeights[armOffset]);
  const w2 = Math.max(0, armWeights[armOffset + 1]);
  const w3 = Math.max(0, armWeights[armOffset + 2]);
  const w4 = Math.max(0, armWeights[armOffset + 3]);
  const w5 = Math.max(0, armWeights[armOffset + 4]);
  const w6 = Math.max(0, armWeights[armOffset + 5]);
  const w7 = Math.max(0, headWeight);

  const total = w0 + w1 + w2 + w3 + w4 + w5 + w6 + w7;
  if (total <= 1e-10) {
    out[0] = x; out[1] = y; out[2] = z;
    return out;
  }
  let referenceIndex = 0;
  let referenceWeight = w0;
  if (w1 > referenceWeight) { referenceWeight = w1; referenceIndex = 1; }
  if (w2 > referenceWeight) { referenceWeight = w2; referenceIndex = 2; }
  if (w3 > referenceWeight) { referenceWeight = w3; referenceIndex = 3; }
  if (w4 > referenceWeight) { referenceWeight = w4; referenceIndex = 4; }
  if (w5 > referenceWeight) { referenceWeight = w5; referenceIndex = 5; }
  if (w6 > referenceWeight) { referenceWeight = w6; referenceIndex = 6; }
  if (w7 > referenceWeight) { referenceWeight = w7; referenceIndex = 7; }
  const referenceOffset = referenceIndex * 7;
  const rx = poses[referenceOffset];
  const ry = poses[referenceOffset + 1];
  const rz = poses[referenceOffset + 2];
  const rw = poses[referenceOffset + 3];
  let qx = 0, qy = 0, qz = 0, qw = 0;
  let tx = 0, ty = 0, tz = 0;

  for (let i = 0; i < 8; i++) {
    let weight;
    switch (i) {
      case 0: weight = w0; break;
      case 1: weight = w1; break;
      case 2: weight = w2; break;
      case 3: weight = w3; break;
      case 4: weight = w4; break;
      case 5: weight = w5; break;
      case 6: weight = w6; break;
      default: weight = w7;
    }
    if (weight <= 1e-10) continue;
    const offset = i * 7;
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

  // Rotate the rest vertex with the normalized blended quaternion, then apply
  // the blended translation. This keeps each local pose rigid instead of
  // averaging already-rotated vertex coordinates into long, rubbery triangles.
  const vx = 2 * (qy * z - qz * y);
  const vy = 2 * (qz * x - qx * z);
  const vz = 2 * (qx * y - qy * x);
  out[0] = x + qw * vx + (qy * vz - qz * vy) + tx;
  out[1] = y + qw * vy + (qz * vx - qx * vz) + ty;
  out[2] = z + qw * vz + (qx * vy - qy * vx) + tz;
  return out;
}
