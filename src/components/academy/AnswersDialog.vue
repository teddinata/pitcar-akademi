<!-- Rekap jawaban satu materi + set (terutama Feedback): sebaran pilihan dan jawaban esai, bernama.
     Satu siswa dihitung sekali: kiriman terakhirnya. -->
<template>
  <LDialog :open="!!target" :title="target ? `Jawaban ${target.label} · ${namaMateri(target.topic)}` : ''"
    :subtitle="data ? `Sudah mengisi ${data.submitted.length} dari ${data.student_count} siswa` : ''" wide @close="$emit('close')">
    <div v-if="loading" class="space-y-3" aria-busy="true"><div class="h-24 animate-pulse rounded-xl bg-[color:var(--grid-line)]"></div><div class="h-40 animate-pulse rounded-xl bg-[color:var(--grid-line)]"></div></div>
    <div v-else-if="error" class="py-6 text-center">
      <p class="font-bold">Jawaban belum bisa dimuat.</p>
      <p class="mt-1 text-sm">{{ error }}</p>
      <button type="button" class="u-btn mt-4" @click="muat">Coba lagi</button>
    </div>
    <template v-else-if="data">
      <p v-if="data.pending.length" class="rounded-xl border-2 border-dashed border-[color:var(--ink)] bg-[#fffbe0] p-3 text-sm">
        <b>Belum mengisi ({{ data.pending.length }}):</b> {{ data.pending.map((p) => p.name).join(', ') }}
      </p>
      <p v-if="!data.questions.length" class="py-6 text-center text-sm">Set ini belum punya pertanyaan.</p>
      <p v-else-if="!data.submitted.length" class="mt-4 py-6 text-center text-sm">Belum ada siswa yang mengirim. Buka QR {{ target.label.toLowerCase() }} di kelas, lalu jawaban muncul di sini.</p>
      <ol v-else class="mt-4 space-y-5">
        <li v-for="(q, i) in data.questions" :key="q.id" :class="q.active ? '' : 'opacity-60'">
          <div class="flex items-start gap-3">
            <span class="u-nomor !h-8 !w-8 shrink-0 !text-sm">{{ i + 1 }}</span>
            <div class="min-w-0 flex-1">
              <p class="whitespace-pre-line font-semibold leading-snug">{{ q.text }}</p>
              <p class="mt-0.5 text-xs text-[color:var(--ink-soft)]">{{ q.answer_type === 'text' ? `Esai · ${q.answers.length} jawaban` : 'Pilihan' }}<template v-if="!q.active"> · soal nonaktif</template></p>
            </div>
          </div>

          <ul v-if="q.answer_type === 'text'" class="mt-3 space-y-2 pl-11">
            <li v-for="(a, k) in q.answers" :key="k" class="rounded-xl border-2 border-[color:var(--ink)] bg-white px-3 py-2">
              <p class="text-xs font-extrabold">{{ a.name }}</p>
              <p class="mt-0.5 whitespace-pre-line break-words text-[15px] leading-relaxed text-[color:var(--biru)]">{{ a.text }}</p>
            </li>
            <li v-if="!q.answers.length" class="text-sm text-[color:var(--ink-soft)]">Belum ada yang menjawab.</li>
          </ul>

          <ul v-else class="mt-3 space-y-2.5 pl-11">
            <li v-for="o in q.options" :key="o.key">
              <div class="flex items-baseline justify-between gap-3 text-sm">
                <span class="min-w-0"><b>{{ o.key }}.</b> {{ o.text }}<span v-if="o.key === q.answer_key" class="u-chip u-chip-hijau ml-2 !py-0 !text-[10px]">kunci</span></span>
                <b class="shrink-0 tabular-nums">{{ o.count }}<span class="font-normal text-[color:var(--ink-soft)]"> · {{ persen(o.count) }}</span></b>
              </div>
              <div class="mt-1 h-3 overflow-hidden rounded-full border-2 border-[color:var(--ink)] bg-white" aria-hidden="true">
                <div class="h-full bg-[color:var(--stabilo)]" :class="o.count ? 'border-r-2 border-[color:var(--ink)]' : ''" :style="{ width: persen(o.count) }"></div>
              </div>
              <p v-if="o.names.length" class="mt-1 text-xs text-[color:var(--ink-soft)]">{{ o.names.join(', ') }}</p>
            </li>
            <li v-if="q.blank" class="text-xs text-[color:var(--ink-soft)]">{{ q.blank }} siswa tidak menjawab</li>
          </ul>
        </li>
      </ol>
    </template>
    <template #footer>
      <button type="button" class="u-btn" :disabled="loading" @click="muat">Muat ulang</button>
      <button type="button" class="u-btn u-btn-hitam" @click="$emit('close')">Tutup</button>
    </template>
  </LDialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import LDialog from '../leader/LDialog.vue'
import { leaderApi } from '../../services/leaderApi'

// target: { topic, set, label } atau null
const props = defineProps({ target: Object })
defineEmits(['close'])
const data = ref(null)
const loading = ref(false)
const error = ref('')

async function muat() {
  const t = props.target
  if (!t) return
  loading.value = true
  error.value = ''
  try {
    const res = await leaderApi.setAnswers(t.topic.id, t.set)
    if (props.target === t) data.value = res // abaikan jawaban untuk dialog yang sudah diganti
  } catch (e) { error.value = e.message } finally { loading.value = false }
}
// kode tidak diulang bila nama materi sudah diawali kode (mis. "M4 Kamis ...")
const namaMateri = (t) => (t.code && !t.name.startsWith(t.code) ? `${t.code} ${t.name}` : t.name)
const persen = (n) => (data.value?.submitted.length ? `${Math.round((n / data.value.submitted.length) * 100)}%` : '0%')
watch(() => props.target, (t) => { data.value = null; if (t) muat() })
</script>
