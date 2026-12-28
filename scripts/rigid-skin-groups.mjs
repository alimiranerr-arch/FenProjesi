// Split the single BodyParts3D outer-skin mesh into rigid anatomical regions.
// Every triangle belongs to exactly one region; no vertex is blended or pulled
// toward a fixed joint anchor. Each resulting region moves with one scene pivot.
export function partitionSkinTriangles(worldPositions, indices, regions, headThreshold = 1.47) {
  if (!worldPositions || worldPositions.length % 3 !== 0) {
    throw new TypeError("worldPositions must contain packed xyz coordinates.");
  }
  if (!indices || indices.length % 3 !== 0) {
    throw new TypeError("indices must contain complete triangles.");
  }
  const vertexCount = worldPositions.length / 3;
  for (const index of indices) {
    if (!Number.isInteger(index) || index < 0 || index >= vertexCount) {
      throw new RangeError("A skin triangle references a missing vertex.");
    }
  }
  const seen = new Set();
  for (const region of regions) {
    if (!region?.id || seen.has(region.id) || !Array.isArray(region.a) ||
        !Array.isArray(region.b) || region.a.length !== 3 ||
        region.b.length !== 3 || !(region.radius > 0)) {
      throw new TypeError("Every skin region needs a unique id, two xyz endpoints, and a positive radius.");
    }
    seen.add(region.id);
  }

  const groups = Object.create(null);
  for (const region of regions) groups[region.id] = [];
  groups.head = [];
  groups.torso = [];

  const distanceToSegmentSquared = (x, y, z, region) => {
    const ax = region.a[0], ay = region.a[1], az = region.a[2];
    const dx = region.b[0] - ax, dy = region.b[1] - ay, dz = region.b[2] - az;
    const lengthSquared = dx * dx + dy * dy + dz * dz;
    const t = lengthSquared > 1e-12
      ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / lengthSquared))
      : 0;
    const ox = x - (ax + dx * t), oy = y - (ay + dy * t), oz = z - (az + dz * t);
    return ox * ox + oy * oy + oz * oz;
  };
  const radiusSquared = regions.map(region => region.radius * region.radius);

  for (let i = 0; i < indices.length; i += 3) {
    const ia = indices[i], ib = indices[i + 1], ic = indices[i + 2];
    const a = ia * 3, b = ib * 3, c = ic * 3;
    const x = (worldPositions[a] + worldPositions[b] + worldPositions[c]) / 3;
    const y = (worldPositions[a + 1] + worldPositions[b + 1] + worldPositions[c + 1]) / 3;
    const z = (worldPositions[a + 2] + worldPositions[b + 2] + worldPositions[c + 2]) / 3;

    let target = "torso";
    if (y >= headThreshold) {
      target = "head";
    } else {
      let closest = Infinity;
      for (let j = 0; j < regions.length; j++) {
        const region = regions[j];
        // Keep arm skin on its own side of the torso centerline. A broad
        // capture radius may reach nearby torso triangles, but those must
        // remain attached to the torso instead of following the moving arm.
        if (region.side === "right" && x > -(region.sideBoundary ?? 0.20)) continue;
        if (region.side === "left" && x < (region.sideBoundary ?? 0.20)) continue;
        const centerDistance = distanceToSegmentSquared(x, y, z, region);
        // A triangle can straddle the arm/torso boundary: its centroid may
        // fall on the torso side even while one corner belongs to the arm.
        // Use the closest corner as a small, conservative correction while
        // keeping the whole triangle in exactly one rigid region.
        const cornerDistance = Math.min(
          distanceToSegmentSquared(worldPositions[ia * 3], worldPositions[ia * 3 + 1], worldPositions[ia * 3 + 2], region),
          distanceToSegmentSquared(worldPositions[ib * 3], worldPositions[ib * 3 + 1], worldPositions[ib * 3 + 2], region),
          distanceToSegmentSquared(worldPositions[ic * 3], worldPositions[ic * 3 + 1], worldPositions[ic * 3 + 2], region)
        );
        const distance = Math.min(centerDistance, cornerDistance);
        if (distance < closest && distance <= radiusSquared[j]) {
          closest = distance;
          target = region.id;
        }
      }
    }
    groups[target].push(ia, ib, ic);
  }

  return Object.fromEntries(Object.entries(groups).map(([id, values]) => [id, Uint32Array.from(values)]));
}
