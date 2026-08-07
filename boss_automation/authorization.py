"""Central authorization gates for irreversible platform actions."""

REAL_SEND_NOT_AUTHORIZED_M2B = "REAL_SEND_NOT_AUTHORIZED_M2B"


class RealSendNotAuthorized(RuntimeError):
    """Raised when a caller attempts a real platform action before M2-B."""


def require_real_send_authorized(*, phase: str = "") -> None:
    """Fail closed until the M2-B real-send milestone is explicitly authorized."""
    raise RealSendNotAuthorized(REAL_SEND_NOT_AUTHORIZED_M2B)
