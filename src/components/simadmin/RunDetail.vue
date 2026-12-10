<!-- Rincian satu hari simulasi: kemampuan, target, rutinitas, formasi, kejadian, catatan keputusan. Tahan data kosong. -->
<template>
  <div class="space-y-6">
    <section v-if="kemampuan.length" aria-labelledby="rd-nilai">
      <h4 id="rd-nilai" class="u-display text-lg font-extrabold">Enam kemampuan</h4>
      <ul class="mt-2 grid gap-x-8 gap-y-2 md:grid-cols-2">
        <li v-for="k in kemampuan" :key="k.key">
          <div class="flex items-baseline justify-between gap-3 text-sm"><span class="font-bold">{{ k.label }}</span><span class="font-extrabold tabular-nums">{{ fmtNum(k.value, 0) }}<span class="font-semibold text-[color:var(--ink-soft)]"> dari 100</span></span></div>
          <div class="mt-1 h-3 overflow-hidden rounded-full border-2 border-[color:var(--ink)] bg-white" aria-hidden="true"><div class="h-full bg-[color:var(--ink)]" :style="{ width: `${clamp100(k.value)}%` }"></div></div>
        </li>
      </ul>
    </section>

    <section v-if="target.length" aria-labelledby="rd-target">
      <h4 id="rd-target" class="u-display text-lg font-extrabold">Target <span class="text-sm font-semibold text-[color:var(--ink-soft)]">({{ target.filter((t) => t.tercapai).length }} dari {{ target.length }} tercapai)</span></h4>
      <ul class="mt-2 space-y-1.5">
        <li v-for="(t, i) in target" :key="i" class="flex items-start justify-between gap-3 text-sm">
          <span class="min-w-0">{{ teks(t.label) || teks(t.teks) || '-' }}</span>
          <span class="u-chip shrink-0" :class="t.tercapai ? 'u-chip-hijau' : 'u-chip-merah'">{{ t.tercapai ? 'Tercapai' : 'Belum tercapai' }}</span>
        </li>
      </ul>
    </section>

    <section v-if="rutinitas.length" aria-labelledby="rd-rutin">
      <h4 id="rd-rutin" class="u-display text-lg font-extrabold">Rutinitas harian</h4>
      <ul class="mt-2 divide-y-2 divide-[color:var(--ink)]/15">
        <li v-for="(r, i) in rutinitas" :key="i" class="flex items-start justify-between gap-3 py-2 text-sm">
          <div class="min-w-0">
            <p class="font-bold">{{ teks(r.label) || teks(r.teks) || '-' }}<span v-if="teks(r.nilai)" class="font-semibold text-[color:var(--ink-soft)]"> · {{ teks(r.nilai) }}</span></p>
            <p v-if="teks(r.ket)" class="text-[color:var(--ink-soft)]">{{ teks(r.ket) }}</p>
          </div>
          <span v-if="r.baik === true" class="u-chip u-chip-hijau shrink-0">Baik</span>
          <span v-else-if="r.baik === false" class="u-chip u-chip-merah shrink-0">Kurang</span>
        </li>
      </ul>
    </section>

    <section v-if="formasi.length" aria-labelledby="rd-formasi">
      <h4 id="rd-formasi" class="u-display text-lg font-extrabold">Formasi tim</h4>
      <ul class="mt-2 space-y-2">
        <li v-for="(f, i) in formasi" :key="i" class="rounded-xl border-2 border-[color:var(--ink)] p-3 text-sm">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="font-extrabold tabular-nums">{{ jam(f.jam) }}<span v-if="num(f.mobil) !== null" class="font-semibold text-[color:var(--ink-soft)]"> · {{ fmtNum(f.mobil, 0) }} mobil<template v-if="num(f.butuh) !== null">, butuh {{ fmtNum(f.butuh, 0) }} orang</template></span></p>
            <span v-if="f.baik === true" class="u-chip u-chip-hijau">Pas</span>
            <span v-else-if="f.baik === false" class="u-chip u-chip-merah">Kurang pas</span>
          </div>
          <p v-if="teks(f.tim)" class="mt-1"><span class="font-bold">Tim:</span> {{ teks(f.tim) }}</p>
          <p v-if="teks(f.putusan)" class="mt-0.5 text-[color:var(--ink-soft)]">{{ teks(f.putusan) }}</p>
        </li>
      </ul>
    </section>

    <section v-if="kejadian.length" aria-labelledby="rd-kejadian">
      <h4 id="rd-kejadian" class="u-display text-lg font-extrabold">Kejadian dan jawaban</h4>
      <ul class="mt-2 space-y-2">
        <li v-for="(k, i) in kejadian" :key="i" class="rounded-xl border-2 border-[color:var(--ink)] p-3 text-sm">
          <div class="flex items-start justify-between gap-3">
            <p class="min-w-0 font-extrabold"><span v-if="teks(k.jam)" class="tabular-nums">{{ jam(k.jam) }} · </span>{{ teks(k.judul) || 'Kejadian' }}</p>
            <span v-if="num(k.nilai) !== null" class="u-chip shrink-0 tabular-nums">Nilai {{ fmtNum(k.nilai, 0) }}</span>
          </div>
          <p class="mt-1"><span class="font-bold">Jawaban:</span> {{ teks(k.pilihan) || 'Tidak dicatat' }}</p>
        </li>
      </ul>
    </section>

    <section aria-labelledby="rd-putusan">
      <h4 id="rd-putusan" class="u-display text-lg font-extrabold">Catatan keputusan <span v-if="keputusan.length" class="text-sm font-semibold text-[color:var(--ink-soft)]">({{ keputusan.length }} catatan, berurutan)</span></h4>
      <p v-if="!keputusan.length" class="mt-2 text-sm text-[color:var(--ink-soft)]">Tidak ada catatan keputusan pada hari ini. Hari yang dimainkan dengan versi lama belum mencatatnya.</p>
      <ol v-else class="mt-3 space-y-4 border-l-[3px] border-[color:var(--ink)] pl-4">
        <li v-for="(g, gi) in kelompok" :key="gi" class="relative">
          <span class="absolute -left-[1.4rem] top-1 h-3 w-3 rounded-full border-2 border-[color:var(--ink)] bg-[color:var(--stabilo)]" aria-hidden="true"></span>
          <p v-if="g.jam" class="text-sm font-extrabold tabular-nums">{{ jam(g.jam) }}</p>
          <ul class="mt-1 space-y-1.5">
            <li v-for="(it, ii) in g.items" :key="ii" class="max-w-prose text-[15px] leading-relaxed">{{ teks(it.teks) || teks(it.judul) || '-' }}</li>
          </ul>
        </li>
      </ol>
    </section>

    <section v-if="ulasan.length" aria-labelledby="rd-ulasan">
      <h4 id="rd-ulasan" class="u-display text-lg font-extrabold">Ulasan pelanggan</h4>
      <ul class="mt-2 divide-y-2 divide-[color:var(--ink)]/15 text-sm">
        <li v-for="(u, i) in ulasan" :key="i" class="flex items-start justify-between gap-3 py-2">
          <span class="min-w-0"><span v-if="teks(u.jam)" class="font-extrabold tabular-nums">{{ jam(u.jam) }} · </span>{{ teks(u.pemilik) || 'Pemilik' }}<span v-if="teks(u.mobil)" class="text-[color:var(--ink-soft)]"> ({{ teks(u.mobil) }})</span></span>
          <span class="shrink-0 font-extrabold tabular-nums">{{ num(u.bintang) !== null ? `${fmtNum(u.bintang, 0)} dari 5 bintang` : '-' }}</span>
        </li>
      </ul>
    </section>

    <section v-if="tim.length || menginap.length" class="grid gap-6 md:grid-cols-2">
      <div v-if="tim.length" aria-labelledby="rd-tim">
        <h4 id="rd-tim" class="u-display text-lg font-extrabold">Tim di akhir hari</h4>
        <ul class="mt-2 space-y-1 text-sm">
          <li v-for="(t, i) in tim" :key="i" class="flex items-center justify-between gap-3"><span class="min-w-0">{{ teks(t.nama) || teks(t.teks) || '-' }}<span v-if="teks(t.level)" class="text-[color:var(--ink-soft)]"> · {{ teks(t.level) }}</span></span><span v-if="t.naik" class="u-chip u-chip-hijau shrink-0">Naik level</span></li>
        </ul>
      </div>
      <div v-if="menginap.length" aria-labelledby="rd-inap">
        <h4 id="rd-inap" class="u-display text-lg font-extrabold">Mobil menginap</h4>
        <p class="mt-2 text-sm">{{ menginap.map((m) => teks(m.teks) || teks(m.nama) || teks(m.mobil)).filter(Boolean).join(', ') || '-' }}</p>
      </div>
    </section>

    <section v-if="saran" aria-labelledby="rd-saran">
      <h4 id="rd-saran" class="u-display text-lg font-extrabold">Saran untuk pemain</h4>
      <p class="mt-2 max-w-prose whitespace-pre-line text-[15px] leading-relaxed">{{ saran }}</p>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { KEMAMPUAN, clamp100, daftar, fmtNum, isObj, kelompokJam, num, teks } from '../../utils/simAdmin'

const props = defineProps({ run: { type: Object, required: true } })

const data = computed(() => (isObj(props.run?.data) ? props.run.data : {}))
const kemampuan = computed(() => {
  const n = isObj(data.value.nilai) ? data.value.nilai : {}
  return KEMAMPUAN.filter(([k]) => num(n[k]) !== null).map(([key, label]) => ({ key, label, value: n[key] }))
})
const target = computed(() => daftar(data.value.target))
const rutinitas = computed(() => daftar(data.value.rutinitas))
const formasi = computed(() => daftar(data.value.formasi))
const kejadian = computed(() => daftar(data.value.kejadian))
const keputusan = computed(() => daftar(data.value.keputusan))
const kelompok = computed(() => kelompokJam(keputusan.value))
const ulasan = computed(() => daftar(data.value.ulasan))
const tim = computed(() => daftar(data.value.tim))
const menginap = computed(() => daftar(data.value.menginap))
const saran = computed(() => teks(data.value.saran))

// Jam tampil apa adanya; angka polos diberi format jam.
const jam = (v) => {
  const t = teks(v)
  return /^\d{1,2}$/.test(t) ? `${t.padStart(2, '0')}.00` : t
}
</script>
