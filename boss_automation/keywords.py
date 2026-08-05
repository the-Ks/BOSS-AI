"""Work-related keyword matching against the opened profile detail text."""

import re
from dataclasses import dataclass
from typing import Iterable, List


_SPACE_RE = re.compile(r"\s+")


@dataclass(frozen=True)
class KeywordMatch:
    matched: List[str]
    missing: List[str]

    @property
    def passed(self) -> bool:
        return bool(self.matched) and not self.missing


def normalize_text(value: str) -> str:
    return _SPACE_RE.sub(" ", value or "").casefold().strip()


def match_keywords(text: str, keywords: Iterable[str], mode: str = "any") -> KeywordMatch:
    normalized = normalize_text(text)
    cleaned = []
    for keyword in keywords:
        item = str(keyword).strip()
        if item and item.casefold() not in {x.casefold() for x in cleaned}:
            cleaned.append(item)
    matched = [item for item in cleaned if normalize_text(item) in normalized]
    missing = [item for item in cleaned if item not in matched]
    if mode == "any":
        return KeywordMatch(matched=matched, missing=[] if matched else missing)
    if mode == "all":
        return KeywordMatch(matched=matched, missing=missing)
    raise ValueError("mode 必须是 any 或 all")
