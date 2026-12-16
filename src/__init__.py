"""src package."""

import os

# Thread OpenMP (PyTorch/YOLO) menunggu secara pasif, bukan berputar (busy-wait). Di laptop Windows
# Ryzen 7 8840HS ini menurunkan beban CPU proses dari ~720% ke ~240% (166% tanpa pose) dengan FPS tetap
# di atas 10, meski latensi naik karena thread harus dibangunkan (D-037).
# Harus diset sebelum torch dimuat; nilai dari lingkungan tetap dihormati.
os.environ.setdefault("OMP_WAIT_POLICY", "PASSIVE")
