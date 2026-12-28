const offsets = {
  head: [0, .22, .045],
  torso: [0, 0, .18],
  "left-upper-arm": [.17, 0, .045],
  "left-forearm": [.29, 0, .065],
  "left-hand": [.41, 0, .085],
  "right-upper-arm": [-.17, 0, .045],
  "right-forearm": [-.29, 0, .065],
  "right-hand": [-.41, 0, .085],
  "left-thigh": [.13, 0, .035],
  "left-lower-leg": [.23, 0, .055],
  "left-foot": [.33, 0, .075],
  "right-thigh": [-.13, 0, .035],
  "right-lower-leg": [-.23, 0, .055],
  "right-foot": [-.33, 0, .075],
};

export function getSkinExplodeOffset(segmentId, amount) {
  const profile = offsets[segmentId];
  if (!profile) return [0, 0, 0];
  const progress = Number.isFinite(amount) ? Math.max(0, Math.min(1, amount)) : 0;
  return profile.map(value => value === 0 || progress === 0 ? 0 : value * progress);
}
