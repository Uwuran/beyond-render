# Demo Beyond — Tiruan Grammar Gaya 3D (Referensi Laron) — Subjek: Iceberg

Komposisi: `IcebergCrossSection` di `src/Iceberg.jsx` (proyek beyond-render).
Target: ±18 dtk, 1080×1920, 30 fps. Demo arah kandidat standar visual
Beyond pasca-gerbang-kualitas — WAJIB memenuhi daftar perbaikan audit
2026-12-05 (aksi-hero per beat, lantai amplitudo, gerbang beku ketat,
hukum jeda VO, VO per-take, kuota FX terikat kata, lintasan perpaduan,
satu sistem teks per zona, konsistensi medium, reaksi campuran).

## Pemetaan gaya (alat referensi → implementasi kita)

| Alat di video referensi (laron, 3D CGI) | Implementasi 2D kita (Remotion + pelat lukis) |
|---|---|
| Split cross-section: dunia permukaan + sarang bawah tanah dalam SATU frame | Pelat cross-section lukis (plate-cross): strip permukaan hangat di atas garis air + massa es bawah air raksasa dalam satu frame; dibangun ≥3 lapisan kedalaman (dunia permukaan / pita garis air / massa bawah air) |
| Kamera berjalan kontinu, adegan disambung gerak kamera, bukan potongan | Penurunan (descent) pada pelat cross yang diskalakan: translasi vertikal kecepatan konstan + lapisan partikel (gelembung, marine snow) bergerak lebih cepat = perjalanan paralaks nyata antar-beat tanpa hard cut di B2→B3 |
| Hero makro: makhluk besar, detail, depth-of-field dangkal | Pelat makro dinding es bawah air (plate-deep) memenuhi frame sebagai elemen hero di lapisan paralaks sendiri; retakan merambat sebagai aksi hero |
| Hook fenomena sehari-hari → mekanisme → reveal skala → beat manusiawi → ending loop ke gambar pembuka | Hook "berg berbohong soal ukurannya" → mekanisme fraksi 1/10 + dinding 200 kaki → reveal skala kapal menjadi mainan → payoff reframe → frame terakhir = framing garis air frame 1 (objek bookend: ujung berg di garis air) |
| Grade sinematik hangat | Pergeseran grade hangat→dingin mengikuti penurunan: permukaan sunset amber → teal → biru dalam; overlay gradien Remotion mengikuti progres descent |
| Caption frasa putih polos, sinkron kata sempurna | Sistem caption KITA tetap: Montserrat ExtraBold, highlight kuning pada frasa yang diucapkan, pop spring; grid frasa dari token whisper file final, 100% tergambar |

Batas jujur: ini tiruan GRAMMAR, bukan renderer — tidak ada geometri 3D
sejati, tidak ada depth-of-field optik; kedalaman disimulasikan dengan
lapisan paralaks + skala + kabut warna (aerial perspective) pada pelat.

## Naskah final (48 kata, 5 kalimat, tenses kini, satu angka pasti)

1. "This iceberg is lying about its size." (7)
2. "Above the water floats just one tenth of it." (9)
3. "Below, a frozen wall sinks two hundred feet into the dark." (11)
4. "And beside it, a cruise ship shrinks into a toy." (10)
5. "The tip was never the iceberg. The iceberg is what's hiding." (11)

Detail mustahil kalimat 1 + frame 1 (berg "berbohong" — fraksi yang
terlihat adalah umpan); payoff ditahan sampai kalimat 5 (80–92%).
Kerangka pilar: promise = the tip / the wall / the ship; reframe =
kalimat 5; bookend = ujung berg di garis air.

## Peta beat (timing final dari token whisper VO; kamera kecepatan konstan)

- **B1 Hook (S1)** — plate-waterline. Frame 1 = Half-Reveal: ujung di atas
  garis air + bahu massa terlihat di bawahnya. Aksi hero: gelombang
  membengkak melintasi pita garis air + pantulan ujung bergetar (≥15%
  tinggi frame). Aksen: sub-hit pada "lying".
- **B2 Fraksi (S2)** — plate-cross, penurunan mulai. Aksi hero: pita
  permukaan menyapu keluar frame ke atas saat kamera tenggelam; braket
  L2 menggambar fraksi di atas air ("1/10"). Gelembung naik (lapisan
  partikel paralaks). Aksen: whoosh pada penyeberangan garis air.
- **B3 Dinding (S3)** — plate-deep (makro hero). Aksi hero: retakan
  merambat melintasi dinding (garis cahaya tumbuh ≥15% frame) + marine
  snow tenggelam. Anotasi L2 pengukur kedalaman "200 FT" menggambar.
  Aksen: geraman retak pada "sinks".
- **B4 Skala (S4)** — plate-wide, pull-back. Aksi hero: kapal (elemen
  terpisah ber-alpha) berlayar masuk di samping berg, kecil, dengan
  wake; braket perbandingan ukuran menggambar. Aksen: klakson kapal
  jauh pada "ship" + riser ke reveal.
- **B5 Payoff + loop (S5)** — kembali ke framing plate-waterline frame 1
  (loop rhyme). Aksi hero: massa bawah air berdenyut cahaya sekali pada
  "hiding". Musik resolve di frame terakhir. Aksen: shimmer pada "hiding".

## Paspor pencahayaan (diambil dari pelat dengan PIL sebelum menggambar)

Sumber tunggal permukaan: matahari rendah di kiri (amber hangat);
bawah air: cahaya hanya dari atas (shaft teal), okupansi bayangan
tumbuh dengan kedalaman. Alokasi palet 60/30/10 per pelat tertulis di
prompt generasinya; elemen depan (kapal) menerima wash dingin + rim
amber di garis permukaan sesuai paspor.

## Audio

- VO: Charon, resep v2 — per kalimat, atempo per-take = 155/wpm terukur
  (clamp 0,92–1,22), kalimat hook 2 take dipilih skor kelincahan, model
  dicatat per take, jeda antar-kalimat seragam 0,30 dtk, rantai kejelasan
  sekali, encode tunggal 192k di mix.
- Musik: "Aphelion" — Scott Buckley (CC BY 4.0; atribusi wajib di
  deskripsi bila dipakai untuk upload: "Aphelion by Scott Buckley –
  released under CC-BY 4.0. www.scottbuckley.com.au"). Tidak dipakai di
  Ep13–15 (anti-slop: Dark Fog/Skye Cuillin/Long Note Three).
- Bed: ombak (ocean-waves-commons, CC BY 3.0) di beat permukaan,
  rumble dalam di beat dalam; musik sidechain-duck ke VO + dip terukur
  pada reveal B4 (reaksi campuran, perbaikan #10).
- Aksen kritis (≥ +4 dB RMS-diff, audit encode final metode kembar):
  sub-hit@"lying", retak@"sinks", klakson@"ship", shimmer@"hiding".

## Gerbang QC (MATA RICKY + audit)

WPM final 140–170; diff transkrip file final ≥95% (nama/angka persis);
grid frasa 100%; gerbang beku ketat (median bergulir 1 dtk ≥1,0 di
semua titik); median per beat dilaporkan; kata pendaratan hook ≤3,0 dtk;
audit teks resolusi penuh (zona caption ≠ zona anotasi); strip 6 fps
dibaca untuk beat kunci; frame 1 vs frame terakhir dibandingkan (loop).

## Hasil produksi + QC terukur (2026-12-05, file final GitHub Actions run 47513848658)

- Render: GitHub Actions Uwuran/beyond-render, run 47513548437 (run 1) +
  47513848658 (run 2, final). Run 2 = run 1 + mix pra-kompensasi.
- File final: 1080×1920, 30 fps, tepat 624 frame (20,8 dtk — VO pada pace
  resep berjalan 19,87 dtk sehingga durasi total 20,8 dtk, di atas target
  ±18 dtk; dilaporkan apa adanya).
- VO (file final, whisper base.en): 144,9 wpm; diff transkrip vs naskah
  0,968 (residu = normalisasi angka "200 feet" oleh whisper).
- Kata kunci vs peristiwa gambar di file final: lying 1,20 (boom 1,22),
  tenth 5,28 (chip 5,27), sinks 8,54 (retakan berjalan), ship 12,98
  (klakson 12,92), hiding 19,16 (glow mulai 19,13) — semua ≤0,06 dtk.
- Grid frasa: 16/16 chunk tergambar saat diucapkan (strip B1–B5 dibaca).
- Gerbang beku ketat (audit frame-diff file final): median rolling-1s
  minimum 1,00 (jendela 11,27 dtk, di sambungan B3→B4) — LULUS, margin
  tipis di satu jendela itu. Median per beat: B1 1,07 / B2 7,57 /
  B3 2,67 / B4 1,23 / B5 3,19; global 2,22.
- Aksen (audit encode final pada mix): boom@lying +6,2 dB, crack@sinks
  +4,6 dB, horn@ship +7,0 dB, shimmer@hiding +8,5 dB (jendela tetap) —
  semua ≥ +4 dB. Mix −18,84 LUFS / TP −1,5 (crest factor material
  mengikat; di bawah ideal −14, dilaporkan jujur).
- DRIFT AUDIO RENDER CHUNKED — temuan + obat: run 1 molor progresif
  (korelasi silang vs mix: +0,27 dtk @13 dtk, +0,36 dtk @19,4 dtk;
  rasio panjang audio 1,01744). Obat: mix dipra-kompensasi atempo
  1,01744 (mix-comp.wav, 20,446 dtk) → run 2 residu lag +0,03/−0,00/
  +0,03 dtk. Kompensasi ini langkah standar baru untuk render chunked.
- Musik: "Aphelion" — Scott Buckley, CC BY 4.0 (atribusi wajib di
  deskripsi bila demo ini kelak diunggah; tidak dipakai di Ep13–15).
- Pelajaran produksi: (1) pelat lukis yang mulus memberi diff rendah —
  beat permukaan butuh pembawa gerak area-besar (pita gelombang, caustics,
  sapuan cahaya), bukan hanya partikel; (2) overlay peristiwa fisik
  (retakan) WAJIB hidup di bidang scene agar menempel ke pelat saat
  kamera bergerak — HUD hanya untuk grafis ukur; (3) kamera easeInOut
  menciptakan jendela sub-gerbang — perjalanan kecepatan konstan menang.

## Revisi caption v2 (perintah Ricky 2026-12-05, spec final didelegasikan ke Farland)

- Font: Montserrat ExtraBold 46 → 34 px (−26%; efektif di layar 69 → 51 px
  karena stage 720×1280 diskalakan 1,5×).
- Pill: abu-abu asap GELAP rgba(28,28,32,0.58) di belakang seluruh frasa,
  radius 12, padding 7×16, boxShadow 0 2px 12px rgba(0,0,0,0.45).
- Teks putih #FFFFFF TANPA outline; penekanan kata yang diucapkan lewat
  luminansi: lapisan frost rgba(255,255,255,0.20) pada kata aktif, kata
  yang belum diucapkan pada opasitas 82%. Pop spring dipertahankan.
- Teks caption = teks chunk kanonis; timing per kata dari TOKENS.words
  dengan alignment sekuensial (memperbaiki token '200' whisper yang
  menggabungkan "two hundred" + drift lintas batas chunk).
- Render: GitHub Actions run 47515582541 (chunk 8, CRF 18), mix-comp
  dipakai ulang persis. Verifikasi file final: 624 frame 1080×1920;
  offset kata kunci identik v1 (lying 1,20 / tenth 5,28 / sinks 8,54 /
  ship 12,98 / hiding 19,16 — Δ 0,00 dtk); gerbang beku lulus (median
  rolling-1s minimum 1,02 ≥ 1,0; v1 = 1,00); audit teks 16/16 chunk
  bersih, nol tumpang-tindih dengan anotasi L2.
- Deliverable: ~/workspace/your_files/demo-beyond-gaya-3d-v2.mp4 +
  demo-beyond-gaya-3d-v2-ringan.mp4 (720p).
