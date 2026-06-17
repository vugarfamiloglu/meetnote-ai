"""Offline meeting-note generation: TextRank extractive summary, key-point
ranking, and action-item detection. Pure Python — no model downloads, no LLM.
Works on any transcript so the note pipeline is always demonstrable."""
import math
import re
from typing import Dict, List

STOPWORDS = set(
    """a an the and or but if then else of to in on at for with without from by as is are was were be been being this that these those it its we you they he she i me my our your their them us not no yes do does did done have has had will would shall should can could may might must about into over under again further once here there all any both each few more most other some such only own same so than too very just up down out off above below """.split()
)

ACTION_CUES = re.compile(
    r"\b(will|shall|need(s)? to|have to|has to|going to|let'?s|should|must|action item|follow[- ]?up|to-?do|assign(ed)?|owner|deadline|by (monday|tuesday|wednesday|thursday|friday|next week|eod|end of))\b",
    re.I,
)
DECISION_CUES = re.compile(r"\b(decided|agreed|approved|conclusion|we will|going with|chose|selected|final(ize|ised|ized)?)\b", re.I)


def split_sentences(text: str) -> List[str]:
    text = re.sub(r"\s+", " ", text or "").strip()
    if not text:
        return []
    # protect common abbreviations, then split on sentence punctuation
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z0-9])", text)
    out = []
    for p in parts:
        p = p.strip()
        if len(p) >= 12:
            out.append(p)
    return out


def _content_words(sentence: str) -> List[str]:
    words = re.findall(r"[a-zA-Z][a-zA-Z'\-]+", sentence.lower())
    return [w for w in words if w not in STOPWORDS and len(w) > 2]


def _tf(words: List[str]) -> Dict[str, float]:
    tf: Dict[str, float] = {}
    for w in words:
        tf[w] = tf.get(w, 0.0) + 1.0
    return tf


def _cosine(a: Dict[str, float], b: Dict[str, float]) -> float:
    common = set(a) & set(b)
    if not common:
        return 0.0
    dot = sum(a[w] * b[w] for w in common)
    na = math.sqrt(sum(v * v for v in a.values()))
    nb = math.sqrt(sum(v * v for v in b.values()))
    return dot / (na * nb) if na and nb else 0.0


def _textrank(sentences: List[str]) -> List[float]:
    n = len(sentences)
    if n == 0:
        return []
    if n == 1:
        return [1.0]
    vecs = [_tf(_content_words(s)) for s in sentences]
    sim = [[0.0] * n for _ in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            s = _cosine(vecs[i], vecs[j])
            sim[i][j] = sim[j][i] = s
    # power iteration (PageRank), damping 0.85
    scores = [1.0 / n] * n
    out = [sum(sim[i]) or 1.0 for i in range(n)]
    for _ in range(40):
        nxt = [(1 - 0.85) / n] * n
        for i in range(n):
            for j in range(n):
                if sim[i][j]:
                    nxt[i] += 0.85 * sim[i][j] / out[j] * scores[j]
        scores = nxt
    return scores


def _pick_summary(sentences: List[str], scores: List[float]) -> str:
    n = len(sentences)
    if n == 0:
        return ""
    take = max(2, min(6, round(n / 5)))
    order = sorted(range(n), key=lambda i: scores[i], reverse=True)[:take]
    order.sort()
    return " ".join(sentences[i] for i in order)


def _key_points(sentences: List[str], scores: List[float]) -> List[Dict]:
    n = len(sentences)
    if n == 0:
        return []
    take = max(3, min(8, round(n / 4)))
    order = sorted(range(n), key=lambda i: scores[i], reverse=True)[:take]
    order.sort()
    points = []
    for i in order:
        s = sentences[i]
        kind = "decision" if DECISION_CUES.search(s) else "point"
        points.append({"text": _trim(s), "kind": kind})
    return points


def _action_items(sentences: List[str]) -> List[Dict]:
    items = []
    seen = set()
    for s in sentences:
        if not ACTION_CUES.search(s):
            continue
        key = s.lower()[:60]
        if key in seen:
            continue
        seen.add(key)
        items.append({"text": _trim(s), "owner": _owner(s)})
        if len(items) >= 12:
            break
    return items


def _owner(sentence: str) -> str:
    m = re.search(r"@([A-Za-z][A-Za-z0-9_]+)", sentence)
    if m:
        return m.group(1)
    m = re.match(r"\s*([A-Z][a-z]+)\s+(?:will|to|should|needs? to|is going to)\b", sentence)
    if m:
        return m.group(1)
    m = re.match(r"\s*([A-Z][a-z]+):", sentence)
    if m:
        return m.group(1)
    return ""


def _trim(s: str, limit: int = 240) -> str:
    s = s.strip()
    return s if len(s) <= limit else s[: limit - 1].rstrip() + "…"


def generate(transcript: str) -> Dict:
    sentences = split_sentences(transcript)
    scores = _textrank(sentences)
    words = re.findall(r"[a-zA-Z']+", transcript or "")
    return {
        "summary": _pick_summary(sentences, scores),
        "key_points": _key_points(sentences, scores),
        "action_items": _action_items(sentences),
        "word_count": len(words),
        "sentence_count": len(sentences),
    }
