"""Risk-control detection. Any match is a stop signal, never a retry signal."""

import re
from typing import Optional


RISK_PATTERNS = (
    ("验证码", re.compile(r"验证码|人机验证|图形验证|滑动验证|captcha", re.IGNORECASE)),
    ("访问频繁", re.compile(r"访问过于频繁|操作过于频繁|操作频繁|请求过于频繁|too many requests", re.IGNORECASE)),
    ("账号异常", re.compile(r"账号异常|账户异常|安全风险|异常登录|unusual activity", re.IGNORECASE)),
    ("登录失效", re.compile(r"登录失效|登录过期|请重新登录|重新登录", re.IGNORECASE)),
)


def detect_risk(text: str) -> Optional[str]:
    for label, pattern in RISK_PATTERNS:
        if pattern.search(text or ""):
            return label
    return None
