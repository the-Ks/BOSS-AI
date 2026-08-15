(function initScreeningAdapter(root, factory) {
  const exported = factory(root);
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossScreeningAdapter = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, (root) => {
  const BLOCK_REASON = root.BossRuntimeState
    ? root.BossRuntimeState.SCREENING_BLOCK_REASON
    : "SCREENING_ENGINE_NOT_MIGRATED";

  function currentStatus() {
    return {
      state: "NOT_MIGRATED",
      reason: BLOCK_REASON,
      can_start: false,
      ai_connection_status: "AI_CONNECTION_NOT_CONFIGURED",
      migration_required: true,
    };
  }

  function startAutoScreening() {
    return {
      ok: false,
      error_code: BLOCK_REASON,
      message: "M2-A.4 only reads current visible list cards. AI prescreening, greeting, resume exchange, and final scoring remain unauthorized.",
      status: currentStatus(),
    };
  }

  function canProduceGreetingReadyState() {
    return false;
  }

  return {
    currentStatus,
    startAutoScreening,
    canProduceGreetingReadyState,
  };
});
