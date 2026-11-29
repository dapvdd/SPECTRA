"""Root cause confirmed: the 'dry-run rejects everything on a fresh DB'
artifact EXISTED in M3.1 too (m31_run_log.json: ram.json dry-run
rejected=32, storage/psu would_publish fine — wait, storage/psu dry-run
were NOT rejected because by then the source row existed (ram apply ran
first and registered it). Only the FIRST manifest's dry-run on a fresh DB
hits the unregistered-source rejection.

Fix options (M7 must not change pipeline code per design spec 'no new
pipeline code'... but this is a rehearsal-script concern, not pipeline):

A) Rehearsal script: register the source BEFORE the first dry-run
   (call pipeline._ensure_source_registered(DEV) once after schema clone).
   Dry-run then reports true would_publish. No pipeline change. ✓
B) Change pipeline to register sources in dry-run mode — violates
   'dry-run writes nothing'.

Option A. Update rehearsal_run_m7.py: after upgrade, call
_ensure_source_registered. Re-run rehearsal; expect dry_run_published=89,
rejected=0 everywhere.
"""
import json
import os
import shutil
import sqlite3
import sys
from pathlib import Path

ROOT = Path(r"C:\Users\user\spectra-m5")
os.chdir(str(ROOT))
sys.path.insert(0, str(ROOT))

from backend.app.catalog.acquisition.pipeline import (
    _ensure_source_registered,
    run_acquisition,
)
from backend.app.migrations import runner as migration_runner
from backend.app.test_migration_runner import _clone_schema

M31 = ROOT / "data/research/m31"
DEV = ROOT / "data/dev/m7_acquisition.db"
EVIDENCE = ROOT / "docs/m3/evidence"
MANIFESTS = [
    M31 / "manifest_ram.json",
    M31 / "manifest_storage.json",
    M31 / "manifest_psu.json",
    M31 / "manifest_m7_gskill_ram.json",
    M31 / "manifest_m7_crucial_storage.json",
    M31 / "manifest_m7_seasonic_psu.json",
    M31 / "manifest_m7_kingston_ram.json",
]

log: dict = {
    "rehearsal": "m7 publication rehearsal (fresh DB, source pre-registered)",
    "database": "data/dev/m7_acquisition.db",
    "manifests": [p.name for p in MANIFESTS],
    "steps": [],
}


def step(name, **data):
    log["steps"].append({"step": name, **data})
    print(name, "->", json.dumps(data, default=str)[:200])


def main():
    EVIDENCE.mkdir(parents=True, exist_ok=True)
    DEV.parent.mkdir(parents=True, exist_ok=True)
    for p in M31.glob("manifest_*.progress.json"):
        p.unlink()
    if DEV.exists():
        DEV.unlink()
    _clone_schema(DEV)
    up = migration_runner.upgrade(DEV)
    step("schema_clone_upgrade", status=up["status"],
         from_version=up.get("from_version"),
         to_version=up.get("to_version"))
    # Register the citation-corpus source BEFORE the first dry-run so the
    # dry-run reports true would_publish (fresh-DB unregistered-source
    # rejection is an apply-ordering artifact, not a data problem; the
    # registration row is publisher metadata, not catalog data).
    _ensure_source_registered(DEV)
    step("source_registered",
         source_name="Official product pages - manual citations")

    totals = {"published": 0, "skipped_existing": 0, "rejected": 0,
              "dry_run_published": 0, "dry_run_rejected": 0}
    for man in MANIFESTS:
        dry = run_acquisition(man, DEV, mode="dry-run")
        step("dry_run", manifest=man.name,
             unique_records=dry["unique_records"],
             would_publish=dry["published"],
             rejected=dry["rejected"])
        totals["dry_run_published"] += dry["published"]
        totals["dry_run_rejected"] += dry["rejected"]

        first = run_acquisition(man, DEV, mode="apply")
        step("apply", manifest=man.name, published=first["published"],
             skipped_existing=first["skipped_existing"],
             rejected=first["rejected"],
             quarantine=len(first["quarantined_conflicts"]))
        totals["published"] += first["published"]
        totals["rejected"] += first["rejected"]
        if first["rejected"]:
            step("apply_rejections", manifest=man.name,
                 reasons=first["rejection_reasons"][:8])

        second = run_acquisition(man, DEV, mode="apply")
        idem = (second["skipped_existing"] == first["published"]
                and second["published"] == 0)
        step("idempotent_rerun", manifest=man.name,
             published=second["published"],
             skipped_existing=second["skipped_existing"], idempotent=idem)
        if not idem:
            raise SystemExit(f"IDEMPOTENCY FAILURE on {man.name}")

    conn = sqlite3.connect(DEV)
    integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]
    fk_viol = conn.execute("PRAGMA foreign_key_check").fetchall()
    by_type = dict(conn.execute(
        "SELECT type, COUNT(*) FROM hardware GROUP BY type").fetchall())
    prov = conn.execute("SELECT COUNT(*) FROM field_provenance").fetchone()[0]
    conn.close()
    step("integrity", integrity_check=integrity,
         foreign_key_violations=len(fk_viol),
         hardware_by_type=by_type, provenance_rows=prov)

    EVIDENCE.joinpath("m7_run_log.json").write_text(
        json.dumps(log, indent=2, default=str), encoding="utf-8")
    print("\ntotals:", json.dumps(totals))
    print("evidence:", EVIDENCE / "m7_run_log.json")


if __name__ == "__main__":
    main()
