<!-- Formulir soal inline (tambah / ubah). Esai (allowText, Kelas Offline): jawaban teks bebas, tanpa opsi & kunci. -->
<template>
  <form class="u-card space-y-4 p-4 !bg-[#fffdf0]" @submit.prevent="$emit('save', form)">
    <fieldset v-if="allowText">
      <legend class="u-label">Jenis jawaban</legend>
      <div class="inline-flex rounded-xl border-2 border-[color:var(--ink)] bg-white p-0.5">
        <label v-for="j in JENIS" :key="j.v" class="relative flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-bold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[color:var(--ink)]"
          :class="form.answer_type === j.v ? 'bg-[color:var(--ink)] text-white' : 'hover:bg-[#fffbe0]'">
          <input v-model="form.answer_type" type="radio" :name="`${uid}-jenis`" :value="j.v" class="sr-only" />{{ j.label }}
        </label>
      </div>
      <p v-if="esai" class="u-help">Siswa menjawab dengan mengetik. Tidak dinilai otomatis; jawabannya dibaca di Lihat jawaban.</p>
    </fieldset>
    <div class="grid gap-3" :class="esai ? '' : 'sm:grid-cols-[1fr_120px]'">
      <div>
        <label :for="`${uid}-cat`" class="u-label">Kategori</label>
        <input :id="`${uid}-cat`" v-model="form.category" :list="`${uid}-cats`" class="u-input" />
        <datalist :id="`${uid}-cats`"><option v-for="c in categories" :key="c" :value="c" /></datalist>
      </div>
      <div v-if="!esai"><label :for="`${uid}-pts`" class="u-label">Poin</label><input :id="`${uid}-pts`" v-model.number="form.points" type="number" min="0" step="any" class="u-input" /></div>
    </div>
    <div><label :for="`${uid}-text`" class="u-label">Teks soal</label><textarea :id="`${uid}-text`" v-model="form.text" rows="3" class="u-input" required></textarea></div>
    <fieldset v-if="!esai">
      <legend class="u-label">Pilihan jawaban</legend>
      <div v-for="(o, i) in form.options" :key="i" class="mb-2 flex items-center gap-2">
        <span class="u-nomor !h-9 !w-9 !text-base">{{ LETTERS[i] }}</span>
        <input v-model="o.text" class="u-input" :aria-label="`Pilihan ${LETTERS[i]}`" />
        <button type="button" class="u-btn u-btn-ghost !min-h-11 !w-11 shrink-0 !p-0" :aria-label="`Hapus pilihan ${LETTERS[i]}`" :disabled="form.options.length <= 2" @click="removeOption(i)"><XMarkIcon class="h-5 w-5" /></button>
      </div>
      <div class="flex flex-wrap gap-x-4">
        <button v-if="form.options.length < 6" type="button" class="u-btn u-btn-ghost u-btn-kecil underline underline-offset-4" @click="form.options.push({ text: '' })">+ Tambah pilihan</button>
        <button v-if="skala" type="button" class="u-btn u-btn-ghost u-btn-kecil underline underline-offset-4" @click="isiSkala">Isi skala 1–5</button>
      </div>
    </fieldset>
    <div v-if="!esai">
      <label :for="`${uid}-key`" class="u-label">Kunci jawaban</label>
      <select :id="`${uid}-key`" v-model="form.answer_key" class="u-input"><option value="">Belum ditentukan</option><option v-for="(o, i) in filled" :key="i" :value="LETTERS[form.options.indexOf(o)]">{{ LETTERS[form.options.indexOf(o)] }}. {{ o.text }}</option></select>
    </div>
    <div v-if="!esai"><label :for="`${uid}-exp`" class="u-label">Pembahasan</label><textarea :id="`${uid}-exp`" v-model="form.explanation" rows="2" class="u-input"></textarea></div>
    <div><label :for="`${uid}-ref`" class="u-label">Rujukan</label><input :id="`${uid}-ref`" v-model="form.reference" class="u-input" /></div>
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <button type="button" class="u-btn" @click="$emit('cancel')">Batal</button>
      <button type="submit" class="u-btn u-btn-merah" :disabled="saving">{{ saving ? 'Menyimpan...' : 'Simpan soal' }}</button>
    </div>
  </form>
</template>

<script setup>
import { computed, reactive } from 'vue'
import { XMarkIcon } from '@heroicons/vue/24/outline'

// skala: tampilkan "Isi skala 1–5" (set Feedback)
const props = defineProps({ model: Object, categories: Array, saving: Boolean, allowText: Boolean, skala: Boolean })
defineEmits(['save', 'cancel'])
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']
const JENIS = [{ v: 'choice', label: 'Pilihan' }, { v: 'text', label: 'Esai (jawaban teks)' }]
const SKALA = ['1 · Sangat kurang', '2 · Kurang', '3 · Cukup', '4 · Baik', '5 · Sangat baik']
const uid = `q${props.model.id || 'new'}`
const form = reactive({ answer_type: 'choice', ...props.model, options: props.model.options.map((o) => ({ text: o.text })) })
if (!form.options.length) form.options.push({ text: '' }, { text: '' }) // esai yang diubah jadi pilihan
const esai = computed(() => form.answer_type === 'text')
const isiSkala = () => { form.options = SKALA.map((text) => ({ text })); form.answer_key = '' }
const filled = computed(() => form.options.filter((o) => o.text.trim()))
const removeOption = (i) => {
  const removed = LETTERS[i]
  form.options.splice(i, 1)
  if (form.answer_key === removed) form.answer_key = ''
  else if (form.answer_key && LETTERS.indexOf(form.answer_key) > i) form.answer_key = LETTERS[LETTERS.indexOf(form.answer_key) - 1]
}
</script>
