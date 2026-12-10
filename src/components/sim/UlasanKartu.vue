<!-- Satu ulasan pelanggan di dalam permainan: bintang, nama, mobil, dan kalimatnya. -->
<template>
  <p class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
    <span class="sim-bintang" role="img" :aria-label="`${u.bintang} dari 5 bintang`">
      <StarIcon v-for="n in 5" :key="n" :class="{ 'is-isi': n <= u.bintang }" aria-hidden="true" />
    </span>
    <b class="text-sm">{{ u.nama }}</b>
    <span class="text-xs text-[color:var(--ink-soft)]">{{ u.mobil }}<template v-if="u.menit"> · {{ jamLabel(u.menit) }}</template></span>
  </p>
  <p class="mt-1 text-sm leading-snug">{{ u.teks }}</p>
</template>

<script setup>
import { StarIcon } from '@heroicons/vue/24/solid'
import { jamLabel } from '../../sim/bengkelSim'

defineProps({ u: { type: Object, required: true } })
</script>
