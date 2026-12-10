<template>
  <section ref="akar" class="sim-bicara" role="dialog" aria-modal="true" :aria-labelledby="idJudul" tabindex="-1">
    <component :is="tingkat" :id="idJudul" class="sim-bicara-judul u-display">{{ judul }}</component>
    <p v-if="ket" class="sim-bicara-ket">{{ ket }}</p>
    <template v-if="i < baris.length">
      <p v-if="kini.siapa" class="sim-bicara-siapa" :class="{ 'is-anda': kini.siapa === 'Anda' }">{{ kini.siapa }}</p>
      <p class="sim-bicara-teks" aria-live="polite">{{ kini.teks }}</p>
      <div class="sim-bicara-aksi">
        <span class="sim-bicara-hitung tabular-nums">{{ i + 1 }} dari {{ baris.length }}</span>
        <button v-if="i > 0" type="button" class="u-btn" @click="i--">Sebelumnya</button>
        <button v-if="lewati && i < baris.length - 1" type="button" class="u-btn" @click="keAkhir">{{ lewati }}</button>
        <button ref="tombolLanjut" type="button" class="u-btn u-btn-hitam" @click="lanjut">Lanjut</button>
      </div>
    </template>
    <div v-else class="sim-bicara-isi">
      <slot />
      <button v-if="baris.length && ulangi" type="button" class="sim-bicara-ulang" @click="i = 0">{{ ulangi }}</button>
    </div>
  </section>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'

const props = defineProps({
  judul: { type: String, required: true },
  ket: { type: String, default: '' },
  // Tiap baris: { siapa, teks }. Ditampilkan satu per satu, sesudahnya isi slot muncul.
  baris: { type: Array, default: () => [] },
  lewati: { type: String, default: '' },
  ulangi: { type: String, default: '' },
  langsung: { type: Boolean, default: false },
  tingkat: { type: String, default: 'h2' },
})
const idJudul = `kb-${Math.random().toString(36).slice(2, 8)}`
const akar = ref(null)
const i = ref(props.langsung ? props.baris.length : 0)
const kini = computed(() => props.baris[i.value] || {})
const tombolLanjut = ref(null)
// Selama masih ada kalimat, fokus di tombol Lanjut supaya Enter dan Spasi langsung maju.
const focus = () => (tombolLanjut.value || akar.value)?.focus()
function keAkhir() { i.value = props.baris.length; nextTick(focus) }
function lanjut() { i.value++; if (i.value >= props.baris.length) nextTick(focus) }
watch(() => props.baris, () => { i.value = 0 })
watch(i, (baru, lama) => { if (baru < lama) nextTick(focus) })
defineExpose({ focus })
</script>
