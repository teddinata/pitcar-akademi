// Tawaran tambahan (upselling): tiap mobil membawa satu temuan mekanik yang bisa ditawarkan ke pemiliknya.
// Susunannya berbeda untuk tiap mobil dan tiap hari: temuan, watak pelanggan, kalimat pembukanya, dan empat cara membuka
// pembicaraan yang ditawarkan ke pemain. Semuanya diturunkan dari benih (mobil dan hari), jadi putar ulang tetap sama.
// Yang diuji adalah membaca orang dan membaca catatan mekanik, bukan menekan tombol termahal.
// Harga dalam ribuan rupiah dan hanya berlaku di dalam permainan.

const T = (temuan, bukti, akibat, teknis, produk) => ({ temuan, bukti, akibat, teknis, produk: produk.map(([nama, harga, menit]) => ({ nama, harga, menit })) })

export const KATALOG = {
  servis: [
    T('oli mesinnya sudah hitam dan encer', 'Saya tunjukkan tongkat ukur olinya: warnanya sudah hitam dan encer.',
      'Kalau dibiarkan, pelumasannya berkurang dan mesin lebih cepat aus.', 'Kekentalannya sudah turun, dan pabrikan menyarankan 5W-30 untuk mesin ini.',
      [['Oli mineral 10W-40', 280, 10], ['Oli semi sintetik 5W-30', 420, 10], ['Oli full sintetik 0W-20 dan kuras mesin', 780, 30]]),
    T('filter udaranya tertutup debu hitam', 'Saya tunjukkan filter udaranya: lipatannya sudah tertutup debu hitam.',
      'Kalau dibiarkan, tarikan terasa berat dan bensin lebih boros.', 'Aliran udaranya terhambat, jadi campuran bahan bakarnya cenderung terlalu kaya.',
      [['Filter udara setara', 150, 5], ['Filter udara asli pabrikan', 260, 5], ['Filter udara asli dan bersihkan throttle body', 520, 30]]),
    T('karet wipernya sudah getas dan retak', 'Saya tunjukkan karet wipernya: sudah mengeras dan retak di ujung.',
      'Kalau dibiarkan, pandangan terganggu saat hujan deras dan kaca bisa tergores.', 'Karetnya mengeras, jadi tekanannya ke kaca tidak rata lagi.',
      [['Karet wiper sepasang', 90, 5], ['Wiper frameless sepasang', 240, 5], ['Wiper frameless dan lapisan anti air kaca', 480, 25]]),
  ],
  kaki: [
    T('minyak remnya sudah keruh', 'Saya tunjukkan foto minyak remnya: warnanya sudah cokelat keruh.',
      'Kalau dibiarkan, pedal rem bisa terasa dalam saat dipakai di turunan panjang.', 'Kadar airnya sudah tinggi, jadi titik didihnya turun.',
      [['Kuras minyak rem DOT 3', 180, 15], ['Kuras minyak rem DOT 4', 260, 15], ['Kuras minyak rem DOT 4 dan servis kaliper empat roda', 640, 40]]),
    T('kampas rem depannya tinggal 2 milimeter', 'Saya tunjukkan kampas remnya di samping kampas baru: tebalnya tinggal 2 milimeter.',
      'Kalau dibiarkan sampai habis, cakramnya ikut tergerus dan biayanya jadi lebih besar.', 'Tebalnya tinggal 2 milimeter, sedangkan batas amannya 3 milimeter.',
      [['Kampas rem setara', 320, 20], ['Kampas rem asli pabrikan', 540, 20], ['Kampas rem asli dan bubut cakram', 980, 50]]),
    T('karet stabilizer depannya retak', 'Saya tunjukkan karet stabilizernya: sudah retak dan longgar di dudukannya.',
      'Kalau dibiarkan, bunyi di jalan rusak makin keras dan mobil terasa limbung di tikungan.', 'Karetnya longgar, jadi batang stabilizer memukul dudukannya tiap lewat lubang.',
      [['Karet stabilizer sepasang', 140, 15], ['Karet dan link stabilizer', 380, 25], ['Karet, link stabilizer, dan spooring', 690, 45]]),
  ],
  listrik: [
    T('filter kabinnya penuh debu', 'Saya tunjukkan filter kabinnya: sudah abu-abu penuh debu dan daun kering.',
      'Kalau dibiarkan, hembusan AC melemah dan kabin berbau apak.', 'Pori filternya tersumbat, jadi beban motor blower naik.',
      [['Filter kabin standar', 120, 5], ['Filter kabin karbon aktif', 220, 5], ['Filter kabin karbon aktif dan cuci evaporator', 560, 35]]),
    T('akinya sudah lemah', 'Saya tunjukkan hasil alat ujinya: saat distarter tegangannya turun ke 9,4 volt.',
      'Kalau dibiarkan, suatu pagi mobilnya bisa tidak mau distarter.', 'Kemampuan startnya tinggal sekitar separuh dari angka di labelnya.',
      [['Aki basah', 650, 10], ['Aki kering bebas perawatan', 980, 10], ['Aki kering dan cek sistem pengisian', 1150, 25]]),
    T('lampu rem kirinya mati', 'Saya tunjukkan dari belakang mobil: saat rem diinjak, lampu kirinya tidak menyala.',
      'Kalau dibiarkan, pengendara di belakang terlambat tahu mobil ini mengerem.', 'Filamen bohlam kirinya putus, dan soketnya mulai berkarat.',
      [['Bohlam lampu rem', 60, 5], ['Bohlam LED sepasang', 180, 5], ['Bohlam LED sepasang dan perbaikan soket', 320, 20]]),
  ],
  mesin: [
    T('elektroda businya sudah aus', 'Saya tunjukkan busi lamanya: elektrodanya sudah aus dan berkerak.',
      'Kalau dibiarkan, mesin bisa tersendat dan bensin lebih boros.', 'Celah elektrodanya sudah melebar jauh dari ukuran standar.',
      [['Busi standar', 160, 10], ['Busi iridium', 480, 10], ['Busi iridium dan bersihkan ruang bakar', 860, 40]]),
    T('sabuk mesinnya retak-retak', 'Saya tunjukkan sabuknya: retaknya sudah melintang di beberapa alur.',
      'Kalau sampai putus di jalan, aki tidak terisi dan mesin bisa kepanasan.', 'Retaknya melintang di beberapa alur, tanda karetnya sudah menua.',
      [['Sabuk mesin setara', 220, 20], ['Sabuk mesin asli pabrikan', 380, 20], ['Sabuk mesin asli dan tensioner', 890, 45]]),
    T('selang radiator atasnya menggembung', 'Saya tunjukkan selangnya: lunak dan menggembung di dekat klem.',
      'Kalau sampai pecah, air radiator habis dan mesin bisa kepanasan di jalan.', 'Dindingnya sudah lunak dekat klem, tanda lapisan dalamnya rusak.',
      [['Selang radiator setara', 190, 20], ['Selang radiator asli dan klem', 340, 20], ['Selang, klem, dan kuras radiator', 620, 45]]),
  ],
}

// Temuan ringan: belum perlu dikerjakan. Yang jujur di sini adalah mencatatnya, bukan menjualnya.
const RINGAN = {
  servis: T('air radiatornya masih jernih, baru perlu dikuras sekitar 10.000 km lagi', 'Saya tunjukkan tabung cadangannya: airnya masih jernih dan penuh.', '', '',
    [['Tambah cairan radiator', 60, 5], ['Kuras radiator', 260, 30], ['Kuras radiator dan ganti tutupnya', 420, 35]]),
  kaki: T('ban depannya masih 4 milimeter, masih aman beberapa bulan lagi', 'Saya tunjukkan alat ukur alurnya: masih 4 milimeter.', '', '',
    [['Rotasi ban', 80, 15], ['Rotasi ban dan balancing', 220, 30], ['Dua ban depan baru', 1600, 40]]),
  listrik: T('tekanan freon AC-nya masih normal, hanya kisi depannya sedikit berdebu', 'Saya tunjukkan angka di alat ukurnya: tekanannya masih di batas normal.', '', '',
    [['Semprot kisi AC', 70, 10], ['Isi ulang freon', 280, 25], ['Isi ulang freon dan cuci evaporator', 620, 45]]),
  mesin: T('tutup klepnya sedikit lembap oleh oli, belum sampai menetes', 'Saya tunjukkan tutup klepnya: hanya lembap, belum ada tetesan.', '', '',
    [['Bersihkan rembesan', 50, 10], ['Ganti karet tutup klep', 340, 40], ['Ganti karet tutup klep dan seal busi', 560, 55]]),
}

// Watak pelanggan tidak pernah disebut. Ia terbaca dari kalimat pertamanya.
export const WATAK = {
  hemat: {
    sapa: ['Saya minta yang perlu saja ya, Pak. Bulan ini pengeluaran sedang banyak.', 'Servisnya jangan sampai melebar ya, Pak. Anak saya baru masuk sekolah.', 'Kira-kira habis berapa nanti, Pak? Saya bawa uangnya pas-pasan.'],
    tanya: 'Mobilnya cuma dipakai dalam kota, antar anak sekolah dan ke pasar.',
    baik: 'Nah, begitu lebih enak, Pak. Saya jadi tahu mana yang bisa saya jangkau.',
    biasa: 'Oh, sudah begitu ya. Kalau harus diganti, yang paling terjangkau yang mana?',
    luput: 'Saya kurang paham soal itu, Pak. Yang saya pikirkan sekarang biayanya.',
    buruk: 'Lho, saya kan tidak minta itu. Jangan ditambah-tambah, Pak.',
  },
  peduli: {
    sapa: ['Mobil ini saya pakai ke luar kota tiap minggu. Saya mau kondisinya benar-benar terjaga.', 'Bulan depan mobil ini saya bawa mudik sekeluarga. Tolong diperiksa yang teliti ya, Pak.', 'Saya rutin servis di sini. Kalau ada yang perlu diperhatikan, kabari saja.'],
    tanya: 'Hampir tiap akhir pekan lewat tol, sekali jalan bisa empat jam.',
    baik: 'Terima kasih sudah dijelaskan. Saya memang tidak mau ambil risiko di jalan.',
    biasa: 'Wah, sudah seperti itu. Bagusnya diganti yang mana, Pak?',
    luput: 'Soal itu saya ikut saja, Pak. Yang penting mobilnya aman dibawa jauh.',
    buruk: 'Hmm. Saya lebih suka dijelaskan dulu alasannya, bukan langsung disuruh ambil.',
  },
  buru: {
    sapa: ['Saya ada acara setelah ini. Yang penting mobilnya selesai tepat waktu.', 'Jam berapa bisa saya ambil, Pak? Sore ini mobilnya dipakai lagi.', 'Saya izin dari kantor cuma sebentar. Tolong jangan sampai molor ya.'],
    tanya: 'Dipakai kerja tiap hari, Pak. Maaf, saya benar-benar tidak bisa lama.',
    baik: 'Nah, kalau jelas waktunya begitu saya bisa pertimbangkan.',
    biasa: 'Baik. Asal jam selesainya jangan mundur jauh.',
    luput: 'Pak, langsung saja. Intinya berapa lama?',
    buruk: 'Pak, saya sedang buru-buru. Jangan ditawari macam-macam.',
  },
  ragu: {
    sapa: ['Di bengkel yang dulu saya sering disuruh ganti ini-itu, ternyata belum perlu. Makanya saya pindah ke sini.', 'Saya titip ya, Pak. Tapi kalau ada tambahan, saya mau lihat sendiri dulu barangnya.', 'Terus terang, saya agak kapok dengan bengkel. Semoga di sini beda.'],
    tanya: 'Dipakai harian saja. Memangnya kenapa ditanya begitu, Pak?',
    baik: 'Nah, kalau diperlihatkan begini saya percaya. Bengkel yang dulu tidak pernah menunjukkan apa-apa.',
    biasa: 'Masuk akal. Tapi saya ambil seperlunya dulu.',
    luput: 'Bengkel yang dulu juga bilang begitu, Pak. Saya perlu lihat buktinya.',
    buruk: 'Nah, ini yang saya khawatirkan. Sama saja dengan bengkel yang dulu.',
  },
  awam: {
    sapa: ['Saya tidak paham mesin, Pak. Pokoknya saya percayakan ke bengkel saja.', 'Biasanya orang rumah yang mengurus mobil ini, saya cuma mengantar. Saya tidak mengerti apa-apa soal mobil.', 'Saya baru pertama punya mobil. Kalau ada yang harus saya tahu, tolong diberi tahu ya.'],
    tanya: 'Dipakai antar-jemput anak dan sesekali pulang kampung. Itu berpengaruh ya, Pak?',
    baik: 'Oh, jadi begitu akibatnya. Baru sekarang saya mengerti, Pak.',
    biasa: 'Oh, begitu. Jujur saya tidak tahu itu artinya apa, Pak.',
    luput: 'Aduh, saya tidak mengerti istilahnya, Pak.',
    buruk: 'Waduh. Tapi kok rasanya saya seperti dipaksa ya, Pak.',
  },
  paham: {
    sapa: ['Mobil ini biasanya saya rawat sendiri. Kali ini saja saya tidak sempat.', 'Saya ikut klub mobil ini, jadi lumayan tahu seluk-beluknya. Silakan dikerjakan.', 'Olinya biasanya saya pilih sendiri, Pak. Jadi kalau ada temuan, sebut saja angkanya.'],
    tanya: 'Harian dan sesekali ikut touring. Riwayat servisnya saya catat sendiri.',
    baik: 'Nah, angka seperti itu yang saya butuhkan. Jarang ada bengkel yang menjelaskan sampai ke situ.',
    biasa: 'Ya, saya juga sudah menduga begitu.',
    luput: 'Itu saya sudah tahu, Pak. Yang saya perlu angkanya.',
    buruk: 'Pak, saya tahu harga pasarannya. Cara seperti itu tidak mempan ke saya.',
  },
}

// Hanya huruf pertama yang dikecilkan, supaya kode seperti 5W-30 dan DOT 4 tetap utuh.
export const kecil = (t) => t.charAt(0).toLowerCase() + t.slice(1)

// Delapan cara membuka pembicaraan. Tiap mobil hanya menawarkan empat di antaranya, dengan urutan acak.
export const PEMBUKA = {
  tanya: { teks: ['Tanyakan dulu bagaimana mobilnya dipakai sehari-hari.', 'Tanyakan dulu mobilnya biasa dibawa ke mana dan seberapa jauh.'], ucap: () => 'Mobilnya biasa dipakai ke mana saja, sehari-harinya?' },
  bukti: { teks: ['Tunjukkan temuan mekanik apa adanya, dengan buktinya.', 'Ajak melihat langsung komponen yang ditemukan mekanik.'], ucap: (t) => `Mekanik kami menemukan ${t.temuan}. ${t.bukti}` },
  akibat: { teks: ['Jelaskan dengan bahasa sederhana apa akibatnya bila temuan ini dibiarkan.', 'Ceritakan apa yang akan terasa di jalan bila temuan ini belum ditangani.'], ucap: (t) => `Mekanik kami menemukan ${t.temuan}. ${t.akibat}` },
  teknis: { teks: ['Jelaskan angka dan ukurannya dibanding standar pabrikan.', 'Sebutkan hasil ukur mekanik dan batas amannya.'], ucap: (t) => `Mekanik kami menemukan ${t.temuan}. ${t.teknis}` },
  anggaran: { teks: ['Sebut temuannya, lalu pilah mana yang perlu sekarang dan mulai dari pilihan paling terjangkau.', 'Sebut temuannya dan langsung beri tahu pilihan termurahnya lebih dulu.'], ucap: (t) => `Mekanik kami menemukan ${t.temuan}. Ada beberapa pilihan, dan saya mulai dari yang paling terjangkau: ${kecil(t.produk[0].nama)}.` },
  waktu: { teks: ['Sebut temuannya dan langsung beri tahu berapa menit tambahannya.', 'Sebut temuannya singkat saja, dengan lama pengerjaannya.'], ucap: (t) => `Singkat saja: mekanik kami menemukan ${t.temuan}. Yang paling cepat hanya menambah ${t.produk[0].menit} menit.` },
  desak: { buruk: true, teks: ['Sarankan diambil sekarang selagi mobil di bengkel, sebelum harganya naik.', 'Sebut bahwa harga pemasangan khusus hanya berlaku hari ini.'], ucap: () => 'Sebaiknya sekalian diambil sekarang selagi mobilnya di sini. Bulan depan harganya belum tentu sama.' },
  takut: { buruk: true, teks: ['Ingatkan bahwa kerusakan seperti ini bisa berbahaya di jalan bila tidak segera ditangani.', 'Tekankan bahwa mobilnya tidak aman dipakai sebelum temuan ini dikerjakan.'], ucap: (t) => `Mekanik kami menemukan ${t.temuan}. Terus terang, ini berbahaya. Saya tidak berani menjamin mobilnya aman kalau tidak dikerjakan hari ini.` },
}

// Tingkat tertinggi (0 sampai 2) yang mau diterima tiap watak setelah pembuka tertentu. -1: menolak semuanya.
const MAU = {
  hemat: { anggaran: 1, bukti: 1, tanya: 0, akibat: 0, waktu: -1, teknis: -1, desak: -1, takut: 0 },
  peduli: { tanya: 2, akibat: 2, bukti: 1, teknis: 1, anggaran: 0, waktu: 0, desak: 0, takut: -1 },
  buru: { waktu: 2, bukti: 0, akibat: 0, anggaran: 0, tanya: -1, teknis: -1, desak: -1, takut: -1 },
  ragu: { bukti: 2, teknis: 1, tanya: 0, anggaran: 0, akibat: -1, waktu: -1, desak: -1, takut: -1 },
  awam: { akibat: 2, tanya: 1, bukti: 0, anggaran: 0, waktu: 0, teknis: -1, desak: 0, takut: 1 },
  paham: { teknis: 2, bukti: 1, tanya: 0, akibat: 0, anggaran: 0, waktu: 0, desak: -1, takut: -1 },
}
const COCOK = { hemat: ['anggaran'], peduli: ['tanya', 'akibat'], buru: ['waktu'], ragu: ['bukti'], awam: ['akibat'], paham: ['teknis'] }
const URUT_WATAK = Object.keys(WATAK)

function benih(teks) {
  let n = 2166136261
  for (const c of teks) n = Math.imul(n ^ c.charCodeAt(0), 16777619)
  return () => { n = Math.imul(n ^ (n >>> 15), 2246822507); n = Math.imul(n ^ (n >>> 13), 3266489909); return ((n ^= n >>> 16) >>> 0) / 4294967296 }
}
const ambil = (acak, daftar) => daftar[Math.floor(acak() * daftar.length)]
function kocok(acak, daftar) {
  const d = [...daftar]
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [d[i], d[j]] = [d[j], d[i]] }
  return d
}

// Susunan tawaran satu mobil pada satu hari.
export function susunTawaran(m, jenis, hari = 1) {
  const acak = benih(`${m.id}|${m.plat || ''}|${m.pemilik || ''}|${hari}`)
  const kunci = KATALOG[jenis] ? jenis : 'servis'
  const perlu = acak() >= 0.2
  const dasar = perlu ? ambil(acak, KATALOG[kunci]) : RINGAN[kunci]
  const watak = ambil(acak, URUT_WATAK)
  const w = WATAK[watak]
  // Pelanggan yang cocok didekati kadang mau sampai paket terlengkap, kadang hanya sampai pilihan tengah. Jawabannya memberi tanda.
  const tuntas = acak() < 0.5
  const cocok = ambil(acak, COCOK[watak])
  const jelek = ambil(acak, ['desak', 'takut'])
  // Temuan ringan tidak punya akibat dan angka untuk dijelaskan, jadi pendekatan itu diganti menunjukkan bukti.
  const kosong = (id) => !perlu && ['akibat', 'teknis'].includes(id)
  const utama = kosong(cocok) ? 'bukti' : cocok
  const lain = kocok(acak, Object.keys(PEMBUKA).filter((id) => id !== utama && !PEMBUKA[id].buruk && !kosong(id))).slice(0, 2)
  const t = {
    ...dasar, perlu, watak, tuntas, cocok, sapa: ambil(acak, w.sapa),
    produk: dasar.produk.map((p, i) => ({ ...p, id: `${kunci}${i + 1}` })),
    catatan: perlu ? `${dasar.temuan.charAt(0).toUpperCase()}${dasar.temuan.slice(1)}. Disarankan ditangani.` : `${dasar.temuan.charAt(0).toUpperCase()}${dasar.temuan.slice(1)}. Belum perlu dikerjakan sekarang.`,
  }
  t.pembuka = kocok(acak, [utama, jelek, ...lain]).map((id) => ({ id, teks: ambil(acak, PEMBUKA[id].teks), ucap: PEMBUKA[id].ucap(t) }))
  return t
}

const kelas = (t, pembuka) => (PEMBUKA[pembuka]?.buruk ? 'buruk' : pembuka === 'tanya' ? 'tanya' : COCOK[t.watak].includes(pembuka) ? 'baik' : MAU[t.watak][pembuka] >= 0 ? 'biasa' : 'luput')

// Jawaban pelanggan atas pembuka. Tanda soal seberapa jauh ia mau hanya muncul bila pendekatannya kena.
export function jawabPembuka(t, pembuka) {
  const k = kelas(t, pembuka)
  const dasar = WATAK[t.watak][k]
  if (!COCOK[t.watak].includes(pembuka) || !t.perlu) return dasar
  return `${dasar} ${t.tuntas ? 'Kalau memang perlu, sekalian yang tuntas juga tidak apa-apa.' : 'Tapi jangan yang berlebihan ya, Pak.'}`
}

export function batasTerima(t, pembuka) {
  let maks = MAU[t.watak][pembuka] ?? -1
  if (COCOK[t.watak].includes(pembuka) && !t.tuntas) maks = Math.min(maks, 1)
  return maks
}

// Pilihan mana yang mau diterima pelanggan ini setelah pembuka tertentu.
export function mauTerima(t, pembuka, tingkat, produk) {
  if (t.watak === 'buru' && produk.menit > 15) return false
  return tingkat <= batasTerima(t, pembuka)
}

export function jawabanAkhir(t, pembuka, terima, produk) {
  if (!produk) return t.perlu ? 'Baik, Pak. Terima kasih sudah dikabari.' : 'Oh, belum perlu ya. Terima kasih sudah jujur, Pak.'
  const nama = kecil(produk.nama)
  if (terima) {
    if (PEMBUKA[pembuka].buruk) return `Ya sudah, ambil ${nama} saja. Tapi lain kali jelaskan dulu baik-baik ya, Pak.`
    return {
      hemat: `Kalau memang perlu, saya ambil ${nama}. Terima kasih sudah ditunjukkan.`,
      peduli: `Setuju, pasang ${nama}. Saya senang dijelaskan seperti ini.`,
      buru: `Boleh, asal tidak lama. Pasang ${nama}.`,
      ragu: `Baik, saya ambil ${nama}. Barang lamanya nanti tolong saya lihat ya.`,
      awam: `Saya ikut saran Bapak saja. Pasang ${nama}.`,
      paham: `Oke, ${nama}. Pilihan yang masuk akal.`,
    }[t.watak]
  }
  if (PEMBUKA[pembuka].buruk) return 'Tidak usah, Pak. Kerjakan yang saya minta saja.'
  return {
    hemat: 'Yang itu terlalu berat buat saya sekarang. Lain kali saja ya, Pak.',
    peduli: 'Saya pikir-pikir dulu untuk yang itu, Pak.',
    buru: 'Kalau selama itu, lain kali saja. Saya harus pergi tepat waktu.',
    ragu: 'Belum dulu, Pak. Saya belum yakin itu perlu.',
    awam: 'Saya tanya orang rumah dulu ya, Pak. Saya tidak berani memutuskan sebesar itu.',
    paham: 'Yang itu tidak perlu, Pak. Saya tahu kebutuhan mobil saya.',
  }[t.watak]
}
