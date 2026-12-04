"""Limitation de débit (rate limiting) en mémoire, par adresse IP, fenêtre glissante.

Protège les endpoints IA (/api/ai/*) contre un usage abusif comme relais gratuit, en
particulier ceux qui peuvent déclencher un appel LLM facturé (clé OpenAI du serveur).
Volontairement sans dépendance externe (pas de Redis) : un simple dict en mémoire suffit
pour l'échelle de ce projet. Les compteurs sont donc propres à un process (pas partagés
entre plusieurs instances backend), ce qui est acceptable ici.
"""

import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status


class RateLimiter:
    """Limite le nombre de requêtes par IP sur une fenêtre glissante de `window_seconds`."""

    def __init__(self, max_requests: int, window_seconds: float):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    @staticmethod
    def _client_key(request: Request) -> str:
        if request.client and request.client.host:
            return request.client.host
        return "unknown"

    def check(self, request: Request) -> None:
        """Lève une HTTPException 429 si l'IP de `request` a dépassé son quota."""
        now = time.monotonic()
        key = self._client_key(request)
        hits = self._hits[key]

        cutoff = now - self.window_seconds
        while hits and hits[0] < cutoff:
            hits.popleft()

        if len(hits) >= self.max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=(
                    f"Trop de requêtes depuis cette adresse : limite de {self.max_requests} "
                    f"par {int(self.window_seconds)} secondes dépassée. Merci de réessayer "
                    "un peu plus tard."
                ),
            )

        hits.append(now)


def rate_limit_dependency(limiter: RateLimiter):
    """Enveloppe un RateLimiter en dépendance FastAPI, utilisable dans `dependencies=[...]`."""

    def _dependency(request: Request) -> None:
        limiter.check(request)

    return _dependency
