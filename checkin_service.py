"""An in-process mock with fictional request and response schemas."""
import json
from urllib.parse import urlsplit


class CheckInService:
    CATALOG = {"elm-dealer": "dealer", "oak-meet": "event", "fern-hall": "venue"}

    def __init__(self):
        self.checked_in = set()

    def request(self, method, path, body):
        """Return (HTTP status, JSON text), without making network requests."""
        path = urlsplit(path).path
        if method != "POST" or path not in {"/v1/check-ins", "/v2/check-ins/batch"}:
            return 404, json.dumps({"error": "route_not_found"})
        try:
            payload = json.loads(body)
        except (ValueError, TypeError):
            return 400, json.dumps({"error": "invalid_json"})
        if path == "/v1/check-ins":
            try:
                return 200, json.dumps(self._check_in(payload))
            except ValueError as exc:
                return 422, json.dumps({"error": str(exc)})
        if not isinstance(payload, dict) or not isinstance(payload.get("items"), list):
            return 400, json.dumps({"error": "invalid_batch"})
        results = []
        for index, item in enumerate(payload["items"]):
            try:
                record = self._check_in(item)
                outcome = {"status": 200, "checkIn": record}
            except ValueError as exc:
                outcome = {"status": 422, "error": str(exc)}
            results.append({"index": index, **outcome})
        return 200, json.dumps({"results": results})

    def _check_in(self, item):
        if not isinstance(item, dict) or not isinstance(item.get("target"), str) or not item["target"].strip():
            raise ValueError("invalid_target")
        target = item["target"]
        kind = self.CATALOG.get(target)
        if not kind:
            return {"outcome": "no_match", "target": target, "kind": None}
        duplicate = target in self.checked_in
        self.checked_in.add(target)
        return {"outcome": "duplicate" if duplicate else "accepted", "target": target, "kind": kind}
