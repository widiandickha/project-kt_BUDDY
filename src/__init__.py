"""src package."""

import os

# Thread OpenMP (PyTorch/YOLO) menunggu secara pasif, bukan berputar (busy-wait). Di laptop Windows
# Ryzen 7 8840HS ini menurunkan beban CPU proses dari ~710% ke ~120% tanpa menurunkan FPS (D-037).
# Harus diset sebelum torch dimuat; nilai dari lingkungan tetap dihormati.
os.environ.setdefault("OMP_WAIT_POLICY", "PASSIVE")
