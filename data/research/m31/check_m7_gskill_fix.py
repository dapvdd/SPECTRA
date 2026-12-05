"""Post-fix self-check for manifest_m7_gskill_ram.json (fail-closed invariants)."""
import json
import sys
from collections import Counter
from pathlib import Path

P = Path(__file__).resolve().parent / "manifest_m7_gskill_ram.json"
FID_FAMILY = {
    "428": "Ripjaws M5 Neo RGB",
    "374": "Trident Z5 RGB",
    "418": "Trident Z5 Royal",
    "425": "Trident Z5 Royal Neo",
    "390": "Trident Z5 Neo RGB",
    "378": "Ripjaws S5",
}
m = json.loads(P.read_text(encoding="utf-8"))
skus = m["verified_skus"]
errors = []

matched = [s for s in skus if s["classification"] == "MATCHED"]
unres = [s for s in skus if s["classification"] == "UNRESOLVED"]
other = [s for s in skus if s["classification"] not in ("MATCHED", "UNRESOLVED")]
if other:
    errors.append(f"unexpected classifications: {[s['candidate_index'] for s in other]}")

# 1. no duplicate MPN among MATCHED
mpns = Counter(s["mpn"] for s in matched)
dups = [k for k, v in mpns.items() if v > 1]
if dups:
    errors.append(f"duplicate MPNs among MATCHED: {dups}")

# 2. every MATCHED family == cited page family; name carries family
for s in matched:
    fid = s["per_sku_url"].split("/specification/165/")[1].split("/")[0] \
        if "/specification/165/" in s["per_sku_url"] \
        else s["per_sku_url"].split("/specification/203/")[1].split("/")[0]
    if FID_FAMILY.get(fid) != s["product_family"]:
        errors.append(f"{s['candidate_index']}: family '{s['product_family']}' != page fid {fid} ({FID_FAMILY.get(fid)})")
    if s["product_family"] not in s["name"]:
        errors.append(f"{s['candidate_index']}: name missing family: {s['name']}")
    for f in s["fields"]:
        if f["curator_decision"] != "APPROVED":
            errors.append(f"{s['candidate_index']}: field {f['spec_field']} not APPROVED")
        if not f.get("source_url") or not f.get("access_date"):
            errors.append(f"{s['candidate_index']}: field {f['spec_field']} missing url/access_date")
    if s["mpn"] in s["name"] or s["name"].startswith("G.Skill "):
        pass
    else:
        errors.append(f"{s['candidate_index']}: name malformed: {s['name']}")

# 3. retired duplicates point at a real MATCHED keeper with same MPN
by_idx = {s["candidate_index"]: s for s in skus}
for s in unres:
    rb = s.get("replaced_by")
    keeper = by_idx.get(rb)
    if not keeper or keeper["classification"] != "MATCHED":
        errors.append(f"{s['candidate_index']}: replaced_by '{rb}' invalid")
    elif keeper["mpn"] != s["mpn"]:
        errors.append(f"{s['candidate_index']}: replaced_by MPN mismatch {s['mpn']} vs {keeper['mpn']}")
    if s.get("fields") and any(f["curator_decision"] == "APPROVED" for f in s["fields"]):
        errors.append(f"{s['candidate_index']}: retired entry still carries APPROVED fields")
print(f"MATCHED={len(matched)} UNRESOLVED={len(unres)}")
if errors:
    for e in errors:
        print("FAIL:", e)
    sys.exit(1)
print("ALL CHECKS PASS")
