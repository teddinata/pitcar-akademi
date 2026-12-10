// Halaman admin Pemain Simulasi Kabeng: pemanggil API /web/v1/sim-kabeng/admin/<op> dan pembantu tampilan.
import apiClient from '../config/api'

const PREFIX = '/web/v1/sim-kabeng/admin'

const galat = (message, kind) => Object.assign(new Error(message), { kind })

/** Ubah kegagalan jaringan/HTTP menjadi pesan yang menyebut sebab dan langkah berikutnya. */
function ubahGalat(e) {
  if (e?.kind) return e
  const status = e?.response?.status
  if (status === 404) {
    return galat('Layanan Pemain Simulasi belum terpasang di server ini (jawaban 404). Minta tim backend memperbarui modul pitcar_custom di database Akademi, lalu muat ulang halaman.', 'belum-terpasang')
  }
  if (status === 401 || status === 403) {
    return galat('Akun ini tidak boleh membuka data pemain simulasi. Masuk dengan akun HR atau admin Akademi.', 'akses')
  }
  if (status >= 500) {
    return galat(`Server sedang bermasalah (kode ${status}). Coba lagi beberapa saat lagi; bila tetap gagal, hubungi tim backend.`, 'server')
  }
  if (!e?.response) {
    return galat('Tidak bisa terhubung ke server. Periksa koneksi internet lalu coba lagi.', 'jaringan')
  }
  return galat(e.message || 'Terjadi kesalahan. Coba lagi.', 'lain')
}

async function op(name, params = {}) {
  let data
  try {
    const res = await apiClient.post(`${PREFIX}/${name}`, { jsonrpc: '2.0', method: 'call', params })
    data = res.data
  } catch (e) {
    throw ubahGalat(e)
  }
  if (data?.error) {
    if (data.error.code === 100 || /session/i.test(data.error.data?.name || '')) {
      throw galat('Sesi sudah habis. Masuk lagi, lalu buka halaman ini kembali.', 'sesi')
    }
    throw galat(data.error.data?.message || data.error.message || 'Server menolak permintaan.', 'lain')
  }
  if (data?.result?.status === 'error') throw galat(data.result.message || 'Server menolak permintaan.', 'lain')
  if (data?.result?.status !== 'success') throw galat('Jawaban server tidak dikenali. Muat ulang halaman; bila tetap sama, hubungi tim backend.', 'lain')
  return data.result.data
}

export const simAdminApi = {
  summary: () => op('summary'),
  players: ({ search, sort, page = 1, limit = 20 } = {}) => op('players', { search: search || undefined, sort: sort || undefined, page, limit }),
  runs: ({ playerId, page = 1, limit = 50 }) => op('runs', { player_id: playerId, page, limit }),
  run: (runId) => op('run', { run_id: runId }),
  deleteRun: (runId) => op('delete_run', { run_id: runId }),
  deletePlayer: (playerId) => op('delete_player', { player_id: playerId }),
}

// ---- Pembantu tampilan ----

export const KEMAMPUAN = [
  ['bagi', 'Pembagian kerja'],
  ['prioritas', 'Prioritas antrean'],
  ['janji', 'Janji & komunikasi'],
  ['jujur', 'Kejujuran ke pelanggan'],
  ['mutu', 'Kualitas & SOP'],
  ['tim', 'Pengembangan tim'],
]

export const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

/** Daftar aman: bukan larik menjadi larik kosong; unsur non-objek dibungkus {teks}. */
export const daftar = (v) => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined).map((x) => (isObj(x) ? x : { teks: String(x) })) : [])

export const teks = (v) => (v === null || v === undefined || v === false ? '' : String(v))

export const num = (v) => {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

const nf = (d) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: d })
export const fmtNum = (v, d = 1) => { const n = num(v); return n === null ? '-' : nf(d).format(n) }

/** Omzet dalam ribuan rupiah -> 'Rp 1.250.000'. */
export const fmtRupiah = (ribuan) => { const n = num(ribuan); return n === null ? '-' : `Rp ${nf(0).format(n * 1000)}` }

/** Detik -> '12 menit 30 detik'. */
export const fmtDurasi = (detik) => {
  const s = num(detik)
  if (s === null || s < 0) return '-'
  const m = Math.floor(s / 60)
  const d = Math.round(s % 60)
  if (!m) return `${d} detik`
  return d ? `${m} menit ${d} detik` : `${m} menit`
}

export const clamp100 = (v) => Math.max(0, Math.min(100, num(v) ?? 0))

/** Kelompokkan catatan berturut-turut dengan jam sama agar mudah dibaca. */
export function kelompokJam(items) {
  const out = []
  for (const it of items) {
    const jam = teks(it.jam)
    const last = out[out.length - 1]
    if (last && last.jam === jam) last.items.push(it)
    else out.push({ jam, items: [it] })
  }
  return out
}
