"""M7 fix: correct G.Skill product_family from cited-page breadcrumb evidence.

Root cause: gskill.com reuses the same base MPN across product lines
(same DRAM kit, different heatsink/color). The M7 sitemap match picked a
page from the wrong line for 9 SKUs, and 5 kits got published twice under
two fabricated family identities.

Fix (fail-closed, evidence-first):
- Every gskill.com spec page carries its product line in the breadcrumb
  and in the H1 block ("F5-...-RM5NRK / Ripjaws M5 Neo RGB / Up to ...").
- The URL suffix code (RM5NRK, TZ5RK, TR5S, ...) identifies the line;
  verified today by live fetch of every cited fid: 428=Ripjaws M5 Neo RGB,
  374=Trident Z5 RGB, 418=Trident Z5 Royal, 425=Trident Z5 Royal Neo,
  390=Trident Z5 Neo RGB, 378=Ripjaws S5.
- Corrections here only rewrite identity fields (product_family, name,
  evidence location strings) to match the cited page; spec values were
  already page-derived and stay untouched.
- Same-MPN duplicates: first occurrence (by candidate_index) keeps
  classification MATCHED with the corrected identity; later duplicates get
  classification UNRESOLVED, replaced_by the keeper's index, and a note.
- corrected_at records the re-verification date.
"""
import json
from pathlib import Path

P = Path(__file__).resolve().parent / "manifest_m7_gskill_ram.json"
# fid -> product line, verified by live fetch of the cited pages 2026-12-05
FID_FAMILY = {
    "428": "Ripjaws M5 Neo RGB",
    "374": "Trident Z5 RGB",
    "418": "Trident Z5 Royal",
    "425": "Trident Z5 Royal Neo",
    "390": "Trident Z5 Neo RGB",
    "378": "Ripjaws S5",
}
TODAY = "2026-12-05"

m = json.loads(P.read_text(encoding="utf-8"))
skus = m["verified_skus"]
changed, retired = [], []
seen_mpn: dict[str, str] = {}
for s in skus:
    url = s["per_sku_url"]
    fid = url.split("/specification/165/")[1].split("/")[0] if "/specification/165/" in url else url.split("/specification/203/")[1].split("/")[0]
    true_fam = FID_FAMILY[fid]
    idx = s["candidate_index"]
    mpn = s["mpn"]
    if mpn in seen_mpn:
        s["classification"] = "UNRESOLVED"
        s["replaced_by"] = seen_mpn[mpn]
        s["notes"] = (
            "duplicate physical kit: base MPN reused across gskill.com "
            "product lines; this entry repeated " + seen_mpn[mpn]
            + " under a wrong family identity. Retired 2026-12-05 review."
        )
        retired.append(idx)
        continue
    seen_mpn[mpn] = idx
    if s["product_family"] != true_fam:
        old = s["product_family"]
        s["product_family"] = true_fam
        s["name"] = s["name"].replace(old, true_fam)
        for f in s["fields"]:
            f["source_evidence_location"] = (
                f["source_evidence_location"]
                .replace(old, true_fam)
            )
        s["notes"] = (
            "family re-derived from cited page breadcrumb "
            "(fid " + fid + " = " + true_fam + "); was '" + old + "' "
            "(sitemap line mismatch). Re-verified live " + TODAY + "."
        )
        changed.append(idx + ":" + old + "->" + true_fam)
    # profile-proof the evidence location for the identity row
    for f in s["fields"]:
        if f["spec_field"] == "form_factor" and "product line" in f["source_evidence_location"]:
            f["source_evidence_location"] = (
                "gskill.com " + mpn + " specification page, "
                "'Registered/Unbuffered' row"
            )
m["source"] = m["source"] if isinstance(m["source"], str) else m["source"]["description"]
m["family_reconciliation"] = (
    "2026-12-05: product_family re-derived from cited-page breadcrumbs "
    "(gskill.com reuses base MPNs across lines); same-MPN duplicates "
    "retired as UNRESOLVED with replaced_by pointer."
)
P.write_text(json.dumps(m, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print("changed:", len(changed))
for c in changed:
    print("  ", c)
print("retired duplicates:", retired)
