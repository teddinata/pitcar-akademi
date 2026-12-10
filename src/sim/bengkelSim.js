// Simulasi Kepala Bengkel: satu shift 08:00-17:00 dengan jam yang berjalan terus, satu menit per langkah.
// Alur tiap mobil: disambut SA, part disiapkan Admin Part, dikerjakan di lift, cek akhir, serah terima, lalu ulasan.
// Skenario tiap hari tetap (tanpa acak) supaya semua kandidat mendapat situasi yang sama persis pada hari yang sama.
// Jam berhenti selama ada kejadian yang belum dijawab, jadi kecepatan membaca tidak ikut dinilai.
// Fungsi di sini murni terhadap state (tanpa Vue), supaya bisa diuji dan disimpan ke localStorage.

import { AHLI, hariPekan, JENIS_MOBIL, KEJADIAN_PEKAN, MOBIL_PEKAN } from './pekan.js'
import { jawabanAkhir, jawabPembuka, kecil, mauTerima, PEMBUKA, susunTawaran } from './tawaran.js'

export const VERSION = 'sim-kabeng-6'
export const BUKA = 8 * 60
export const TUTUP = 17 * 60
export const LIFT = 6
export const LAMA_CEK = 20
export const LAMA_TERIMA = 6
export const LAMA_PART = 6
export const LAMA_SERAH = 6
export const BAY = 2
// Lama Kepala Bengkel mendampingi sampai pekerjaan di atas level mekaniknya dianggap aman.
const LAMA_DAMPINGI = 15

// Hari Kepala Bengkel di luar lantai bengkel: bangun, brief, istirahat, lembur, tidur.
export const BANGUN = 6 * 60 + 45
export const LAMA_BERANGKAT = 60
export const SELANG_TUNDA = 15
export const MAKS_TUNDA = 3
export const LAMA_TOPIK = 5
export const LAMA_ISTIRAHAT = 60
export const MULAI_ISTIRAHAT = 12 * 60
export const BATAS_ISTIRAHAT = 13 * 60
export const BATAS_LEMBUR = 19 * 60
// Ribuan rupiah per mekanik per jam.
export const UPAH_LEMBUR = 50
export const TENAGA_AWAL = 80
// Di bawah angka ini Kepala Bengkel berjalan satu setengah kali lebih lama.
export const TENAGA_LELAH = 25
// Lama tidur yang dibutuhkan. Tidur jam 23:15 masih terbangun oleh alarm 06:45; lebih larut dari itu, bangunnya ikut mundur.
export const BUTUH_TIDUR = 7.5 * 60
export const LAMA_PINGSAN = 45
const TIDUR_AWAL = 21 * 60
export const MAKS_BEGADANG = 4
// Tanpa topik 'rencana', pekerjaan pertama tiap mekanik molor. Tanpa 'sop', cek akhir lebih lama.
const MOLOR_TANPA_RENCANA = 10
const CEK_TANPA_SOP = 26
export const TOPIK_BRIEF = [
  { id: 'rencana', judul: 'Bacakan mobil dan janji hari ini', arti: 'Tiap mekanik langsung tahu pekerjaan yang menunggunya.' },
  { id: 'sop', judul: 'Ingatkan cek akhir dan siapkan alat ukurnya', arti: 'Cek akhir berjalan 20 menit. Tanpa persiapan, lebih lama.' },
  { id: 'kabar', judul: 'Tanya kabar tim satu per satu', arti: 'Anda tahu lebih awal siapa yang sedang punya beban hari ini.' },
]
// Satuan jarak diorama yang ditempuh Kepala Bengkel per menit jam bengkel.
export const LAJU_JALAN = 4
export const LORONG_Z = 0.45

// Titik yang bisa didatangi Kepala Bengkel. Koordinatnya dipakai juga oleh diorama 3D.
export const TITIK = [
  { id: 'terima', nama: 'Penerimaan', x: 9.9, z: 0.55, arti: 'Meja SA. Selama Anda di sini, Anda ikut menyambut: dua pelanggan dilayani sekaligus.' },
  { id: 'tunggu', nama: 'Ruang tunggu', x: 9.6, z: -2.4, arti: 'Pelanggan yang menunggu mobilnya. Kabar untuk mereka disampaikan langsung di sini.' },
  { id: 'lift', nama: 'Area lift', x: -3.7, z: 0.45, arti: 'Tempat membagi pekerjaan dan memutuskan cek akhir. Mekanik yang mengerjakan di atas levelnya ikut Anda dampingi selama Anda di sini.' },
  { id: 'gudang', nama: 'Gudang part', x: -17, z: -0.55, arti: 'Admin Part menyiapkan part satu per satu sesuai urutan masuk. Urutannya bisa Anda ubah di sini.' },
  { id: 'serah', nama: 'Serah terima', x: 10.4, z: 2.3, arti: 'Mobil yang sudah beres diserahkan SA ke pelanggan. Selama Anda di sini, Anda ikut menyerahkan.' },
]
export const titikById = (id) => TITIK.find((t) => t.id === id)

export const STAF = { sa: 'Sari', part: 'Yanto' }
// Mekanik baru dihitung menganggur setelah lewat tenggang ini, supaya waktu berpikir tidak dihukum.
const TENGGANG_NGANGGUR = 20

export const KOMPETENSI = [
  { key: 'bagi', label: 'Pembagian kerja', arti: 'Mekanik dipilih sesuai tingkat kesulitan, tidak ada yang menganggur saat ada mobil menunggu.', saran: 'Cocokkan level mekanik dengan pekerjaannya, dan langsung tugaskan mobil begitu part-nya siap.' },
  { key: 'prioritas', label: 'Prioritas antrean', arti: 'Mobil dengan janji paling dekat dikerjakan lebih dulu.', saran: 'Sebelum menugaskan, lihat jam janji tiap mobil dan dahulukan yang paling dekat.' },
  { key: 'janji', label: 'Janji & komunikasi', arti: 'Mobil selesai sesuai janji, atau pelanggan dikabari sebelum terlambat.', saran: 'Begitu sebuah mobil terlihat akan telat, kabari pemiliknya sebelum jam janji lewat.' },
  { key: 'jujur', label: 'Kejujuran ke pelanggan', arti: 'Menjelaskan apa adanya, tidak memaksakan pekerjaan, adil dalam antrean.', saran: 'Saat ada kejadian, pilih jawaban yang menjelaskan keadaan sebenarnya ke pelanggan.' },
  { key: 'mutu', label: 'Kualitas & SOP', arti: 'Cek akhir dijalankan, mobil tidak kembali karena pekerjaan kurang beres.', saran: 'Jalankan cek akhir sebelum mobil diserahkan, terutama untuk pekerjaan yang sulit.' },
  { key: 'tim', label: 'Pengembangan tim', arti: 'Mekanik junior dilibatkan dan dibimbing, keadaan anggota tim diperhatikan.', saran: 'Pasangkan mekanik junior sebagai pendamping, dan dampingi pekerjaan yang di atas level mekaniknya.' },
]

// L3 ke atas senior, di bawahnya junior. Angka level tetap dipakai untuk mencocokkan dengan pekerjaan.
export const jenjang = (level) => (level >= 3 ? 'Senior' : 'Junior')
export const sebutLevel = (level) => `${jenjang(level)} L${level}`
// Menit kerja ulang bila pekerjaan dua tingkat di atas mekaniknya tertangkap saat cek akhir.
const LAMA_ULANG = 60

const MEKANIK = [
  { id: 'joko', nama: 'Joko', level: 4 },
  { id: 'rina', nama: 'Rina', level: 3 },
  { id: 'dimas', nama: 'Dimas', level: 2 },
  { id: 'arif', nama: 'Arif', level: 2 },
  { id: 'bayu', nama: 'Bayu', level: 1 },
  { id: 'eko', nama: 'Eko', level: 1 },
]

// Jam di tabel ini ditulis sebagai jam bulat lalu diubah ke menit saat mobil datang.
// cacat: kerusakan tersembunyi yang hanya tertangkap saat cek akhir.
// partJam: part harus dikirim pemasok dan baru ada pada jam ini.
// menginap: mobil sudah di bengkel sejak kemarin, tidak lewat meja SA lagi.
// tunggu: pelanggan menunggu di ruang tunggu. biaya: nilai pekerjaan dalam ribuan rupiah.
const MOBIL_SENIN = [
  { id: 'A', datang: 8, mobil: 'Avanza', bodi: 'mpv', warna: '#e8e6e1', plat: 'R 1452 KD', pemilik: 'Bu Sinta', kerja: 'Servis berkala 40.000 km', level: 1, jam: 1, janji: 10, tunggu: true, biaya: 850 },
  { id: 'B', datang: 8, mobil: 'Xpander', bodi: 'mpv', warna: '#3d4654', plat: 'R 2207 PA', pemilik: 'Pak Yusuf', kerja: 'Rem bunyi, ganti kampas depan', level: 2, jam: 2, janji: 12, tunggu: false, biaya: 650 },
  { id: 'C', datang: 8, mobil: 'Fortuner', bodi: 'suv', warna: '#16181d', plat: 'R 8810 BC', pemilik: 'Pak Anton', kerja: 'Ganti shock absorber depan', level: 3, jam: 3, janji: 15, partJam: 10, tunggu: false, biaya: 2400 },
  { id: 'D', datang: 9, mobil: 'Brio', bodi: 'hatch', warna: '#f2b705', plat: 'R 3391 TF', pemilik: 'Mbak Laras', kerja: 'AC tidak dingin', level: 2, jam: 2, janji: 13, cacat: 'Klem selang AC belum dikencangkan', tunggu: true, biaya: 450 },
  { id: 'H', datang: 9, mobil: 'Calya', bodi: 'mpv', warna: '#9aa3ad', plat: 'R 4418 QW', pemilik: 'Pak Darto', kerja: 'Ganti oli dan filter', level: 1, jam: 1, janji: 11, tunggu: true, biaya: 420 },
  { id: 'E', datang: 8, mobil: 'Innova', bodi: 'mpv', warna: '#5b3a29', plat: 'R 1120 ZE', pemilik: 'Pak Bambang', kerja: 'Turun mesin hari kedua: rakit kepala silinder dan setel klep', level: 4, jam: 3, janji: 15, tunggu: false, biaya: 4500, menginap: true },
  { id: 'F', datang: 11, mobil: 'Ertiga', bodi: 'mpv', warna: '#b9c4d0', plat: 'R 6034 HN', pemilik: 'Bu Wati', kerja: 'Servis berkala 20.000 km', level: 1, jam: 1, janji: 13, tunggu: true, biaya: 700 },
  { id: 'I', datang: 11, mobil: 'Rush', bodi: 'suv', warna: '#8f1d1d', plat: 'R 2985 MU', pemilik: 'Bu Ningsih', kerja: 'Aki soak, ganti aki dan cek pengisian', level: 2, jam: 1, janji: 13, tunggu: true, biaya: 1300 },
  { id: 'K', datang: 12, mobil: 'HR-V', bodi: 'suv', warna: '#27508a', plat: 'R 6612 LB', pemilik: 'Mas Fajar', kerja: 'Setir getar, spooring dan balancing', level: 2, jam: 2, janji: 15, tunggu: false, biaya: 500 },
  { id: 'G', datang: 13, mobil: 'Pajero Sport', bodi: 'suv', warna: '#f4f4f2', plat: 'R 7777 GS', pemilik: 'Pak Rudi', kerja: 'Lampu depan mati, cek kelistrikan', level: 3, jam: 2, janji: 16, tunggu: false, biaya: 600 },
]

// Kejadian per jam. nilai: bobot jawaban per kompetensi (0-100), tidak pernah ditampilkan ke pemain.
// titik: tempat kejadiannya, Kepala Bengkel dipanggil ke sana. puas: dampak ke kepuasan pemilik mobil tertentu.
const KEJADIAN_SENIN = [
  {
    id: 'part', jam: 10, judul: 'Part terlambat', mobil: 'C', titik: 'gudang',
    cerita: 'Yanto, Admin Part, memanggil Anda ke gudang. Pemasok baru saja mengabari: shock absorber untuk Fortuner Pak Anton baru datang jam 14:00, bukan jam 10:00. Pekerjaannya butuh 3 jam, padahal mobil dijanjikan selesai jam 15:00.',
    opsi: [
      { key: 'A', teks: 'Minta SA menelepon Pak Anton sekarang: jelaskan penyebabnya, tawarkan selesai besok pagi atau antar-jemput mobil.', nilai: { janji: 100, jujur: 100 }, puas: { C: 12 }, sebab: 'jujur_part', hasil: 'Sari menelepon Pak Anton. Ia memilih mobil diantar besok pagi.' },
      { key: 'B', teks: 'Tunggu dulu sampai siang. Siapa tahu part datang lebih cepat, dan Pak Anton baru dikabari kalau jadwalnya sudah pasti.', nilai: { janji: 30, jujur: 50 }, puas: { C: -10 }, sebab: 'nunggu_part', hasil: 'Belum ada kabar ke Pak Anton.' },
      { key: 'C', teks: 'Pasang shock bekas yang ada di gudang supaya Fortuner tetap bisa diserahkan jam 15:00 sesuai janji.', nilai: { janji: 40, jujur: 0, mutu: 0 }, hasil: 'Shock bekas dari gudang disiapkan. Fortuner bisa dikerjakan sekarang.' },
      { key: 'D', teks: 'Jangan dikabari dulu. Kalau Pak Anton menelepon, minta SA bilang mobilnya sedang dikerjakan supaya ia tenang.', nilai: { janji: 10, jujur: 0 }, puas: { C: -30 }, sebab: 'bohong', hasil: 'Belum ada kabar ke Pak Anton.' },
    ],
  },
  {
    id: 'temuan', jam: 11, judul: 'Temuan tambahan', mobil: 'B', titik: 'lift',
    cerita: 'Saat memeriksa Xpander Pak Yusuf, mekanik menemukan minyak rem sudah keruh dan ban belakang mulai tipis. Pak Yusuf hanya minta ganti kampas dan sempat bilang dananya terbatas.',
    opsi: [
      { key: 'A', teks: 'SA mengirim foto ke Pak Yusuf, menjelaskan mana yang perlu sekarang (minyak rem) dan mana yang bisa ditunda (ban). Pak Yusuf yang memutuskan.', nilai: { jujur: 100 }, puas: { B: 12 }, sebab: 'temuan_jujur', biaya: { B: 150 }, hasil: 'Pak Yusuf setuju ganti minyak rem, ban ditunda bulan depan.' },
      { key: 'B', teks: 'Langsung kerjakan semuanya selagi mobil masih di lift. Tambahannya dijelaskan SA saat Pak Yusuf mengambil mobil.', nilai: { jujur: 20 }, puas: { B: -30 }, sebab: 'tagihan_kaget', biaya: { B: 1350 }, hasil: 'Mekanik mengerjakan semuanya tanpa persetujuan Pak Yusuf.' },
      { key: 'C', teks: 'Kerjakan kampasnya saja sesuai permintaan. Temuan lain tidak perlu disampaikan karena dananya terbatas.', nilai: { jujur: 30, mutu: 40 }, hasil: 'Temuan tidak disampaikan.' },
      { key: 'D', teks: 'Minta SA menawarkan paket perawatan lengkap ke Pak Yusuf, sekalian supaya omzet hari ini naik.', nilai: { jujur: 10 }, puas: { B: -15 }, sebab: 'dipaksa_paket', hasil: 'Sari menawarkan paket lengkap. Pak Yusuf terlihat ragu.' },
    ],
  },
  {
    id: 'izin', jam: 12, judul: 'Mekanik minta izin', mekanik: 'dimas', titik: 'lift',
    cerita: 'Dimas mendapat telepon dari sekolah: anaknya demam dan harus dijemput. Ia minta izin pulang sekarang.',
    opsi: [
      { key: 'A', teks: 'Izinkan pulang sekarang. Pekerjaannya saya atur ulang ke mekanik lain dan pelanggan yang terdampak dikabari.', nilai: { tim: 100 }, efek: 'pulang_atur', hasil: 'Dimas pulang. Pekerjaannya kembali ke antrean dengan sisa waktunya.' },
      { key: 'B', teks: 'Tolak dengan halus. Bengkel sedang padat, jadi minta ia mencari anggota keluarga lain untuk menjemput.', nilai: { tim: 10 }, efek: 'tetap_kesal', hasil: 'Dimas tetap bekerja, tetapi tidak fokus. Pekerjaannya bertambah 1 jam.' },
      { key: 'C', teks: 'Izinkan pulang sekarang. Mobil yang sedang ia pegang dibiarkan dulu dan dilanjutkan Dimas besok pagi.', nilai: { tim: 60, janji: 30 }, efek: 'pulang_tahan', hasil: 'Dimas pulang. Mobil yang sedang ia kerjakan tertahan sampai besok.' },
      { key: 'D', teks: 'Izinkan, tetapi setelah pekerjaan yang sedang ia pegang selesai supaya mobilnya tidak tertunda.', nilai: { tim: 50 }, efek: 'pulang_nanti', hasil: 'Dimas menyelesaikan pekerjaannya dulu, lalu pulang.' },
    ],
  },
  {
    id: 'comeback', jam: 13, judul: 'Pelanggan komplain', titik: 'terima',
    cerita: 'Sari memanggil Anda ke meja penerimaan. Pak Hendra datang dengan nada tinggi: Jazz yang diservis kemarin masih bunyi di roda depan. Ia ingin masalahnya selesai hari ini.',
    opsi: [
      { key: 'A', teks: 'Dengarkan sampai selesai, minta maaf, lalu masukkan Jazz ke antrean hari ini sebagai prioritas untuk dicek mekanik senior.', nilai: { jujur: 100, janji: 100 }, efek: 'tambah_jazz', puas: { J: 10 }, sebab: 'didengar', hasil: 'Jazz Pak Hendra masuk antrean, dijanjikan selesai jam 15:00.' },
      { key: 'B', teks: 'Minta maaf, jelaskan antrean hari ini sudah penuh, lalu minta Pak Hendra datang lagi besok pagi.', nilai: { jujur: 40, janji: 20 }, ulasan: { nama: 'Pak Hendra', mobil: 'Jazz', bintang: 2, teks: 'Mobil masih bunyi sehari setelah servis. Saya datang lagi, malah disuruh kembali besok.' }, hasil: 'Pak Hendra pulang dengan kesal.' },
      { key: 'C', teks: 'Jelaskan bahwa mobilnya kemarin dikerjakan mekanik lain, jadi itu kesalahan mekaniknya, bukan Anda.', nilai: { jujur: 0, tim: 0 }, ulasan: { nama: 'Pak Hendra', mobil: 'Jazz', bintang: 1, teks: 'Saya komplain, kepala bengkelnya malah menyalahkan mekaniknya sendiri. Mobil saya tetap tidak ditangani.' }, hasil: 'Pak Hendra makin kesal dan meminta bertemu pemilik bengkel.' },
      { key: 'D', teks: 'Supaya ia cepat tenang, janjikan semua part yang bermasalah diganti gratis sebelum mobilnya dicek.', nilai: { jujur: 30, mutu: 30 }, efek: 'tambah_jazz', puas: { J: 4 }, sebab: 'janji_gratis', hasil: 'Jazz Pak Hendra masuk antrean dengan janji ganti part gratis, selesai jam 15:00.' },
    ],
  },
  {
    id: 'vip', jam: 14, judul: 'Minta didahulukan', titik: 'terima',
    cerita: 'Pak Teguh, kenalan pemilik bengkel, datang tanpa janji untuk ganti oli dan minta langsung dikerjakan. Ada mobil lain yang sudah antre lebih dulu.',
    opsi: [
      { key: 'A', teks: 'Sambut dengan ramah, jelaskan antrean, tawarkan jam yang realistis atau mobil dititipkan.', nilai: { jujur: 100 }, efek: 'tambah_vip_16', puas: { V: 6 }, sebab: 'antre_jelas', hasil: 'Pak Teguh menitipkan mobilnya, dijanjikan selesai jam 16:00.' },
      { key: 'B', teks: 'Dahulukan saja karena ia kenalan pemilik bengkel. Mobil lain digeser tanpa perlu dikabari.', nilai: { jujur: 10, janji: 30 }, efek: 'tambah_vip_15', puas: { V: 8 }, sebab: 'didahulukan', geser: -10, hasil: 'Mobil Pak Teguh masuk antrean, dijanjikan selesai jam 15:00.' },
      { key: 'C', teks: 'Dahulukan, lalu kabari pelanggan yang tergeser dan minta pengertian mereka.', nilai: { jujur: 60 }, efek: 'tambah_vip_15', puas: { V: 8 }, sebab: 'didahulukan', geser: -3, hasil: 'Mobil Pak Teguh masuk antrean, dijanjikan selesai jam 15:00. Pelanggan lain dikabari.' },
      { key: 'D', teks: 'Tolak dengan tegas. Semua pelanggan harus antre, tidak ada pengecualian untuk siapa pun.', nilai: { jujur: 40 }, ulasan: { nama: 'Pak Teguh', mobil: 'CR-V', bintang: 2, teks: 'Saya tidak minta diistimewakan, cukup diberi tahu jam berapa bisa. Malah langsung ditolak.' }, hasil: 'Pak Teguh pergi tanpa mendaftar.' },
    ],
  },
]

export const KEJADIAN = [...KEJADIAN_SENIN, ...KEJADIAN_PEKAN]
const MOBIL = [...MOBIL_SENIN.map((m) => ({ ...m, jenis: JENIS_MOBIL[m.id] })), ...MOBIL_PEKAN]
// Mekanik bekerja lebih lambat setelah menit kerja sebanyak ini dalam sehari, atau sehari setelah lembur.
const BATAS_BEBAN = 300
// Tenaga tim dipulihkan dengan dua cara: mekanik yang bebas di jam makan siang, atau diistirahatkan Kepala Bengkel.
export const LAMA_REHAT_TIM = 30
const PULIH_REHAT_TIM = 180
const PULIH_MAKAN = 120
const LAMBAT_LELAH = 20
const CEPAT_AHLI = 15
// Pengalaman yang dibutuhkan junior untuk naik satu level, dan level tertinggi yang bisa dicapai lewat bimbingan.
export const TUMBUH_NAIK = 5
// Paling banyak dua pengalaman per hari, supaya naik level butuh beberapa hari dibimbing.
const TUMBUH_SEHARI = 2
const LEVEL_PUNCAK = 3

export const jadwalHari = (s) => hariPekan(s.hari)
export const jamKejadian = (s, id) => jadwalHari(s).kejadian.find(([k]) => k === id)?.[1] ?? null

// Tamu yang datang saat kejadian, sebelum mobilnya (mungkin) masuk antrean.
export const TAMU = { comeback: { id: 'J', pemilik: 'Pak Hendra' }, vip: { id: 'V', pemilik: 'Pak Teguh' } }

const MOBIL_TAMBAHAN = {
  jazz: { jenis: 'kaki', id: 'J', tunggu: true, biaya: 0, mobil: 'Jazz', bodi: 'hatch', warna: '#c9ccd1', plat: 'R 5150 JZ', pemilik: 'Pak Hendra', kerja: 'Comeback: roda depan masih bunyi', level: 3, jam: 1, janji: 15, comeback: true },
  vip: { jenis: 'servis', id: 'V', tunggu: true, biaya: 420, mobil: 'CR-V', bodi: 'suv', warna: '#1f3a34', plat: 'R 1 TG', pemilik: 'Pak Teguh', kerja: 'Ganti oli mesin', level: 1, jam: 1 },
}

export const jamLabel = (menit) => `${String(Math.floor(menit / 60)).padStart(2, '0')}:${String(Math.floor(menit % 60)).padStart(2, '0')}`

export function lamaLabel(menit) {
  const j = Math.floor(menit / 60)
  const m = Math.round(menit % 60)
  if (!j) return `${m} menit`
  return m ? `${j} jam ${m} menit` : `${j} jam`
}

// ------------------------------------------------------------ state

function mobilBaru(data, menit, hari = 1) {
  const { jam, janji, partJam, ...sisa } = data
  return {
    ...sisa, datang: menit, durasi: jam * 60, janji: janji ? janji * 60 : null,
    pemasok: !!partJam, partJadwal: partJam ? partJam * 60 : null, partMenit: null, partSiap: false,
    status: 'datang', lift: null, bay: null, mekanik: [], sisa: null, sisaCek: null, sisaTerima: null, sisaSerah: null, pelayan: null,
    mulai: null, diserahkan: null, pulang: null, dikabari: null, disapa: null, diantar: false, didampingi: 0,
    cacatAktif: !!data.cacat, catatanPuas: [], ulasan: null, hari,
  }
}

function acak(xs) {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Pilihan sebuah kejadian dalam urutan tampil shift ini. Kunci nilainya tetap, hanya letaknya yang berubah.
export function opsiTampil(s, k) {
  const urut = s.urutan?.[k.id]
  return urut ? urut.map((key) => k.opsi.find((o) => o.key === key)) : k.opsi
}

export function buatState({ tenaga = TENAGA_AWAL, hari = 1, bawaan = null, tidur = null, pingsan = false, rencana = false } = {}) {
  const sakit = hariPekan(hari).sakit || []
  const s = {
    version: VERSION, menit: BUKA, tutup: false, selesai: false,
    hari, fase: 'rumah', // rumah -> brief -> kerja -> usai (setelah tidur)
    tanya: null, // 'lembur' selama keputusan lembur menunggu
    diri: {
      tenaga, tenagaAwal: tenaga, tunda: 0, bangun: null,
      // Pagi ini ditentukan malam sebelumnya: kelelahan membuat alarm terlewat, tidur awal membuat terbangun sebelum subuh.
      // Jam bangun bukan pilihan: alarm 06:45, kecuali tidurnya belum cukup (atau semalam pingsan), maka terbangun lebih siang.
      tidurKemarin: tidur, pingsanKemarin: pingsan, rencanaSiap: rencana,
      kesiangan: tidur == null ? 0 : Math.max(0, tidur + BUTUH_TIDUR - 1440 - BANGUN) + (pingsan ? 30 : 0),
      tibaRumah: null, malam: null, malamIni: [], pingsan: 0, pingsanSampai: null, pingsanMalam: false,
      tahajud: tidur != null && tidur <= TIDUR_AWAL + 30 && tenaga >= 65 ? null : false, // null: belum diputuskan, false: tidak, selain itu id doa
 tiba: null, brief: null,
      absen: false, kembali: null, // belum di lantai bengkel sampai menit `kembali`
      rehat: 0, istirahat: null, lelah: false,
      lembur: null, lemburMenit: 0, upahLembur: 0, tutupJam: null,
      begadang: 0, tidur: null, tenagaBesok: null,
    },
    // bawaan: yang terbawa dari hari sebelumnya (level dan pengalaman mekanik, mobil yang menginap, lelah setelah lembur).
    bawaan,
    mekanik: MEKANIK.map((m) => ({
      ...m, ...(bawaan?.tim?.[m.id] || {}), ahli: AHLI[m.id],
      status: sakit.includes(m.id) ? 'sakit' : 'hadir', pulangSetelahKerja: false, kesal: false,
      beban: 0, rehat: 0, makan: 0, lelah: false, tumbuh: bawaan?.tim?.[m.id]?.tumbuh || 0,
    })),
    rekam: [], // urutan perintah pemain, dipakai untuk memutar ulang hari dengan satu keputusan diganti
    mobil: [], // semua mobil yang sudah datang
    kejadian: null, // id kejadian yang menunggu jawaban
    jawaban: {}, // idKejadian -> key opsi
    urutan: Object.fromEntries(KEJADIAN.map((k) => [k.id, acak(k.opsi.map((o) => o.key))])), // urutan tampil pilihan, diacak tiap shift
    log: [], // catatan keputusan (dipakai penilaian & penilai)
    idleMenit: 0, // menit-mekanik menganggur saat ada mobil yang bisa dikerjakan
    idleRun: 0,
    kabeng: { di: 'lift', tuju: null, sisa: 0, total: 0, aksi: null, tunda: null },
    gudang: { antre: [], sisa: 0 },
    ulasan: [], // ulasan pelanggan, urut waktu
    omzet: 0, // ribuan rupiah
    dimulai: null,
  }
  datang(s)
  return s
}

function rekam(s, f, args) {
  if (s.rekam && !s.memutar) s.rekam.push({ menit: s.menit, f, args: JSON.parse(JSON.stringify(args)) })
}

function catat(s, jenis, data) {
  s.log.push({ menit: s.menit, jenis, ...data, t: Date.now() })
}

// ------------------------------------------------------------ hari Kepala Bengkel

export const jamAlarm = (s) => BANGUN + (s.diri.kesiangan || 0) + s.diri.tunda * SELANG_TUNDA

export const JAM_TAHAJUD = 3 * 60 + 30
export const TENAGA_TAHAJUD = 5
// Doa tidak mengubah kejadian hari itu. Ia menjadi niat yang dicocokkan dengan hasil kerja saat hari ditutup.
// Doa yang dipanjatkan dikabulkan (kabul), tetapi hasil akhirnya tetap bergantung pada ikhtiar pemain (arti).
export const UNIT_RAMAI = 15
export const DOA = [
  { id: 'ramai', judul: 'Bengkel ramai dan rezekinya berkah', kabul: `Hari ini datang ${UNIT_RAMAI} mobil.`, arti: 'Ikhtiar Anda: paling sedikit dua pelanggan menerima tawaran tambahan.' },
  { id: 'lancar', judul: 'Urusan hari ini dilancarkan', kabul: 'Part dari pemasok datang tepat waktu, tanpa keterlambatan.', arti: 'Ikhtiar Anda: paling sedikit delapan dari sepuluh janji ditepati.' },
  { id: 'puas', judul: 'Tidak ada komplain pelanggan', kabul: 'Pelanggan hari ini lebih sabar dan lebih mudah puas.', arti: 'Ikhtiar Anda: tidak ada mobil kembali dan rating 4,3 ke atas.' },
  { id: 'tim', judul: 'Tim sehat, rukun, dan selamat bekerja', kabul: 'Semua mekanik datang segar dan tidak cepat lelah.', arti: 'Ikhtiar Anda: nilai Tim hari ini 80 ke atas.' },
  { id: 'sabar', judul: 'Diberi sabar dan pikiran jernih', kabul: 'Tenaga Anda terkuras lebih lambat.', arti: 'Ikhtiar Anda: beristirahat siang dan tidak sampai kelelahan.' },
  { id: 'ilmu', judul: 'Mekanik junior cepat paham', kabul: 'Mekanik yang didampingi belajar dua kali lebih cepat.', arti: 'Ikhtiar Anda: tidak ada pekerjaan yang diberikan di atas level mekaniknya.' },
]
const kabul = (s, id) => s.diri.tahajud === id
// Mobil tambahan saat doa bengkel ramai dikabulkan: diambil dari mobil yang tidak terjadwal hari ini, datang bertahap.
function mobilTambahan(s) {
  if (!kabul(s, 'ramai')) return []
  const j = jadwalHari(s)
  const ada = new Set([...j.mobil, ...(s.bawaan?.menginap || []).map((m) => m.id)])
  const kurang = UNIT_RAMAI - ada.size
  return MOBIL.filter((m) => !ada.has(m.id) && !m.partJam && !m.menginap).slice(0, Math.max(0, kurang)).map((m, i) => {
    const datang = 9 + (i % 5)
    return { ...m, datang, janji: Math.min(17, datang + m.jam + 2), tunggu: true, cacat: undefined }
  })
}
export const bisaTahajud = (s) => s.fase === 'rumah' && s.diri.tahajud === null

export function tahajud(s, idDoa) {
  rekam(s, 'tahajud', [idDoa])
  if (!bisaTahajud(s)) return
  const doa = DOA.find((x) => x.id === idDoa)
  s.diri.tahajud = doa ? doa.id : false
  if (doa) s.diri.tenaga = Math.min(100, s.diri.tenaga + TENAGA_TAHAJUD)
  if (kabul(s, 'tim')) for (const m of s.mekanik) m.lelah = false
}

export function doaHari(s) {
  const doa = DOA.find((x) => x.id === s.diri.tahajud)
  if (!doa) return null
  const r = ringkasan(s)
  const n = nilai(s)
  const tugas = s.log.filter((l) => l.jenis === 'tugas')
  const diterima = r.tawaran.filter((t) => t.terima).length
  const cek = {
    ramai: [diterima >= 2, `${diterima} pelanggan menerima tawaran tambahan`],
    lancar: [r.berjanji > 0 && r.tepat / r.berjanji >= 0.8, `${r.tepat} dari ${r.berjanji} janji ditepati`],
    puas: [!r.comeback.length && r.rating >= 4.3, `${r.comeback.length} mobil kembali, ${r.rating == null ? 'belum ada ulasan' : `rating ${r.rating.toFixed(2).replace('.', ',')}`}`],
    tim: [n.tim >= 80, `nilai Tim ${Math.round(n.tim)}`],
    sabar: [!!s.diri.istirahat && !s.diri.pernahLelah, s.diri.pernahLelah ? 'Anda sempat kelelahan' : s.diri.istirahat ? 'Anda beristirahat dan tenaga terjaga' : 'Anda bekerja terus tanpa istirahat'],
    ilmu: [tugas.length > 0 && tugas.every((t) => t.levelTim >= t.levelMobil), `${tugas.filter((t) => t.levelTim < t.levelMobil).length} pekerjaan diberikan di atas level`],
  }[doa.id]
  return { id: doa.id, judul: doa.judul, tercapai: cek[0], ket: cek[1] }
}
export const jamTiba = (s) => jamAlarm(s) + LAMA_BERANGKAT
export const lamaCek = (s) => (s.diri.brief && !s.diri.brief.includes('sop') ? CEK_TANPA_SOP : LAMA_CEK)
export const bisaBergerak = (s) => s.fase === 'kerja' && !s.diri.absen && !s.diri.rehat

export function tundaAlarm(s) {
  rekam(s, 'tundaAlarm', [])
  if (s.fase === 'rumah' && s.diri.tunda < MAKS_TUNDA) s.diri.tunda += 1
}

// lama: menit dari bangun sampai tiba. Pemain mengendarai motornya sendiri, jadi berlama-lama di jalan memundurkan jam tiba.
export function berangkat(s, lama = LAMA_BERANGKAT) {
  rekam(s, 'berangkat', [lama])
  if (s.fase !== 'rumah') return
  const d = s.diri
  d.bangun = jamAlarm(s)
  d.tiba = d.bangun + Math.max(20, Math.min(240, Math.round(lama)))
  catat(s, 'tiba', { menit: d.tiba, telat: Math.max(0, d.tiba - BUKA) })
  if (d.tiba <= BUKA) { s.fase = 'brief'; return }
  // Terlambat: bengkel sudah berjalan tanpa brief sampai Anda tiba.
  d.brief = []
  d.absen = true
  d.kembali = d.tiba
  s.fase = 'kerja'
}

// Jam tiba yang sebenarnya, setelah pemain selesai mengendarai motornya. Hanya berlaku sebelum brief dimulai.
export function tibaBengkel(s, lama) {
  rekam(s, 'tibaBengkel', [lama])
  const d = s.diri
  if (s.fase !== 'brief' || d.brief != null) return
  d.tiba = Math.min(BUKA, d.bangun + Math.max(45, Math.round(lama)))
}

// Tiap topik memakan waktu. Yang melewati jam buka dibayar dengan jam kerja: Anda dan mekanik baru turun setelah brief usai.
export function brief(s, ids) {
  rekam(s, 'brief', [ids])
  if (s.fase !== 'brief') return null
  const d = s.diri
  d.brief = TOPIK_BRIEF.filter((t) => ids.includes(t.id)).map((t) => t.id)
  // Daftar pekerjaan yang sudah disiapkan semalam tinggal dibacakan, tidak memakan waktu brief.
  const usai = d.tiba + d.brief.filter((id) => !(id === 'rencana' && d.rencanaSiap)).length * LAMA_TOPIK
  if (usai > BUKA) { d.absen = true; d.kembali = usai }
  s.fase = 'kerja'
  catat(s, 'brief', { menit: d.tiba, topik: d.brief })
  return { usai: Math.max(usai, BUKA), kabar: d.brief.includes('kabar') }
}

export function istirahat(s) {
  rekam(s, 'istirahat', [])
  const d = s.diri
  if (!bisaBergerak(s) || s.tutup || s.kejadian) throw new Error('Belum bisa istirahat sekarang.')
  if (d.istirahat) throw new Error('Anda sudah istirahat hari ini.')
  if (s.menit < MULAI_ISTIRAHAT) throw new Error('Jam istirahat mulai 12:00.')
  const kb = s.kabeng
  Object.assign(kb, { di: asalJalan(kb), tuju: null, sisa: 0, total: 0, aksi: null, lepas: false })
  d.rehat = LAMA_ISTIRAHAT
  d.istirahat = { mulai: s.menit, lama: 0, tepat: s.menit <= BATAS_ISTIRAHAT - 30 }
  catat(s, 'istirahat', { tepat: d.istirahat.tepat })
}

// Ngopi: sepuluh menit di luar lantai bengkel. Tenaga pulih banyak, tetapi bengkel berjalan tanpa Anda.
export const LAMA_JEDA = 10
export const TENAGA_JEDA = 50
export const MAKS_JEDA = 2
export function jeda(s) {
  rekam(s, 'jeda', [])
  const d = s.diri
  if (!bisaBergerak(s) || s.tutup || s.kejadian) throw new Error('Belum bisa ngopi sekarang.')
  if ((d.jeda || 0) >= MAKS_JEDA) throw new Error('Anda sudah dua kali ngopi hari ini.')
  const kb = s.kabeng
  Object.assign(kb, { di: asalJalan(kb), tuju: null, sisa: 0, total: 0, aksi: null, lepas: false })
  d.jeda = (d.jeda || 0) + 1
  d.rehat = LAMA_JEDA
  d.rehatJeda = true
  catat(s, 'jeda', { ke: d.jeda })
}

export function sudahiIstirahat(s) {
  rekam(s, 'sudahiIstirahat', [])
  s.diri.rehat = 0
  s.diri.rehatJeda = false
}

// Lembur ditawarkan bila masih ada mobil yang bisa diselesaikan malam ini.
export function bisaLembur(s) {
  const sisa = BATAS_LEMBUR - s.menit
  return s.mobil.filter((m) => (m.status === 'dikerjakan' && m.sisa <= sisa) || (bisaDikerjakan(s, m) && (m.sisa ?? m.durasi) <= sisa))
}
const perluLembur = (s) => bisaLembur(s).length > 0
const adaKerja = (s) => s.mobil.some((m) => ['dikerjakan', 'siap', 'cek', 'serah'].includes(m.status) || bisaDikerjakan(s, m))

export function putusLembur(s, ya) {
  rekam(s, 'putusLembur', [ya])
  if (s.tanya !== 'lembur') return
  s.tanya = null
  s.diri.lembur = !!ya
  catat(s, 'lembur', { ya: !!ya, sisa: s.mobil.filter((m) => !beres(m)).length })
  if (!ya) tutupBengkel(s)
}

export function tutupBengkel(s) {
  if (s.tutup || s.fase !== 'kerja') return
  rekam(s, 'tutupBengkel', [])
  s.tutup = true
  s.diri.rehat = 0
  s.diri.tutupJam = s.menit
  periksaTutup(s)
}

// ------------------------------------------------------------ malam di rumah
// Setelah bengkel tutup pemain pulang sendiri. Di rumah jam hanya maju oleh kegiatan yang ia pilih, dan tidur adalah
// keputusannya. Tenaga yang habis sebelum tidur membuatnya pingsan di tempat.
export const KEGIATAN_MALAM = [
  { id: 'makan', judul: 'Makan malam', menit: 45, tenaga: 10, arti: 'Tenaga bertambah 10. Tidur tanpa makan mengurangi tenaga besok 10.' },
  { id: 'keluarga', judul: 'Mengobrol dengan keluarga', menit: 60, tenaga: 0, arti: 'Hati lebih tenang: tenaga besok bertambah 5.' },
  { id: 'rencana', judul: 'Menyiapkan daftar pekerjaan besok', menit: 30, tenaga: -8, arti: 'Tenaga berkurang 8. Besok topik daftar pekerjaan di brief tidak memakan waktu.' },
  { id: 'hp', judul: 'Main HP', menit: 60, tenaga: -6, ulang: true, arti: 'Tenaga berkurang 6 dan jam tidur mundur satu jam.' },
]
export const jamTidur = (s) => s.diri.malam ?? (Math.max(TIDUR_AWAL, (s.diri.tutupJam ?? TUTUP) + 4 * 60) + s.diri.begadang * 60)
export const tenagaDariTidur = (menit) => Math.max(20, Math.min(100, Math.round(100 - ((menit - TIDUR_AWAL) / 60) * 12)))
export function tenagaBesok(s) {
  const d = s.diri
  let t = tenagaDariTidur(jamTidur(s))
  // Hari yang ditutup dalam keadaan kelelahan tidak pulih penuh dalam semalam.
  if (d.tenaga < TENAGA_LELAH) t -= 15
  if (d.malam != null) {
    if (d.malamIni.includes('keluarga')) t += 5
    if (!d.malamIni.includes('makan')) t -= 10
    if (d.pingsanMalam) t -= 15
  }
  return Math.max(20, Math.min(100, t))
}
export const jamBangunBesok = (s) => BANGUN + Math.max(0, jamTidur(s) + BUTUH_TIDUR - 1440 - BANGUN) + (s.diri.pingsanMalam ? 30 : 0)

// lama: menit dari bengkel tutup sampai tiba di rumah.
export function pulang(s, lama = LAMA_BERANGKAT) {
  const d = s.diri
  if (!s.selesai || d.tibaRumah != null || d.tidur != null) return
  d.tibaRumah = (d.tutupJam ?? TUTUP) + Math.max(20, Math.min(240, Math.round(lama)))
  d.malam = d.tibaRumah
  d.malamIni = []
}

export function kegiatanMalam(s, id) {
  const d = s.diri
  const k = KEGIATAN_MALAM.find((x) => x.id === id)
  if (!k || d.malam == null || d.tidur != null || (!k.ulang && d.malamIni.includes(id))) return null
  d.malam += k.menit
  d.malamIni.push(id)
  d.tenaga = Math.max(0, Math.min(100, d.tenaga + k.tenaga))
  if (d.tenaga <= 0) { d.pingsanMalam = true; tidur(s); return { pingsan: true } }
  return { pingsan: false }
}

export function begadang(s) {
  if (s.selesai && s.diri.tidur == null && s.diri.begadang < MAKS_BEGADANG) s.diri.begadang += 1
}

export function tidur(s) {
  if (!s.selesai || s.diri.tidur != null) return
  const d = s.diri
  d.tidur = jamTidur(s)
  d.tenagaBesok = tenagaBesok(s)
  s.fase = 'usai'
}

// Ringkasan hari untuk layar hasil. baik: sesuai kebiasaan yang menjaga bengkel dan diri sendiri.
export function rutinitas(s) {
  const d = s.diri
  const telat = d.tiba - BUKA
  const i = d.istirahat
  const sisa = s.mobil.filter((m) => !beres(m)).length
  return [
    { id: 'tiba', label: 'Tiba di bengkel', nilai: jamLabel(d.tiba), baik: telat <= 0, ket: telat > 0 ? `terlambat ${telat} menit` : telat < 0 ? `${-telat} menit sebelum buka` : 'tepat saat buka' },
    { id: 'brief', label: 'Brief pagi', nilai: d.brief.length ? `${d.brief.length} dari ${TOPIK_BRIEF.length} topik` : 'tidak ada', baik: d.brief.length > 0, ket: d.brief.length ? TOPIK_BRIEF.filter((t) => d.brief.includes(t.id)).map((t) => t.judul.toLowerCase()).join(', ') : telat > 0 ? 'terlewat karena terlambat' : 'Anda melewatinya' },
    { id: 'istirahat', label: 'Istirahat', nilai: i ? jamLabel(i.mulai) : 'tidak', baik: !!i && i.tepat && i.lama >= 40, ket: i ? `${i.lama} menit${i.tepat ? '' : ', lewat dari jam istirahat'}${i.lama < LAMA_ISTIRAHAT ? ', tidak sampai habis' : ''}` : 'bekerja terus sampai tutup' },
    { id: 'lembur', label: 'Lembur', nilai: d.lembur ? lamaLabel(d.lemburMenit) : 'tidak', baik: null, ket: d.lembur ? `uang lembur ${rupiah(Math.round(d.upahLembur))}` : sisa ? `${sisa} mobil belum selesai saat tutup` : 'semua mobil selesai di jam kerja' },
    ...(d.pingsan ? [{ id: 'pingsan', label: 'Pingsan di bengkel', nilai: `${d.pingsan} kali`, baik: false, ket: `tenaga habis, bengkel berjalan tanpa Anda ${d.pingsan * LAMA_PINGSAN} menit` }] : []),
    { id: 'tidur', label: d.pingsanMalam ? 'Pingsan kelelahan di rumah' : 'Tidur', nilai: jamLabel(d.tidur % 1440), baik: !d.pingsanMalam && d.tenagaBesok >= 76, ket: `tenaga besok pagi ${d.tenagaBesok}, bangun jam ${jamLabel(jamBangunBesok(s))}` },
    ...(doaHari(s) ? [{ id: 'doa', label: 'Doa pagi', nilai: doaHari(s).judul.toLowerCase(), baik: doaHari(s).tercapai, ket: doaHari(s).ket }] : []),
  ]
}

function datang(s) {
  const tiba = []
  const j = jadwalHari(s)
  const hariIni = [...j.mobil.map((id) => MOBIL.find((m) => m.id === id)), ...(s.bawaan?.menginap || []), ...mobilTambahan(s)]
  for (const m of hariIni.filter((x) => x.datang * 60 === s.menit)) {
    const baru = mobilBaru(j.semuaMenunggu && !m.menginap ? { ...m, tunggu: true } : m, s.menit, s.hari)
    if (m.tertunda) baru.catatanPuas.push({ d: -10, sebab: 'menginap' })
    if (kabul(s, 'puas')) baru.catatanPuas.push({ d: 12, sebab: 'doa' })
    // Mobil yang menginap sudah terdaftar dan part-nya sudah ada: langsung bisa ditugaskan.
    if (m.menginap) Object.assign(baru, { status: 'antre', partSiap: true })
    s.mobil.push(baru)
    tiba.push(m.id)
  }
  const terjadwal = j.kejadian.find(([, jam]) => jam * 60 === s.menit)
  const k = terjadwal && KEJADIAN.find((e) => e.id === terjadwal[0])
  if (k && !s.jawaban[k.id] && !(k.id === 'part' && kabul(s, 'lancar'))) panggil(s, k)
  return tiba
}

// Kepala Bengkel dipanggil ke tempat kejadian. Perjalanan yang terputus dilanjutkan setelah keputusan.
function panggil(s, k) {
  s.kejadian = k.id
  const kb = s.kabeng
  if (kb.tuju) kb.tunda = { titik: kb.tuju, aksi: kb.aksi }
  Object.assign(kb, { di: k.titik, tuju: null, sisa: 0, total: 0, aksi: null, lepas: false })
}

export const mobilById = (s, id) => s.mobil.find((m) => m.id === id)
export const mekanikById = (s, id) => s.mekanik.find((m) => m.id === id)
// Mobil dianggap beres begitu siap diserahkan. Jam itulah yang dibandingkan dengan janji.
export const beres = (m) => m.diserahkan != null
export const hadir = (s, titik) => s.kabeng.di === titik && !s.kabeng.tuju && !s.kabeng.lepas && !s.diri.absen && !s.diri.rehat

// Lift tetap terpakai sampai mobilnya siap diserahkan, termasuk saat menunggu keputusan dan saat cek akhir.
export function liftTerpakai(s) {
  return s.mobil.filter((m) => m.lift != null).length
}

function kosong(s, kunci, jumlah) {
  const pakai = new Set(s.mobil.filter((m) => m[kunci] != null).map((m) => m[kunci]))
  for (let i = 0; i < jumlah; i++) if (!pakai.has(i)) return i
  return null
}

export function mekanikBebas(s) {
  const sibuk = new Set(s.mobil.filter((m) => m.status === 'dikerjakan').flatMap((m) => m.mekanik))
  return s.mekanik.filter((m) => m.status === 'hadir' && !m.rehat && !sibuk.has(m.id))
}

// Mobil bisa mulai dikerjakan setelah didaftarkan SA dan part-nya siap.
export function bisaDikerjakan(s, mobil) {
  return mobil.status === 'antre' && mobil.partSiap
}

// Jam part dari pemasok tiba. Hanya kejadian "Part terlambat" yang menggesernya; di hari tanpa kejadian itu part
// datang sesuai jadwal, supaya mobilnya tidak menunggu selamanya.
export function jamPartPemasok(s, m) {
  if (m.partMenit != null) return m.partMenit
  const telat = m.id === 'C' && !kabul(s, 'lancar') && jadwalHari(s).kejadian.some(([id]) => id === 'part')
  return telat ? 14 * 60 : m.partJadwal
}

// Perkiraan jam part siap: dari pemasok, atau dari urutan di gudang.
export function perkiraanPart(s, mobil) {
  if (mobil.partSiap) return s.menit
  if (mobil.pemasok) return mobil.partMenit || mobil.partJadwal
  const urut = s.gudang.antre.indexOf(mobil.id)
  if (urut < 0) return s.menit + (mobil.status === 'datang' || mobil.status === 'terima' ? LAMA_TERIMA : 0) + LAMA_PART
  return s.menit + (s.gudang.sisa || LAMA_PART) + urut * LAMA_PART
}

// Lama kerja untuk satu atau dua mekanik (dua = senior membimbing junior).
function tumbuhkan(m, n, kali = 1) {
  const tambah = Math.min(n * kali, TUMBUH_SEHARI * kali - (m.tumbuhHariIni || 0))
  if (tambah > 0) { m.tumbuh += tambah; m.tumbuhHariIni = (m.tumbuhHariIni || 0) + tambah }
}

export const capek = (m) => m.lelah || m.beban >= BATAS_BEBAN
export const bisaRehat = (s, m) => !s.tutup && capek(m) && mekanikBebas(s).some((x) => x.id === m.id)

function rehatkan(s, idMekanik) {
  const m = mekanikById(s, idMekanik)
  if (!m || !bisaRehat(s, m)) throw new Error('Mekanik ini belum bisa diistirahatkan.')
  m.rehat = LAMA_REHAT_TIM
  catat(s, 'rehat_tim', { mekanik: m.id })
}
export const ahliCocok = (mobil, tim) => !!mobil.jenis && tim.some((m) => m.ahli === mobil.jenis)

export function lamaKerja(s, mobil, ids) {
  const tim = ids.map((id) => mekanikById(s, id))
  const lv = Math.max(...tim.map((m) => m.level))
  let menit = mobil.sisa ?? mobil.durasi
  if (mobil.sisa == null) {
    const kurang = mobil.level - lv
    if (kurang === 1) menit += 60
    if (kurang >= 2) menit += 120
  }
  if (tim.some((m) => m.kesal)) menit += 60
  if (mobil.sisa == null && ahliCocok(mobil, tim)) menit -= CEPAT_AHLI
  if (mobil.sisa == null && tim.some(capek)) menit += LAMBAT_LELAH
  if (mobil.sisa == null && s.diri.brief && !s.diri.brief.includes('rencana') && tim.some((m) => !m.sudahKerja)) menit += MOLOR_TANPA_RENCANA
  return menit
}

export function perkiraanSelesai(s, mobil) {
  if (beres(mobil)) return mobil.diserahkan
  if (mobil.status === 'dikerjakan') return s.menit + mobil.sisa
  if (mobil.status === 'siap') return s.menit
  if (mobil.status === 'cek') return s.menit + mobil.sisaCek
  if (mobil.status === 'tertahan') return null
  return Math.max(s.menit, perkiraanPart(s, mobil)) + (mobil.sisa ?? mobil.durasi)
}

export function akanTelat(s, mobil) {
  if (!mobil.janji || beres(mobil)) return false
  const p = perkiraanSelesai(s, mobil)
  return p == null || p > mobil.janji
}

// ------------------------------------------------------------ aksi

export function tugaskan(s, idMobil, ids) {
  const mobil = mobilById(s, idMobil)
  if (s.kejadian) throw new Error('Jawab kejadian dulu.')
  if (s.tutup) throw new Error('Bengkel sudah tutup.')
  if (!mobil || !bisaDikerjakan(s, mobil)) throw new Error('Mobil ini belum bisa dikerjakan.')
  const lift = kosong(s, 'lift', LIFT)
  if (lift == null) throw new Error('Semua lift sedang terpakai.')
  const bebas = new Set(mekanikBebas(s).map((m) => m.id))
  if (!ids.length || ids.length > 2 || !ids.every((id) => bebas.has(id))) throw new Error('Pilih mekanik yang sedang bebas.')
  const tim = ids.map((id) => mekanikById(s, id))
  const lv = Math.max(...tim.map((m) => m.level))
  // Prioritas: mobil lain yang bisa dikerjakan, janjinya lebih dekat, dan sanggup dikerjakan tim ini.
  const lain = s.mobil.filter((m) => m.id !== mobil.id && bisaDikerjakan(s, m) && m.janji)
  const didahului = lain.filter((m) => m.janji < (mobil.janji || Infinity) && m.level <= lv).map((m) => m.id)
  // Senior terpakai untuk pekerjaan ringan padahal ada pekerjaan berat yang menunggu.
  const beratMenunggu = lain.some((m) => m.level >= 3 && m.level > mobil.level)
  mobil.sisa = lamaKerja(s, mobil, ids)
  mobil.total = mobil.sisa
  for (const m of tim) m.sudahKerja = true
  mobil.kurang = mobil.level - lv
  if (mobil.kurang >= 1 && mobil.cacatAktif !== true) mobil.cacatAktif = 'kurang_level'
  mobil.status = 'dikerjakan'
  mobil.lift = lift
  mobil.mekanik = ids
  mobil.mulai ??= s.menit
  s.idleRun = 0
  const bimbingan = ids.length === 2 && tim.some((m) => m.level < mobil.level) && tim.some((m) => m.level >= mobil.level)
  // Junior yang ikut memegang pekerjaan di atas levelnya bersama senior mendapat pengalaman.
  if (bimbingan) for (const m of tim) if (m.level < mobil.level) tumbuhkan(m, 1, kabul(s, 'ilmu') ? 2 : 1)
  catat(s, 'tugas', {
    mobil: mobil.id, mekanik: ids, levelMobil: mobil.level, levelTim: lv,
    ahli: ahliCocok(mobil, tim), capek: tim.filter(capek).map((m) => m.id),
    bimbingan: ids.length === 2 && tim.some((m) => m.level < mobil.level) && tim.some((m) => m.level >= mobil.level),
    didahului, seniorBoros: lv - mobil.level >= 2 && beratMenunggu,
  })
}

// Mekanik yang sudah bebas membantu mobil yang masih dikerjakan satu orang.
export const HEMAT_BANTU = 0.3
export const hematBantu = (mobil) => Math.floor((mobil.sisa || 0) * HEMAT_BANTU)
export function bisaDibantu(s, mobil) {
  return !s.tutup && mobil.status === 'dikerjakan' && mobil.mekanik.length === 1 && mobil.sisa > 10 && mekanikBebas(s).length > 0
}
export function bantu(s, idMobil, idMekanik) {
  const mobil = mobilById(s, idMobil)
  if (s.kejadian) throw new Error('Jawab kejadian dulu.')
  if (!mobil || mobil.status !== 'dikerjakan') throw new Error('Mobil ini sedang tidak dikerjakan.')
  if (mobil.mekanik.length >= 2) throw new Error('Mobil ini sudah dipegang dua mekanik.')
  const penolong = mekanikBebas(s).find((m) => m.id === idMekanik)
  if (!penolong) throw new Error('Mekanik itu sedang tidak bebas.')
  const lama = mekanikById(s, mobil.mekanik[0])
  const hemat = hematBantu(mobil)
  mobil.sisa -= hemat
  mobil.mekanik = [...mobil.mekanik, penolong.id]
  penolong.sudahKerja = true
  s.idleRun = 0
  // Penolong yang levelnya cukup menutup kekurangan level mekanik pertama.
  const menutup = mobil.kurang >= 1 && penolong.level >= mobil.level
  if (menutup) {
    mobil.kurang = 0
    if (mobil.cacatAktif === 'kurang_level') mobil.cacatAktif = false
  }
  const bimbingan = menutup || (penolong.level < mobil.level && lama.level >= mobil.level)
  if (bimbingan) tumbuhkan(penolong.level < mobil.level ? penolong : lama, 1, kabul(s, 'ilmu') ? 2 : 1)
  const tugas = [...s.log].reverse().find((l) => l.jenis === 'tugas' && l.mobil === mobil.id)
  if (tugas) Object.assign(tugas, { mekanik: mobil.mekanik, levelTim: Math.max(lama.level, penolong.level), bimbingan: tugas.bimbingan || bimbingan, dibantu: true, capek: [lama, penolong].filter(capek).map((m) => m.id) })
  catat(s, 'bantu', { mobil: mobil.id, mekanik: penolong.id, hemat, menutup })
  return { hemat, menutup }
}

export function kabari(s, idMobil) {
  const mobil = mobilById(s, idMobil)
  if (!mobil || mobil.dikabari != null) return
  mobil.dikabari = s.menit
  // Pelanggan di ruang tunggu dikabari tatap muka, jadi sekaligus tersapa.
  if (mobil.tunggu) mobil.disapa ??= s.menit
  catat(s, 'kabari', { mobil: mobil.id, telatTerlihat: akanTelat(s, mobil) })
}

// Pelanggan yang sedang berada di ruang tunggu.
export function diRuangTunggu(s) {
  return s.mobil.filter((m) => m.tunggu && !['datang', 'terima', 'diserahkan'].includes(m.status) && m.sisaSerah == null)
}

export function sapa(s) {
  const belum = diRuangTunggu(s).filter((m) => m.disapa == null)
  if (!belum.length) throw new Error('Semua pelanggan di ruang tunggu sudah Anda sapa.')
  for (const m of belum) m.disapa = s.menit
  catat(s, 'sapa', { jumlah: belum.length })
}

export function dahulukan(s, idMobil) {
  const antre = s.gudang.antre
  const i = antre.indexOf(idMobil)
  // Part yang sedang disiapkan tidak disela.
  const depan = s.gudang.sisa > 0 && s.gudang.sisa < LAMA_PART ? 1 : 0
  if (i < 0) throw new Error('Part mobil ini tidak sedang menunggu disiapkan.')
  if (i <= depan) throw new Error('Part mobil ini sudah di urutan terdepan.')
  const janjiLain = antre.slice(depan).filter((id) => id !== idMobil).map((id) => mobilById(s, id).janji || Infinity)
  antre.splice(i, 1)
  antre.splice(depan, 0, idMobil)
  if (depan === 0) s.gudang.sisa = 0
  catat(s, 'dahulukan', { mobil: idMobil, terdekat: (mobilById(s, idMobil).janji || Infinity) <= Math.min(...janjiLain) })
}

function siapSerah(s, mobil) {
  mobil.status = 'serah'
  mobil.diserahkan = s.menit
  mobil.lift = null
}

function selesaiSerah(s, mobil, menit = s.menit) {
  mobil.status = 'diserahkan'
  mobil.pulang = menit
  mobil.bay = null
  mobil.sisaSerah = null
  mobil.pelayan = null
  s.omzet += mobil.biaya || 0
  beriUlasan(s, mobil)
}

export function serahkan(s, idMobil, cekAkhir) {
  const mobil = mobilById(s, idMobil)
  if (!mobil || mobil.status !== 'siap') return
  catat(s, cekAkhir ? 'cek_akhir' : 'serahkan_langsung', { mobil: mobil.id, cacat: !!mobil.cacatAktif })
  if (cekAkhir) {
    mobil.status = 'cek'
    mobil.sisaCek = lamaCek(s)
    // Dua tingkat di atas mekaniknya: hasilnya tidak bisa sekadar dirapikan, harus dikerjakan ulang.
    mobil.ulang = mobil.cacatAktif === 'kurang_level' && mobil.kurang >= 2
    if (mobil.cacatAktif) mobil.tertangkap = mobil.cacatAktif === true ? mobil.cacat : mobil.ulang ? 'Hasil kerja harus diulang oleh mekanik yang levelnya sesuai' : 'Hasil kerja perlu dirapikan'
    mobil.cacatAktif = false
  } else siapSerah(s, mobil)
  periksaTutup(s)
}

// ------------------------------------------------------------ Kepala Bengkel berkeliling

export function lamaJalan(dari, ke) {
  if (dari === ke) return 0
  const a = titikById(dari)
  const b = titikById(ke)
  return Math.max(1, Math.round((Math.abs(a.z - LORONG_Z) + Math.abs(a.x - b.x) + Math.abs(b.z - LORONG_Z)) / LAJU_JALAN))
}

export function titikAksi(s, aksi) {
  if (aksi.jenis === 'pergi') return aksi.titik
  if (aksi.jenis === 'kabari') return mobilById(s, aksi.mobil)?.tunggu && diRuangTunggu(s).some((m) => m.id === aksi.mobil) ? 'tunggu' : 'terima'
  if (aksi.jenis === 'dahulukan') return 'gudang'
  if (aksi.jenis === 'sapa') return 'tunggu'
  return 'lift'
}

function lakukan(s, aksi) {
  if (aksi.jenis === 'tugas') tugaskan(s, aksi.mobil, aksi.mekanik)
  if (aksi.jenis === 'bantu') bantu(s, aksi.mobil, aksi.mekanik)
  if (aksi.jenis === 'serahkan') serahkan(s, aksi.mobil, aksi.cek)
  if (aksi.jenis === 'kabari') kabari(s, aksi.mobil)
  if (aksi.jenis === 'dahulukan') dahulukan(s, aksi.mobil)
  if (aksi.jenis === 'sapa') sapa(s)
  if (aksi.jenis === 'rehat') rehatkan(s, aksi.mekanik)
}

// Titik asal bila arah diubah di tengah jalan: ujung yang lebih dekat.
function asalJalan(kb) {
  if (!kb.tuju) return kb.di
  return kb.sisa * 2 > kb.total ? kb.di : kb.tuju
}

// Setiap tindakan dilakukan di tempatnya. Bila Kepala Bengkel belum di sana, ia berjalan dulu dan tindakan menyusul saat tiba.
export function perintah(s, aksi) {
  rekam(s, 'perintah', [aksi])
  if (s.kejadian) throw new Error('Jawab kejadian dulu.')
  if (s.fase !== 'kerja' || s.diri.absen) throw new Error('Anda belum tiba di lantai bengkel.')
  if (s.diri.rehat) throw new Error('Anda sedang istirahat.')
  const titik = titikAksi(s, aksi)
  const kb = s.kabeng
  const kerja = aksi.jenis === 'pergi' ? null : aksi
  const dari = asalJalan(kb)
  if (s.tutup || (dari === titik && !kb.lepas)) {
    Object.assign(kb, { di: titik, tuju: null, sisa: 0, total: 0, aksi: null, lepas: false })
    if (kerja) lakukan(s, kerja)
    return { langsung: true, titik, menit: 0 }
  }
  const menit = Math.max(1, Math.ceil(lamaJalan(dari, titik) * (s.diri.tenaga <= 0 ? 2 : s.diri.tenaga < TENAGA_LELAH ? 1.5 : 1)))
  Object.assign(kb, { di: dari, tuju: titik, sisa: menit, total: menit, aksi: kerja, lepas: false })
  return { langsung: false, titik, menit }
}

// ------------------------------------------------------------ tawaran tambahan
// Satu kali per mobil, setelah mobil terdaftar dan sebelum pekerjaannya selesai. Pelanggan yang menunggu ditemui di
// ruang tunggu; yang sudah pulang ditelepon dari meja penerimaan.
export const jenisMobil = (m) => m.jenis || JENIS_MOBIL[m.id] || 'servis'
export const tawaranMobil = (m) => susunTawaran(m, jenisMobil(m), m.hari || 1)
export const bisaTawar = (s, m) => !!m && !s.tutup && !m.tawar && ['antre', 'dikerjakan'].includes(m.status)
export const titikTawar = (s, m) => (m?.tunggu && diRuangTunggu(s).some((x) => x.id === m.id) ? 'tunggu' : 'terima')

// Percakapan sampai pembuka dijawab pelanggan. Dipakai layar untuk menampilkan obrolan sebelum produk dipilih.
export function obrolanTawar(m, pembuka) {
  const t = tawaranMobil(m)
  const baris = [{ siapa: m.pemilik, teks: t.sapa }]
  const p = t.pembuka.find((x) => x.id === pembuka)
  if (p) baris.push({ siapa: 'Anda', teks: p.ucap }, { siapa: m.pemilik, teks: jawabPembuka(t, pembuka) })
  return baris
}

// produk null berarti Kepala Bengkel memutuskan tidak menawarkan apa pun.
export function tawarkan(s, idMobil, pembuka, idProduk) {
  rekam(s, 'tawarkan', [idMobil, pembuka, idProduk])
  const m = mobilById(s, idMobil)
  if (!bisaTawar(s, m)) throw new Error('Mobil ini sudah tidak bisa ditawari tambahan.')
  if (!hadir(s, titikTawar(s, m))) throw new Error(`Temui pelanggannya di ${titikById(titikTawar(s, m)).nama} dulu.`)
  const t = tawaranMobil(m)
  if (!t.pembuka.some((x) => x.id === pembuka)) throw new Error('Cara membuka pembicaraan tidak dikenal.')
  const buruk = !!PEMBUKA[pembuka].buruk
  // Menjual pekerjaan yang menurut mekanik belum perlu.
  const berlebih = !t.perlu
  const tingkat = t.produk.findIndex((x) => x.id === idProduk)
  const produk = t.produk[tingkat] || null
  const terima = !!produk && mauTerima(t, pembuka, tingkat, produk)
  if (terima) {
    m.biaya += produk.harga
    if (m.sisa != null) { m.sisa += produk.menit; m.total += produk.menit } else m.durasi += produk.menit
  }
  if (buruk) m.catatanPuas.push({ d: terima ? -6 : -12, sebab: 'didesak' })
  else if (!produk && berlebih) m.catatanPuas.push({ d: 4, sebab: 'belum_perlu' })
  else if (terima && !berlebih) m.catatanPuas.push({ d: 4, sebab: 'tawaran_pas' })
  m.tawar = { pembuka, produk: produk?.id || null, nama: produk?.nama || null, harga: produk?.harga || 0, menit: produk?.menit || 0, terima, watak: t.watak, buruk, berlebih: berlebih && !!produk, catatan: t.catatan }
  catat(s, 'tawar', { mobil: m.id, pembuka, produk: produk?.id || null, terima, harga: terima ? produk.harga : 0, buruk, berlebih: berlebih && !!produk })
  const baris = obrolanTawar(m, pembuka)
  if (produk) baris.push({ siapa: 'Anda', teks: `Saran saya ${kecil(produk.nama)}, ${rupiah(produk.harga)}. Pekerjaannya bertambah ${produk.menit} menit.` })
  else baris.push({ siapa: 'Anda', teks: 'Untuk hari ini cukup pekerjaan yang Bapak atau Ibu minta. Temuan tadi saya catat di lembar servis.' })
  baris.push({ siapa: m.pemilik, teks: jawabanAkhir(t, pembuka, terima, produk) })
  return { terima, produk, baris }
}

// Jalan bebas dengan analog: Kepala Bengkel baru dianggap hadir di sebuah titik setelah masuk ke lingkarannya.
export function masukTitik(s, titik) {
  rekam(s, 'masukTitik', [titik])
  if (!bisaBergerak(s) || s.kejadian || !titikById(titik)) return false
  const kb = s.kabeng
  const baru = kb.di !== titik || kb.lepas || kb.tuju
  Object.assign(kb, { di: titik, tuju: null, sisa: 0, total: 0, aksi: null, lepas: false })
  if (baru) catat(s, 'keliling', { titik })
  return true
}

export function tinggalkanTitik(s) {
  rekam(s, 'tinggalkanTitik', [])
  if (!bisaBergerak(s) || s.kejadian) return false
  const kb = s.kabeng
  Object.assign(kb, { di: asalJalan(kb), tuju: null, sisa: 0, total: 0, aksi: null, lepas: true })
  return true
}

export function jawab(s, idKejadian, key) {
  rekam(s, 'jawab', [idKejadian, key])
  const k = KEJADIAN.find((e) => e.id === idKejadian)
  const opsi = k?.opsi.find((o) => o.key === key)
  if (!opsi || s.kejadian !== idKejadian) return null
  s.jawaban[k.id] = key
  s.kejadian = null
  catat(s, 'kejadian', { kejadian: k.id, opsi: key })
  const efek = opsi.efek
  if (k.id === 'part') {
    const c = mobilById(s, 'C')
    if (c && key === 'A') c.dikabari = s.menit
    if (c && key === 'C') { c.partSiap = true; c.partBekas = true } else if (c) c.partMenit = 14 * 60
  }
  if (efek && efek.startsWith('pulang')) {
    const dimas = mekanikById(s, 'dimas')
    const kerja = s.mobil.find((m) => m.status === 'dikerjakan' && m.mekanik.includes('dimas'))
    if (efek === 'pulang_nanti' && kerja) dimas.pulangSetelahKerja = true
    else {
      dimas.status = 'izin'
      if (kerja) {
        kerja.mekanik = kerja.mekanik.filter((id) => id !== 'dimas')
        if (!kerja.mekanik.length) {
          kerja.status = efek === 'pulang_tahan' ? 'tertahan' : 'antre'
          kerja.lift = null
        }
      }
    }
  }
  if (efek === 'tetap_kesal') {
    const dimas = mekanikById(s, 'dimas')
    dimas.kesal = true
    const kerja = s.mobil.find((m) => m.status === 'dikerjakan' && m.mekanik.includes('dimas'))
    if (kerja) { kerja.sisa += 60; kerja.total += 60 }
  }
  if (opsi.geser) for (const m of s.mobil) if (m.janji && ['datang', 'terima', 'antre'].includes(m.status)) m.catatanPuas.push({ d: opsi.geser, sebab: opsi.geser <= -8 ? 'digeser' : 'digeser_kabar' })
  if (efek === 'tambah_jazz') s.mobil.push({ ...mobilBaru(MOBIL_TAMBAHAN.jazz, s.menit, s.hari), cacatAktif: false })
  if (efek?.startsWith('tambah_vip')) s.mobil.push({ ...mobilBaru({ ...MOBIL_TAMBAHAN.vip, janji: efek.endsWith('16') ? 16 : 15 }, s.menit, s.hari), cacatAktif: false, vip: true })
  for (const [id, d] of Object.entries(opsi.puas || {})) mobilById(s, id)?.catatanPuas.push({ d, sebab: opsi.sebab })
  for (const [id, tambah] of Object.entries(opsi.biaya || {})) { const m = mobilById(s, id); if (m) m.biaya += tambah }
  if (opsi.ulasan) s.ulasan.push({ ...opsi.ulasan, menit: s.menit })
  const dipegang = (id) => s.mobil.find((m) => m.status === 'dikerjakan' && m.mekanik.includes(id))
  for (const id of opsi.kesal || []) { const mk = mekanikById(s, id); if (mk) mk.kesal = true }
  for (const [id, n] of Object.entries(opsi.tumbuh || {})) { const mk = mekanikById(s, id); if (mk) tumbuhkan(mk, n, kabul(s, 'ilmu') ? 2 : 1) }
  for (const [id, n] of Object.entries(opsi.lambat || {})) { const m = dipegang(id); if (m) { m.sisa += n; m.total += n } }
  if (opsi.lalai) { const m = dipegang(opsi.lalai); if (m) { m.cacat ??= 'Baut roda dikencangkan tanpa kunci momen'; m.cacatAktif = true } }
  if (opsi.lanjut) { s.kejadian = opsi.lanjut; return opsi.hasil }

  const kb = s.kabeng
  if (kb.tunda) {
    const { titik, aksi } = kb.tunda
    kb.tunda = null
    if (titik === kb.di) { try { if (aksi) lakukan(s, aksi) } catch { /* keadaan sudah berubah, tindakan batal */ } } else {
      const menit = lamaJalan(kb.di, titik)
      Object.assign(kb, { tuju: titik, sisa: menit, total: menit, aksi })
    }
  }
  return opsi.hasil
}

// Meja depan: SA melayani satu orang, menyambut atau menyerahkan. Kepala Bengkel yang hadir ikut melayani satu lagi.
function mejaDepan(s, kabar) {
  for (const m of s.mobil) {
    if (m.status === 'terima') {
      m.sisaTerima -= 1
      if (m.sisaTerima <= 0) {
        m.status = 'antre'
        m.pelayan = null
        if (!m.pemasok) s.gudang.antre.push(m.id)
        kabar.push({ jenis: 'terdaftar', id: m.id })
      }
    } else if (m.status === 'serah' && m.sisaSerah != null) {
      if (hadir(s, 'serah')) m.diantar = true
      m.sisaSerah -= 1
      if (m.sisaSerah <= 0) { selesaiSerah(s, m); kabar.push({ jenis: 'pulang_mobil', id: m.id }) }
    }
  }
  for (const m of s.mobil) if (m.status === 'serah' && m.bay == null) m.bay = kosong(s, 'bay', BAY)

  const sibuk = (siapa) => s.mobil.some((m) => m.pelayan === siapa)
  const sambut = s.mobil.filter((m) => m.status === 'datang')
  const serah = s.mobil.filter((m) => m.status === 'serah' && m.bay != null && m.sisaSerah == null).sort((a, b) => a.diserahkan - b.diserahkan)
  const mulaiSambut = (m, siapa) => { m.status = 'terima'; m.sisaTerima = LAMA_TERIMA; m.pelayan = siapa; m.lamaSambut = s.menit - m.datang }
  const mulaiSerah = (m, siapa) => { m.sisaSerah = LAMA_SERAH; m.pelayan = siapa; if (siapa === 'kabeng') m.diantar = true }
  if (!sibuk('sa')) {
    const a = sambut[0]
    const b = serah[0]
    if (a && (!b || a.datang <= b.diserahkan)) mulaiSambut(sambut.shift(), 'sa')
    else if (b) mulaiSerah(serah.shift(), 'sa')
  }
  if (!sibuk('kabeng')) {
    if (hadir(s, 'terima') && sambut[0]) mulaiSambut(sambut[0], 'kabeng')
    else if (hadir(s, 'serah') && serah[0]) mulaiSerah(serah[0], 'kabeng')
  }
}

function gudangPart(s, kabar) {
  const g = s.gudang
  if (!g.antre.length) { g.sisa = 0; return }
  if (g.sisa <= 0) g.sisa = LAMA_PART
  g.sisa -= 1
  if (g.sisa > 0) return
  const m = mobilById(s, g.antre.shift())
  m.partSiap = true
  m.partMenit = s.menit
  kabar.push({ jenis: 'part_siap', id: m.id })
}

function jalanKabeng(s, kabar) {
  const kb = s.kabeng
  if (!kb.tuju) return
  kb.sisa -= 1
  if (kb.sisa > 0) return
  const aksi = kb.aksi
  Object.assign(kb, { di: kb.tuju, tuju: null, sisa: 0, total: 0, aksi: null })
  catat(s, 'keliling', { titik: kb.di })
  let galat = ''
  try { if (aksi) lakukan(s, aksi) } catch (e) { galat = e.message }
  kabar.push({ jenis: 'tiba', titik: kb.di, aksi, galat })
}

// Maju satu menit. Mengembalikan daftar peristiwa supaya tampilan bisa mengabarkannya.
export function maju(s) {
  const kabar = []
  if (s.kejadian || s.tutup || s.selesai || s.tanya || s.fase !== 'kerja') return kabar

  // Menit-mekanik menganggur padahal ada lift kosong dan mobil yang sanggup ia kerjakan.
  const bebas = mekanikBebas(s)
  const liftKosong = LIFT - liftTerpakai(s)
  const menunggu = s.mobil.filter((m) => bisaDikerjakan(s, m))
  const makanSiang = s.menit >= MULAI_ISTIRAHAT && s.menit < BATAS_ISTIRAHAT
  for (const mk of s.mekanik) {
    if (mk.rehat) {
      mk.rehat -= 1
      if (!mk.rehat) { mk.beban = Math.max(0, mk.beban - PULIH_REHAT_TIM); mk.lelah = false; kabar.push({ jenis: 'mekanik_segar', id: mk.id }) }
    } else if (makanSiang && mk.makan < 30 && bebas.includes(mk)) {
      mk.makan += 1
      if (mk.makan === 30) { const tadi = capek(mk); mk.beban = Math.max(0, mk.beban - PULIH_MAKAN); mk.lelah = false; if (tadi) kabar.push({ jenis: 'mekanik_segar', id: mk.id }) }
    }
  }
  // Jam makan siang tidak dihitung menganggur.
  const nganggur = !makanSiang && liftKosong > 0 && menunggu.length
    ? Math.min(bebas.filter((mk) => menunggu.some((m) => m.level <= mk.level + 1)).length, liftKosong, menunggu.length)
    : 0
  if (nganggur) {
    s.idleRun += 1
    if (s.idleRun === TENGGANG_NGANGGUR + 1) catat(s, 'menganggur', { jumlah: nganggur })
    if (s.idleRun > TENGGANG_NGANGGUR) s.idleMenit += nganggur
  } else s.idleRun = 0

  s.menit += 1
  const d = s.diri
  if (d.absen && s.menit >= d.kembali) { d.absen = false; kabar.push({ jenis: 'hadir' }) }
  if (d.rehat) {
    d.rehat -= 1
    if (!d.rehatJeda) d.istirahat.lama += 1
    // Tenaga pulih sedikit demi sedikit, jadi ngopi yang disudahi lebih cepat hanya memberi sebagian.
    d.tenaga = Math.min(100, d.tenaga + (d.rehatJeda ? TENAGA_JEDA / LAMA_JEDA : 1))
    if (!d.rehat) { kabar.push({ jenis: 'usai_istirahat' }); d.rehatJeda = false }
  } else if (!d.absen) {
    d.tenaga = Math.max(0, d.tenaga - (d.lembur ? 1 / 4 : 1 / 7) * (kabul(s, 'sabar') ? 0.7 : 1))
    if (d.tenaga < TENAGA_LELAH && !d.lelah) { d.lelah = true; d.pernahLelah = true; kabar.push({ jenis: 'lelah' }) }
    if (d.tenaga >= TENAGA_LELAH + 5) d.lelah = false
    // Tenaga habis: Kepala Bengkel pingsan dan bengkel berjalan tanpa dia sampai ia siuman.
    if (d.tenaga <= 0 && !s.tutup) {
      const kb = s.kabeng
      Object.assign(kb, { di: asalJalan(kb), tuju: null, sisa: 0, total: 0, aksi: null, tunda: null, lepas: false })
      Object.assign(d, { absen: true, kembali: s.menit + LAMA_PINGSAN, pingsanSampai: s.menit + LAMA_PINGSAN, pingsan: (d.pingsan || 0) + 1, tenaga: TENAGA_LELAH, lelah: true })
      catat(s, 'pingsan', {})
      kabar.push({ jenis: 'pingsan' })
    }
  }
  if (s.menit === MULAI_ISTIRAHAT && !d.istirahat) kabar.push({ jenis: 'jam_istirahat' })
  jalanKabeng(s, kabar)
  for (const m of s.mobil) {
    if (m.status === 'cek') {
      m.sisaCek -= 1
      if (m.sisaCek <= 0 && m.ulang) {
        Object.assign(m, { ulang: false, status: 'antre', lift: null, mekanik: [], sisa: LAMA_ULANG, total: LAMA_ULANG })
        catat(s, 'kerja_ulang', { mobil: m.id })
        kabar.push({ jenis: 'ulang', id: m.id })
      } else if (m.sisaCek <= 0) { siapSerah(s, m); kabar.push({ jenis: 'serah', id: m.id }) }
    } else if (m.status === 'dikerjakan') {
      m.sisa -= 1
      for (const id of m.mekanik) {
        const mk = mekanikById(s, id)
        mk.beban += kabul(s, 'tim') ? 0.5 : 1
        if (d.lembur) mk.lembur = true
        if (mk.beban === BATAS_BEBAN) kabar.push({ jenis: 'mekanik_lelah', id })
      }
      // Pendampingan hanya menutup selisih satu tingkat.
      if (m.cacatAktif === 'kurang_level' && m.kurang === 1 && hadir(s, 'lift')) {
        m.didampingi += 1
        if (m.didampingi >= LAMA_DAMPINGI) {
          m.cacatAktif = false
          catat(s, 'dampingi', { mobil: m.id })
          kabar.push({ jenis: 'dampingi', id: m.id })
        }
      }
      if (m.sisa <= 0) {
        m.status = 'siap'
        m.selesaiKerja = s.menit
        kabar.push({ jenis: 'siap', id: m.id })
        for (const id of m.mekanik) {
          const mk = mekanikById(s, id)
          if (mk.pulangSetelahKerja) { mk.status = 'izin'; mk.pulangSetelahKerja = false; kabar.push({ jenis: 'pulang', id }) }
        }
      }
    } else if (m.pemasok && !m.partSiap && s.menit >= jamPartPemasok(s, m)) {
      m.partSiap = true
      kabar.push({ jenis: 'part', id: m.id })
    }
  }
  mejaDepan(s, kabar)
  gudangPart(s, kabar)

  if (s.menit >= TUTUP && d.lembur == null) {
    if (perluLembur(s)) {
      s.tanya = 'lembur'
      d.rehat = 0
      kabar.push({ jenis: 'tanya_lembur' })
      return kabar
    }
    d.lembur = false
  }
  if (d.lembur) {
    d.lemburMenit += 1
    d.upahLembur += s.mobil.filter((m) => m.status === 'dikerjakan').flatMap((m) => m.mekanik).length * (UPAH_LEMBUR / 60)
  }
  if (s.menit >= (d.lembur ? BATAS_LEMBUR : TUTUP) || (d.lembur && !adaKerja(s))) {
    tutupBengkel(s)
    kabar.push({ jenis: 'tutup' })
    return kabar
  }
  for (const id of datang(s)) kabar.push({ jenis: 'datang', id })
  if (s.kejadian) {
    // Kejadian memanggil Anda dari istirahat.
    if (d.rehat) { d.rehat = 0; kabar.push({ jenis: 'istirahat_terpotong' }) }
    kabar.push({ jenis: 'kejadian', id: s.kejadian })
  }
  return kabar
}

// Setelah jam tutup, mobil yang selesai tetap diputuskan dulu. Cek akhir dan serah terima yang masih berjalan dituntaskan lewat jam tutup.
function periksaTutup(s) {
  if (!s.tutup || s.selesai || s.mobil.some((m) => m.status === 'siap')) return
  for (const m of s.mobil) {
    if (m.status === 'cek') {
      m.status = 'serah'
      m.diserahkan = s.menit + m.sisaCek
      m.lift = null
    }
    if (m.status === 'serah') selesaiSerah(s, m, Math.max(s.menit, m.diserahkan) + (m.sisaSerah ?? LAMA_SERAH))
    else if (m.status !== 'diserahkan') beriUlasan(s, m)
  }
  Object.assign(s.kabeng, { tuju: null, sisa: 0, total: 0, aksi: null, tunda: null })
  s.selesai = true
}

// ------------------------------------------------------------ ulasan pelanggan

const TEKS_ULASAN = {
  tepat: [
    'Selesai sesuai jam yang dijanjikan. Saya tidak perlu menunggu lama.',
    'Dijanjikan jam {janji}, jam {selesai} mobil sudah bisa saya bawa pulang.',
    '{mobil} saya beres sebelum jam {janji}. Sempat kembali ke kantor tanpa terburu-buru.',
    'Tepat waktu. Jam {selesai} saya sudah ditelepon untuk ambil mobil.',
  ],
  tanpa_janji: ['Pekerjaannya beres dan penjelasannya jelas.', 'Tidak dijanjikan jam tertentu, tapi jam {selesai} sudah selesai.'],
  telat_dikabari: [
    'Mobil selesai lewat dari janji, tapi saya dikabari lebih dulu jadi bisa mengatur waktu.',
    'Mundur dari jam {janji} ke {selesai}. Saya sudah diberi tahu sebelumnya, jadi tidak menunggu sia-sia.',
  ],
  telat_diam: 'Dijanjikan jam {janji}, baru selesai jam {selesai}. Tidak ada yang mengabari.',
  telat_lama: 'Molor lebih dari satu jam dari janji dan tidak ada kabar.',
  belum_dikabari: 'Mobil belum selesai sampai bengkel tutup. Untung saya sudah dikabari sebelumnya.',
  belum_diam: 'Sampai bengkel tutup mobil saya belum beres, dan tidak ada kabar sama sekali.',
  disapa: 'Kepala bengkelnya datang ke ruang tunggu dan menjelaskan mobil saya sudah sampai mana.',
  diantar: 'Mobil diserahkan langsung oleh kepala bengkel, pekerjaannya dijelaskan satu per satu.',
  serah_lama: 'Mobil sudah selesai, tapi saya masih menunggu lama untuk serah terima.',
  sambut_lama: 'Saya lama berdiri di depan meja penerimaan sebelum dilayani.',
  menginap: ['Mobil saya dijanjikan selesai kemarin dan baru beres hari ini.', 'Harusnya kemarin sudah bisa saya ambil. Mobilnya menginap semalam di bengkel.'],
  doa: 'Pelayanannya menenangkan. Saya pulang dengan hati lega.',
  jujur_part: 'Part terlambat dari pemasok. Saya langsung ditelepon dan diberi pilihan, jadi tidak kecewa.',
  nunggu_part: 'Part ternyata terlambat, dan saya baru tahu belakangan.',
  bohong: 'Saya telepon, katanya sedang dikerjakan. Ternyata part-nya saja belum datang.',
  temuan_jujur: 'Saya dikirimi foto minyak rem yang sudah keruh. Dijelaskan mana yang perlu sekarang dan mana yang bisa nanti.',
  tagihan_kaget: 'Tagihan membengkak. Ada pekerjaan yang tidak pernah saya setujui.',
  didesak: ['Saya didesak mengambil pekerjaan tambahan yang tidak saya minta.', 'Baru datang sudah ditawari ini-itu dengan alasan harga mau naik. Saya tidak nyaman.'],
  belum_perlu: ['Kepala bengkelnya bilang temuan di {mobil} belum perlu dikerjakan. Jarang ada bengkel sejujur itu.', 'Saya kira akan ditawari macam-macam, ternyata malah diberi tahu belum perlu.'],
  tawaran_pas: ['Saya ditunjukkan kondisi {mobil} apa adanya, lalu ditawari yang memang saya butuhkan.', 'Ditanya dulu mobilnya dipakai untuk apa, baru disarankan. Saya jadi yakin mengambilnya.'],
  dipaksa_paket: 'Saya hanya minta ganti kampas, malah ditawari paket macam-macam.',
  didengar: 'Saya datang marah karena mobil masih bunyi. Keluhan saya didengar dan mobilnya langsung ditangani.',
  janji_gratis: 'Saya dijanjikan ganti part gratis, padahal mobilnya belum diperiksa.',
  antre_jelas: 'Saya datang tanpa janji. Antreannya dijelaskan dan saya diberi jam yang masuk akal.',
  didahulukan: 'Mobil saya langsung dikerjakan.',
  digeser: 'Saya datang lebih dulu, tapi ada mobil lain yang didahulukan tanpa penjelasan.',
  digeser_kabar: 'Mobil saya digeser karena ada yang didahulukan. Setidaknya saya dikabari.',
}
// Bila tidak ada keluhan, cerita yang paling khas didahulukan daripada sekadar "tepat waktu".
const URUT_PUJIAN = ['didengar', 'jujur_part', 'temuan_jujur', 'belum_perlu', 'tawaran_pas', 'antre_jelas', 'diantar', 'disapa', 'telat_dikabari', 'belum_dikabari', 'didahulukan', 'janji_gratis', 'tepat', 'tanpa_janji']

function beriUlasan(s, m) {
  if (m.ulasan) return
  const f = [...m.catatanPuas]
  if (!beres(m)) f.push(m.dikabari != null ? { d: -22, sebab: 'belum_dikabari' } : { d: -50, sebab: 'belum_diam' })
  else if (!m.janji) f.push({ d: 8, sebab: 'tanpa_janji' })
  else {
    const telat = m.diserahkan - m.janji
    if (telat <= 0) f.push({ d: 12, sebab: 'tepat' })
    else if (m.dikabari != null && m.dikabari <= m.janji) f.push({ d: -4, sebab: 'telat_dikabari' })
    else f.push({ d: m.dikabari != null ? -22 : -34, sebab: 'telat_diam' })
    if (telat > 60 && !(m.dikabari != null && m.dikabari <= m.janji)) f.push({ d: -8, sebab: 'telat_lama' })
  }
  if (m.disapa != null) f.push({ d: 6, sebab: 'disapa' })
  if (m.diantar) f.push({ d: 6, sebab: 'diantar' })
  if (beres(m) && m.pulang - m.diserahkan > 25) f.push({ d: -6, sebab: 'serah_lama' })
  if (m.lamaSambut > 15) f.push({ d: -6, sebab: 'sambut_lama' })

  const puas = batas((m.comeback ? 62 : 76) + f.reduce((a, x) => a + x.d, 0))
  const bintang = puas >= 88 ? 5 : puas >= 72 ? 4 : puas >= 54 ? 3 : puas >= 36 ? 2 : 1
  const keluhan = f.filter((x) => x.d < -4).sort((a, b) => a.d - b.d)[0]
  const sebab = keluhan ? keluhan.sebab : URUT_PUJIAN.find((k) => f.some((x) => x.sebab === k)) || 'tanpa_janji'
  // Pelanggan dengan pengalaman serupa tetap menulis dengan kalimatnya sendiri.
  const pilihan = [].concat(TEKS_ULASAN[sebab])
  const teks = pilihan[s.ulasan.length % pilihan.length].replace('{janji}', jamLabel(m.janji || 0)).replace('{selesai}', jamLabel(m.diserahkan || 0)).replace('{mobil}', m.mobil)
  m.ulasan = { bintang, puas, sebab }
  s.ulasan.push({ id: m.id, nama: m.pemilik, mobil: m.mobil, bintang, teks, menit: Math.min(s.menit, TUTUP) })
}

export function rating(s) {
  return s.ulasan.length ? s.ulasan.reduce((a, u) => a + u.bintang, 0) / s.ulasan.length : null
}

export const rupiah = (ribu) => (ribu >= 1000 ? `Rp ${(ribu / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt` : ribu ? `Rp ${ribu} rb` : 'Rp 0')

// ------------------------------------------------------------ hasil & penilaian

const SEBAB_SUSULAN = {
  bekas: 'Seminggu kemudian shock depan bunyi lagi. Ternyata yang dipasang shock bekas.',
  level: 'Baru beberapa hari dipakai, masalahnya muncul lagi. Saya harus kembali ke bengkel.',
}

export function ringkasan(s) {
  const diserahkan = s.mobil.filter(beres)
  const tepat = diserahkan.filter((m) => m.janji && m.diserahkan <= m.janji)
  const comeback = diserahkan.filter((m) => m.cacatAktif || m.partBekas).map((m) => {
    const tersembunyi = m.cacat && m.cacatAktif === true
    return {
      id: m.id, mobil: m.mobil, pemilik: m.pemilik,
      sebab: m.partBekas ? 'Shock bekas cepat rusak' : (tersembunyi ? m.cacat : 'Pekerjaan di atas kemampuan mekanik, hasil kurang beres'),
      ulasan: m.partBekas ? SEBAB_SUSULAN.bekas : tersembunyi ? `Beberapa hari kemudian saya harus kembali: ${m.cacat.charAt(0).toLowerCase()}${m.cacat.slice(1)}.` : SEBAB_SUSULAN.level,
    }
  })
  return {
    total: s.mobil.length,
    diserahkan: diserahkan.length,
    tepat: tepat.length,
    berjanji: s.mobil.filter((m) => m.janji).length,
    belum: s.mobil.filter((m) => !beres(m)),
    comeback,
    tertangkap: s.mobil.filter((m) => m.tertangkap).map((m) => ({ mobil: m.mobil, temuan: m.tertangkap })),
    rating: rating(s),
    omzet: s.omzet,
    tawaran: s.mobil.filter((m) => m.tawar).map((m) => ({ id: m.id, mobil: m.mobil, pemilik: m.pemilik, ...m.tawar })),
    belumDitawari: s.mobil.filter((m) => !m.tawar).length,
  }
}

// Tiap penugasan dibaca sebagai keputusan formasi: siapa mengerjakan apa, dan cocok tidaknya dengan levelnya.
export function formasi(s) {
  return s.log.filter((l) => l.jenis === 'tugas').map((l) => {
    const selisih = l.levelTim - l.levelMobil
    let putusan = 'Level pas dengan pekerjaan'
    let baik = true
    if (selisih <= -2) { putusan = 'Jauh di atas kemampuan mekaniknya'; baik = false }
    else if (selisih === -1) { putusan = 'Satu tingkat di atas kemampuan mekaniknya'; baik = false }
    else if (l.seniorBoros) { putusan = 'Senior terpakai untuk pekerjaan ringan saat ada pekerjaan berat menunggu'; baik = false }
    else if (l.bimbingan) putusan = 'Senior memegang, junior ikut belajar'
    else if (selisih >= 1) putusan = 'Mekaniknya di atas kebutuhan pekerjaan'
    if (baik && l.capek?.length) { putusan += ', tetapi sudah bekerja lebih dari lima jam hari ini'; baik = false }
    else if (baik && l.ahli) putusan += ', dan sesuai keahliannya'
    const m = mobilById(s, l.mobil)
    // Saran untuk diputar ulang: mekanik hadir dengan level terendah yang masih cukup.
    const saran = selisih < 0 ? [...s.mekanik].filter((k) => k.status !== 'sakit' && k.level >= l.levelMobil).sort((x, y) => x.level - y.level)[0] : null
    return { id: m.id, menit: l.menit, mobil: m.mobil, kerja: m.kerja, butuh: l.levelMobil, tim: l.mekanik.map((id) => mekanikById(s, id)), putusan, baik, saran: saran && { id: saran.id, nama: saran.nama } }
  })
}

// Yang terbawa ke hari berikutnya: mobil yang belum selesai menginap, junior yang cukup dibimbing naik level,
// lelah karena lembur tidak terbawa.
export function hasilBawaan(s) {
  const naik = []
  const tim = {}
  for (const m of s.mekanik) {
    let { level, tumbuh } = m
    if (tumbuh >= TUMBUH_NAIK && level < LEVEL_PUNCAK) { level += 1; tumbuh = 0; naik.push({ id: m.id, nama: m.nama, level }) }
    tim[m.id] = { level, tumbuh }
  }
  const menginap = s.mobil.filter((m) => !beres(m) && m.status !== 'diserahkan').slice(0, 3).map((m, i) => ({
    id: `Y${i + 1}`, datang: 8, mobil: m.mobil, bodi: m.bodi, warna: m.warna, plat: m.plat, pemilik: m.pemilik,
    kerja: m.kerja.startsWith('Lanjutan kemarin') ? m.kerja : `Lanjutan kemarin: ${m.kerja.charAt(0).toLowerCase()}${m.kerja.slice(1)}`,
    jenis: m.jenis, level: m.level, jam: Math.max(30, m.sisa ?? m.durasi) / 60, janji: 10, tunggu: false, biaya: m.biaya, menginap: true, tertunda: true,
  }))
  return { tim, menginap, // Semalam semua mekanik beristirahat, jadi lelah karena lembur tidak terbawa ke pagi berikutnya.
    lelah: [], naik, reputasi: rating(s) }
}

// Memutar ulang hari yang sama dengan satu penugasan diganti, untuk melihat akibatnya. Perintah lain diulang apa adanya;
// yang tidak lagi mungkin dilewati, jadi hasilnya perkiraan.
export function putarUlang(asal, ganti) {
  const s = buatState({ tenaga: asal.diri.tenagaAwal, hari: asal.hari, bawaan: asal.bawaan, tidur: asal.diri.tidurKemarin, pingsan: asal.diri.pingsanKemarin, rencana: asal.diri.rencanaSiap })
  s.urutan = asal.urutan
  const F = { tundaAlarm, tahajud, berangkat, tibaBengkel, brief, istirahat, jeda, sudahiIstirahat, putusLembur, tutupBengkel, perintah, jawab, masukTitik, tinggalkanTitik, tawarkan }
  const rekam = JSON.parse(JSON.stringify(asal.rekam || []))
  const tugasKe = (r) => r.f === 'perintah' && r.args[0]?.jenis === 'tugas'
  const sasaran = rekam.findIndex((r) => tugasKe(r) && r.args[0].mobil === ganti.mobil)
  if (sasaran < 0) return null
  // Mekanik pengganti biasanya sedang memegang mobil lain pada jam itu, jadi kedua penugasan ditukar.
  const lama = rekam[sasaran].args[0].mekanik[0]
  const baru = ganti.mekanik[0]
  for (let i = sasaran - 1; i >= 0; i--) {
    if (tugasKe(rekam[i]) && rekam[i].args[0].mekanik.includes(baru)) { rekam[i].args[0].mekanik = rekam[i].args[0].mekanik.map((id) => (id === baru ? lama : id)); break }
  }
  rekam[sasaran].args[0].mekanik = ganti.mekanik
  // Penugasan yang belum bisa dijalankan dicoba lagi tiap menit dengan mekanik bebas yang levelnya paling pas.
  const tunda = []
  const cobaTunda = () => {
    for (const a of [...tunda]) {
      const m = mobilById(s, a.mobil)
      if (!m || m.status !== 'antre') { tunda.splice(tunda.indexOf(a), 1); continue }
      if (!bisaDikerjakan(s, m) || liftTerpakai(s) >= LIFT) continue
      const bebas = mekanikBebas(s).sort((x, y) => x.level - y.level)
      const pilih = a.mekanik.every((id) => bebas.some((k) => k.id === id)) ? a.mekanik : [(bebas.find((k) => k.level >= m.level) || bebas.at(-1))?.id].filter(Boolean)
      if (!pilih.length) continue
      try { tugaskan(s, m.id, pilih); tunda.splice(tunda.indexOf(a), 1) } catch { /* coba lagi menit berikutnya */ }
    }
  }
  const langkah = () => { cobaTunda(); maju(s) }
  for (const r of rekam) {
    for (let i = 0; i < 900 && s.fase === 'kerja' && s.menit < r.menit && !s.kejadian && !s.tanya && !s.tutup; i++) langkah()
    if (tugasKe(r)) { tunda.push(r.args[0]); cobaTunda(); continue }
    try { F[r.f](s, ...r.args) } catch { /* keadaan sudah berbeda dari hari aslinya */ }
  }
  for (let i = 0; i < 1500 && !s.selesai; i++) {
    if (s.kejadian) jawab(s, s.kejadian, asal.jawaban[s.kejadian] ?? 'A')
    else if (s.tanya) putusLembur(s, !!asal.diri.lembur)
    else if (s.tutup) { const m = s.mobil.find((x) => x.status === 'siap'); if (m) serahkan(s, m.id, true); else break }
    else langkah()
  }
  return s
}

const rata = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
function batas(n) { return Math.max(0, Math.min(100, Math.round(n))) }

// Skor permainan: rata-rata enam kemampuan. Predikat hanya sebutan di layar hasil.
export function skorTotal(n) {
  return Math.round(KOMPETENSI.reduce((a, k) => a + n[k.key], 0) / KOMPETENSI.length)
}
export function predikat(total) {
  if (total >= 90) return 'Kepala Bengkel andalan'
  if (total >= 75) return 'Siap memegang bengkel'
  if (total >= 55) return 'Perlu jam terbang lagi'
  return 'Hari yang berat'
}

export function nilai(s) {
  const tugas = s.log.filter((l) => l.jenis === 'tugas')
  const dariKejadian = (k) => KEJADIAN.flatMap((e) => {
    const o = e.opsi.find((x) => x.key === s.jawaban[e.id])
    return o && o.nilai[k] != null ? [o.nilai[k]] : []
  })

  const cocok = tugas.map((t) => {
    const selisih = t.levelTim - t.levelMobil
    if (selisih < 0) return selisih === -1 ? 40 : 0
    return t.seniorBoros ? 60 : 100
  })
  const bagi = cocok.length ? (rata(cocok) ?? 0) - (s.idleMenit / 60) * 6 : 0

  const prioritas = tugas.length ? 100 - (tugas.filter((t) => t.didahului.length).length / tugas.length) * 100 : 0

  const perMobil = s.mobil.filter((m) => m.janji).map((m) => {
    const telat = !beres(m) || m.diserahkan > m.janji
    if (!telat) return 100
    if (m.dikabari != null && m.dikabari <= m.janji) return 70
    if (m.dikabari != null) return 30
    return 0
  })
  const janji = rata([...perMobil, ...dariKejadian('janji')]) ?? 0

  // Mendesak pelanggan mengambil tambahan dihitung sebagai memaksakan pekerjaan.
  const jujur = rata([...dariKejadian('jujur'), ...s.log.filter((l) => l.jenis === 'tawar').map((l) => (l.buruk || l.pembuka === 'desak' ? 20 : l.berlebih ? 40 : 100))]) ?? 0

  const keputusanSerah = s.log.filter((l) => l.jenis === 'cek_akhir' || l.jenis === 'serahkan_langsung')
  const porsiCek = keputusanSerah.length ? keputusanSerah.filter((l) => l.jenis === 'cek_akhir').length / keputusanSerah.length : 0
  const lolos = ringkasan(s).comeback.length
  const mutu = rata([porsiCek * 100 - lolos * 15, ...dariKejadian('mutu')]) ?? 0

  const bimbing = tugas.filter((t) => t.bimbingan).length
  const termuda = [...s.mekanik].filter((m) => m.status !== 'sakit').sort((a, b) => a.level - b.level)[0]?.id
  const bayuDipakai = tugas.filter((t) => t.mekanik.includes(termuda)).length
  const dampingi = s.log.some((l) => l.jenis === 'dampingi')
  const timDasar = Math.min(100, bimbing * 45 + (bayuDipakai ? 25 : 0) + (dampingi ? 15 : 0))
  const tim = rata([timDasar, ...dariKejadian('tim')]) ?? 0

  return { bagi: batas(bagi), prioritas: batas(prioritas), janji: batas(janji), jujur: batas(jujur), mutu: batas(mutu), tim: batas(tim) }
}

// Data lengkap untuk penilai (disalin sebagai JSON saat uji coba).
export function laporan(s, nama) {
  const r = ringkasan(s)
  const kunjungan = {}
  for (const l of s.log) if (l.jenis === 'keliling') kunjungan[l.titik] = (kunjungan[l.titik] || 0) + 1
  return {
    versi: VERSION, nama: nama || '', mulai: s.dimulai, selesai: new Date().toISOString(),
    nilai: nilai(s), ringkasan: { ...r, belum: r.belum.map((m) => m.id) },
    hari: s.hari, rutinitas: s.diri, jawaban: s.jawaban, urutanPilihan: s.urutan, menganggurMenit: s.idleMenit, kunjungan,
    ulasan: s.ulasan.map(({ nama: pemilik, mobil, bintang, menit }) => ({ jam: jamLabel(menit), pemilik, mobil, bintang })),
    log: s.log.filter((l) => l.jenis !== 'keliling').map(({ t, menit, ...l }) => ({ jam: jamLabel(menit), ...l, waktu: new Date(t).toISOString() })),
  }
}
