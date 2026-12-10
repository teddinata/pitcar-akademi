// Mengirim hasil satu hari ke Akademi supaya pengelola bisa melihat siapa yang bermain dan keputusannya.
// Kiriman yang gagal disimpan di perangkat dan dicoba lagi saat halaman dibuka berikutnya. Permainan tidak pernah menunggu kiriman.
import { postPublik } from '../utils/leader'

const KUNCI_PERANGKAT = 'sim-kabeng-perangkat'
const KUNCI_ANTRE = 'sim-kabeng-antre'
// Database Akademi. Parameter ?db= hanya untuk uji lokal.
const DB = new URLSearchParams(location.search).get('db') || 'Pitcar1_Akademi'

const baca = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } }
const tulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* penyimpanan diblokir */ } }

export function idPerangkat() {
  let id = baca(KUNCI_PERANGKAT)
  if (!id) {
    id = (crypto.randomUUID?.() || `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`)
    tulis(KUNCI_PERANGKAT, id)
  }
  return id
}

async function kirimSatu(isi) {
  try { await postPublik('/web/v1/sim-kabeng/run', isi, DB) } catch (e) {
    // Gangguan jaringan atau server dicoba lagi nanti; penolakan isi (terlalu besar, tidak sah) tidak.
    const sementara = e instanceof TypeError || /tidak bisa dihubungi/.test(e.message)
    throw Object.assign(e, { ditolak: !sementara })
  }
}

// Mengirim antrean lama dulu, lalu hasil baru. Kiriman yang ditolak server dibuang supaya tidak diulang selamanya.
export async function kirimHasil(isi) {
  // Server dev meneruskan /web ke produksi, jadi di mode dev hasil hanya dikirim bila ?db= diisi dengan sengaja.
  if (import.meta.env.DEV && !new URLSearchParams(location.search).get('db')) return false
  const antre = [...(baca(KUNCI_ANTRE) || []), ...(isi ? [{ ...isi, device_id: idPerangkat() }] : [])].slice(-10)
  const sisa = []
  for (const x of antre) {
    try { await kirimSatu(x) } catch (e) { if (!e.ditolak) sisa.push(x) }
  }
  tulis(KUNCI_ANTRE, sisa)
  return !sisa.length
}

// Papan peringkat untuk pemain. Server hanya mengembalikan nama panggilan dan skor, dan menandai baris perangkat ini.
export function ambilPeringkat() {
  if (import.meta.env.DEV && !new URLSearchParams(location.search).get('db')) return Promise.reject(new Error('Papan peringkat tidak dibuka di mode pengembangan.'))
  return postPublik('/web/v1/sim-kabeng/leaderboard', { device_id: idPerangkat() }, DB)
}
