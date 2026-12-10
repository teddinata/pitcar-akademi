// Efek suara pendek dari Web Audio, tanpa berkas. Konteks dibuat saat tombol pertama ditekan
// karena peramban menolak suara sebelum ada tindakan pemain.
const NADA = {
  datang: [[660, 0.09]],
  siap: [[784, 0.1], [988, 0.14]],
  kejadian: [[523, 0.12], [392, 0.2]],
  ulasan_baik: [[880, 0.09], [1175, 0.18]],
  ulasan_buruk: [[330, 0.14], [262, 0.22]],
  selesai: [[523, 0.12], [659, 0.12], [784, 0.26]],
  target: [[659, 0.09], [880, 0.09], [1319, 0.22]],
  alarm: [[988, 0.09], [740, 0.09], [988, 0.09], [740, 0.09], [988, 0.16]],
  tidur: [[523, 0.18], [392, 0.22], [330, 0.34]],
}

let konteks = null
let nyala = true

export function aturSuara(v) { nyala = v }

export function siapkanSuara() {
  if (konteks || !nyala) return
  const Kelas = window.AudioContext || window.webkitAudioContext
  if (Kelas) konteks = new Kelas()
}

export function bunyi(nama) {
  if (!nyala || !konteks || !NADA[nama]) return
  if (konteks.state === 'suspended') konteks.resume()
  let mulai = konteks.currentTime
  for (const [hz, lama] of NADA[nama]) {
    const osc = konteks.createOscillator()
    const gain = konteks.createGain()
    osc.type = 'triangle'
    osc.frequency.value = hz
    gain.gain.setValueAtTime(0.0001, mulai)
    gain.gain.exponentialRampToValueAtTime(0.12, mulai + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, mulai + lama)
    osc.connect(gain).connect(konteks.destination)
    osc.start(mulai)
    osc.stop(mulai + lama + 0.02)
    mulai += lama * 0.8
  }
}
