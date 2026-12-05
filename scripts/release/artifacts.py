"""Read checked edition bytes without importing browser or authentication tooling."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

def checked_artifact_bytes(role, path):
    """Compare the edition transformation, not the source serialization."""
    directory = {'owner': 'dist', 'staff': 'dist-staff', 'student': 'dist-student'}[role]
    return (ROOT / directory / path).read_bytes()
