/**
 * Calculate a portrait/landscape orthographic frustum for the fixed overhead
 * digestion camera. The vertical world span stays constant; width follows the
 * actual viewport aspect ratio.
 */
export function getTopDownCameraFrustum(width, height, halfHeight = 0.93) {
  if (![width, height, halfHeight].every(Number.isFinite) || width <= 0 || height <= 0 || halfHeight <= 0) {
    throw new RangeError("Camera dimensions and half-height must be positive finite numbers.");
  }
  const halfWidth = halfHeight * (width / height);
  return {
    left: -halfWidth,
    right: halfWidth,
    top: halfHeight,
    bottom: -halfHeight,
  };
}
