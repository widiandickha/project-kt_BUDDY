# Evaluasi terhadap label manusia

Penilai: A, B. Frame dilabeli semua penilai: 400 dari 1510.
Cohen's kappa: 0.534 (tidak sepakat: 94 frame).
Dipakai (sepakat dan jelas): 306 frame.
Frame tanpa wajah terdeteksi (EAR kosong): 0.
Pilih bobot fusi dari hasil nthu-006 saja, lalu laporkan nthu-002, agar bobot tidak disetel pada data uji.

## nthu-006 (n=46)

| Metode | Akurasi | Recall | Precision | Spesifisitas | F1 |
|---|---|---|---|---|---|
| Label otomatis (lama) | 0.935 | 0.833 | 1.000 | 1.000 | 0.909 |
| EAR saja (0,21) | 0.935 | 0.833 | 1.000 | 1.000 | 0.909 |
| YOLO v1 | 0.957 | 0.944 | 0.944 | 0.964 | 0.944 |
| YOLO final | 0.957 | 0.944 | 0.944 | 0.964 | 0.944 |
| Fusi w_EAR=0.6 (YOLO final) | 0.935 | 0.833 | 1.000 | 1.000 | 0.909 |
| Fusi w_EAR=0.5 (YOLO final) | 0.935 | 0.833 | 1.000 | 1.000 | 0.909 |
| Fusi w_EAR=0.4 (YOLO final) | 0.935 | 0.833 | 1.000 | 1.000 | 0.909 |
| Fusi w_EAR=0.3 (YOLO final) | 0.935 | 0.833 | 1.000 | 1.000 | 0.909 |

## nthu-002 (n=260)

| Metode | Akurasi | Recall | Precision | Spesifisitas | F1 |
|---|---|---|---|---|---|
| Label otomatis (lama) | 0.904 | 0.875 | 0.883 | 0.923 | 0.879 |
| EAR saja (0,21) | 0.904 | 0.875 | 0.883 | 0.923 | 0.879 |
| YOLO v1 | 0.854 | 0.894 | 0.775 | 0.827 | 0.830 |
| YOLO final | 0.915 | 0.837 | 0.946 | 0.968 | 0.888 |
| Fusi w_EAR=0.6 (YOLO final) | 0.904 | 0.875 | 0.883 | 0.923 | 0.879 |
| Fusi w_EAR=0.5 (YOLO final) | 0.904 | 0.875 | 0.883 | 0.923 | 0.879 |
| Fusi w_EAR=0.4 (YOLO final) | 0.912 | 0.808 | 0.966 | 0.981 | 0.880 |
| Fusi w_EAR=0.3 (YOLO final) | 0.919 | 0.837 | 0.956 | 0.974 | 0.892 |

## semua (n=306)

| Metode | Akurasi | Recall | Precision | Spesifisitas | F1 |
|---|---|---|---|---|---|
| Label otomatis (lama) | 0.908 | 0.869 | 0.898 | 0.935 | 0.883 |
| EAR saja (0,21) | 0.908 | 0.869 | 0.898 | 0.935 | 0.883 |
| YOLO v1 | 0.869 | 0.902 | 0.797 | 0.848 | 0.846 |
| YOLO final | 0.922 | 0.852 | 0.945 | 0.967 | 0.897 |
| Fusi w_EAR=0.6 (YOLO final) | 0.908 | 0.869 | 0.898 | 0.935 | 0.883 |
| Fusi w_EAR=0.5 (YOLO final) | 0.908 | 0.869 | 0.898 | 0.935 | 0.883 |
| Fusi w_EAR=0.4 (YOLO final) | 0.915 | 0.811 | 0.971 | 0.984 | 0.884 |
| Fusi w_EAR=0.3 (YOLO final) | 0.922 | 0.836 | 0.962 | 0.978 | 0.895 |
