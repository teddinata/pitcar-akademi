// Lingkungan di sekeliling bengkel: halaman rumput, pagar, jalan masuk, pohon, papan nama tiang, ruko di seberang jalan,
// dan beberapa mobil yang sesekali lewat. Semua benda diam digabung jadi satu bentuk per jenis bahan.
import { Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace } from 'three'
import { gabung, kotak, taruh, warnai } from './alat3d'
import { teksturLogo } from './bengkel3d'
import { buatMobil } from './mobil3d'

const MERAH = '#b70000'
const TINTA = '#141414'
const RUMPUT = '#a9b58f'
// Lajur jalan: kiri-ke-kanan di lajur utara, kanan-ke-kiri di lajur selatan (lalu lintas lajur kiri).
export const LAJUR_UTARA = 10.9
export const LAJUR_SELATAN = 13.5
export const MASUK_X = 15.7

const MOBIL_LEWAT = [{ bodi: 'mpv', warna: '#c9ccd1' }, { bodi: 'hatch', warna: '#8f1d1d' }, { bodi: 'suv', warna: '#27508a' }]

// Pagar kayu rendah: tiang tiap 1,2 satuan dan dua palang.
function pagar(p, x0, z0, x1, z1) {
  const panjang = Math.hypot(x1 - x0, z1 - z0)
  const n = Math.max(1, Math.round(panjang / 1.2))
  const sumbuX = Math.abs(x1 - x0) > Math.abs(z1 - z0)
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n
    const z = z0 + ((z1 - z0) * i) / n
    p.push(kotak(0.12, 0.62, 0.12, '#f4f1ea', [x, 0.13, z], { r: 0 }))
  }
  for (const y of [0.28, 0.5]) p.push(kotak(sumbuX ? panjang : 0.06, 0.07, sumbuX ? 0.06 : panjang, '#e4dccb', [(x0 + x1) / 2, y, (z0 + z1) / 2], { r: 0 }))
}

// Pohon mainan: batang dan tajuk bulat. detail menambah gumpalan daun.
function pohon(p, x, z, s, warna, detail) {
  p.push(taruh(warnai(new CylinderGeometry(0.1 * s, 0.16 * s, 1.5 * s, 8), '#8a6a4a'), [x, 0.6 * s, z]))
  p.push(taruh(warnai(new SphereGeometry(0.95 * s, 9, 7), warna), [x, 1.9 * s, z]))
  if (detail) {
    p.push(taruh(warnai(new SphereGeometry(0.62 * s, 8, 6), warna), [x + 0.55 * s, 1.55 * s, z + 0.2 * s]))
    p.push(taruh(warnai(new SphereGeometry(0.55 * s, 8, 6), warna), [x - 0.5 * s, 1.65 * s, z - 0.25 * s]))
  }
}

const bayang = (p, x, z, r) => p.push(taruh(warnai(new CylinderGeometry(r, r, 0.01, 14), '#93a079'), [x, -0.17, z]))

export function buatLingkungan(logoUrl, saatMuat) {
  const grup = new Group()
  const buang = []
  const p = []
  const hias = []
  const kaca = []

  // Halaman rumput di kiri, kanan, belakang, dan depan bengkel.
  // Rumput luas ke belakang dan ke seberang jalan, supaya tepi tanah selalu memudar ke kabut.
  for (const [w, d, x, z] of [[300, 90, 1, -37], [300, 1.3, 1, 7.8], [300, 90, 1, 61.5]]) p.push(kotak(w, 0.1, d, RUMPUT, [x, -0.23, z], { r: 0 }))
  // Trotoar di tepi jalan dan jalan masuk ke bengkel.
  p.push(kotak(300, 0.1, 1.4, '#d6d2c8', [0, -0.2, 8.9], { r: 0 }))
  p.push(kotak(300, 0.1, 0.8, '#d6d2c8', [0, -0.2, 16.1], { r: 0 }))
  p.push(kotak(3.8, 0.04, 2.1, '#565a61', [15.2, -0.13, 5.85], { r: 0 }))
  p.push(kotak(2.4, 0.04, 4.2, '#565a61', [MASUK_X, -0.13, 7.4], { r: 0 }))

  // Pagar: belakang, kiri, kanan, dan depan (jalan masuk dibiarkan terbuka).
  pagar(p, -21, -8.4, 14.2, -8.4)
  pagar(p, -21, -8.4, -21, 7.9)
  pagar(p, 14.2, -8.4, 14.2, 4.3)
  pagar(p, -21, 7.9, 14.0, 7.9)

  // Pohon di halaman.
  const POHON = [[-24.5, -4, 1.1, '#3f8a5a'], [-28, 3, 1.25, '#4c9a63'], [-16, -9.8, 1, '#3f8a5a'], [-6, -10.6, 1.15, '#4c9a63'], [3, -10.2, 1, '#3f8a5a'], [10.5, -10.8, 1.2, '#4c9a63'], [19, -6, 1.2, '#3f8a5a'], [22.5, 2, 1.1, '#4c9a63'], [-25, -10, 1.3, '#3f8a5a'], [27, -9, 1.2, '#4c9a63'], [-16.5, 8.4, 0.95, '#4c9a63']]
  for (const [x, z, s, w] of POHON) { pohon(p, x, z, s, w, false); bayang(p, x, z, 1.1 * s) }
  // Hiasan tambahan yang dimatikan di perangkat lambat: gumpalan daun, semak, dan pohon kecil.
  for (const [x, z, s, w] of POHON) pohon(hias, x, z, s, w, true)
  for (const [x, z, s, w] of [[-25.5, -7, 0.7, '#4c9a63'], [17, -9, 0.7, '#3f8a5a'], [24.5, -3.5, 0.75, '#4c9a63'], [-23, 1, 0.7, '#3f8a5a'], [7, -9.8, 0.6, '#4c9a63']]) { pohon(hias, x, z, s, w, true); bayang(hias, x, z, 0.8 * s) }
  for (let x = -20.2; x <= 12.8; x += 2.6) hias.push(taruh(warnai(new SphereGeometry(0.34, 8, 6), '#4c9a63'), [x, 0.14, 7.45], [0, 0, 0], [1.3, 1, 0.9]))

  // Papan nama tiang di tepi jalan.
  p.push(taruh(warnai(new CylinderGeometry(0.08, 0.1, 1.9, 10), '#3b4350'), [-6, 0.8, 9.1]))
  p.push(kotak(3.0, 0.98, 0.14, TINTA, [-6, 1.9, 9.1], { r: 0.03 }))
  p.push(kotak(3.0, 0.12, 0.16, MERAH, [-6, 2.42, 9.1], { r: 0.03 }))

  // Lampu jalan: tiang dengan kepala yang menyala di malam hari.
  for (const x of [-11, 16.8]) {
    p.push(taruh(warnai(new CylinderGeometry(0.07, 0.1, 2.6, 8), '#3b4350'), [x, 1.1, 9.4]))
    p.push(kotak(0.9, 0.08, 0.08, '#3b4350', [x, 2.45, 9.0], { r: 0 }))
    kaca.push(kotak(0.5, 0.12, 0.3, '#ffffff', [x, 2.37, 8.8], { r: 0.03 }))
  }

  // Ruko di seberang jalan: terlihat dari belakang (sisi selatan) karena kamera melihat dari arah jalan.
  p.push(kotak(12, 3.4, 5, '#e7dfd0', [-8, 1.5, 20.1], { r: 0.04 }))
  p.push(kotak(12.4, 0.25, 5.4, '#8d877b', [-8, 3.3, 20.1], { r: 0.04 }))
  p.push(kotak(12.2, 0.3, 0.1, MERAH, [-8, 2.75, 22.65], { r: 0 }))
  p.push(kotak(1.7, 2.1, 0.08, '#3b4350', [-3.6, 0.9, 22.62], { r: 0.02 }))
  p.push(kotak(0.9, 0.5, 0.7, '#cfd3da', [-10.5, 3.65, 19.5], { r: 0.04 }), kotak(0.9, 0.5, 0.7, '#cfd3da', [-6.5, 3.65, 20.6], { r: 0.04 }))
  for (const x of [-12.2, -10, -7.8, -5.6]) kaca.push(kotak(1.25, 1.0, 0.04, '#ffffff', [x, 1.8, 22.64], { r: 0 }))
  p.push(kotak(9.8, 2.6, 4.2, '#d8cdb8', [9.5, 1.1, 19.6], { r: 0.04 }))
  for (const [sz, rx] of [[1, 0.42], [-1, -0.42]]) p.push(kotak(10.6, 0.16, 2.9, '#b9612f', [9.5, 2.95, 19.6 + sz * 1.25], { r: 0.02, rot: [rx, 0, 0] }))
  p.push(kotak(1.5, 1.9, 0.08, '#27508a', [13.2, 0.75, 21.72], { r: 0.02 }))
  for (const x of [5.6, 8.0, 10.4]) kaca.push(kotak(1.4, 1.0, 0.04, '#ffffff', [x, 1.5, 21.72], { r: 0 }))

  const matDiam = new MeshLambertMaterial({ vertexColors: true })
  const diam = new Mesh(gabung(p), matDiam)
  diam.receiveShadow = true
  grup.add(diam)
  buang.push(diam.geometry, matDiam)

  const matHias = new MeshLambertMaterial({ vertexColors: true })
  const hiasan = new Mesh(gabung(hias), matHias)
  grup.add(hiasan)
  buang.push(hiasan.geometry, matHias)

  // Jendela dan kepala lampu jalan: emisif, kebiruan di siang hari dan hangat di malam hari.
  const matKaca = new MeshBasicMaterial({ color: '#aebfd6', vertexColors: true })
  const jendela = new Mesh(gabung(kaca), matKaca)
  grup.add(jendela)
  buang.push(jendela.geometry, matKaca)
  const kacaMati = new Color('#aebfd6')
  const kacaNyala = new Color('#ffd488')

  // Papan nama tiang memakai logo Pitcar yang sama dengan papan di dinding bengkel.
  const matPapan = new MeshBasicMaterial({ color: '#ffffff' })
  const papan = new Mesh(new PlaneGeometry(2.8, 0.78), matPapan)
  papan.position.set(-6, 1.88, 9.18)
  grup.add(papan)
  buang.push(papan.geometry, matPapan)
  const gambar = new Image()
  gambar.onload = () => {
    const t = teksturLogo(gambar)
    t.colorSpace = SRGBColorSpace
    matPapan.map = t
    matPapan.needsUpdate = true
    buang.push(t)
    saatMuat?.()
  }
  gambar.src = logoUrl

  // Mobil yang lewat: dipakai ulang bergantian, tanpa bayangan.
  const mobil = MOBIL_LEWAT.map((m) => {
    const g = buatMobil(m)
    g.traverse((o) => { o.castShadow = false })
    g.visible = false
    grup.add(g)
    return { g, aktif: false, v: 0 }
  })
  // Motor Kepala Bengkel: datang dari jalan raya tiap pagi lalu parkir di tepi jalan masuk. Depannya menghadap +x.
  const mt = []
  for (const x of [0.62, -0.62]) mt.push(taruh(warnai(new CylinderGeometry(0.3, 0.3, 0.14, 14), TINTA), [x, 0.3, 0], [Math.PI / 2, 0, 0]))
  mt.push(kotak(0.95, 0.3, 0.34, MERAH, [-0.02, 0.5, 0], { r: 0.08 }))
  mt.push(kotak(0.62, 0.1, 0.32, TINTA, [-0.2, 0.71, 0], { r: 0.04 }))
  mt.push(kotak(0.12, 0.66, 0.32, MERAH, [0.5, 0.66, 0], { r: 0.04, rot: [0, 0, 0.26] }))
  mt.push(kotak(0.06, 0.06, 0.62, TINTA, [0.44, 1.0, 0], { r: 0.02 }))
  mt.push(kotak(0.1, 0.14, 0.18, '#ffffff', [0.6, 0.86, 0], { r: 0.03 }))
  mt.push(kotak(0.34, 0.26, 0.36, '#3b4350', [-0.62, 0.8, 0], { r: 0.04 }))
  const matMotor = new MeshLambertMaterial({ vertexColors: true })
  const motor = new Mesh(gabung(mt), matMotor)
  motor.castShadow = true
  motor.visible = false
  grup.add(motor)
  buang.push(motor.geometry, matMotor)

  let tunggu = 2.5
  let lewatBoleh = true
  let lajurBerikut = 0

  return {
    grup, motor,
    // Mengembalikan true selama ada mobil yang bergerak (supaya adegan digambar ulang).
    maju(dt, jalan) {
      if (!lewatBoleh || !jalan) return false
      tunggu -= dt
      if (tunggu <= 0) {
        const c = mobil.find((m) => !m.aktif)
        if (c) {
          const kanan = lajurBerikut++ % 2 === 0
          c.aktif = true
          c.v = (kanan ? 1 : -1) * (3.8 + Math.random() * 2)
          c.g.position.set(kanan ? -48 : 48, 0, kanan ? LAJUR_UTARA : LAJUR_SELATAN)
          c.g.rotation.y = kanan ? 0 : Math.PI
          c.g.visible = true
        }
        tunggu = 6 + Math.random() * 9
      }
      let gerak = false
      for (const c of mobil) {
        if (!c.aktif) continue
        c.g.position.x += c.v * dt
        gerak = true
        if (Math.abs(c.g.position.x) > 49) { c.aktif = false; c.g.visible = false }
      }
      return gerak
    },
    aturLampu(l) { matKaca.color.copy(kacaMati).lerp(kacaNyala, l) },
    // Tingkat mutu terendah: tanpa hiasan mahal dan tanpa mobil lewat.
    aturMutu(tingkat) {
      hiasan.visible = tingkat < 3
      lewatBoleh = tingkat < 3
      if (!lewatBoleh) for (const c of mobil) { c.aktif = false; c.g.visible = false }
    },
    buang() { for (const b of buang) b.dispose() },
  }
}
