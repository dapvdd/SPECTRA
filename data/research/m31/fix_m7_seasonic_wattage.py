"""M7 fix I1: retire the 3 Seasonic Focus GX 1200/1300/1600 W entries.

Root cause: the FOCUS GX line has no 1200/1300/1600 W units — the cited
page (seasonic.com/focus-gx/) only carries 550/650/750/850/1000 W blocks,
and today's site navigation confirms 1200 W lives in VERTEX GX and
1300/1600 W in PRIME TX. The three entries cite evidence blocks that never
existed on the cited page (and MPNs of doubled-wattage form
FOCUS-GX-1200-1200 are not real Seasonic MPNs). Fail-closed: UNRESOLVED,
fields retracted, no replacement guessed.
"""
import json
from pathlib import Path

P = Path(__file__).resolve().parent / "manifest_m7_seasonic_psu.json"
RETIRED = {"399", "410", "415"}
TODAY = "2026-12-05"

m = json.loads(P.read_text(encoding="utf-8"))
count = 0
for s in m["verified_skus"]:
    if s.get("candidate_index") in RETIRED:
        s["classification"] = "UNRESOLVED"
        s["replaced_by"] = ""
        for f in s.get("fields") or []:
            if f.get("curator_decision") == "APPROVED":
                f["curator_decision"] = "RETRACTED"
                f["notes"] = (
                    "field evidence retracted 2026-12-05: cited page "
                    "seasonic.com/focus-gx/ contains only 550/650/750/850/"
                    "1000 W blocks; no 1200/1300/1600 W FOCUS GX unit exists "
                    "(1200 W is VERTEX GX, 1300/1600 W is PRIME TX)"
                )
        s["notes"] = (
            "retired 2026-12-05 review: evidence blocks absent from cited "
            "page; product identity (FOCUS GX >1000 W) does not exist. "
            "Fail-closed retirement, no replacement guessed."
        )
        count += 1
m["source"] = m["source"] if isinstance(m["source"], str) else m["source"]["description"]
m["wattage_reconciliation"] = (
    "2026-12-05: FOCUS GX 1200/1300/1600 W entries retired as UNRESOLVED "
    "- cited page carries only 550-1000 W blocks."
)
P.write_text(json.dumps(m, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print("retired:", count)

# self-check
m = json.loads(P.read_text(encoding="utf-8"))
matched = [s for s in m["verified_skus"] if s["classification"] == "MATCHED"]
mpns = [s["mpn"] for s in matched]
assert len(mpns) == len(set(mpns)), "duplicate MPN among MATCHED"
for s in m["verified_skus"]:
    if s["classification"] == "UNRESOLVED":
        assert not any(f.get("curator_decision") == "APPROVED" for f in (s.get("fields") or [])), s["candidate_index"]
print(f"MATCHED={len(matched)}; no dup MPN; no APPROVED on UNRESOLVED — OK")
