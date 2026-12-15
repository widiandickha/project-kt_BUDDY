# Metadata untuk formulir submit jurnal

Salin bagian di bawah ke formulir OJS Lontar Komputer. Teks diambil dari `docs/Lontar_Stress_Buddy_draft.docx` (Inggris) dan `docs/Lontar_Stress_Buddy_draft_ID.docx` (Indonesia). Kalau naskah diubah, salin ulang dari naskahnya.

Data studi pengguna: 30 isian, 2 anggota tim dikeluarkan, dianalisis 28.

## Judul (Inggris)

On-Device Webcam Monitoring of Drowsiness-Related Indicators in Computer Users with a Virtual Companion

## Judul (Indonesia)

Pemantauan Indikator Kantuk Pengguna Komputer dengan Webcam dan Pendamping Virtual di Perangkat

## Penulis dan afiliasi

Data penulis disimpan di `docs/pengumpulan/penulis_lokal.md` (tidak diunggah ke GitHub karena repositori publik dan review Lontar double-blind). Isi di formulir OJS saja.

## Abstract

Prolonged computer use is associated with eye strain and fatigue, while most camera-based drowsiness research targets drivers. Stress Buddy monitors drowsiness-related indicators with a built-in webcam, processes video locally, and responds through a virtual companion. MediaPipe face landmarks and a YOLOv8n facial state detector feed a rule-based 0–100 score. The detector reached mAP50 0.956 on a held-out subject (automatic labels). On 400 frames labelled independently by two annotators, the eye aspect ratio (EAR) rule used by the application had eye-state accuracy of 0.81–0.84 against each annotator and 0.908 on the 306 agreed frames (Cohen’s κ = 0.57); the detector performed similarly. The pipeline ran at 10.7–11.9 frames per second on an Apple M4 and a Windows laptop; removing an unused pose model and idle-spinning threads cut laptop CPU load from 733% to 124%. In a browser-version study (n = 28), the mean System Usability Scale score was 72.7, and the system score correlated with self-rated tiredness (exploratory Spearman ρ = 0.71). This association was driven mainly by PERCLOS and held across a wide range of weights; clinical validity is untested.

**Keywords:** drowsiness detection, eye aspect ratio, YOLOv8, facial landmarks, on-device processing, virtual companion

## Abstrak

Penggunaan komputer dalam waktu lama berkaitan dengan ketegangan mata dan kelelahan, sedangkan sebagian besar penelitian deteksi kantuk berbasis kamera ditujukan untuk pengemudi. Stress Buddy memantau indikator terkait kantuk dengan webcam bawaan, memproses video secara lokal, dan merespons melalui pendamping virtual. Landmark wajah MediaPipe dan detektor status wajah YOLOv8n menjadi masukan skor berbasis aturan 0–100. Detektor mencapai mAP50 0,956 pada subjek uji yang dipisahkan (label otomatis). Pada 400 frame yang dilabeli secara independen oleh dua penilai, aturan eye aspect ratio (EAR) yang dipakai aplikasi mencapai akurasi status mata 0,81–0,84 terhadap masing-masing penilai dan 0,908 pada 306 frame yang disepakati (Cohen’s κ = 0,57); detektor berkinerja serupa. Pipeline berjalan pada 10,7–11,9 frame per detik pada Apple M4 dan laptop Windows; menghapus model pose tak terpakai dan busy-wait thread menurunkan beban CPU laptop dari 733% menjadi 124%. Dalam studi versi peramban (n = 28), rata-rata skor System Usability Scale adalah 72,7, dan skor sistem berkorelasi dengan tingkat lelah yang dinilai sendiri (Spearman ρ = 0,71, eksploratif). Hubungan ini terutama digerakkan oleh PERCLOS dan bertahan pada rentang bobot yang lebar; validitas klinis belum diuji.

**Kata kunci:** deteksi kantuk, eye aspect ratio, YOLOv8, landmark wajah, pemrosesan di perangkat, pendamping virtual

## References (35 rujukan, gaya IEEE)

[1] E. W. Anbesu and A. K. Lema, “Prevalence of computer vision syndrome: a systematic review and meta-analysis,” Scientific Reports, vol. 13, no. 1, Art. no. 1801, 2023, doi: 10.1038/s41598-023-28750-6.

[2] D. A. León-Figueroa et al., “Prevalence of computer vision syndrome during the COVID-19 pandemic: a systematic review and meta-analysis,” BMC Public Health, vol. 24, no. 1, Art. no. 640, 2024, doi: 10.1186/s12889-024-17636-5.

[3] K. Kaur et al., “Digital Eye Strain – A Comprehensive Review,” Ophthalmology and Therapy, vol. 11, no. 5, pp. 1655–1680, 2022, doi: 10.1007/s40123-022-00540-9.

[4] N. C. Chidi-Egboka, I. Jalbert, J. Chen, N. E. Briggs, and B. Golebiowski, “Blink Rate Measured In Situ Decreases While Reading From Printed Text or Digital Devices, Regardless of Task Duration, Difficulty, or Viewing Distance,” Investigative Ophthalmology & Visual Science, vol. 64, no. 2, Art. no. 14, 2023, doi: 10.1167/iovs.64.2.14.

[5] C. Talens-Estarelles, A. Cerviño, S. García-Lázaro, A. Fogelton, A. Sheppard, and J. S. Wolffsohn, “The effects of breaks on digital eye strain, dry eye and binocular vision: Testing the 20-20-20 rule,” Contact Lens and Anterior Eye, vol. 46, no. 2, Art. no. 101744, 2023, doi: 10.1016/j.clae.2022.101744.

[6] J. Leppe-Zamora, S. Ramos-Fuster, B. Muñoz-Monari, S. Roa-Alcaino, and O. L. Sarmiento, “The effect of computer prompt in breaks of sedentary behaviour among office workers: a systematic review and meta-analysis,” International Journal of Behavioral Nutrition and Physical Activity, vol. 22, no. 1, Art. no. 75, 2025, doi: 10.1186/s12966-025-01781-0.

[7] Y. Albadawi, M. Takruri, and M. Awad, “A Review of Recent Developments in Driver Drowsiness Detection Systems,” Sensors, vol. 22, no. 5, Art. no. 2069, 2022, doi: 10.3390/s22052069.

[8] A. Kolus, “A Systematic Review on Driver Drowsiness Detection Using Eye Activity Measures,” IEEE Access, vol. 12, pp. 97969–97993, 2024, doi: 10.1109/access.2024.3424654.

[9] M. Ebrahim Shaik, “A systematic review on detection and prediction of driver drowsiness,” Transportation Research Interdisciplinary Perspectives, vol. 21, Art. no. 100864, 2023, doi: 10.1016/j.trip.2023.100864.

[10] D. Sawicki, A. Majkowski, M. Kołodziej, and R. Rak, “Office Workers Fatigue Detection in Multi-Sensors Environment,” IEEE Sensors Journal, early access, 2026, doi: 10.1109/jsen.2026.3759231.

[11] N. Mahdavi, L. Tapak, E. Darvishi, A. Doosti-Irani, and M. Shafiee Motlagh, “Unraveling the interplay between mental workload, occupational fatigue, physiological responses and cognitive performance in office workers,” Scientific Reports, vol. 14, no. 1, Art. no. 17866, 2024, doi: 10.1038/s41598-024-68889-4.

[12] M. K. Moser, M. Ehrhart, and B. Resch, “An Explainable Deep Learning Approach for Stress Detection in Wearable Sensor Measurements,” Sensors, vol. 24, no. 16, Art. no. 5085, 2024, doi: 10.3390/s24165085.

[13] T. Soukupová and J. Čech, “Real-Time Eye Blink Detection using Facial Landmarks,” in 21st Computer Vision Winter Workshop, Rimske Toplice, 2016.

[14] C. Dewi, R.-C. Chen, C.-W. Chang, S.-H. Wu, X. Jiang, and H. Yu, “Eye Aspect Ratio for Real-Time Drowsiness Detection to Improve Driver Safety,” Electronics, vol. 11, no. 19, Art. no. 3183, 2022, doi: 10.3390/electronics11193183.

[15] C. Dewi, R.-C. Chen, X. Jiang, and H. Yu, “Adjusting eye aspect ratio for strong eye blink detection based on facial landmarks,” PeerJ Computer Science, vol. 8, Art. no. e943, 2022, doi: 10.7717/peerj-cs.943.

[16] C. Ming and Y. Yunbing, “Perception-Free Calibration of Eye Opening and Closing Threshold for Driver Fatigue Monitoring,” IEEE Access, vol. 10, pp. 125469–125476, 2022, doi: 10.1109/access.2022.3225453.

[17] G. Du, L. Zhang, K. Su, X. Wang, S. Teng, and P. X. Liu, “A Multimodal Fusion Fatigue Driving Detection Method Based on Heart Rate and PERCLOS,” IEEE Transactions on Intelligent Transportation Systems, vol. 23, no. 11, pp. 21810–21820, 2022, doi: 10.1109/tits.2022.3176973.

[18] L. Dai, Y. Li, and M. Zhang, “Detection of Operator Fatigue in the Main Control Room of a Nuclear Power Plant Based on Eye Blink Rate, PERCLOS and Mouse Velocity,” Applied Sciences, vol. 13, no. 4, Art. no. 2718, 2023, doi: 10.3390/app13042718.

[19] F. Makhmudov, D. Turimov, M. Xamidov, F. Nazarov, and Y.-I. Cho, “Real-Time Fatigue Detection Algorithms Using Machine Learning for Yawning and Eye State,” Sensors, vol. 24, no. 23, Art. no. 7810, 2024, doi: 10.3390/s24237810.

[20] Y. Zhang, W. Cai, Y. Zhang, Z. Ai, C. Du, and S. Ge, “Driver Yawning Recognition Through Subtle Mouth Movements Based on Deep Learning,” IEEE Transactions on Vehicular Technology, vol. 75, no. 3, pp. 3627–3641, 2026, doi: 10.1109/tvt.2025.3608613.

[21] G. Liu, K. Wu, W. Lan, and Y. Wu, “YOLO-FDCL: Improved YOLOv8 for Driver Fatigue Detection in Complex Lighting Conditions,” Sensors, vol. 25, no. 15, Art. no. 4832, 2025, doi: 10.3390/s25154832.

[22] J. Terven, D.-M. Córdova-Esparza, and J.-A. Romero-González, “A Comprehensive Review of YOLO Architectures in Computer Vision: From YOLOv1 to YOLOv8 and YOLO-NAS,” Machine Learning and Knowledge Extraction, vol. 5, no. 4, pp. 1680–1716, 2023, doi: 10.3390/make5040083.

[23] D. Ding, W. Xu, X. Liu, and T. Zhu, “Facial video based stress detection for enhancing ecological validity,” Acta Psychologica, vol. 255, Art. no. 104877, 2025, doi: 10.1016/j.actpsy.2025.104877.

[24] K. Bourahmoune, K. Ishac, and T. Amagasa, “Intelligent Posture Training: Machine-Learning-Powered Human Sitting Posture Recognition Based on a Pressure-Sensing IoT Cushion,” Sensors, vol. 22, no. 14, Art. no. 5337, 2022, doi: 10.3390/s22145337.

[25] L. Zhang, H. Saito, L. Yang, and J. Wu, “Privacy-Preserving Federated Transfer Learning for Driver Drowsiness Detection,” IEEE Access, vol. 10, pp. 80565–80574, 2022, doi: 10.1109/access.2022.3192454.

[26] Y. Li, X. Li, X. Jiang, T. Chen, and B. Ji, “From pixels to privacy: A comprehensive review of visual privacy detection technologies and challenges,” Computer Vision and Image Understanding, vol. 271, Art. no. 104887, 2026, doi: 10.1016/j.cviu.2026.104887.

[27] T. Ismail and D. Al Thani, “Design and Evaluation of a Just-in-Time Adaptive Intervention (JITAI) to Reduce Sedentary Behavior at Work: Experimental Study,” JMIR Formative Research, vol. 6, no. 1, Art. no. e34309, 2022, doi: 10.2196/34309.

[28] C. Lugaresi et al., “MediaPipe: A Framework for Building Perception Pipelines,” arXiv:1906.08172, 2019.

[29] C.-H. Weng, Y.-H. Lai, and S.-H. Lai, “Driver Drowsiness Detection via a Hierarchical Temporal Deep Belief Network,” in Computer Vision – ACCV 2016 Workshops, 2017, pp. 117–133, doi: 10.1007/978-3-319-54526-4_9.

[30] R. Ghoddoosian, M. Galib, and V. Athitsos, “A Realistic Dataset and Baseline Temporal Model for Early Drowsiness Detection,” in Proc. IEEE/CVF Conference on Computer Vision and Pattern Recognition Workshops, 2019, pp. 178–187, doi: 10.1109/CVPRW.2019.00027.

[31] S. Abtahi, M. Omidyeganeh, S. Shirmohammadi, and B. Hariri, “YawDD: A Yawning Detection Dataset,” in Proc. 5th ACM Multimedia Systems Conference, 2014, pp. 24–28, doi: 10.1145/2557642.2563678.

[32] J. Brooke, “SUS: A Quick and Dirty Usability Scale,” in Usability Evaluation in Industry, P. W. Jordan et al., Eds. London: Taylor & Francis, 1996, pp. 189–194.

[33] J. R. Landis and G. G. Koch, “The Measurement of Observer Agreement for Categorical Data,” Biometrics, vol. 33, no. 1, pp. 159–174, 1977, doi: 10.2307/2529310.

[34] M. Hyzy et al., “System Usability Scale Benchmarking for Digital Health Apps: Meta-analysis,” JMIR mHealth and uHealth, vol. 10, no. 8, Art. no. e37290, 2022, doi: 10.2196/37290.

[35] P. Vlachogianni and N. Tselios, “Perceived usability evaluation of educational technology using the System Usability Scale (SUS): A systematic review,” Journal of Research on Technology in Education, vol. 54, no. 3, pp. 392–409, 2022, doi: 10.1080/15391523.2020.1867938.
