# Metadata untuk formulir submit jurnal

Salin bagian di bawah ke formulir OJS jurnal tujuan. Teks diambil dari `docs/Artikel_Jurnal_Stress_Buddy.docx`; kalau artikel diubah, salin ulang dari artikelnya.

## Judul (Indonesia)

Pemantauan Indikator Visual Kelelahan Pengguna Komputer secara Real-Time melalui Fusi YOLOv8 dan Landmark Wajah dengan Umpan Balik Virtual Buddy yang Menjaga Privasi

## Judul (Inggris)

Real-Time Monitoring of Visual Fatigue Indicators in Computer Users through YOLOv8 and Facial Landmark Fusion with Privacy-Preserving Virtual Buddy Feedback

## Penulis dan afiliasi

Isi nama, urutan, dan email sesuai kesepakatan tim (di artikel masih tertulis `[Nama Penulis 1–3]`).

| Urutan | Nama | Afiliasi | Email |
|---|---|---|---|
| 1 | … | Program Studi Teknologi Informasi, Fakultas Teknik, Universitas Udayana, Bali, Indonesia | … |
| 2 | … | Program Studi Teknologi Informasi, Fakultas Teknik, Universitas Udayana, Bali, Indonesia | … |
| 3 (korespondensi) | … | Program Studi Teknologi Informasi, Fakultas Teknik, Universitas Udayana, Bali, Indonesia | … |

## Abstrak

Penggunaan komputer dalam waktu lama memunculkan tanda kelelahan yang dapat diamati secara visual, seperti mata terpejam lebih lama, frekuensi kedip abnormal, dan menguap. Sebagian besar penelitian deteksi kantuk berbasis visi komputer berfokus pada pengemudi, sedangkan sistem untuk pekerja komputer umumnya bergantung pada sensor tambahan atau pemrosesan di server. Penelitian ini mengusulkan Stress Buddy, sistem yang memantau indikator visual kelelahan melalui webcam dan berjalan sepenuhnya di perangkat pengguna tanpa menyimpan frame video. Sistem memadukan detektor YOLOv8n tiga kelas, landmark wajah MediaPipe, dan YOLOv8n-pose; lima indikator digabung menjadi skor 0–100 yang distabilkan dengan exponential moving average dan hysteresis, lalu disampaikan melalui karakter Virtual Buddy dengan pengendali frekuensi saran. Terhadap label hasil pra-anotasi otomatis, detektor mencapai mAP50 0,956 pada subjek uji yang tidak dilatih, dan akurasi keputusan mata per frame meningkat dari 0,832 menjadi 0,877 dibandingkan model awal (uji McNemar p < 0,001). Sistem berjalan pada 10,8–11,1 FPS dengan latensi umpan balik rata-rata 0,75 detik. Logika analisis juga dipindahkan ke versi web yang terbukti setara dengan versi Python, lalu dicoba oleh 30 responden. Dari 27 isian valid, skor System Usability Scale mencapai 74,4 (IK 95% 69,2–79,7), di atas rata-rata acuan 68; 89% responden menilai Buddy tidak mengganggu, dan skor rata-rata sesi berkorelasi dengan rasa lelah yang dilaporkan (ρ = 0,76). Namun, hanya 52% responden merasa level yang ditampilkan sesuai dengan perasaannya. Hasil ini menunjukkan bahwa pemantauan kelelahan berbasis webcam yang menjaga privasi dapat berjalan real-time dan diterima pengguna, meskipun validasi skor dalam pemakaian jangka panjang masih diperlukan.

**Kata kunci:** deteksi kelelahan; YOLOv8; MediaPipe; System Usability Scale; privacy by design; kesejahteraan digital

## Abstract

Prolonged computer use produces visually observable signs of fatigue, such as longer eye closures, abnormal blink rates, and yawning. Most vision-based drowsiness studies target drivers, while systems for computer workers usually rely on extra sensors or server-side processing. This study proposes Stress Buddy, a system that monitors visual fatigue indicators through a webcam and runs entirely on the user's device without storing video frames. It combines a three-class YOLOv8n detector, MediaPipe facial landmarks, and YOLOv8n-pose; five indicators are merged into a 0–100 score stabilised with an exponential moving average and hysteresis, and feedback is delivered by a Virtual Buddy character with rate-limited advice. Against automatically pre-annotated labels, the detector reached an mAP50 of 0.956 on an unseen subject, and per-frame eye-state accuracy rose from 0.832 to 0.877 compared with the initial model (McNemar p < 0.001). The system runs at 10.8–11.1 FPS with a mean feedback latency of 0.75 s. The analysis logic was also ported to a web version shown to be equivalent to the Python version, which 30 participants then tried. From 27 valid responses, the System Usability Scale score was 74.4 (95% CI 69.2–79.7), above the reference average of 68; 89% of participants found the Buddy not disruptive, and the mean session score correlated with self-reported fatigue (ρ = 0.76). However, only 52% felt that the displayed level matched how they felt. These results show that privacy-preserving webcam-based fatigue monitoring can run in real time and be accepted by users, although long-term validation of the score is still needed.

**Keywords:** fatigue detection; YOLOv8; MediaPipe; System Usability Scale; privacy by design; digital well-being

## Daftar pustaka (40 rujukan, gaya IEEE)

[1] A. L. Sheppard dan J. S. Wolffsohn, "Digital eye strain: prevalence, measurement and amelioration," BMJ Open Ophthalmology, vol. 3, no. 1, e000146, 2018.

[2] K. Kaur dkk., "Digital eye strain – a comprehensive review," Ophthalmology and Therapy, vol. 11, no. 5, hlm. 1655–1680, 2022, doi: 10.1007/s40123-022-00540-9.

[3] M. Rosenfield, "Computer vision syndrome: a review of ocular causes and potential treatments," Ophthalmic and Physiological Optics, vol. 31, no. 5, hlm. 502–515, 2011.

[4] C. Maslach dan M. P. Leiter, "Understanding the burnout experience: recent research and its implications for psychiatry," World Psychiatry, vol. 15, no. 2, hlm. 103–111, 2016.

[5] G. Sikander dan S. Anwar, "Driver fatigue detection systems: a review," IEEE Transactions on Intelligent Transportation Systems, vol. 20, no. 6, hlm. 2339–2352, 2019.

[6] M. Ramzan dkk., "A survey on state-of-the-art drowsiness detection techniques," IEEE Access, vol. 7, hlm. 61904–61919, 2019, doi: 10.1109/ACCESS.2019.2914373.

[7] Y. Albadawi, M. Takruri, dan M. Awad, "A review of recent developments in driver drowsiness detection systems," Sensors, vol. 22, no. 5, 2069, 2022.

[8] G. Giannakakis, D. Grigoriadis, K. Giannakaki, O. Simantiraki, A. Roniotis, dan M. Tsiknakis, "Review on psychological stress detection using biosignals," IEEE Transactions on Affective Computing, vol. 13, no. 1, hlm. 440–460, 2022, doi: 10.1109/TAFFC.2019.2927337.

[9] S. Koldijk, M. A. Neerincx, dan W. Kraaij, "Detecting work stress in offices by combining unobtrusive sensors," IEEE Transactions on Affective Computing, vol. 9, no. 2, hlm. 227–239, 2018.

[10] P. Schmidt, A. Reiss, R. Duerichen, C. Marberger, dan K. Van Laerhoven, "Introducing WESAD, a multimodal dataset for wearable stress and affect detection," dalam Proc. 20th ACM International Conference on Multimodal Interaction (ICMI), 2018, hlm. 400–408.

[11] A. Cavoukian, Privacy by Design: The 7 Foundational Principles. Toronto: Information and Privacy Commissioner of Ontario, 2009.

[12] T. Soukupová dan J. Čech, "Real-time eye blink detection using facial landmarks," dalam 21st Computer Vision Winter Workshop (CVWW), Rimske Toplice, 2016.

[13] D. F. Dinges dan R. Grace, "PERCLOS: A valid psychophysiological measure of alertness as assessed by psychomotor vigilance," Federal Highway Administration, Tech. Brief FHWA-MCRT-98-006, 1998.

[14] C. B. S. Maior, M. J. das C. Moura, J. M. M. Santana, dan I. D. Lins, "Real-time classification for autonomous drowsiness detection using eye aspect ratio," Expert Systems with Applications, vol. 158, 113505, 2020, doi: 10.1016/j.eswa.2020.113505.

[15] B. Reddy, Y.-H. Kim, S. Yun, C. Seo, dan J. Jang, "Real-time driver drowsiness detection for embedded system using model compression of deep neural networks," dalam Proc. IEEE Conference on Computer Vision and Pattern Recognition Workshops (CVPRW), 2017.

[16] M. Dua, Shakshi, R. Singla, S. Raj, dan A. Jangra, "Deep CNN models-based ensemble approach to driver drowsiness detection," Neural Computing and Applications, vol. 33, no. 8, hlm. 3155–3168, 2021.

[17] C.-H. Weng, Y.-H. Lai, dan S.-H. Lai, "Driver drowsiness detection via a hierarchical temporal deep belief network," dalam Asian Conference on Computer Vision (ACCV) Workshops, 2016, hlm. 117–133.

[18] R. Ghoddoosian, M. Galib, dan V. Athitsos, "A realistic dataset and baseline temporal model for early drowsiness detection," dalam Proc. IEEE/CVF Conference on Computer Vision and Pattern Recognition Workshops (CVPRW), 2019.

[19] S. Abtahi, M. Omidyeganeh, S. Shirmohammadi, dan B. Hariri, "YawDD: a yawning detection dataset," dalam Proc. 5th ACM Multimedia Systems Conference (MMSys), 2014, hlm. 24–28, doi: 10.1145/2557642.2563678.

[20] G. Giannakakis dkk., "Stress and anxiety detection using facial cues from videos," Biomedical Signal Processing and Control, vol. 31, hlm. 89–101, 2017.

[21] J. Brooke, "SUS: A 'quick and dirty' usability scale," dalam Usability Evaluation in Industry, P. W. Jordan, B. Thomas, B. A. Weerdmeester, dan I. L. McClelland, Ed. London: Taylor & Francis, 1996, hlm. 189–194.

[22] A. Bangor, P. T. Kortum, dan J. T. Miller, "An empirical evaluation of the System Usability Scale," International Journal of Human–Computer Interaction, vol. 24, no. 6, hlm. 574–594, 2008, doi: 10.1080/10447310802205776.

[23] J. R. Lewis, "The System Usability Scale: past, present, and future," International Journal of Human–Computer Interaction, vol. 34, no. 7, hlm. 577–590, 2018, doi: 10.1080/10447318.2018.1455307.

[24] A. Bangor, P. Kortum, dan J. Miller, "Determining what individual SUS scores mean: adding an adjective rating scale," Journal of Usability Studies, vol. 4, no. 3, hlm. 114–123, 2009.

[25] J. Sauro dan J. R. Lewis, Quantifying the User Experience: Practical Statistics for User Research, ed. ke-2. Cambridge, MA: Morgan Kaufmann, 2016.

[26] Z. Sharfina dan H. B. Santoso, "An Indonesian adaptation of the System Usability Scale (SUS)," dalam Proc. International Conference on Advanced Computer Science and Information Systems (ICACSIS), 2016, hlm. 145–148.

[27] P. Ekman dan W. V. Friesen, Facial Action Coding System: A Technique for the Measurement of Facial Movement. Palo Alto, CA: Consulting Psychologists Press, 1978.

[28] S. M. Mavadati, M. H. Mahoor, K. Bartlett, P. Trinh, dan J. F. Cohn, "DISFA: a spontaneous facial action intensity database," IEEE Transactions on Affective Computing, vol. 4, no. 2, hlm. 151–160, 2013.

[29] P. Lucey, J. F. Cohn, T. Kanade, J. Saragih, Z. Ambadar, dan I. Matthews, "The extended Cohn-Kanade dataset (CK+): a complete dataset for action unit and emotion-specified expression," dalam Proc. IEEE CVPR Workshops, 2010, hlm. 94–101.

[30] J. Redmon, S. Divvala, R. Girshick, dan A. Farhadi, "You only look once: unified, real-time object detection," dalam Proc. IEEE Conference on Computer Vision and Pattern Recognition (CVPR), 2016, hlm. 779–788.

[31] J. Terven, D.-M. Córdova-Esparza, dan J.-A. Romero-González, "A comprehensive review of YOLO architectures in computer vision: from YOLOv1 to YOLOv8 and YOLO-NAS," Machine Learning and Knowledge Extraction, vol. 5, no. 4, hlm. 1680–1716, 2023, doi: 10.3390/make5040083.

[32] G. Jocher, A. Chaurasia, dan J. Qiu, Ultralytics YOLOv8, versi 8.0.0, 2023. [Daring]. Tersedia: https://github.com/ultralytics/ultralytics

[33] T.-Y. Lin dkk., "Microsoft COCO: common objects in context," dalam Proc. European Conference on Computer Vision (ECCV), 2014, hlm. 740–755.

[34] C. Lugaresi dkk., "MediaPipe: a framework for building perception pipelines," arXiv:1906.08172, 2019.

[35] Y. Kartynnik, A. Ablavatski, I. Grishchenko, dan M. Grundmann, "Real-time facial surface geometry from monocular video on mobile GPUs," arXiv:1907.06724, 2019.

[36] Q. McNemar, "Note on the sampling error of the difference between correlated proportions or percentages," Psychometrika, vol. 12, no. 2, hlm. 153–157, 1947.

[37] T. G. Dietterich, "Approximate statistical tests for comparing supervised classification learning algorithms," Neural Computation, vol. 10, no. 7, hlm. 1895–1923, 1998.

[38] E. B. Wilson, "Probable inference, the law of succession, and statistical inference," Journal of the American Statistical Association, vol. 22, no. 158, hlm. 209–212, 1927.

[39] ONNX Runtime developers, ONNX Runtime, 2021. [Daring]. Tersedia: https://onnxruntime.ai

[40] L. J. Cronbach, "Coefficient alpha and the internal structure of tests," Psychometrika, vol. 16, no. 3, hlm. 297–334, 1951.
