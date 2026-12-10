<!-- Panggung 3D bengkel. Hanya menampilkan state; semua tindakan tetap tersedia lewat kendali di atasnya dan Papan,
     jadi permainan tetap jalan bila 3D gagal dimuat. Tanda di atas mobil, orang, dan titik adalah elemen HTML
     yang posisinya diikat ke adegan. -->
<template>
  <div ref="kotak" class="sim-panggung" role="img" :aria-label="keterangan">
    <canvas ref="kanvas" class="sim-kanvas" :class="{ 'is-siap': status === 'siap', 'is-bisa': diAtasSasaran }" aria-hidden="true"
      @pointerdown="tekan" @pointerup="lepas" @pointercancel="batal" @pointermove="geser" @pointerleave="diAtasSasaran = false" @wheel.prevent="roda"></canvas>

    <div v-if="status === 'siap'" class="sim-lapis" aria-hidden="true">
      <div v-for="t in TITIK" :key="t.id" :ref="(el) => pasang('t:' + t.id, el)" class="sim-titik"
        :class="{ 'is-di': state.kabeng.di === t.id && !state.kabeng.tuju && !state.kabeng.lepas, 'is-tuju': state.kabeng.tuju === t.id }">{{ t.nama }}</div>
      <div v-for="m in tandaMobil" :key="m.id" :ref="(el) => pasang('m:' + m.id, el)" class="sim-tanda" :class="[m.kelas, { 'is-pilih': m.id === pilihId }]">
        <b>{{ m.nama }}</b>
        <span v-if="m.ket">{{ m.ket }}</span>
        <i v-if="m.maju != null" class="sim-tanda-bar"><i :style="{ transform: `scaleX(${m.maju})` }"></i></i>
      </div>
      <div v-for="k in state.mekanik" :key="k.id" :ref="(el) => pasang('k:' + k.id, el)" class="sim-orang" :class="{ 'is-absen': k.status !== 'hadir' }">{{ k.nama }} <b><span class="sim-jenjang">{{ jenjang(k.level) }}</span>L{{ k.level }}</b><i v-if="rasa[k.id]" class="sim-rasa" :class="`is-${rasa[k.id].jenis}`">{{ rasa[k.id].teks }}</i></div>
      <div :ref="(el) => pasang('k:sari', el)" class="sim-orang">{{ STAF.sa }} <b>SA</b></div>
      <div :ref="(el) => pasang('k:yanto', el)" class="sim-orang">{{ STAF.part }} <b>Part</b></div>
      <div :ref="(el) => pasang('k:anda', el)" class="sim-orang is-anda">Anda</div>
      <div v-for="p in tandaPelanggan" :key="p.id" :ref="(el) => pasang('p:' + p.id, el)" class="sim-orang is-pelanggan" :class="{ 'is-kesal': p.kesal, 'is-naik': p.selang }">{{ p.nama }}</div>
    </div>

    <p v-if="status === 'muat'" class="sim-panggung-pesan">Menyiapkan bengkel…</p>
    <p v-else-if="status === 'gagal'" class="sim-panggung-pesan">
      Tampilan 3D tidak bisa dibuka di perangkat ini. Permainan tetap bisa dijalankan dari tombol Papan di bawah.
    </p>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { akanTelat, capek, diRuangTunggu, jamLabel, KEJADIAN, LIFT, jenjang, perkiraanPart, STAF, TAMU, TITIK, titikById } from '../../sim/bengkelSim'

const props = defineProps({
  state: { type: Object, required: true },
  denyut: { type: Number, default: 0 },
  tempo: { type: Number, default: 0 },
  pilihId: { type: String, default: null },
  sapa: Boolean,
  seketika: Boolean,
  ikut: Boolean,
  ibadah: { type: String, default: null },
  sisi: { type: Object, default: () => ({ atas: 0, bawah: 0 }) },
})
const emit = defineEmits(['pilih', 'titik', 'status', 'zona', 'kamera'])

const kotak = ref(null)
const kanvas = ref(null)
const status = ref('muat')
const diAtasSasaran = ref(false)
const tenang = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const elemen = new Map()
let panggung = null
let pengamatUkuran = null
let pengamatTampak = null
let terlihat = true

const pasang = (kunci, el) => { if (el) elemen.set(kunci, el); else elemen.delete(kunci) }

function tempel(daftar) {
  for (const l of daftar) {
    const el = elemen.get(l.kunci)
    if (!el) continue
    el.style.transform = `translate3d(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px, 0) translate(-50%, ${l.bawah ? '14px' : '-100%'})`
    el.style.visibility = l.tampil ? 'visible' : 'hidden'
    if (l.bawah) continue
    el.classList.toggle('is-antre', l.slot != null)
    el.classList.toggle('is-kerja', l.kerja)
    el.classList.toggle('is-duduk', l.duduk)
    el.classList.toggle('is-selang', l.slot != null && l.slot % 2 === 1)
  }
}

const pendek = (nama) => nama.split(' ')[0]
// Keadaan mekanik yang perlu dibaca Kepala Bengkel sekilas: ragu pada pekerjaan di atas levelnya, kesal, atau lelah.
const rasa = computed(() => {
  const r = {}
  for (const k of props.state.mekanik) {
    const m = props.state.mobil.find((x) => x.status === 'dikerjakan' && x.mekanik.includes(k.id))
    if (m && m.cacatAktif === 'kurang_level' && k.level < m.level) r[k.id] = { jenis: 'ragu', teks: 'ragu' }
    else if (k.kesal) r[k.id] = { jenis: 'kesal', teks: 'kesal' }
    else if (k.rehat) r[k.id] = { jenis: 'lelah', teks: 'istirahat' }
    else if (capek(k)) r[k.id] = { jenis: 'lelah', teks: 'lelah' }
  }
  return r
})
const tandaMobil = computed(() => props.state.mobil.filter((m) => m.status !== 'diserahkan').map((m) => {
  const s = props.state
  const telat = akanTelat(s, m)
  const dasar = { id: m.id, nama: pendek(m.mobil), ket: '', maju: null, kelas: telat ? 'is-telat' : '' }
  if (m.status === 'dikerjakan') return { ...dasar, maju: 1 - m.sisa / m.total }
  if (m.status === 'cek') return { ...dasar, ket: 'Cek akhir', kelas: 'is-cek' }
  if (m.status === 'serah') return { ...dasar, ket: 'Serah terima', kelas: 'is-cek' }
  if (m.status === 'siap') return { ...dasar, ket: 'Selesai', kelas: 'is-perlu' }
  if (m.status === 'tertahan') return { ...dasar, ket: 'Tertahan' }
  if (m.status === 'datang' || m.status === 'terima') return { ...dasar, ket: 'Daftar' }
  if (!m.partSiap) return { ...dasar, ket: `Part ${jamLabel(perkiraanPart(s, m))}` }
  return { ...dasar, ket: m.janji ? jamLabel(m.janji) : '' }
}))
// Tanda pelanggan: yang sedang di meja SA, di ruang tunggu, atau di serah terima. Tamu kejadian ikut ditandai.
const tandaPelanggan = computed(() => {
  const s = props.state
  const tunggu = new Set(diRuangTunggu(s).map((m) => m.id))
  const antreSA = s.mobil.filter((m) => m.status === 'datang')
  const daftar = s.mobil.filter((m) => m.status !== 'diserahkan').map((m) => ({
    id: m.id, nama: m.pemilik, kesal: tunggu.has(m.id) && akanTelat(s, m) && m.dikabari == null,
    // Nama orang yang berbaris di meja SA diselang naik-turun supaya tidak saling menutupi.
    selang: antreSA.indexOf(m) % 2 === 0,
  }))
  const tamu = TAMU[s.kejadian]
  if (tamu && !daftar.some((p) => p.id === tamu.id)) daftar.push({ id: tamu.id, nama: tamu.pemilik, kesal: s.kejadian === 'comeback', selang: true })
  return daftar
})
const keterangan = computed(() => {
  const s = props.state
  const antre = s.mobil.filter((m) => ['datang', 'terima', 'antre'].includes(m.status)).length
  const lift = s.mobil.filter((m) => m.lift != null).length
  const kb = s.kabeng
  const posisi = kb.tuju ? `Anda berjalan ke ${titikById(kb.tuju).nama}` : kb.lepas ? 'Anda sedang berjalan di lantai bengkel' : `Anda di ${titikById(kb.di).nama}`
  const kj = s.kejadian ? ` Ada kejadian: ${KEJADIAN.find((k) => k.id === s.kejadian).judul}.` : ''
  return `Diorama bengkel jam ${jamLabel(s.menit)}: ${antre} mobil antre, ${lift} dari ${LIFT} lift terpakai, ${diRuangTunggu(s).length} pelanggan di ruang tunggu. ${posisi}.${kj}`
})

let titikTekan = null
// Satu jari atau tetikus menggeser pandangan, dua jari atau roda tetikus mengatur zum. Ketukan tanpa geseran tetap memilih.
const jari = new Map()
let jauh = false
let renggang = 0
const jarakJari = () => { const [a, b] = [...jari.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) }
function tekan(e) {
  jari.set(e.pointerId, [e.clientX, e.clientY])
  kanvas.value.setPointerCapture?.(e.pointerId)
  if (jari.size === 1) { titikTekan = [e.clientX, e.clientY]; jauh = false }
  else { jauh = true; renggang = jarakJari() }
}
function posisi(e) {
  const r = kanvas.value.getBoundingClientRect()
  return [e.clientX - r.left, e.clientY - r.top]
}
function ubahKamera() { emit('kamera', !!panggung?.kameraDiubah()) }
function lepas(e) {
  jari.delete(e.pointerId)
  if (!panggung || !titikTekan || jari.size) return
  titikTekan = null
  if (jauh) return
  const kena = panggung.pilih(...posisi(e))
  if (kena?.titik) emit('titik', kena.titik)
  else emit('pilih', kena?.mobil || null)
}
function batal(e) { jari.delete(e.pointerId); if (!jari.size) titikTekan = null }
function geser(e) {
  if (!panggung) return
  const lama = jari.get(e.pointerId)
  if (!lama) { if (e.pointerType === 'mouse') diAtasSasaran.value = !!panggung.pilih(...posisi(e)); return }
  if (jari.size === 2) {
    jari.set(e.pointerId, [e.clientX, e.clientY])
    const kini = jarakJari()
    if (renggang > 0 && kini > 0) { panggung.zumKamera(renggang / kini); ubahKamera() }
    renggang = kini
    return
  }
  if (!jauh && titikTekan && Math.hypot(e.clientX - titikTekan[0], e.clientY - titikTekan[1]) > 10) jauh = true
  if (jauh) { panggung.geserKamera(e.clientX - lama[0], e.clientY - lama[1]); ubahKamera() }
  jari.set(e.pointerId, [e.clientX, e.clientY])
}
function roda(e) {
  if (!panggung) return
  panggung.zumKamera(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004))
  ubahKamera()
}

function aturJalan() {
  if (!panggung) return
  if (terlihat && !document.hidden) panggung.mulai()
  else panggung.berhenti()
}

onMounted(async () => {
  try {
    const { buatPanggung } = await import('../../sim/panggung/panggung')
    panggung = buatPanggung(kanvas.value, { logoUrl: '/pitcar-logo.png', tempel, tenang, sisi: props.sisi, saatZona: (id) => emit('zona', id), saatHilang: () => { status.value = 'gagal'; emit('status', 'gagal') } })
  } catch {
    status.value = 'gagal'
    emit('status', 'gagal')
    return
  }
  status.value = 'siap'
  emit('status', 'siap')
  const r = kotak.value.getBoundingClientRect()
  panggung.ukuran(r.width, r.height)
  panggung.aturWaktu(props.state.menit)
  panggung.aturTempo(props.tempo)
  panggung.aturSapa(props.sapa && !tenang)
  panggung.aturIkut(props.ikut)
  // Modul 3D dimuat belakangan, jadi keadaan pertama selalu dipasang langsung di tempatnya tanpa animasi masuk.
  panggung.sync(props.state, { seketika: true })
  panggung.sorot(props.pilihId)
  pengamatUkuran = new ResizeObserver(([x]) => panggung.ukuran(x.contentRect.width, x.contentRect.height))
  pengamatUkuran.observe(kotak.value)
  // Beberapa catatan bisa datang sekaligus; yang berlaku adalah yang terakhir.
  pengamatTampak = new IntersectionObserver((daftar) => { terlihat = daftar[daftar.length - 1].isIntersecting; aturJalan() })
  pengamatTampak.observe(kotak.value)
  document.addEventListener('visibilitychange', aturJalan)
  aturJalan()
})

onBeforeUnmount(() => {
  pengamatUkuran?.disconnect()
  pengamatTampak?.disconnect()
  document.removeEventListener('visibilitychange', aturJalan)
  panggung?.buang()
  panggung = null
})

defineExpose({
  zum(kali) { panggung?.zumKamera(kali); ubahKamera() },
  aturUlangKamera() { panggung?.aturUlangKamera(); ubahKamera() },
  info: () => panggung?.info(),
  analog: (x, y) => panggung?.aturAnalog(x, y),
  // Tanpa 3D adegan perjalanan dilewati, supaya permainan tidak tertahan.
  perjalanan: (selesai, opsi) => { if (panggung) panggung.mulaiPerjalanan(props.state, selesai, opsi); else selesai?.(null) },
  gas: (v) => panggung?.gasPerjalanan(v),
  pagi: (selesai) => !!panggung?.mulaiPagi(props.state, selesai),
  lewati: () => panggung?.lewatiPerjalanan(),
})

watch(() => props.denyut, () => panggung?.sync(props.state, { seketika: props.seketika }), { flush: 'post' })
// State berganti utuh saat permainan dimulai atau diulang; tanpa ini diorama masih memegang state lama sampai denyut berikutnya.
watch(() => props.state, (s) => panggung?.sync(s, { seketika: true }), { flush: 'post' })
watch(() => props.state.menit, (m) => panggung?.aturWaktu(m))
watch(() => props.tempo, (t) => panggung?.aturTempo(t))
watch(() => props.sapa, (v) => panggung?.aturSapa(v && !tenang))
watch(() => props.ikut, (v) => panggung?.aturIkut(v))
watch(() => props.ibadah, (v) => panggung?.aturIbadah(v))
watch(() => props.sisi, (t) => panggung?.aturTepi(t))
watch(() => props.pilihId, (id) => panggung?.sorot(id))
</script>
