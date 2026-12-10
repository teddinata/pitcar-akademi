<!-- Analog untuk menjalankan Kepala Bengkel dengan bebas. Tombol panah dan W A S D melakukan hal yang sama,
     dan tombol titik di dok tetap ada, jadi analog ini tambahan dan disembunyikan dari pembaca layar. -->
<template>
  <div class="sim-analog" :class="{ 'is-mati': mati, 'is-pegang': pegang }" aria-hidden="true"
    @pointerdown="mulai" @pointermove="geser" @pointerup="selesai" @pointercancel="selesai" @lostpointercapture="selesai">
    <i :style="{ transform: `translate(${x * JARI}px, ${-y * JARI}px)` }"></i>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({ aktif: Boolean, mati: Boolean })
const emit = defineEmits(['arah', 'tolak'])

const JARI = 26
const x = ref(0)
const y = ref(0)
const pegang = ref(false)
let pusat = null
const tombol = new Set()
const ARAH = { arrowup: [0, 1], w: [0, 1], arrowdown: [0, -1], s: [0, -1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }

function kirim(nx, ny) {
  if (nx === x.value && ny === y.value) return
  if ((nx || ny) && !x.value && !y.value && props.mati) emit('tolak')
  x.value = nx
  y.value = ny
  emit('arah', nx, ny)
}

function dariPenunjuk(e) {
  const dx = (e.clientX - pusat[0]) / JARI
  const dy = (pusat[1] - e.clientY) / JARI
  const p = Math.hypot(dx, dy)
  // Dorongan kecil di tengah diabaikan supaya ketukan tidak membuatnya melangkah.
  if (p < 0.2) return kirim(0, 0)
  kirim(dx / Math.max(1, p), dy / Math.max(1, p))
}
function mulai(e) {
  if (!props.aktif) return
  const r = e.currentTarget.getBoundingClientRect()
  pusat = [r.left + r.width / 2, r.top + r.height / 2]
  pegang.value = true
  e.currentTarget.setPointerCapture(e.pointerId)
  dariPenunjuk(e)
}
function geser(e) { if (pegang.value) dariPenunjuk(e) }
function selesai() {
  if (!pegang.value) return
  pegang.value = false
  kirim(0, 0)
}

function dariTombol() {
  let nx = 0
  let ny = 0
  for (const t of tombol) { nx += ARAH[t][0]; ny += ARAH[t][1] }
  const p = Math.hypot(nx, ny)
  kirim(p ? nx / p : 0, p ? ny / p : 0)
}
function tekan(e) {
  const t = e.key.toLowerCase()
  if (!ARAH[t] || !props.aktif || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.target instanceof HTMLElement && (e.target.isContentEditable || /^(input|textarea|select)$/i.test(e.target.tagName))) return
  e.preventDefault()
  tombol.add(t)
  dariTombol()
}
function angkat(e) {
  if (tombol.delete(e.key.toLowerCase())) dariTombol()
}
function lepasSemua() {
  tombol.clear()
  pegang.value = false
  kirim(0, 0)
}

watch(() => props.aktif, (v) => { if (!v) lepasSemua() })
onMounted(() => {
  window.addEventListener('keydown', tekan)
  window.addEventListener('keyup', angkat)
  window.addEventListener('blur', lepasSemua)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', tekan)
  window.removeEventListener('keyup', angkat)
  window.removeEventListener('blur', lepasSemua)
  emit('arah', 0, 0)
})
</script>
