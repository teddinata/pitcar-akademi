<!-- Admin: Pemain Simulasi Kabeng. Daftar pemain, hari yang dimainkan, rincian cara bermain. -->
<template>
  <div class="ujian min-h-screen w-full px-4 py-6 sm:px-6 lg:px-8">
    <LNotice />

    <!-- ================= Detail pemain ================= -->
    <template v-if="playerId">
      <router-link to="/dashboard/asesmen/simulasi" class="inline-flex min-h-11 items-center gap-1 text-sm font-bold underline-offset-4 hover:underline"><ArrowLeftIcon class="h-4 w-4" aria-hidden="true" />Semua pemain</router-link>

      <div class="mb-6 mt-1 flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0">
          <p class="text-xs font-extrabold tracking-[.08em] uppercase text-[color:var(--ink-soft)]">Pemain Simulasi</p>
          <h1 class="u-display mt-1 break-words text-[1.8rem] font-extrabold leading-tight sm:text-[2.2rem]">{{ runsData?.player ? namaPemain(runsData.player) : 'Pemain' }}</h1>
          <p v-if="runsData?.player" class="mt-1 text-sm text-[color:var(--ink-soft)]">Kode perangkat <span class="font-bold tabular-nums">{{ runsData.player.device_id || '-' }}</span> · {{ runsData.total }} hari dimainkan</p>
        </div>
        <button v-if="runsData?.player" type="button" class="u-btn u-btn-ghost u-btn-bahaya" @click="askDeletePlayer(runsData.player, runsData.total)"><TrashIcon class="h-5 w-5" aria-hidden="true" />Hapus pemain</button>
      </div>

      <div v-if="runsLoading" class="space-y-3" aria-busy="true"><div v-for="i in 3" :key="i" class="u-card h-20 animate-pulse"></div></div>
      <GalatBlok v-else-if="runsError" :error="runsError" @retry="loadRuns" />
      <div v-else-if="!runsData.items.length" class="u-card p-8 text-center">
        <p class="u-display text-xl font-extrabold">Belum ada hari yang tercatat</p>
        <p class="mt-1 text-[15px] text-[color:var(--ink-soft)]">Pemain ini belum menamatkan satu hari pun, atau catatannya sudah dihapus. Kembali ke daftar untuk melihat pemain lain.</p>
      </div>

      <template v-else>
        <p class="mb-3 text-sm text-[color:var(--ink-soft)]">Pilih satu hari untuk melihat cara pemain memainkannya: kemampuan, formasi tim, jawaban atas kejadian, dan catatan keputusan per jam.</p>
        <ul class="space-y-3">
          <li v-for="r in runsData.items" :key="r.id" class="u-card" :class="openId === r.id ? '!border-[color:var(--merah)]' : ''">
            <div class="flex items-stretch">
              <button type="button" class="min-h-11 min-w-0 flex-1 rounded-l-[12px] p-4 text-left hover:bg-[#fffbe0]" :aria-expanded="openId === r.id" :aria-controls="`run-${r.id}`" @click="toggleRun(r)">
                <span class="flex items-center justify-between gap-3">
                  <span class="u-display text-lg font-extrabold">Hari ke-{{ r.day ?? '-' }}<span v-if="teks(r.theme)" class="font-semibold text-[color:var(--ink-soft)]"> · {{ teks(r.theme) }}</span></span>
                  <ChevronDownIcon class="h-5 w-5 shrink-0" :class="openId === r.id ? 'rotate-180' : ''" aria-hidden="true" />
                </span>
                <span class="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4 xl:grid-cols-7">
                  <span class="block"><span class="sel-label">Skor</span><span class="sel-nilai"><b class="u-display text-lg">{{ fmtNum(r.score, 0) }}</b> <span v-if="teks(r.grade)" class="u-chip u-chip-abu ml-1">{{ teks(r.grade) }}</span></span></span>
                  <span class="block"><span class="sel-label">Tepat janji</span><span class="sel-nilai">{{ fmtNum(r.on_time, 0) }} dari {{ fmtNum(r.delivered, 0) }}</span></span>
                  <span class="block"><span class="sel-label">Rating</span><span class="sel-nilai">{{ fmtNum(r.rating, 1) }}</span></span>
                  <span class="block"><span class="sel-label">Mobil kembali</span><span class="sel-nilai">{{ fmtNum(r.comebacks, 0) }}</span></span>
                  <span class="block"><span class="sel-label">Lama main</span><span class="sel-nilai">{{ fmtDurasi(r.duration_seconds) }}</span></span>
                  <span class="block sm:col-span-2 xl:col-span-2"><span class="sel-label">Selesai pada (WIB)</span><span class="sel-nilai">{{ formatWib(r.finished_at) }}</span></span>
                </span>
              </button>
              <button type="button" class="grid min-h-11 w-12 shrink-0 place-items-center border-l-2 border-[color:var(--ink)]/15 text-[color:var(--merah)] hover:bg-[#fffbe0]" :aria-label="`Hapus hari ke-${r.day ?? ''}`" @click="askDeleteRun(r)"><TrashIcon class="h-5 w-5" aria-hidden="true" /></button>
            </div>

            <div v-if="openId === r.id" :id="`run-${r.id}`" class="border-t-2 border-[color:var(--ink)] p-4 sm:p-5">
              <div v-if="detail[r.id]?.loading" class="space-y-2" aria-busy="true"><div v-for="i in 3" :key="i" class="h-10 animate-pulse rounded-lg bg-[#ececec]"></div></div>
              <GalatBlok v-else-if="detail[r.id]?.error" :error="detail[r.id].error" @retry="loadDetail(r.id)" />
              <template v-else-if="detail[r.id]?.data">
                <p class="mb-4 text-sm tabular-nums text-[color:var(--ink-soft)]">
                  {{ fmtNum(r.delivered, 0) }} dari {{ fmtNum(r.total_cars, 0) }} mobil diserahkan · omzet {{ fmtRupiah(r.revenue) }}<template v-if="teks(r.engine_version)"> · versi permainan {{ teks(r.engine_version) }}</template>
                </p>
                <RunDetail :run="detail[r.id].data" />
              </template>
            </div>
          </li>
        </ul>

        <PagerBar class="mt-4" :page="runsData.page" :limit="runsData.limit" :total="runsData.total" @go="goRunsPage" />
      </template>
    </template>

    <!-- ================= Daftar pemain ================= -->
    <template v-else>
      <div class="mb-6">
        <p class="text-xs font-extrabold tracking-[.08em] uppercase text-[color:var(--ink-soft)]">Asesmen</p>
        <h1 class="u-display mt-1 text-[1.8rem] font-extrabold leading-none sm:text-[2.2rem]">Pemain Simulasi</h1>
        <p class="mt-2 max-w-2xl text-[15px] text-[color:var(--ink-soft)]">Siapa saja yang memainkan Simulasi Kepala Bengkel dan bagaimana cara mereka bermain.</p>
        <p v-if="summary && summary.player_count != null" class="mt-3 text-[15px] tabular-nums">
          <b>{{ fmtNum(summary.player_count, 0) }}</b> pemain · <b>{{ fmtNum(summary.run_count, 0) }}</b> hari dimainkan · rata-rata skor <b>{{ fmtNum(summary.average_score, 1) }}</b>
          <template v-if="grades.length"><br />Sebaran predikat: <span v-for="(g, i) in grades" :key="i"><template v-if="i">, </template>{{ teks(g.grade) || 'Tanpa predikat' }} <b>{{ fmtNum(g.count, 0) }}</b></span></template>
        </p>
        <p v-else-if="summaryError" class="mt-3 text-sm font-bold text-[color:var(--merah)]">Ringkasan belum bisa dimuat. Daftar pemain di bawah tetap bisa dipakai.</p>
      </div>

      <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div class="w-full max-w-md">
          <label for="sp-cari" class="u-label">Cari nama pemain</label>
          <input id="sp-cari" v-model="search" type="search" class="u-input" autocomplete="off" placeholder="Ketik nama" @keydown.enter="applySearch" />
        </div>
        <div role="group" aria-label="Urutan daftar" class="flex gap-2">
          <button v-for="u in URUTAN" :key="u.key" type="button" class="u-tab !min-h-11" :class="sort === u.key ? 'is-active' : ''" :aria-pressed="sort === u.key" @click="gantiUrutan(u.key)">{{ u.label }}</button>
        </div>
      </div>

      <div v-if="listLoading" class="space-y-3" aria-busy="true"><div v-for="i in 4" :key="i" class="u-card h-16 animate-pulse"></div></div>
      <GalatBlok v-else-if="listError" :error="listError" @retry="loadList" />
      <div v-else-if="!players.items.length" class="u-card p-8 text-center">
        <template v-if="appliedSearch">
          <p class="u-display text-xl font-extrabold">Tidak ada pemain bernama "{{ appliedSearch }}"</p>
          <p class="mt-1 text-[15px] text-[color:var(--ink-soft)]">Periksa ejaan nama, atau hapus kata pencarian untuk melihat semua pemain.</p>
          <button type="button" class="u-btn mt-4" @click="clearSearch">Hapus pencarian</button>
        </template>
        <template v-else>
          <p class="u-display text-xl font-extrabold">Belum ada yang memainkan simulasi</p>
          <p class="mt-1 text-[15px] text-[color:var(--ink-soft)]">Bagikan tautan <a href="/simulasi-kabeng" class="font-bold underline underline-offset-4">/simulasi-kabeng</a> kepada calon pemain. Pemain muncul di sini setelah menamatkan satu hari.</p>
        </template>
      </div>

      <template v-else>
        <!-- Desktop: tabel -->
        <div class="u-card hidden overflow-x-auto md:block">
          <table class="u-table">
            <thead>
              <tr>
                <th v-if="sort === 'score'" scope="col" class="w-px whitespace-nowrap">Peringkat</th><th scope="col">Nama</th><th scope="col">Terakhir main (WIB)</th><th scope="col" class="!text-right">Hari dimainkan</th>
                <th scope="col" class="!text-right">Skor terbaik</th><th scope="col" class="!text-right">Skor terakhir</th><th scope="col" class="!text-right">Hari terakhir</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in players.items" :key="p.id" class="is-click" @click="openPlayer(p)">
                <td v-if="sort === 'score'" class="u-display text-lg font-extrabold tabular-nums">{{ p.rank ?? '-' }}</td>
                <th scope="row"><router-link :to="`/dashboard/asesmen/simulasi/${p.id}`" class="block min-h-11 content-center hover:underline underline-offset-4" @click.stop>{{ namaPemain(p) }}</router-link><span class="block text-xs font-semibold text-[color:var(--ink-soft)]">Kode {{ kodeSingkat(p) }}</span></th>
                <td class="tabular-nums">{{ formatWib(p.last_seen) }}</td>
                <td class="text-right tabular-nums">{{ fmtNum(p.run_count, 0) }}</td>
                <td class="text-right tabular-nums font-extrabold">{{ fmtNum(p.best_score, 0) }}</td>
                <td class="text-right tabular-nums">{{ fmtNum(p.last_score, 0) }}</td>
                <td class="text-right tabular-nums">{{ p.last_day == null ? '-' : `Hari ke-${p.last_day}` }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- HP: daftar bertumpuk -->
        <ul class="space-y-3 md:hidden">
          <li v-for="p in players.items" :key="p.id" class="u-card">
            <router-link :to="`/dashboard/asesmen/simulasi/${p.id}`" class="block min-h-11 rounded-[12px] p-4 hover:bg-[#fffbe0]">
              <span class="flex items-start justify-between gap-3"><span class="u-display break-words text-lg font-extrabold"><template v-if="sort === 'score' && p.rank"><span class="tabular-nums">{{ p.rank }}.</span> </template>{{ namaPemain(p) }}</span><ChevronRightIcon class="mt-1 h-5 w-5 shrink-0" aria-hidden="true" /></span>
              <span class="mt-0.5 block text-xs font-semibold text-[color:var(--ink-soft)]">Kode {{ kodeSingkat(p) }} · terakhir main {{ formatWib(p.last_seen) }}</span>
              <span class="mt-2 grid grid-cols-2 gap-x-4 gap-y-2">
                <span class="block"><span class="sel-label">Hari dimainkan</span><span class="sel-nilai">{{ fmtNum(p.run_count, 0) }}</span></span>
                <span class="block"><span class="sel-label">Hari terakhir</span><span class="sel-nilai">{{ p.last_day == null ? '-' : `Hari ke-${p.last_day}` }}</span></span>
                <span class="block"><span class="sel-label">Skor terbaik</span><span class="sel-nilai"><b>{{ fmtNum(p.best_score, 0) }}</b></span></span>
                <span class="block"><span class="sel-label">Skor terakhir</span><span class="sel-nilai">{{ fmtNum(p.last_score, 0) }}</span></span>
              </span>
            </router-link>
          </li>
        </ul>

        <PagerBar class="mt-4" :page="players.page" :limit="players.limit" :total="players.total" @go="goListPage" />
      </template>
    </template>

    <ConfirmDialog :open="!!confirm" :title="confirm?.title" :message="confirm?.message" confirm-label="Hapus" :busy="deleting" @cancel="closeConfirm" @confirm="doDelete" />
  </div>
</template>

<script setup>
import '@fontsource-variable/bricolage-grotesque'
import '../../styles/exam.css'
import '../../styles/asesmen.css'
import '../../styles/leader.css'
import { computed, h, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeftIcon, ChevronDownIcon, ChevronRightIcon, TrashIcon } from '@heroicons/vue/24/outline'
import { simAdminApi, fmtDurasi, fmtNum, fmtRupiah, teks } from '../../utils/simAdmin'
import { formatWib } from '../../utils/leader'
import ConfirmDialog from '../../components/leader/ConfirmDialog.vue'
import LNotice from '../../components/leader/LNotice.vue'
import { notify } from '../../components/leader/notice'
import RunDetail from '../../components/simadmin/RunDetail.vue'

// Blok galat: sebab + langkah berikutnya; tautan masuk bila sesi habis.
const GalatBlok = {
  props: { error: Object },
  emits: ['retry'],
  setup(props, { emit }) {
    return () => h('div', { class: 'u-card flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between', role: 'alert' }, [
      h('p', { class: 'min-w-0 font-bold text-[color:var(--merah)]' }, props.error?.message || 'Data belum bisa dimuat.'),
      h('div', { class: 'flex shrink-0 flex-wrap gap-2' }, [
        props.error?.kind === 'sesi' ? h('a', { class: 'u-btn', href: '/login' }, 'Masuk lagi') : null,
        h('button', { type: 'button', class: 'u-btn', onClick: () => emit('retry') }, 'Coba lagi'),
      ]),
    ])
  },
}

// Paginasi sederhana: Sebelumnya / Berikutnya dengan keterangan halaman.
const PagerBar = {
  props: { page: Number, limit: Number, total: Number },
  emits: ['go'],
  setup(props, { emit }) {
    return () => {
      const pages = Math.max(1, Math.ceil((props.total || 0) / (props.limit || 1)))
      if (pages <= 1) return h('p', { class: 'text-sm text-[color:var(--ink-soft)]' }, `${props.total} data`)
      return h('nav', { class: 'flex flex-wrap items-center justify-between gap-3', 'aria-label': 'Halaman' }, [
        h('p', { class: 'text-sm tabular-nums text-[color:var(--ink-soft)]' }, `Halaman ${props.page} dari ${pages} · ${props.total} data`),
        h('div', { class: 'flex gap-2' }, [
          h('button', { type: 'button', class: 'u-btn', disabled: props.page <= 1, onClick: () => emit('go', props.page - 1) }, 'Sebelumnya'),
          h('button', { type: 'button', class: 'u-btn', disabled: props.page >= pages, onClick: () => emit('go', props.page + 1) }, 'Berikutnya'),
        ]),
      ])
    }
  },
}

const route = useRoute()
const router = useRouter()
const playerId = computed(() => Number(route.params.playerId) || null)

const namaPemain = (p) => teks(p?.name).trim() || 'Tanpa nama'
const kodeSingkat = (p) => { const d = teks(p?.device_id); return d ? d.slice(0, 8) : '-' }

// ---- Daftar pemain ----
const summary = ref(null)
const summaryError = ref(false)
const grades = computed(() => (Array.isArray(summary.value?.grades) ? summary.value.grades : []))
const search = ref('')
const appliedSearch = ref('')
const listPage = ref(1)
// Bawaan: papan peringkat menurut skor terbaik tiap pemain.
const URUTAN = [{ key: 'score', label: 'Peringkat skor' }, { key: 'recent', label: 'Terakhir main' }]
const sort = ref('score')
function gantiUrutan(key) {
  if (sort.value === key) return
  sort.value = key
  listPage.value = 1
  loadList()
}
const players = ref({ items: [], total: 0, page: 1, limit: 20 })
const listLoading = ref(true)
const listError = ref(null)
let listSeq = 0
let searchTimer = null

async function loadSummary() {
  summaryError.value = false
  try { summary.value = await simAdminApi.summary() } catch { summary.value = null; summaryError.value = true }
}

async function loadList() {
  const seq = ++listSeq
  listLoading.value = true
  listError.value = null
  try {
    const d = await simAdminApi.players({ search: appliedSearch.value, sort: sort.value, page: listPage.value })
    if (seq !== listSeq) return
    players.value = { items: Array.isArray(d?.items) ? d.items : [], total: d?.total || 0, page: d?.page || listPage.value, limit: d?.limit || 20 }
  } catch (e) {
    if (seq === listSeq) listError.value = e
  } finally {
    if (seq === listSeq) listLoading.value = false
  }
}

function applySearch() {
  clearTimeout(searchTimer)
  const q = search.value.trim()
  if (q === appliedSearch.value && listPage.value === 1) return
  appliedSearch.value = q
  listPage.value = 1
  loadList()
}
function clearSearch() { search.value = ''; applySearch() }
watch(search, () => { clearTimeout(searchTimer); searchTimer = setTimeout(applySearch, 400) })
const goListPage = (p) => { listPage.value = p; loadList() }
const openPlayer = (p) => router.push(`/dashboard/asesmen/simulasi/${p.id}`)

// ---- Detail pemain ----
const runsData = ref(null)
const runsLoading = ref(false)
const runsError = ref(null)
const runsPage = ref(1)
const openId = ref(null)
const detail = reactive({})
let runsSeq = 0

async function loadRuns() {
  if (!playerId.value) return
  const seq = ++runsSeq
  runsLoading.value = true
  runsError.value = null
  try {
    const d = await simAdminApi.runs({ playerId: playerId.value, page: runsPage.value })
    if (seq !== runsSeq) return
    runsData.value = { player: d?.player || { id: playerId.value, name: '', device_id: '' }, items: Array.isArray(d?.items) ? d.items : [], total: d?.total || 0, page: d?.page || runsPage.value, limit: d?.limit || 50 }
  } catch (e) {
    if (seq === runsSeq) runsError.value = e
  } finally {
    if (seq === runsSeq) runsLoading.value = false
  }
}
const goRunsPage = (p) => { runsPage.value = p; openId.value = null; loadRuns() }

async function loadDetail(id) {
  detail[id] = { loading: true, error: null, data: null }
  try {
    detail[id] = { loading: false, error: null, data: await simAdminApi.run(id) }
  } catch (e) {
    detail[id] = { loading: false, error: e, data: null }
  }
}
function toggleRun(r) {
  if (openId.value === r.id) { openId.value = null; return }
  openId.value = r.id
  if (!detail[r.id]?.data) loadDetail(r.id)
}

// ---- Hapus ----
const confirm = ref(null)
const deleting = ref(false)
let opener = null

function openConfirm(c) { opener = document.activeElement; confirm.value = c }
async function closeConfirm() {
  confirm.value = null
  await nextTick()
  if (opener && document.contains(opener)) opener.focus()
  opener = null
}
function askDeleteRun(r) {
  const nama = namaPemain(runsData.value?.player)
  openConfirm({
    type: 'run', id: r.id, day: r.day,
    title: `Hapus hari ke-${r.day ?? ''}?`,
    message: `Hari ke-${r.day ?? '-'} milik ${nama} (skor ${fmtNum(r.score, 0)}) akan dihapus beserta seluruh rincian dan catatan keputusannya. Pemain tetap ada. Tindakan ini tidak bisa dibatalkan.`,
  })
}
function askDeletePlayer(p, total) {
  openConfirm({
    type: 'player', id: p.id,
    title: `Hapus pemain ${namaPemain(p)}?`,
    message: `Pemain ${namaPemain(p)} beserta ${fmtNum(total, 0)} hari yang dimainkan, semua rincian, dan catatan keputusannya akan dihapus. Tindakan ini tidak bisa dibatalkan.`,
  })
}
async function doDelete() {
  const c = confirm.value
  if (!c) return
  deleting.value = true
  try {
    if (c.type === 'run') {
      await simAdminApi.deleteRun(c.id)
      delete detail[c.id]
      if (openId.value === c.id) openId.value = null
      confirm.value = null
      notify.success(`Hari ke-${c.day ?? ''} sudah dihapus.`)
      if (runsData.value?.items.length === 1 && runsPage.value > 1) runsPage.value -= 1
      await loadRuns()
      loadSummary()
    } else {
      await simAdminApi.deletePlayer(c.id)
      confirm.value = null
      notify.success('Pemain sudah dihapus.')
      listPage.value = 1
      router.push('/dashboard/asesmen/simulasi')
    }
  } catch (e) {
    notify.error(e.message)
  } finally {
    deleting.value = false
  }
}

// ---- Alur halaman ----
function enter() {
  if (playerId.value) {
    runsPage.value = 1
    openId.value = null
    runsData.value = null
    loadRuns()
  } else {
    loadSummary()
    loadList()
  }
}
watch(playerId, enter)
onMounted(enter)
onBeforeUnmount(() => clearTimeout(searchTimer))
</script>

<style scoped>
.sel-label { display: block; font-size: .72rem; font-weight: 800; letter-spacing: .03em; text-transform: uppercase; color: var(--ink-soft); }
.sel-nilai { display: block; font-size: .9rem; font-weight: 600; font-variant-numeric: tabular-nums; }
</style>
