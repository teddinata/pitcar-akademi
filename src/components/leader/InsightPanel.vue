<!-- Analisis AI satu program: gambaran, materi yang perlu perhatian, siapa yang dibina dulu, langkah berikutnya.
     Nama peserta dipasangkan di sini dari id; AI tidak menerima nama. -->
<template>
  <section aria-labelledby="insight-judul" class="u-card p-4 sm:p-5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <h3 id="insight-judul" class="u-display text-lg font-extrabold">Analisis AI program</h3>
        <p v-if="info.at" class="mt-0.5 text-xs font-semibold text-[color:var(--ink-soft)]">Dibuat {{ formatWib(info.at) }}<template v-if="info.by && !busy"> atas permintaan {{ info.by }}</template></p>
      </div>
      <button v-if="info.data && !busy" type="button" class="u-btn print:hidden" :disabled="starting" @click="$emit('run')">
        <ArrowPathIcon class="h-5 w-5" aria-hidden="true" />Analisis ulang
      </button>
    </div>

    <div v-if="busy" class="l-catatan mt-3 flex items-center gap-3" role="status">
      <ArrowPathIcon class="h-5 w-5 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      <span>{{ busyPeople ? `Menganalisis nilai peserta, tersisa ${busyPeople} orang.` : 'Menyusun ringkasan program.' }} Biasanya selesai dalam 1 sampai 2 menit. Halaman ini boleh ditinggal.</span>
    </div>
    <div v-else-if="info.state === 'failed'" class="l-catatan l-catatan--merah mt-3 flex flex-wrap items-center justify-between gap-3 print:hidden" role="alert">
      <p>Analisis belum berhasil: {{ info.error || 'server AI tidak menjawab.' }}</p>
      <button type="button" class="u-btn" :disabled="starting" @click="$emit('run')">Coba lagi</button>
    </div>
    <p v-else-if="info.stale" class="l-catatan l-catatan--kuning mt-3 print:hidden">Ada nilai yang masuk atau berubah setelah analisis ini dibuat. Tekan Analisis ulang supaya isinya mengikuti nilai terbaru.</p>

    <template v-if="info.data">
      <p class="mt-4 max-w-prose text-[15px] font-semibold leading-relaxed">{{ info.data.pola }}</p>
      <div class="mt-5 grid gap-x-8 gap-y-5 lg:grid-cols-2">
        <div v-if="info.data.materi?.length">
          <h4 class="u-display text-base font-extrabold">Materi yang perlu perhatian</h4>
          <dl class="mt-2 space-y-2.5 text-sm">
            <div v-for="m in info.data.materi" :key="m.materi"><dt class="font-extrabold">{{ m.materi }}</dt><dd class="text-[color:var(--ink-soft)]">{{ m.catatan }}</dd></div>
          </dl>
        </div>
        <div v-if="info.data.tindak_lanjut?.length">
          <h4 class="u-display text-base font-extrabold">Langkah berikutnya</h4>
          <ol class="mt-2 list-decimal space-y-1.5 pl-5 text-sm">
            <li v-for="(t, i) in info.data.tindak_lanjut" :key="i">{{ t }}</li>
          </ol>
        </div>
        <div v-for="g in groups" :key="g.key">
          <h4 class="u-display text-base font-extrabold">{{ g.label }}</h4>
          <ul class="mt-2 space-y-1.5 text-sm">
            <li v-for="x in g.items" :key="x.id">
              <button type="button" class="l-nama" @click="$emit('open', x.id)">{{ x.name }}</button>
              <span class="text-[color:var(--ink-soft)]">: {{ x.alasan }}</span>
            </li>
          </ul>
        </div>
      </div>
    </template>

    <div v-else-if="!busy && info.state !== 'failed'" class="mt-3 print:hidden">
      <p class="max-w-prose text-sm text-[color:var(--ink-soft)]">
        <template v-if="eligible">AI membaca nilai tiap materi dan soal yang paling banyak salah, lalu menulis gambaran program dan catatan untuk {{ eligible }} peserta yang sudah punya nilai. Nama peserta tidak dikirim ke AI.</template>
        <template v-else>Analisis bisa dibuat setelah ada peserta yang mengumpulkan tes.</template>
      </p>
      <button v-if="eligible" type="button" class="u-btn u-btn-merah mt-3" :disabled="starting" @click="$emit('run')">{{ starting ? 'Meminta analisis…' : 'Buat analisis program' }}</button>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { ArrowPathIcon } from '@heroicons/vue/24/outline'
import { isBusy } from './useInsight'
import { formatWib } from '../../utils/leader'

const props = defineProps({
  status: { type: Object, default: null },
  names: { type: Object, default: () => ({}) }, // id peserta -> nama
  busyPeople: { type: Number, default: 0 },
  starting: Boolean,
})
defineEmits(['run', 'open'])

const info = computed(() => props.status?.program || { state: 'none' })
const eligible = computed(() => props.status?.eligible || 0)
const busy = computed(() => isBusy(info.value))
const named = (list) => (list || []).filter((x) => props.names[x.id]).map((x) => ({ ...x, name: props.names[x.id] }))
const groups = computed(() => [
  { key: 'prioritas', label: 'Perlu dibina lebih dulu', items: named(info.value.data?.prioritas) },
  { key: 'menonjol', label: 'Paling siap', items: named(info.value.data?.menonjol) },
].filter((g) => g.items.length))
</script>

<style scoped>
.l-catatan { border: 2px solid var(--ink); border-radius: 10px; background: var(--grid-bg); padding: .65rem .8rem; font-size: .875rem; font-weight: 600; }
.l-catatan--merah { background: var(--merah-muda); color: var(--merah-tua); border-color: var(--merah-tua); }
.l-catatan--kuning { background: #fff6c2; }
.l-nama { cursor: pointer; font-weight: 800; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 3px; border-radius: 4px; }
.l-nama:hover { background: var(--stabilo); }
.l-nama:active { background: #f5d000; }
.l-nama:focus-visible { outline: 3px solid var(--biru); outline-offset: 2px; }
@media print { .l-nama { text-decoration: none; } }
</style>
