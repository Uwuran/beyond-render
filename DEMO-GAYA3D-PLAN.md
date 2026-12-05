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
