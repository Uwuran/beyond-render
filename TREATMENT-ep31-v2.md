# TREATMENT — Beyond Ep31 v2: Lake Nyos, Visual Investigation (ASLI)

**Status:** TREATMENT (langkah 1). **Topik:** Lake Nyos, 21 Agustus 1986, Kamerun.
**Gaya:** lemo-opuscar `visual-investigation`, diimplementasi ASLI di Remotion 1080×1920.
**Konteks:** v1 DITOLAK Ricky 2026-12-12 — bukan Visual Investigation (hanya sisipan Monoun
yang greyscale; sisanya lukisan warna penuh gaya-3D + chip tanggal). Akar kesalahan: brief v1
menyuruh mempertahankan lukisan warna. **Brief ini membalikkan itu: TIDAK ADA lukisan warna
sebagai adegan. Semua visual = foto arsip nyata (greyscale) + peta nyata (greyscale) +
bukti yang DIGAMBAR dengan kode (schematic, chart, dot matrix, plan) + kartu dokumen
typeset. Satu-satunya warna di frame adalah merah #FF4A2E, dan hanya untuk here/now/match.**

## 0. Invariant yang mengikat (STYLE.md §1–§9 — dibaca seluruhnya 2026-12-12)

- **Sumber bertemu di satu momen.** Payoff tiap section = 2+ sumber independen menunjuk tempat/detik yang sama.
- **Satu jam, dibaca di dalam gambar.** Timestamp di tiap bukti, playhead di chart, stopwatch `T+` di detik penentu, skala jam berubah per section (hari → jam → menit → detik → hari). TIDAK ADA timeline band permanen di bawah frame.
- **Satu temuan per layout. Sedikit kata per frame.** Heading adalah bagian layout, bukan header halaman.
- **Ketidakpastian DIGAMBAR, bukan minta maaf.** `≈`, *inferred*, *schematic*, kotak dashed. Known dan unknown kolom terpisah. Sumber yang belum mulai TIDAK tampil (muncul terlambat di kolomnya) — TIDAK ADA kotak kosong "no footage".
- **Restraint.** TIDAK ADA slow-mo bencana, TIDAK ADA musik yang menyuruh merasa, api hanya di dalam frame bukti, korban = dot + angka. TIDAK ADA SFX di kematian.
- **Warna:** ground `#0B0C0E`, panel `#141619`, hairline `#2E3238`, teks `#ECEAE4`, sekunder `#8B9097`, tick/uncertain `#4A4F57`, **satu aksen merah `#FF4A2E`** (hanya: lingkaran, playhead, highlight, ✓, zona konvergensi, kolom unresolved, strike-through). Kartu kertas `#E4E0D4`, tinta `#1D1D1B`. Sumber GREYSCALE: `grayscale(1) contrast(1.22) brightness(0.94)`; kertas `grayscale(1) contrast(1.05) brightness(0.86)`. TIDAK ADA warna lain.
- **Gerakan:** hard cut + white flash 3–4 frame; TIDAK ADA yang terbang/memantul/scale-pop; **KAMERA TIDAK PERNAH BERGERAK** (slow push ≤1,06× di dalam panel foto saja); layout berganti lewat cut. Ada perubahan minimal tiap 1 detik; hold hanya untuk verdict.
- **Type:** temuan Montserrat ExtraBold; tag/timecode/tick IBM Plex Mono 400/600; kutipan Source Serif 4 Italic. Source tag = chip 6×12 + `type · source` mono, ≤12 karakter, tepat di atas framenya. TIDAK ADA eyebrow label, nomor arsip, footnote yang tidak dibutuhkan beat itu.
- **Subtitle:** zona bawah frame, satu baris per cue (kalimat panjang = dua cue), STATIS selama cue, masuk lewat cut — BUKAN kinetic pop. Font 57 px Montserrat ExtraBold (em-box ≥57 px = RS7 ≥5,2% dari lebar 1080).
- **Suara (§7):** bed low D (contrabass/cello) ~30 dB di bawah VO; tick pendulum 0,5 dtk di section skala-menit, 1 tick per detik event di timed run (aksen tiap 5); pizzicato ostinato pelan Dm–B♭–Gm–A di section lambat; foley kertas/shutter/Morse/rewind sweep; SATU deep thump di momen impact lalu nyaris sunyi. **TIDAK ADA skor emosional (Scott Buckley dkk. DILARANG di sini).** VO tenang dan datar — Charon dulu, fallback Kokoro `am_michael` (§7 menyebut `am_michael`). −14 LUFS, TP ≤ −1 dBTP.
- **Lisensi sumber:** HANYA public domain, CC0, CC BY. CC BY-SA dan "no known restrictions" DILARANG. Semua sumber dicatat di SOURCES-ep31-v2.md (file, author, lisensi + URL, halaman sumber). Fakta di FACTS.md (klaim → URL → kutipan).

## 1. Tiga kandidat struktur (§13) — dan pilihan

### A. Cold-open rewind — DIPILIH
Buka pada frame penentu yang dibekukan (foto aftermath USGS 1986), lingkari, lalu rewind
12 jam ke 21 Agustus 21:00, bangun ulang kronologi sumber demi sumber, tutup dengan
evidence map + known/unresolved. **Alasan:** hook 3 detik terkuat (foto nyata, bukan
lukisan); memakai dua native move (rewind cold open + evidence map); skala jam berubah
3× (hari → jam → detik → hari) sehingga jamnya terasa; ending kembali ke frame pembuka
yang kini teranotasi penuh (§13: ending ketiga).
**Risiko:** rewind 3 detik memakan durasi — dijaga dengan clock yang menghitung mundur
cepat + rewind sweep, tanpa narasi tambahan.

### B. Satu pertanyaan ("Dari mana datangnya si pembunuh?") — DITOLAK
Dijawab sumber demi sumber (Monoun → tes air → CO₂ di dasar → overturn → awan). Struktur
ini paling rapi secara logika, tapi: (1) butuh build-up pertanyaan yang lambat — hook 3
detiknya lebih lemah dari foto aftermath; (2) berisiko terasa linier seperti v1 (resep
misteri biasa + chip tanggal). Elemen baiknya (sumber demi sumber) tetap dipakai di dalam
struktur A, section C–D.

### C. Strict clock (T−12 jam → T+1 jam) — DITOLAK
Paling "VI-murni", tapi malam itu hampir TIDAK PUNYA sumber bertimestamp presisi: yang
pasti hanya rumble ≈21:00–22:00 (kesaksian) dan penemuan saat fajar. Strict clock akan
memaksa presisi yang tidak ada — tepatnya pitfall §9 (inference passed off as fact).
Sebagai gantinya, skala jam BERUBAH per section (hari → jam → detik → hari) dan detik
T+ hanya berjalan di atas REKONSTRUKSI SKEMATIK yang diberi label `schematic`.

## 2. Naskah v2 (draft — 13 kalimat, 143 kata, target 60 detik)

1. "On August 22, 1986, this photograph was taken at Lake Nyos, in Cameroon." (13)
2. "The water had turned red. 1,746 people were dead." (9)
3. "They died in their sleep. No wounds. No struggle." (9)
4. "Twelve hours earlier, the lake looked peaceful." (7)
5. "Witnesses heard a rumble, like thunder — then nothing." (8)
6. "Two years before, Lake Monoun killed 37 people the same way." (11)
7. "Scientists tested the water. Only one gas was in it: carbon dioxide." (12)
8. "For centuries, gas had dissolved in the deep water, held down by pressure." (13)
9. "That night, the lake turned over. The gas burst out — 100,000 tonnes at once." (14)
10. "The cloud slid down the valleys. Everything within 25 kilometres stopped breathing." (12)
11. "A limnic eruption. A lake exploding from the inside." (9)
12. "What tipped it over — a landslide, a tremor, or nothing at all — is still unknown." (15)
13. "Known, and unknown — on one map. What do you think happened?" (11)

**Total 143 kata.** Pada 155 wpm ≈ 55,4 dtk + 12 jeda × 0,18 dtk ≈ 57,6 dtk — muat 60 dtk
dengan ~2,4 dtk untuk hold evidence map di akhir. Bila VO terukur >60 dtk, potong S13
menjadi "Known, and unknown — on one map." (kalimat tanya pindah ke pinned comment).
Perbedaan vs v1: kalimat 1 menunjuk FOTO-nya ("this photograph was taken") — hook-nya
adalah bukti, bukan klaim; kalimat 3 dipadatkan; kalimat 13 memanggil evidence map.

## 3. Beat map (durasi dari VO — komposisi digerakkan tokens/sentenceBounds seperti v1)

| § | Skala jam | Kalimat | Layout (vertikal 1080×1920) | Sumber | Native move |
|---|---|---|---|---|---|
| A | HARI | S1–S2 | **Satu frame bukti besar.** Foto P1 full-bleed dalam panel hairline 1 px; chip timestamp `22 AUG 1986 — DAWN` (mono, kiri atas); source tag `PHOTO · USGS`; readout besar `1,746 DEAD` | P1 (USGS 1986) | Freeze + lingkaran merah 2,5 px digambar searah jarum jam mengelilingi air danau + leader + label tebal `RED WATER — IRON` |
| B | HARI→JAM | S3 | **Rewind card.** Ground gelap; readout jam menghitung mundur `22 AUG DAWN → 21 AUG 21:00`; scan lines di atas frame; tanpa foto (jamnya yang bercerita) | — (jam + sweep) | Rewind cold open: sweep + clock mundur; hard cut ke §C |
| C | JAM | S4–S6 | **Three-row sync grid** (adaptasi vertikal dari three-column sync grid): stopwatch band horizontal di atas (`21:00 → DAWN`); tiga baris bertumpuk, tiap baris satu sumber, cut-in dengan white flash saat sumbernya mulai; garis sync merah horizontal (dashed) melintasi baris di momen rumble. Baris 1: SCHEMATIC danau tenang sebelum overturn — digambar kode, label `SCHEMATIC — THE LAKE BEFORE` (TIDAK ADA foto yang jujur bisa mengklaim "12 jam sebelumnya": P2 adalah foto pasca-bencana, P3 adalah 1992). Baris 2: kartu kertas kutipan Nkwain (lihat §5). Baris 3: P7 (citra satelit Monoun, kecil) `15 AUG 1984` | Schematic kode, kartu kutipan, P7 (SAT) | Hard sync point: rumble = sync point ketiga sumber; baris menyala kiri-ke-kanan seiring jam berjalan |
| D | MENIT | S7–S8 | **Document strip + schematic.** Atas: strip dokumen — kartu laporan typeset `CO₂ — ONLY GAS DETECTED`, garis penentu di-highlight merah (wipe kiri→kanan). Bawah: schematic penampang danau (digambar kode, label `SCHEMATIC`): lapisan atas pucat, lapisan dalam gelap + gelembung CO₂ + panah tekanan; angka gas `≈100,000 t` | Dokumen typeset; schematic kode | Highlight wipe; evidence → model link (garis dashed merah dari kartu ke zona schematic) |
| E | DETIK | S9–S10 | **T+ stopwatch + data chart + plan.** Atas: schematic penampang yang sama, stopwatch `T+0.0s` merah di atasnya; freeze + white flash di T+0; lingkaran merah + loupe ×2 dari piksel schematic yang sama (kolom gelembung). Tengah: data chart (timeline event 21:00 → fajar) dengan playhead merah + sumbu waktu. Bawah: map→plan — klip satelit V1 (NASA SVS zoom-in, trim ~5 dtk terakhir: region → danau) lalu hard cut ke plan skematik — peta + ring 25 km + desa Nyos/Kam/Cha/Subum + zona merah awan gas | Schematic kode; chart kode; V1 clip + plan kode + P6 Landsat sebagai locator inset | Freeze-circle-magnify (THE move gaya ini); chart playhead; map → plan; SATU deep thump di T+0, lalu nyaris sunyi; tick 1/detik event |
| F | HARI | S11–S13 | **Verdict + known/unresolved + evidence map.** (a) kartu verdict `LIMNIC ERUPTION` + schematic kecil; (b) dua kolom bertumpuk: KNOWN ✓ (limnic eruption / CO₂ / 1,746 dead / Monoun 1984) dan UNKNOWN ? border dashed (trigger: landslide? tremor? nothing?); (c) evidence map: P6 Landsat + plan skematik + thumbnail P1/P2/P7 + link merah konvergen ke zona danau; (d) dot matrix 1,746 dot (red open rings) + angka besar. Hold ≥2,5 dtk, semua item utuh di frame. Frame terakhir = frame pembuka P1, kini teranotasi penuh | P6, schematic, P1/P2/P7 thumbs, dot matrix | Known/unresolved; dots for people; evidence map; loop-back ke frame pertama yang teranotasi |

## 4. Adaptasi vertikal — aturan umum (gaya ini aslinya 1920×1080 landscape)

- Margin 48 px kiri/kanan; konten y 48–1700; subtitle y ≈1720–1860; TIDAK ADA strip timeline di bawah.
- Five-source board → grid 2 kolom: baris atas 2 frame bukti, baris tengah 1 frame + 1 dokumen, baris bawah schematic full-width. (Dipakai di §F evidence map sebagai thumbnail row.)
- Three-column sync grid → tiga BARIS bertumpuk + stopwatch band horizontal + garis sync horizontal. (Dipakai §C.)
- Evidence map → tumpukan vertikal: plan (atas) → mini timeline broken-axis → schematic → thumbnail row (bawah), link merah konvergen ke zona danau. (Dipakai §F.)
- Data chart + playhead → panel full-width, playhead garis vertikal merah bergerak kiri→kanan, readout `T+` di atasnya. (Dipakai §E.)
- Known/unresolved → dua blok bertumpuk (KNOWN atas, UNKNOWN bawah, border dashed), teks mono kecil. (Dipakai §F.)
- Dots for people → panel dot matrix full-width (grid ±42×42 ≈ 1.764 sel, 1.746 diisi merah). (Dipakai §F; juga angka besar di §A.)
- Map → plan → Landsat P6 sebagai locator inset (push ≤1,06× di dalam panel saja), lalu cut ke plan skematik (posisi, ring 25 km, titik kamera, view cone). (Dipakai §E–F.)
- Foto arsip: tampil apa adanya dalam panel (aspect asli dipertahankan, `cover` hanya di dalam panel, TIDAK PERNAH di-stretch); push ≤1,06× diizinkan di dalam panel; kamera tidak pernah bergerak.

## 5. Dokumen & kutipan (typeset oleh kode — BUKAN hasil generate, BUKAN foto palsu)

- **Kartu kesaksian (§C, baris 2):** kartu kertas `#E4E0D4`, tinta `#1D1D1B`, kutipan ASLI Joseph Nkwain (Subum): *"I could not speak. I became unconscious."* — highlight merah (multiply α≈0,6, wipe kiri→kanan) pada `I COULD NOT SPEAK`; tag `TESTIMONY · SUBUM`; label kecil `transcription` (kutipan dari wawancara yang dikutip Wikipedia — sumber di FACTS.md).
- **Kartu laporan (§D):** typeset `WATER TEST — CO₂ ONLY GAS DETECTED`; garis penentu di-highlight merah; tag `REPORT · USGS` (temuan CO₂ dari sampel air danau — sumber di FACTS.md).
- **Kartu verdict (§F):** `LIMNIC ERUPTION` + satu baris `LAKE OVERTURN — GAS RELEASED`.
- TIDAK ADA dokumen yang dipalsukan sebagai scan: semua kartu typeset jelas-jelas, dan klaim yang belum terukur diberi `≈` / `schematic` / `inferred` di layar.

## 6. Sumber visual (slot — file + lisensi di SOURCES-ep31-v2.md)

| Slot | File | Lisensi | Dipakai |
|---|---|---|---|
| P1 | Lake Nyos 1986 001.jpg (USGS, Lockwood) | PD | §A decisive frame, §F thumbnail + loop-back. KOREKSI dari inspeksi visual: air danau di foto ini kuning-kecokelatan keruh (tan), BUKAN merah menyala — "merah" adalah perubahan warna yang terdokumentasi (besi teroksidasi); di grade greyscale hal ini tidak terlihat. Label lingkaran tetap `RED WATER — IRON` (fakta terverifikasi), bukan deskripsi warna foto. Ada watermark USGS kecil — singkirkan lewat crop/posisi di komponen (STYLE.md §2: hapus watermark sumber). |
| P2 | Nyos Lake.jpg (USGS, Lockwood) | PD | Aerial danau cokelat keruh PASCA-bencana — BUKAN gambar "tenang". Dipakai §F evidence-map thumbnail + five-source board (establishing shot), BUKAN §C baris 1. |
| P3 | Lake Nyos 1992 001.jpg (USGS, Evans) | PD | Danau tenang 6 tahun kemudian (dua pria di kano bambu). §F thumbnail "AFTER — 1992". |
| P4 | Lake Nyos 2001.jpg (USGS, Evans) | PD | **TIDAK DIPAKAI di film** — foto komposit (frame utama + inset semburan). Tercatat di SOURCES.md sebagai acquired-but-unused. |
| P5 | Lake nyos co2 vent.jpg (USGS, Evans) | PD | §F evidence map (vent/degassing — "AFTER — DEGASSING"). |
| P6 | Lake Nyos from Landsat, 2014.jpg (NASA) | PD | §E–F map/locator (citra satelit berlabel + skala 1 km + panah utara — label asli adalah bagian bukti). |
| P7 | Lake Monoun.jpg | PD | **CITRA SATELIT, sangat low-res/blur (320×238)** — hanya sisipan KECIL §C baris 3 (preseden 1984), tag `SAT · 1984`, jangan full-frame. §F thumbnail kecil. |
| P8 | Cow killed by Lake Nyos gasses.jpg (USGS, Lockwood) | PD | §F five-source board, frame kecil (bukti gas membunuh — keputusan editorial, dicatat di laporan; veto bila Ricky menolak). Grafis (sapi mati + bangkai di latar) — tampil singkat, kecil, berkonteks. |
| V1/V2 | NASA SVS-2348/2349 (zoom satelit) | PD (NASA) | §E map→plan — bila frame-nya terverifikasi Nyos; bila tidak, diganti P6 |
| MAP | Peta skematik Kamerun (digambar kode) | — (gambar sendiri, label `schematic`) | §E–F plan: Nyos + Monoun (≈100 km SE) + ring 25 km + desa |

**DITOLAK:** `Monoun.jpg` (CC BY-SA 4.0); semua plate lukisan AI v1 (aftermath.jpg, cloud.jpg, cross-section.jpg, lake-dusk.jpg, monoun.jpg, overturn.jpg, pipes.jpg, silent-street.jpg, volcano.jpg, water.jpg) — TIDAK DIPAKAI sebagai adegan; schematic penampang digambar ulang dengan kode.

## 7. Fakta yang dipakai (detail + kutipan di FACTS.md)

- 21 Agu 1986, Lake Nyos, Kamerun barat laut — limnic eruption; 1.746 tewas, 3.500 ternak, 845 luka.
- ~100.000–300.000 ton CO₂; awan naik ~100 km/jam lalu turun (CO₂ lebih berat dari udara); mematikan dalam radius 25 km; desa Nyos, Kam, Cha, Subum; ~4.000 mengungsi.
- Pemicu TIDAK diketahui: longsor (diduga mayoritas), erupsi vulkanik kecil, air hujan dingin, atau tanpa pemicu eksternal (reaksi berantai gelembung).
- Air danau berubah merah pekat (besi dari dalam teroksidasi); permukaan turun ~1 m; kolom air/busa ~100 m; gelombang ≥25 m; pohon tumbang.
- Bau mesiu / telur busuk (SO₂/H₂S di atas ambang bau); CO₂ satu-satunya gas yang terdeteksi di sampel air.
- Monoun, 15 Agu 1984: fenomena sama, 37 tewas, ~100 km tenggara Nyos.
- Pipa degassing sejak 2001; Nyos + Monoun = dua limnic eruption tercatat dalam sejarah modern.
- Waktu: malam 21 Agu, rumble ≈21:00–22:00 (kesaksian) — DITANDAI `≈` di layar; detik overturn T+ adalah REKONSTRUKSI skematik, bukan jam terukur.

## 8. Cek diri sebelum serah (Farland memverifikasi frame sendiri)

1. Tiap frame: apakah SEMUA piksel foto greyscale + satu-satunya warna merah #FF4A2E? (Contact sheet + still tiap beat.)
2. Apakah jam terbaca di dalam gambar di tiap section (timestamp / stopwatch / playhead)?
3. Apakah freeze-circle-magnify TERLIHAT (freeze + flash + lingkaran digambar + loupe)?
4. Apakah kamera benar-benar tidak bergerak (hanya push ≤1,06× di dalam panel)?
5. Apakah ada lukisan warna yang lolos? (Jawaban harus: tidak ada.)
6. Apakah korban hanya dot + angka (tidak ada mayat/badan grafis, tidak ada foto sapi yang dominan)?
7. Apakah subtitle statis + terbaca (RS7 ≥5,2%)?
8. Apakah musik emosional nol (hanya drone + tick + pizzicato + foley)?

## 9. Yang TIDAK dilakukan di v2 ini

- Tidak memakai ulang naskah v1 mentah-mentah (ditulis ulang — lihat §2).
- Tidak memakai VO am_adam (fallback = am_michael, sesuai §7).
- Tidak memakai musik Scott Buckley / Kevin MacLeod.
- Tidak memakai kinetic caption (subtitle statis VI).
- Tidak memakai gerakan kamera sinematik (dolly/crane/arc/tracking) — dilarang gaya ini.
- Tidak mengklaim "Visual Investigation" sebelum frame diperiksa sendiri.
