<!-- Identitas satu mobil di panel simulasi: mobil, plat, pemilik, pekerjaan, tahap alurnya, dan status pentingnya. -->
<template>
  <div class="min-w-0">
    <p class="flex flex-wrap items-baseline gap-x-2">
      <span class="u-display text-lg font-extrabold leading-tight">{{ m.mobil }}</span>
      <span class="text-xs font-bold tabular-nums text-[color:var(--ink-soft)]">{{ m.plat }}</span>
    </p>
    <p class="text-sm leading-snug">{{ m.kerja }}</p>
    <p class="text-xs text-[color:var(--ink-soft)]">{{ m.pemilik }} · {{ m.tunggu ? 'menunggu di ruang tunggu' : 'mobil dititipkan' }}</p>
    <ol class="sim-alur mt-2" :aria-label="`Tahap ${tahap + 1} dari ${ALUR.length}: ${ALUR[tahap]}`">
      <li v-for="(a, i) in ALUR" :key="a" :class="{ 'is-lewat': i < tahap, 'is-kini': i === tahap }" aria-hidden="true">{{ a }}</li>
    </ol>
    <div class="mt-2 flex flex-wrap gap-1.5">
      <span class="u-chip">Butuh {{ sebutLevel(m.level) }}</span>
      <span v-if="m.janji" class="u-chip tabular-nums" :class="telat ? 'u-chip-merah' : ''">Janji {{ jamLabel(m.janji) }}<template v-if="telat">, akan lewat</template></span>
      <span v-else class="u-chip">Tanpa janji jam</span>
      <span v-if="m.pemasok && !m.partSiap" class="u-chip u-chip-merah tabular-nums">Part dari pemasok {{ jamLabel(m.partMenit || m.partJadwal) }}</span>
      <span v-if="m.comeback" class="u-chip u-chip-kuning">Comeback</span>
      <span v-if="m.vip" class="u-chip u-chip-kuning">Kenalan pemilik</span>
      <span v-if="m.dikabari != null" class="u-chip tabular-nums">Dikabari {{ jamLabel(m.dikabari) }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { jamLabel, sebutLevel } from '../../sim/bengkelSim'

const props = defineProps({ m: { type: Object, required: true }, menit: { type: Number, required: true }, telat: Boolean })

const ALUR = ['Sambut', 'Part', 'Kerja', 'Cek', 'Serah']
const tahap = computed(() => {
  const m = props.m
  if (m.status === 'datang' || m.status === 'terima') return 0
  if (m.status === 'serah' || m.status === 'diserahkan') return 4
  if (m.status === 'siap' || m.status === 'cek') return 3
  if (m.status === 'dikerjakan' || m.partSiap) return 2
  return 1
})
</script>
