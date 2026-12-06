"""Handwritten shapes need forgiving fits rather than exact-trace recognition."""
from pathlib import Path
import subprocess
import unittest
ROOT=Path(__file__).resolve().parents[1]
class InkGeometry(unittest.TestCase):
 def test_uneven_shapes_fit_and_uncertain_marks_stay_freehand(self):
  subprocess.run(['node','tests/ink_geometry_samples.js'],cwd=ROOT,check=True,capture_output=True,text=True)
