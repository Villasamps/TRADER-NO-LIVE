"""5DollarFootballAPI read-only adapter. Requires TRADER_NO_LIVE_5DOLLAR_API_KEY."""
import json, os
from datetime import datetime, timezone
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from .base import NormalizedEvent, NormalizedSnapshot
BASE_URL = "https://api.5dollarfootballapi.com/v1"
class ProviderError(RuntimeError): pass
class FiveDollarFootballProvider:
    name = "5dollarfootballapi"
    def __init__(self, api_key=None, timeout=15.0):
        self.api_key = api_key or os.getenv("TRADER_NO_LIVE_5DOLLAR_API_KEY")
        if not self.api_key:
            raise ProviderError("Missing TRADER_NO_LIVE_5DOLLAR_API_KEY; create a free account at 5dollarfootballapi.com.")
        self.timeout = timeout
        self.request_history = []
        self.last_response = None
    def _get(self, path, params=None):
        url = BASE_URL + path + (("?" + urlencode(params)) if params else "")
        req = Request(url, headers={"Authorization": f"Bearer {self.api_key}", "Accept":"application/json", "User-Agent":"TRADER-NO-LIVE/phase2"})
        try:
            with urlopen(req, timeout=self.timeout) as r:
                http_status = r.status
                body = r.read().decode("utf-8")
                data = json.loads(body)
                rate_headers = {k.lower(): r.headers.get(k) for k in ("X-RateLimit-Limit", "X-RateLimit-Remaining", "X-RateLimit-Reset")}
            self.last_response = {"body": body, "headers": rate_headers}
            self.request_history.append({"path": path, "http_status": http_status, "success": True, "rate_limit": rate_headers})
        except HTTPError as e:
            self.request_history.append({"path": path, "http_status": e.code, "success": False})
            # Do not expose response bodies that could contain provider or account details.
            raise ProviderError(f"Provider HTTP {e.code}") from e
        except (URLError, TimeoutError, json.JSONDecodeError) as e:
            self.request_history.append({"path": path, "http_status": None, "success": False, "error_type": type(e).__name__})
            raise ProviderError(f"Provider request failed: {type(e).__name__}") from e
        if not isinstance(data,dict) or data.get("success") != 1:
            raise ProviderError("Unsuccessful provider payload")
        return data
    def list_live_matches(self, include="events,stats", max_pages=3):
        # Live view is volatile. include caps per_page at 50; page metadata is honored.
        matches, seen = [], set()
        for page in range(1, max_pages + 1):
            params = {"status": "live", "per_page": "50", "page": str(page)}
            if include:
                params["include"] = include
            envelope = self._get("/fixtures", params)
            data = envelope.get("data", [])
            if not isinstance(data, list):
                raise ProviderError("Unexpected live fixtures response")
            for item in data:
                match_id = str(item.get("id", ""))
                if match_id and match_id not in seen:
                    seen.add(match_id)
                    matches.append(item)
            pagination = envelope.get("pagination") or {}
            if not pagination.get("has_more"):
                return matches
        raise ProviderError(f"Live fixture list exceeds configured pagination limit ({max_pages} pages); result is incomplete")
    def list_window_fixtures(self, status="all", start_time=None, end_time=None, per_page=50, max_pages=10):
        """Fetch a complete bounded fixture window or fail instead of silently truncating."""
        page_size = int(per_page)
        page_limit = int(max_pages)
        if not 1 <= page_size <= 50:
            raise ValueError("per_page must be between 1 and 50 when events/stats are included")
        if not 1 <= page_limit <= 100:
            raise ValueError("max_pages must be between 1 and 100")
        if start_time is not None and end_time is not None and int(end_time) <= int(start_time):
            raise ValueError("end_time must be greater than start_time")
        fixtures, seen = [], set()
        for page in range(1, page_limit + 1):
            params = {"status": status, "per_page": str(page_size), "page": str(page),
                      "include": "events,stats"}
            if start_time is not None:
                params["start_time"] = str(int(start_time))
            if end_time is not None:
                params["end_time"] = str(int(end_time))
            envelope = self._get("/fixtures", params)
            data = envelope.get("data", [])
            if not isinstance(data, list):
                raise ProviderError("Unexpected fixtures response")
            for item in data:
                fixture_id = str(item.get("id", ""))
                if fixture_id and fixture_id not in seen:
                    seen.add(fixture_id)
                    fixtures.append(item)
                elif not fixture_id:
                    fixtures.append(item)
            pagination = envelope.get("pagination") or {}
            if not pagination.get("has_more"):
                return fixtures
        raise ProviderError(f"Fixture window exceeds configured pagination limit ({page_limit} pages); result is incomplete")

    def get_match(self, match_id):
        data=self._get(f"/fixtures/{match_id}", {"include":"events,stats"}).get("data")
        if not isinstance(data,dict): raise ProviderError("Unexpected fixture response")
        return data
    @staticmethod
    def _now(): return datetime.now(timezone.utc).isoformat()
    def normalize_snapshot(self, raw):
        teams=raw.get("teams") or {}; h=teams.get("home") or {}; a=teams.get("away") or {}
        goals=raw.get("goals") or {}; corners=raw.get("corners") or {}
        odds=(raw.get("odds") or {}).get("1x2") or {}; opening=odds.get("opening") or {}
        code=str(raw.get("status_code") or "")
        period="first_half" if code in {"1H","first_half"} else "second_half" if code in {"2H","second_half"} else "halftime" if code in {"HT","halftime","half"} else None
        if code.isdigit() and int(code)>0:
            # The live feed sends the running minute as status_code; the clock overlaps
            # in first-half stoppage time, so only the half-time marker separates halves.
            markers={e.get("period") for e in raw.get("events") or [] if e.get("type")=="period_score"}
            period="second_half" if markers=={"first_half"} else "first_half" if raw.get("events") is not None and not markers else None
        minute=int(code) if code.isdigit() else raw.get("minute") if isinstance(raw.get("minute"),int) else None
        return NormalizedSnapshot(self.name,str(raw.get("id","")),str(h.get("id")) if h.get("id") is not None else None,
            str(a.get("id")) if a.get("id") is not None else None,str(h.get("name") or ""),str(a.get("name") or ""),
            str(raw.get("status") or "unknown"),minute,period,goals.get("home"),goals.get("away"),corners.get("home"),corners.get("away"),
            opening.get("home"),opening.get("draw"),opening.get("away"),odds.get("inplay"),raw.get("statistics") or {},self._now(),raw)
    def normalize_events(self, match_id, events):
        """Keep minute-only precision and read period_score as the END of its period.

        Real payloads list first-half events, then the first_half score, then
        second-half events. Without any marker the period stays unknown, because
        45+ stoppage-time minutes overlap with the second half.
        """
        received=self._now(); out=[]
        markers=[(i,e.get("period")) for i,e in enumerate(events) if e.get("type")=="period_score"]
        def period_at(index):
            for position,name in markers:
                if index<position: return name
            return "second_half" if markers and markers[-1][1]=="first_half" else None
        for i,e in enumerate(events):
            if e.get("type")=="period_score": continue
            minute=e.get("minute")
            if not isinstance(minute,int): continue
            out.append(NormalizedEvent(self.name,f"{match_id}:{e.get('type')}:{e.get('team')}:{minute}:{e.get('count',i)}",
                str(match_id),str(e.get("type","unknown")),e.get("team"),e.get("period") or period_at(i),minute,None,None,None,received,
                "minute_only",e))
        return out
