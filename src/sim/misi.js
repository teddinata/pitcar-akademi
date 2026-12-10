// Lapisan permainan di atas mesin: target hari ini, beruntun tepat janji, dan lencana.
// Semuanya dihitung dari keadaan shift, jadi tidak mengubah skor enam kemampuan.
import { beres, nilai, ringkasan, skorTotal } from './bengkelSim.js'
import { hariPekan } from './pekan.js'

// Batas target mengikuti hari: hari yang ramai atau kekurangan orang punya batas yang lebih rendah.
export const batasTepat = (s) => hariPekan(s.hari).sasaran.tepat
export const batasRating = (s) => hariPekan(s.hari).sasaran.rating
const KATA = { 4: 'Empat', 5: 'Lima', 6: 'Enam', 7: 'Tujuh' }
export const kataAngka = (n) => KATA[n] || String(n)
const angka = (n) => n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

// Mobil dihitung menurut urutan diserahkan. Satu mobil yang telat memutus rangkaiannya.
export function beruntun(s) {
  const urut = s.mobil.filter((m) => beres(m) && m.janji).sort((a, b) => a.diserahkan - b.diserahkan)
  let kini = 0
  let terpanjang = 0
  for (const m of urut) {
    kini = m.diserahkan <= m.janji ? kini + 1 : 0
    terpanjang = Math.max(terpanjang, kini)
  }
  return { kini, terpanjang }
}

// status: 'jalan' selama shift, lalu 'tercapai' atau 'gagal'. Target tepat janji bisa tercapai sebelum tutup.
export function target(s) {
  const r = ringkasan(s)
  const akhir = (lulus) => (s.selesai ? (lulus ? 'tercapai' : 'gagal') : 'jalan')
  const kembali = r.comeback.length
  const BATAS_TEPAT = batasTepat(s)
  const BATAS_RATING = batasRating(s)
  return [
    {
      id: 'tepat', judul: `${kataAngka(BATAS_TEPAT)} mobil diserahkan tepat janji`,
      status: r.tepat >= BATAS_TEPAT ? 'tercapai' : akhir(false),
      ket: r.tepat >= BATAS_TEPAT ? `${r.tepat} mobil` : `${r.tepat} dari ${BATAS_TEPAT}`,
    },
    {
      id: 'rating', judul: `Rating pelanggan ${angka(BATAS_RATING)} ke atas saat tutup`,
      status: akhir(r.rating != null && r.rating >= BATAS_RATING),
      ket: r.rating == null ? 'belum ada ulasan' : `${s.selesai ? 'rating akhir' : 'sekarang'} ${angka(r.rating)}`,
    },
    {
      id: 'kembali', judul: 'Tidak ada mobil yang kembali',
      status: akhir(!kembali && r.diserahkan > 0),
      ket: !s.selesai ? 'baru ketahuan setelah bengkel tutup' : kembali ? `${kembali} mobil akan kembali` : 'semua pekerjaan beres',
    },
  ]
}

export const LENCANA = [
  { id: 'tuntas', nama: 'Hari tuntas', cara: 'Capai ketiga target dalam satu shift.' },
  { id: 'beruntun', nama: 'Lima beruntun', cara: 'Serahkan lima mobil berturut-turut tepat janji.' },
  { id: 'teliti', nama: 'Teliti', cara: 'Jalankan cek akhir untuk setiap mobil yang selesai.' },
  { id: 'guru', nama: 'Guru bengkel', cara: 'Dua kali pasangkan mekanik junior sebagai pendamping.' },
  { id: 'tuan', nama: 'Tuan rumah', cara: 'Sapa empat pelanggan di ruang tunggu.' },
  { id: 'bintang', nama: 'Enam bintang lima', cara: 'Dapatkan enam ulasan bintang lima.' },
  { id: 'sigap', nama: 'Tim sigap', cara: 'Selesaikan shift tanpa mekanik yang menganggur.' },
  { id: 'andalan', nama: 'Andalan', cara: 'Raih skor 90 ke atas.' },
]

// Lencana yang diraih pada shift ini. Hanya dihitung setelah shift selesai.
export function lencanaShift(s) {
  if (!s.selesai) return []
  const tugas = s.log.filter((l) => l.jenis === 'tugas')
  const serah = s.log.filter((l) => l.jenis === 'cek_akhir' || l.jenis === 'serahkan_langsung')
  const lulus = {
    tuntas: target(s).every((t) => t.status === 'tercapai'),
    beruntun: beruntun(s).terpanjang >= 5,
    teliti: serah.length >= 6 && serah.every((l) => l.jenis === 'cek_akhir'),
    guru: tugas.filter((t) => t.bimbingan).length >= 2,
    tuan: s.mobil.filter((m) => m.tunggu && m.disapa != null).length >= 4,
    bintang: s.ulasan.filter((u) => u.bintang === 5).length >= 6,
    sigap: tugas.length >= 6 && s.idleMenit === 0,
    andalan: skorTotal(nilai(s)) >= 90,
  }
  return LENCANA.filter((l) => lulus[l.id]).map((l) => l.id)
}

// Rapor pekan dari catatan tujuh hari. Pola kebiasaan baru disebut bila terjadi pada tiga hari atau lebih.
export function raporPekan(riwayat) {
  const h = riwayat.slice(-7)
  if (!h.length) return null
  const rataSkor = Math.round(h.reduce((a, x) => a + x.skor, 0) / h.length)
  const selisih = h.at(-1).skor - h[0].skor
  const hitung = (f) => h.filter(f).length
  const pola = []
  const sebut = (n, teks) => { if (n >= 3) pola.push(`${n} dari ${h.length} hari ${teks}`) }
  sebut(hitung((x) => x.telat > 0), 'Anda tiba setelah bengkel buka.')
  sebut(hitung((x) => !x.topik), 'tidak ada brief pagi.')
  sebut(hitung((x) => !x.istirahat), 'Anda bekerja tanpa istirahat.')
  sebut(hitung((x) => x.lembur), 'bengkel lembur.')
  sebut(hitung((x) => x.tidur > 23 * 60), 'Anda tidur setelah jam 23:00.')
  sebut(hitung((x) => x.menginap > 0), 'ada mobil yang menginap.')
  sebut(hitung((x) => x.kembali > 0), 'ada mobil yang kembali karena pekerjaan kurang beres.')
  sebut(hitung((x) => x.formasiTotal && x.formasiPas === x.formasiTotal), 'semua penugasan sesuai level mekaniknya.')
  const lemah = [...KUNCI_KEMAMPUAN].sort((a, b) => rataKunci(h, a) - rataKunci(h, b))[0]
  return {
    hari: h, rataSkor, selisih, pola,
    naik: h.flatMap((x) => x.naik || []),
    lemah, rataLemah: Math.round(rataKunci(h, lemah)),
  }
}
const KUNCI_KEMAMPUAN = ['bagi', 'prioritas', 'janji', 'jujur', 'mutu', 'tim']
const rataKunci = (h, k) => h.reduce((a, x) => a + (x.nilai?.[k] ?? 0), 0) / h.length
