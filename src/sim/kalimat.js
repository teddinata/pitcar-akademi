// Memecah paragraf jadi kalimat untuk ditampilkan satu per satu. Ucapan di dalam tanda kutip tidak dipotong,
// dan kalimat yang lebih pendek dari `minimal` digabung dengan kalimat sesudahnya.
export function kalimat(teks, minimal = 40) {
  const hasil = []
  let kini = ''
  let kutip = false
  const t = String(teks || '').trim()
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    kini += c
    if (c === '"') kutip = !kutip
    const ujung = '.!?'.includes(c) || (c === '"' && '.!?'.includes(t[i - 1]))
    if (ujung && !kutip && (i === t.length - 1 || t[i + 1] === ' ')) {
      if (kini.trim().length >= minimal || i === t.length - 1) { hasil.push(kini.trim()); kini = '' }
    }
  }
  if (kini.trim()) hasil.push(kini.trim())
  return hasil
}
