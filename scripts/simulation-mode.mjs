/**
 * Temporarily suspend the food simulation while another mode is active.
 * The clock and stage are preserved verbatim; an already user-paused meal
 * remains paused after the other mode closes.
 */
export function suspendFoodForMode(state) {
  const snapshot = {
    running: Boolean(state?.running),
    paused: Boolean(state?.paused),
    clock: Number(state?.clock) || 0,
    stageIndex: Number.isInteger(state?.stageIndex) ? state.stageIndex : -1,
    particleVisible: Boolean(state?.particleVisible),
    markerVisible: Boolean(state?.markerVisible),
  };

  return {
    snapshot,
    suspended: {
      ...snapshot,
      paused: snapshot.running ? true : snapshot.paused,
      particleVisible: false,
      markerVisible: false,
      controlsDisabled: true,
    },
  };
}

export function resumeFoodAfterMode(snapshot, currentState) {
  if (!snapshot) return { ...currentState, controlsDisabled: false };
  return {
    ...currentState,
    paused: Boolean(currentState?.running) ? snapshot.paused : false,
    clock: Number(currentState?.clock) || snapshot.clock,
    stageIndex: Number.isInteger(currentState?.stageIndex) ? currentState.stageIndex : snapshot.stageIndex,
    particleVisible: snapshot.particleVisible,
    markerVisible: snapshot.markerVisible && snapshot.particleVisible,
    controlsDisabled: false,
  };
}
