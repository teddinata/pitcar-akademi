<template>
  <Teleport to="body">
    <Transition name="ptp-fade">
      <div v-if="participant" class="fixed inset-0 z-50 bg-gray-900/30" @click="$emit('close')"></div>
    </Transition>
    <Transition name="ptp-slide">
      <aside
        v-if="participant"
        ref="panelEl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ptp-title"
        class="fixed inset-y-0 right-0 z-50 w-full sm:max-w-2xl bg-white shadow-[0_24px_60px_rgba(31,38,135,0.30)] flex flex-col"
        @keydown="onKeydown"
      >
        <header class="px-4 sm:px-6 pt-4 pb-3 border-b border-gray-100">
          <div class="flex items-start gap-2">
            <div class="min-w-0 flex-1">
              <h2 id="ptp-title" class="text-lg font-bold text-gray-900 leading-snug">{{ participant.name }}</h2>
              <p class="text-sm text-gray-500 truncate">{{ [participant.job, participant.department].filter(Boolean).join(' · ') || 'Jabatan belum diisi' }}</p>
            </div>
            <div class="flex items-center shrink-0">
              <button
                type="button"
                class="ptp-icon-btn"
                :disabled="!prev"
                aria-label="Peserta sebelumnya"
                title="Peserta sebelumnya"
                @click="prev && $emit('navigate', prev)"
              ><ChevronLeftIcon class="w-5 h-5" aria-hidden="true" /></button>
              <button
                type="button"
                class="ptp-icon-btn"
                :disabled="!next"
                aria-label="Peserta berikutnya"
                title="Peserta berikutnya"
                @click="next && $emit('navigate', next)"
              ><ChevronRightIcon class="w-5 h-5" aria-hidden="true" /></button>
              <button
                ref="closeBtn"
                type="button"
                class="ptp-icon-btn"
                aria-label="Tutup"
                title="Tutup (Esc)"
                @click="$emit('close')"
              ><XMarkIcon class="w-5 h-5" aria-hidden="true" /></button>
            </div>
          </div>
          <ul class="mt-2 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-gray-600">
            <li>Progres {{ Math.round(participant.progress || 0) }}%</li>
            <li>{{ participant.modules_done }}/{{ course.module_count }} modul selesai</li>
            <li v-if="participant.score != null">Nilai <b class="text-gray-900 tabular-nums">{{ fmtNum(participant.score) }}</b> {{ course.has_post_test ? 'dari post-test' : 'rata-rata quiz' }}</li>
          </ul>
          <p v-if="position" class="mt-0.5 text-xs text-gray-500">Peserta {{ position }} dari {{ list.length }} di daftar ini</p>
        </header>

        <div class="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4">
          <div v-if="profileState.loading" class="space-y-3" aria-live="polite">
            <span class="sr-only">Memuat hasil tes...</span>
            <div v-for="i in Math.min(quizModules.length || 3, 4)" :key="i" class="h-16 rounded-xl bg-gray-100 animate-pulse"></div>
          </div>

          <div v-else-if="profileState.error" class="rounded-xl border border-red-200 bg-red-50 p-4">
            <p class="text-sm font-semibold text-red-700">Hasil tes {{ participant.name }} gagal dimuat.</p>
            <p class="text-sm text-red-700 mt-0.5">{{ profileState.error }}</p>
            <button type="button" class="mt-3 min-h-11 px-4 rounded-lg bg-[#b70000] text-white text-sm font-semibold hover:bg-[#8f0000]" @click="loadProfile(true)">Coba lagi</button>
          </div>

          <p v-else-if="!quizModules.length" class="text-sm text-gray-500 rounded-xl bg-gray-50 p-4">
            Kursus ini belum punya modul quiz. Tambahkan di Modul &amp; Section, lalu hasil tes peserta muncul di sini.
          </p>

          <template v-else>
            <p class="text-sm text-gray-600 mb-3">
              {{ doneCount }} dari {{ quizModules.length }} quiz sudah dikerjakan. Klik quiz untuk melihat jawaban per soal.
            </p>
            <ol class="space-y-2">
              <li v-for="row in rows" :key="row.module.id" class="rounded-xl border border-gray-200 overflow-hidden">
                <button
                  type="button"
                  class="w-full min-h-16 flex items-center gap-3 px-3 sm:px-4 py-3 text-left hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 disabled:cursor-default disabled:hover:bg-transparent"
                  :disabled="!row.quiz?.session_id"
                  :aria-expanded="row.quiz?.session_id ? expanded === row.quiz.session_id : undefined"
                  @click="toggle(row)"
                >
                  <div class="min-w-0 flex-1">
                    <p class="font-semibold text-gray-900 leading-snug">
                      {{ row.module.name }}
                      <span v-if="row.roleLabel" class="ml-1 align-middle whitespace-nowrap text-[11px] font-bold px-1.5 py-0.5 rounded" :class="row.roleClass">{{ row.roleLabel }}</span>
                    </p>
                    <p class="text-xs text-gray-500 mt-0.5">
                      <template v-if="row.module.leader_topic_name">Nilai dari tes Calon Kabeng; jawaban ada di menu Calon Kabeng</template>
                      <template v-else-if="!row.quiz">Belum dikerjakan</template>
                      <template v-else>
                        Dikirim {{ fmtDate(row.quiz.submitted_at) }}
                        <template v-if="row.attemptNote"> · {{ row.attemptNote }}</template>
                      </template>
                    </p>
                  </div>
                  <div v-if="row.quiz" class="text-right shrink-0">
                    <p class="text-xl font-bold text-gray-900 tabular-nums leading-none">{{ fmtNum(row.quiz.score) }}</p>
                    <p class="mt-1 text-xs font-semibold flex items-center justify-end gap-1" :class="row.status.cls">
                      <component :is="row.status.icon" class="w-3.5 h-3.5" aria-hidden="true" />{{ row.status.label }}
                    </p>
                  </div>
                  <ChevronDownIcon
                    v-if="row.quiz?.session_id"
                    class="w-5 h-5 text-gray-400 shrink-0 transition-transform"
                    :class="expanded === row.quiz.session_id ? 'rotate-180' : ''"
                    aria-hidden="true"
                  />
                </button>

                <div v-if="row.quiz?.session_id && expanded === row.quiz.session_id" class="border-t border-gray-100 bg-gray-50/60 px-3 sm:px-4 py-3">
                  <AnswerReview :state="sessionState(row.quiz.session_id)" @retry="loadSession(row.quiz.session_id, true)" />
                  <router-link
                    :to="`/dashboard/quiz/session/${row.quiz.session_id}`"
                    class="mt-3 inline-flex items-center gap-1.5 min-h-11 text-sm font-semibold text-[#b70000] hover:underline"
                  >
                    Buka halaman penuh untuk menilai esai dan memberi tanggapan
                    <ArrowTopRightOnSquareIcon class="w-4 h-4" aria-hidden="true" />
                  </router-link>
                </div>
              </li>
            </ol>
          </template>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick, onBeforeUnmount, defineComponent, h } from 'vue'
import { lmsApi } from '../../services/lmsApi'
import { quizApi } from '../../services/quizApi'
import {
  XMarkIcon, ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon, ArrowTopRightOnSquareIcon,
} from '@heroicons/vue/24/outline'
import { CheckCircleIcon, XCircleIcon, PencilSquareIcon } from '@heroicons/vue/20/solid'

const props = defineProps({
  participant: { type: Object, default: null },
  course: { type: Object, required: true },
  modules: { type: Array, default: () => [] },
  list: { type: Array, default: () => [] },
})
const emit = defineEmits(['close', 'navigate'])

const panelEl = ref(null)
const closeBtn = ref(null)
const expanded = ref(null)

// Cache per halaman: buka-tutup peserta yang sama tidak memanggil server lagi.
const profiles = reactive({})
const sessions = reactive({})

const quizModules = computed(() => props.modules.filter(m => m.content_type === 'assessment'))

const idx = computed(() => props.list.findIndex(p => p.enrollment_id === props.participant?.enrollment_id))
const prev = computed(() => (idx.value > 0 ? props.list[idx.value - 1] : null))
const next = computed(() => (idx.value >= 0 && idx.value < props.list.length - 1 ? props.list[idx.value + 1] : null))
const position = computed(() => (idx.value >= 0 && props.list.length > 1 ? idx.value + 1 : null))

const profileKey = computed(() => props.participant?.user_id || 0)
const profileState = computed(() => profiles[profileKey.value] || { loading: true })

const ROLE = {
  pre_test: { label: 'Pre-test', cls: 'bg-sky-100 text-sky-800' },
  post_test: { label: 'Post-test', cls: 'bg-emerald-100 text-emerald-800' },
}

const rows = computed(() => {
  // Endpoint profil memberi sesi terakhir per modul untuk semua kursus karyawan;
  // dicocokkan ke kursus ini lewat nama kursus dan nama modul.
  const quizzes = (profileState.value.quizzes || []).filter(q => q.course_name === props.course.name)
  return quizModules.value.map(m => {
    const quiz = m.leader_topic_name ? null : quizzes.find(q => q.module_name === m.name) || null
    const role = ROLE[m.quiz_role]
    const postAttempts = m.quiz_role === 'post_test' ? props.participant?.post?.attempts : 0
    return {
      module: m,
      quiz,
      roleLabel: role?.label,
      roleClass: role?.cls,
      status: quiz ? statusOf(quiz) : null,
      attemptNote: postAttempts > 1 ? `jawaban percobaan terakhir dari ${postAttempts}; nilai di tabel memakai yang terbaik` : '',
    }
  })
})
const doneCount = computed(() => rows.value.filter(r => r.quiz).length)

function statusOf(q) {
  if (q.essay_pending) return { label: 'Esai belum dinilai', cls: 'text-amber-700', icon: PencilSquareIcon }
  if (q.is_passed) return { label: 'Lulus', cls: 'text-green-700', icon: CheckCircleIcon }
  return { label: 'Belum lulus', cls: 'text-red-700', icon: XCircleIcon }
}

async function loadProfile(force = false) {
  const uid = profileKey.value
  if (!uid) {
    profiles[0] = { loading: false, error: 'Peserta ini tidak punya akun pengguna, jadi hasil tesnya tidak bisa dibaca.' }
    return
  }
  if (profiles[uid] && !profiles[uid].error && !force) return
  profiles[uid] = { loading: true }
  try {
    const res = await lmsApi.employeeProfile({ user_id: uid })
    profiles[uid] = { loading: false, quizzes: res?.course_quizzes || [] }
  } catch (e) {
    profiles[uid] = { loading: false, error: e.message || 'Server tidak merespons.' }
  }
}

function sessionState(id) {
  return sessions[id] || { loading: true }
}
async function loadSession(id, force = false) {
  if (sessions[id] && !sessions[id].error && !force) return
  sessions[id] = { loading: true }
  try {
    sessions[id] = { loading: false, detail: await quizApi.adminSessionDetail(id) }
  } catch (e) {
    sessions[id] = { loading: false, error: e.message || 'Server tidak merespons.' }
  }
}

function toggle(row) {
  const id = row.quiz?.session_id
  if (!id) return
  expanded.value = expanded.value === id ? null : id
  if (expanded.value) loadSession(id)
}

// ── Dialog: fokus, Esc, kunci gulir halaman ──
let returnFocus = null
function onKeydown(e) {
  if (e.key === 'Escape') { e.stopPropagation(); emit('close'); return }
  if (e.key !== 'Tab' || !panelEl.value) return
  const nodes = panelEl.value.querySelectorAll('button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
  if (!nodes.length) return
  const first = nodes[0]
  const last = nodes[nodes.length - 1]
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
}

watch(() => props.participant?.enrollment_id, async (id, old) => {
  expanded.value = null
  if (id && !old) {
    returnFocus = document.activeElement
    document.body.style.overflow = 'hidden'
  }
  if (!id && old) {
    document.body.style.overflow = ''
    returnFocus?.focus?.()
    returnFocus = null
  }
  if (id) {
    loadProfile()
    await nextTick()
    closeBtn.value?.focus()
  }
}, { immediate: true })

onBeforeUnmount(() => { document.body.style.overflow = '' })

// ── Format ──
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
function fmtDate(v) {
  if (!v) return '-'
  const [d, t] = String(v).split(' ')
  const [y, m, day] = d.split('-')
  return `${parseInt(day)} ${MONTHS[parseInt(m) - 1]} ${y}${t ? ' ' + t.slice(0, 5) : ''}`
}
function fmtNum(v) { return v == null ? '-' : (Math.round(v * 10) / 10).toString() }

// ── Jawaban per soal ──
const AnswerReview = defineComponent({
  props: { state: Object },
  emits: ['retry'],
  setup(p, { emit: emitReview }) {
    const onlyWrong = ref(false)
    const tfLabel = v => (v === 'true' ? 'Benar' : v === 'false' ? 'Salah' : 'Tidak dijawab')
    const isWrong = a => (a.question_type === 'essay' ? !a.graded_by || a.essay_score < 60 : !a.is_correct)

    function optionRow(a, opt) {
      const chosen = opt.key === a.chosen_answer
      const correct = opt.key === a.correct_answer
      const cls = correct
        ? 'bg-green-50 border-green-300 text-green-900'
        : chosen ? 'bg-red-50 border-red-300 text-red-900' : 'bg-white border-gray-200 text-gray-700'
      const tag = correct && chosen ? 'jawaban benar, dipilih'
        : correct ? 'jawaban benar' : chosen ? 'dipilih' : ''
      return h('li', { class: `flex gap-2 px-2.5 py-1.5 rounded-lg border text-sm ${cls}` }, [
        h('span', { class: 'font-bold uppercase w-4 shrink-0' }, opt.key + '.'),
        h('span', { class: 'flex-1' }, opt.label),
        tag ? h('span', { class: 'text-xs font-semibold shrink-0 self-center' }, tag) : null,
      ])
    }

    function answerItem(a, no) {
      const essay = a.question_type === 'essay'
      const graded = essay && a.graded_by
      const st = essay
        ? (graded ? { icon: PencilSquareIcon, label: `Esai ${Math.round(a.essay_score)}/100`, cls: 'text-gray-800' }
          : { icon: PencilSquareIcon, label: 'Esai belum dinilai', cls: 'text-amber-700' })
        : a.is_correct ? { icon: CheckCircleIcon, label: 'Benar', cls: 'text-green-700' }
          : { icon: XCircleIcon, label: 'Salah', cls: 'text-red-700' }
      const body = []
      if (essay) {
        body.push(h('p', { class: 'mt-2 text-sm text-gray-800 whitespace-pre-wrap rounded-lg bg-white border border-gray-200 px-3 py-2' },
          a.essay_answer || 'Tidak dijawab'))
      } else if (a.question_type === 'true_false') {
        body.push(h('p', { class: 'mt-1.5 text-sm text-gray-700' }, [
          'Jawaban: ', h('b', {}, tfLabel(a.chosen_answer)),
          a.is_correct ? null : [' · seharusnya ', h('b', { class: 'text-green-800' }, tfLabel(a.correct_answer))],
        ]))
      } else {
        const opts = ['a', 'b', 'c', 'd'].map(k => ({ key: k, label: a[`option_${k}`] })).filter(o => o.label)
        body.push(h('ul', { class: 'mt-2 space-y-1' }, opts.map(o => optionRow(a, o))))
      }
      if (a.trainer_feedback) {
        body.push(h('p', { class: 'mt-2 text-sm text-gray-700' }, [h('b', {}, 'Tanggapan trainer: '), a.trainer_feedback]))
      }
      return h('li', { class: 'py-3 first:pt-0' }, [
        h('div', { class: 'flex items-start gap-2' }, [
          h('span', { class: 'text-xs font-bold text-gray-500 tabular-nums w-6 shrink-0 pt-0.5' }, no + '.'),
          h('div', { class: 'flex-1 min-w-0' }, [
            h('p', { class: 'text-sm text-gray-900 leading-snug' }, a.question_text),
            h('p', { class: `mt-1 text-xs font-semibold flex items-center gap-1 ${st.cls}` }, [
              h(st.icon, { class: 'w-3.5 h-3.5', 'aria-hidden': 'true' }), st.label,
              essay ? null : h('span', { class: 'font-normal text-gray-500' }, ` · ${a.score_earned ?? 0}/${a.weight} poin`),
              a.sop_section ? h('span', { class: 'font-normal text-gray-500' }, ` · ${a.sop_section}`) : null,
            ]),
            ...body,
          ]),
        ]),
      ])
    }

    return () => {
      const s = p.state
      if (s.loading) {
        return h('div', { class: 'space-y-2', 'aria-live': 'polite' }, [
          h('span', { class: 'sr-only' }, 'Memuat jawaban...'),
          ...[1, 2, 3].map(i => h('div', { key: i, class: 'h-12 rounded-lg bg-gray-200/70 animate-pulse' })),
        ])
      }
      if (s.error) {
        return h('div', { class: 'text-sm text-red-700' }, [
          h('p', {}, `Jawaban gagal dimuat: ${s.error}`),
          h('button', { type: 'button', class: 'mt-2 min-h-11 px-3 rounded-lg border border-red-300 font-semibold hover:bg-red-50', onClick: () => emitReview('retry') }, 'Coba lagi'),
        ])
      }
      const d = s.detail
      const answers = d.answers || []
      const mc = answers.filter(a => a.question_type !== 'essay')
      const right = mc.filter(a => a.is_correct).length
      const essays = answers.length - mc.length
      const shown = answers.map((a, i) => ({ a, no: i + 1 })).filter(x => !onlyWrong.value || isWrong(x.a))
      return h('div', {}, [
        h('div', { class: 'flex flex-wrap items-center gap-x-4 gap-y-2' }, [
          h('p', { class: 'text-sm text-gray-700 flex-1 min-w-48' }, [
            `${answers.length} soal: `,
            h('b', { class: 'text-green-800' }, `${right} benar`), ', ',
            h('b', { class: 'text-red-700' }, `${mc.length - right} salah`),
            essays ? `, ${essays} esai` : '',
            d.quiz?.passing_score != null ? `. Batas lulus ${d.quiz.passing_score}.` : '.',
          ]),
          answers.length
            ? h('label', { class: 'inline-flex items-center gap-2 min-h-11 text-sm text-gray-700 cursor-pointer select-none' }, [
                h('input', {
                  type: 'checkbox',
                  class: 'w-4 h-4 rounded border-gray-300 text-[#b70000] focus:ring-[#b70000] cursor-pointer',
                  checked: onlyWrong.value,
                  onChange: e => { onlyWrong.value = e.target.checked },
                }),
                'Hanya yang salah',
              ])
            : null,
        ]),
        d.result?.weak_areas
          ? h('p', { class: 'mt-2 text-sm text-gray-700 whitespace-pre-wrap' }, [h('b', {}, 'Area lemah: '), d.result.weak_areas])
          : null,
        !answers.length
          ? h('p', { class: 'mt-2 text-sm text-gray-500' }, 'Sesi ini tidak menyimpan jawaban.')
          : !shown.length
            ? h('p', { class: 'mt-2 text-sm text-gray-500' }, 'Tidak ada jawaban salah.')
            : h('ol', { class: 'mt-3 divide-y divide-gray-200' }, shown.map(x => answerItem(x.a, x.no))),
      ])
    }
  },
})
</script>

<style scoped>
.ptp-icon-btn {
  @apply w-11 h-11 inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:text-gray-300 disabled:hover:bg-transparent disabled:cursor-not-allowed;
}
.ptp-fade-enter-active, .ptp-fade-leave-active { transition: opacity 0.2s ease; }
.ptp-fade-enter-from, .ptp-fade-leave-to { opacity: 0; }
.ptp-slide-enter-active { transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1); }
.ptp-slide-leave-active { transition: transform 0.18s ease-in; }
.ptp-slide-enter-from, .ptp-slide-leave-to { transform: translateX(100%); }
@media (prefers-reduced-motion: reduce) {
  .ptp-fade-enter-active, .ptp-fade-leave-active, .ptp-slide-enter-active, .ptp-slide-leave-active { transition: none; }
}
</style>
