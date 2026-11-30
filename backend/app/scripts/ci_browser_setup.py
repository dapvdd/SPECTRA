"""Seed the CI browser-acceptance DB (data/dev/m6_acceptance.db).

A browser-sized deterministic fixture for m5_browser_acceptance.py:
- >= 12 CPUs with a spread of multi-core/single-core scores so the v2
  recommendation endpoint returns ranked candidates with strips and bars.
- >= 2 GPUs (spec rows; no fabricated benchmarks).
- >= 1 motherboard.
- One Source + FieldProvenance rows so provenance-gated paths stay honest.

Reuses the v2 schema (Base.metadata) exactly like seed_ci_dev_db.py.
"""
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))

DEV_DIR = ROOT / "data" / "dev"
DB = DEV_DIR / "m6_acceptance.db"
DEV_DIR.mkdir(parents=True, exist_ok=True)
if DB.exists():
    DB.unlink()

os.environ["SPECTRA_DATABASE_URL"] = "sqlite:///" + str(DB).replace("\\", "/")

from sqlalchemy import create_engine  # noqa: E402
from backend.app.database import Base  # noqa: E402
from backend.app.models import (  # noqa: E402
    BenchmarkResult,
    CPUSpecification,
    FieldProvenance,
    GPUSpecification,
    Hardware,
    MotherboardSpecification,
    Source,
)
from backend.app.database import SessionLocal  # noqa: E402

engine = create_engine(
    "sqlite:///" + str(DB).replace("\\", "/"),
    connect_args={"check_same_thread": False},
)
Base.metadata.create_all(bind=engine)
SessionLocal.configure(bind=engine)

with SessionLocal() as session:
    source = Source(name="S", url="https://s.example")
    session.add(source)
    session.flush()

    # 12 CPUs with a score spread (candidates rank deterministically).
    mc_scores = [2100, 2410, 2720, 3030, 3340, 3650, 5000, 6100, 8200, 10300, 13100, 16500]
    sc_scores = [700, 850, 1000, 1150, 1300, 1450, 1600, 1750, 1900, 2050, 2200, 2350]
    cpu_ids = []
    for i, (mc, sc) in enumerate(zip(mc_scores, sc_scores)):
        hw = Hardware(name=f"AcceptCPU{i:02d}", manufacturer="FixtureMFR", type="CPU")
        session.add(hw)
        session.flush()
        cpu_ids.append(hw.id)
        session.add(CPUSpecification(
            hardware_id=hw.id, cores=8, threads=16,
            base_clock_ghz=3.0, boost_clock_ghz=None, tdp_w=65.0,
        ))
        session.add(BenchmarkResult(
            hardware_id=hw.id, benchmark_name="Geekbench 7",
            score=float(mc), unit="points", test_type="multi-core",
        ))
        session.add(BenchmarkResult(
            hardware_id=hw.id, benchmark_name="Geekbench 7",
            score=float(sc), unit="points", test_type="single-core",
        ))
        session.add(FieldProvenance(
            hardware_id=hw.id, source_id=source.id,
            table_name="cpu_specifications", field_name="cores",
            evidenced_value="8", source_url="https://s.example",
            evidence_status="verified", batch_no=1,
        ))

    for i, vram in enumerate((8.0, 12.0)):
        gpu = Hardware(name=f"AcceptGPU{i}", manufacturer="FixtureMFR", type="GPU")
        session.add(gpu)
        session.flush()
        session.add(GPUSpecification(
            hardware_id=gpu.id, memory_gb=vram, memory_type="GDDR6",
            core_clock_mhz=1500.0,
        ))

    board = Hardware(name="AcceptBoard", manufacturer="FixtureMFR", type="MOTHERBOARD")
    session.add(board)
    session.flush()
    session.add(MotherboardSpecification(
        hardware_id=board.id, socket="AM5", ram_type="DDR5",
        max_ram_gb=128, ram_slots=4, m2_slots=2, sata_ports=4, pcie_slots=3,
    ))

    session.commit()
    counts = {
        "hardware": session.query(Hardware).count(),
        "cpu": session.query(Hardware).filter(Hardware.type == "CPU").count(),
        "gpu": session.query(Hardware).filter(Hardware.type == "GPU").count(),
        "benchmarks": session.query(BenchmarkResult).count(),
    }

print(f"SEEDED {DB} - counts: {counts}")
