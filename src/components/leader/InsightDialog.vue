<!-- Analisis AI satu peserta: posisi di program, yang sudah kuat, yang perlu diperbaiki, rencana, kesiapan. -->
<template>
  <LDialog :open="!!row" :title="row?.participant.name || ''" :subtitle="subtitle" @close="$emit('close')">
    <template v-if="row">
      <div v-if="busy" class="l-catatan flex items-center gap-3" role="status">
        <ArrowPathIcon class="h-5 w-5 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        <span>AI sedang membaca nilai dan jawaban peserta ini. Biasanya kurang dari satu menit.</span>
      </div>
      <p v-else-if="info.state === 'failed'" class="l-catatan l-catatan--merah" role="alert">Analisis belum berhasil: {{ info.error || 'server AI tidak menjawab.' }}</p>
      <p v-else-if="info.stale" class="l-catatan l-catatan--kuning">Nilai peserta ini berubah setelah analisis dibuat. Tekan Analisis ulang untuk memperbaruinya.</p>
      <p v-if="error" class="l-catatan l-catatan--merah mt-2" role="alert">{{ error }}</p>

      <template v-if="info.data">
        <p class="u-display mt-3 text-lg font-extrabold leading-snug first:mt-0">{{ info.data.ringkas }}</p>
        <dl class="mt-4 space-y-4 text-sm">
          <div v-if="info.data.kekuatan?.length">
            <dt class="font-extrabold">Sudah kuat</dt>
            <dd><ul class="mt-1 list-disc space-y-1 pl-5"><li v-for="(k, i) in info.data.kekuatan" :key="i">{{ k }}</li></ul></dd>
          </div>
          <div v-if="info.data.fokus?.length">
            <dt class="font-extrabold">Perlu diperbaiki</dt>
            <dd><ul class="mt-1 list-disc space-y-1 pl-5"><li v-for="(k, i) in info.data.fokus" :key="i">{{ k }}</li></ul></dd>
          </div>
          <div><dt class="font-extrabold">Rencana pembinaan</dt><dd class="mt-1">{{ info.data.rencana }}</dd></div>
          <div><dt class="font-extrabold">Kesiapan jadi Kepala Bengkel</dt><dd class="mt-1">{{ info.data.kesiapan }}</dd></div>
        </dl>
        <p class="mt-4 text-xs font-semibold text-[color:var(--ink-soft)]">Dibuat AI pada {{ formatWib(info.at) }} dari nilai dan jawaban tes. Pakai sebagai bahan diskusi, keputusan tetap di HR dan atasan.</p>
      </template>
      <p v-else-if="!busy && info.state !== 'failed'" class="text-sm text-[color:var(--ink-soft)]">
        {{ info.eligible ? 'Belum ada analisis untuk peserta ini. AI akan membaca nilai tiap materi dan soal yang dijawab salah.' : 'Peserta ini belum mengumpulkan tes, jadi belum ada yang bisa dianalisis.' }}
      </p>
    </template>
    <template #footer>
      <button type="button" class="u-btn" @click="$emit('close')">Tutup</button>
      <button v-if="info.eligible && !busy" type="button" class="u-btn u-btn-merah" :disabled="starting" @click="$emit('run', row.participant.id)">
        {{ starting ? 'Meminta analisis…' : info.data ? 'Analisis ulang' : 'Buat analisis' }}
      </button>
    </template>
  </LDialog>
</template>

<script setup>
import { computed } from 'vue'
import { ArrowPathIcon } from '@heroicons/vue/24/outline'
import LDialog from './LDialog.vue'
import { isBusy } from './useInsight'
import { fmtScore, formatWib } from '../../utils/leader'

const props = defineProps({
  row: { type: Object, default: null }, // baris rekap peserta
  info: { type: Object, default: () => ({ state: 'none' }) },
  starting: Boolean,
  error: { type: String, default: '' },
})
defineEmits(['close', 'run'])

const busy = computed(() => isBusy(props.info))
const subtitle = computed(() => (props.row ? `Analisis AI · rata-rata ${fmtScore(props.row.average)} · ${props.row.done}/${props.row.total} materi` : ''))
</script>

<style scoped>
.l-catatan { border: 2px solid var(--ink); border-radius: 10px; background: var(--grid-bg); padding: .65rem .8rem; font-size: .875rem; font-weight: 600; }
.l-catatan--merah { background: var(--merah-muda); color: var(--merah-tua); border-color: var(--merah-tua); }
.l-catatan--kuning { background: #fff6c2; }
</style>
