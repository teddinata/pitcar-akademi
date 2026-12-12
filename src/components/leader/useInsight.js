// Ringkasan AI Calon Kabeng: status program dan tiap peserta. Server mengerjakannya lewat cron,
// jadi selama ada yang antre atau diproses, status ditanyakan ulang tiap beberapa detik.
import { computed, onBeforeUnmount, ref } from 'vue'
import { leaderApi } from '../../services/leaderApi'

const POLL_MS = 4000
const BUSY = ['queued', 'running']

export const isBusy = (s) => BUSY.includes(s?.state)

export function useInsight(programId) {
  const status = ref(null)
  const error = ref('')
  const starting = ref(false)
  let timer = null

  const people = computed(() => Object.values(status.value?.participants || {}))
  const busyPeople = computed(() => people.value.filter(isBusy).length)
  const working = computed(() => isBusy(status.value?.program) || busyPeople.value > 0)
  const person = (id) => status.value?.participants?.[String(id)] || null

  const stop = () => { clearTimeout(timer); timer = null }
  const schedule = () => {
    stop()
    if (working.value) timer = setTimeout(load, POLL_MS)
  }
  async function load() {
    try {
      status.value = await leaderApi.insight(programId())
      error.value = ''
    } catch (e) {
      error.value = e.message
    }
    schedule()
  }
  const run = async (participantId = null) => {
    starting.value = true
    try {
      status.value = await leaderApi.insightRun(programId(), participantId)
      error.value = ''
    } finally {
      starting.value = false
    }
    schedule()
  }

  onBeforeUnmount(stop)
  return { status, error, starting, working, busyPeople, person, load, run }
}
