// Diorama kamar tidur Kepala Bengkel, diletakkan jauh dari bengkel. Dinding belakang dan kiri saja, seperti rumah boneka.
// Koordinat di sini relatif terhadap pusat rumah; panggung menambahkan RUMAH_X.
import { AdditiveBlending, Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, SphereGeometry } from 'three'
import { gabung, kotak, taruh, warnai } from './alat3d'
import { teksturCahaya } from './bengkel3d'

export const RUMAH_X = 70
export const BATAS_RUMAH = { min: [-5.2, -0.4, -4.3], max: [5.2, 3.7, 4.3] }
// Tempat Kepala Bengkel: berbaring telentang dengan kepala di bantal (kaki di titik ini), atau duduk di tepi kasur.
export const KASUR = { baring: { x: -2.2, y: 0.85, z: -2.2, arah: Math.PI / 2 }, duduk: { x: -1.7, y: 0.36, z: -1.75, arah: 0 } }

const MERAH = '#b70000'
const TINTA = '#141414'
const KAYU = '#a77b50'
const PUTIH = new Color('#ffffff')

export function buatRumah() {
  const grup = new Group()
  const buang = []
  const p = []

  // Halaman dan lantai papan.
  p.push(kotak(30, 0.1, 26, '#a9b58f', [0, -0.23, 0], { r: 0 }))
  p.push(kotak(10.2, 0.24, 8.6, '#8d877b', [0, -0.2, 0], { r: 0.05 }))
  p.push(kotak(9.8, 0.2, 8.2, '#e0c9a6', [0, -0.1, 0], { r: 0.04 }))
  for (let x = -4.2; x <= 4.3; x += 0.7) p.push(kotak(0.02, 0.006, 8.2, '#cdb38a', [x, 0.003, 0], { r: 0 }))

  // Dinding belakang dan kiri dengan lis bawah dan pita merah di atas, seperti bengkel.
  p.push(kotak(9.4, 3.2, 0.3, '#f3e9dc', [0, 1.6, -3.8], { r: 0.03 }))
  p.push(kotak(9.46, 0.5, 0.34, '#3b4350', [0, 0.25, -3.8], { r: 0.03 }))
  p.push(kotak(9.5, 0.3, 0.38, MERAH, [0, 3.2, -3.8], { r: 0.05 }))
  p.push(kotak(0.3, 3.2, 7.9, '#f3e9dc', [-4.45, 1.6, 0.05], { r: 0.03 }))
  p.push(kotak(0.34, 0.5, 7.94, '#3b4350', [-4.45, 0.25, 0.05], { r: 0.03 }))
  p.push(kotak(0.38, 0.3, 8.0, MERAH, [-4.45, 3.2, 0.05], { r: 0.05 }))

  // Jendela: bingkai, palang, dan tirai merah. Kacanya dibuat terpisah supaya warnanya mengikuti langit.
  p.push(kotak(2.2, 1.7, 0.1, '#f4f1ea', [1.2, 1.9, -3.62], { r: 0.02 }))
  p.push(kotak(0.07, 1.4, 0.04, '#f4f1ea', [1.2, 1.9, -3.53], { r: 0 }), kotak(1.9, 0.07, 0.04, '#f4f1ea', [1.2, 1.9, -3.53], { r: 0 }))
  p.push(kotak(2.4, 0.1, 0.14, '#f4f1ea', [1.2, 0.98, -3.52], { r: 0.02 }))
  p.push(kotak(0.5, 1.9, 0.12, MERAH, [-0.05, 1.9, -3.5], { r: 0.04 }), kotak(0.5, 1.9, 0.12, MERAH, [2.45, 1.9, -3.5], { r: 0.04 }))

  // Kasur: kepala di dinding kiri. Selimut menutupi kaki dan perut tokoh yang berbaring.
  p.push(kotak(3.1, 0.3, 1.8, KAYU, [-2.5, 0.3, -2.2], { r: 0.05 }))
  p.push(kotak(2.95, 0.22, 1.7, '#f6f6f2', [-2.5, 0.56, -2.2], { r: 0.08 }))
  p.push(kotak(0.14, 1.1, 1.9, '#8d6a48', [-4.02, 0.85, -2.2], { r: 0.04 }))
  p.push(kotak(0.14, 0.5, 1.9, '#8d6a48', [-1.0, 0.45, -2.2], { r: 0.04 }))
  p.push(kotak(0.7, 0.14, 0.9, '#ffffff', [-3.6, 0.74, -2.2], { r: 0.06 }))
  p.push(kotak(1.8, 0.13, 1.74, MERAH, [-1.9, 0.745, -2.2], { r: 0.06 }))
  p.push(kotak(1.8, 0.05, 0.1, '#f4f1ea', [-1.9, 0.82, -1.35], { r: 0.01 }))

  // Meja samping dan lampu tidur.
  p.push(kotak(0.9, 0.7, 0.7, KAYU, [-0.45, 0.35, -3.15], { r: 0.04 }))
  p.push(kotak(0.7, 0.03, 0.04, '#6f5336', [-0.45, 0.45, -2.79], { r: 0 }))
  p.push(taruh(warnai(new CylinderGeometry(0.1, 0.12, 0.06, 12), '#3b4350'), [-0.78, 0.73, -3.15]))
  p.push(taruh(warnai(new CylinderGeometry(0.03, 0.03, 0.34, 8), '#3b4350'), [-0.78, 0.9, -3.15]))

  // Lemari, seragam di gantungan, tas kerja, sepatu, karpet, bingkai, dan tanaman.
  p.push(kotak(1.7, 2.7, 0.8, '#8d6a48', [3.3, 1.35, -3.3], { r: 0.04 }))
  p.push(kotak(0.04, 2.4, 0.04, '#6f5336', [3.3, 1.35, -2.88], { r: 0 }))
  p.push(kotak(0.06, 0.3, 0.06, '#c9ced6', [3.15, 1.3, -2.86], { r: 0.01 }), kotak(0.06, 0.3, 0.06, '#c9ced6', [3.45, 1.3, -2.86], { r: 0.01 }))
  p.push(kotak(0.1, 0.9, 0.58, MERAH, [-4.22, 1.9, 0.9], { r: 0.03 }), kotak(0.06, 0.08, 0.16, '#3b4350', [-4.24, 2.45, 0.9], { r: 0.01 }))
  p.push(kotak(0.56, 0.4, 0.3, '#3b4350', [2.0, 0.2, -3.0], { r: 0.05 }))
  p.push(kotak(0.24, 0.2, 0.46, '#17181c', [3.2, 0.1, -2.2], { r: 0.04 }), kotak(0.24, 0.2, 0.46, '#17181c', [3.55, 0.1, -2.15], { r: 0.04 }))
  p.push(kotak(3.2, 0.03, 2.2, '#d9c9a8', [0.3, 0.02, 0.5], { r: 0.01 }), kotak(2.8, 0.036, 1.8, '#efe6d2', [0.3, 0.022, 0.5], { r: 0.01 }))
  p.push(kotak(3.2, 0.038, 0.1, MERAH, [0.3, 0.025, -0.55], { r: 0 }), kotak(3.2, 0.038, 0.1, MERAH, [0.3, 0.025, 1.55], { r: 0 }))
  p.push(kotak(1.1, 0.75, 0.06, TINTA, [-1.4, 2.3, -3.62], { r: 0.02 }), kotak(0.95, 0.6, 0.02, '#e4dccb', [-1.4, 2.3, -3.58], { r: 0 }), kotak(0.95, 0.12, 0.025, MERAH, [-1.4, 2.12, -3.57], { r: 0 }))
  p.push(taruh(warnai(new CylinderGeometry(0.24, 0.18, 0.4, 14), '#b9612f'), [4.0, 0.2, 2.6]))
  for (const [dx, dz, h] of [[0, 0, 0.95], [0.14, 0.08, 0.7], [-0.13, 0.1, 0.75], [0.03, -0.14, 0.62]]) p.push(taruh(warnai(new CylinderGeometry(0, 0.16, h, 8), '#2f7d4f'), [4.0 + dx, 0.4 + h / 2, 2.6 + dz]))
  // Pohon dan semak di halaman.
  for (const [x, z, s, w] of [[-7.6, -4.6, 1.2, '#3f8a5a'], [8.2, -4.4, 1.3, '#4c9a63'], [-7.8, 3.8, 0.9, '#4c9a63'], [7.8, 4.2, 0.8, '#3f8a5a']]) {
    p.push(taruh(warnai(new CylinderGeometry(0.1 * s, 0.16 * s, 1.5 * s, 8), '#8a6a4a'), [x, 0.6 * s, z]))
    p.push(taruh(warnai(new SphereGeometry(0.95 * s, 9, 7), w), [x, 1.9 * s, z]))
    p.push(taruh(warnai(new CylinderGeometry(1.1 * s, 1.1 * s, 0.01, 14), '#93a079'), [x, -0.17, z]))
  }
  for (const [x, z] of [[-5.5, 4.3], [5.7, 4.5], [5.4, -4.6]]) p.push(taruh(warnai(new SphereGeometry(0.42, 8, 6), '#4c9a63'), [x, 0.15, z], [0, 0, 0], [1.3, 1, 1]))

  const matDiam = new MeshLambertMaterial({ vertexColors: true })
  const diam = new Mesh(gabung(p), matDiam)
  diam.castShadow = true
  diam.receiveShadow = true
  grup.add(diam)
  buang.push(diam.geometry, matDiam)

  // Kaca jendela: warna mengikuti langit di luar.
  const matKaca = new MeshBasicMaterial({ color: '#cfe8ff' })
  const kaca = new Mesh(new PlaneGeometry(1.9, 1.4), matKaca)
  kaca.position.set(1.2, 1.9, -3.56)
  grup.add(kaca)
  buang.push(kaca.geometry, matKaca)

  // Kepala lampu tidur yang menyala di malam hari.
  const matKap = new MeshBasicMaterial({ color: '#e9dfc9' })
  const kap = new Mesh(new CylinderGeometry(0.17, 0.26, 0.3, 14), matKap)
  kap.position.set(-0.78, 1.22, -3.15)
  grup.add(kap)
  buang.push(kap.geometry, matKap)
  const warnaMati = new Color('#e9dfc9')
  const warnaNyala = new Color('#ffe2a0')

  // Noda cahaya: dari jendela di pagi hari, dan dari lampu tidur di malam hari.
  const tCahaya = teksturCahaya()
  const matLampuLantai = new MeshBasicMaterial({ map: tCahaya, color: '#ffc874', transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })
  const lampuLantai = new Mesh(new PlaneGeometry(5.4, 5.4).rotateX(-Math.PI / 2), matLampuLantai)
  lampuLantai.position.set(-1.0, 0.07, -1.4)
  lampuLantai.visible = false
  grup.add(lampuLantai)
  const matSinar = new MeshBasicMaterial({ color: '#fff4cc', transparent: true, opacity: 0, depthWrite: false })
  const sinar = new Mesh(new PlaneGeometry(1.9, 3.2).rotateX(-Math.PI / 2).rotateY(0.3), matSinar)
  sinar.position.set(1.7, 0.06, -1.8)
  sinar.visible = false
  grup.add(sinar)
  buang.push(lampuLantai.geometry, matLampuLantai, tCahaya, sinar.geometry, matSinar)

  // Jam weker: badan merah, dua lonceng, dan jarum. Bergetar saat alarm berbunyi.
  const weker = new Group()
  weker.position.set(-0.3, 0.7, -3.15)
  const badanWeker = gabung([
    taruh(warnai(new CylinderGeometry(0.23, 0.23, 0.2, 18), MERAH), [0, 0.26, 0], [Math.PI / 2, 0, 0]),
    taruh(warnai(new CylinderGeometry(0.17, 0.17, 0.02, 18), '#ffffff'), [0, 0.26, 0.105], [Math.PI / 2, 0, 0]),
    taruh(warnai(new SphereGeometry(0.085, 10, 8), '#7a0000'), [-0.15, 0.5, 0], [0, 0, 0], [1, 0.8, 1]),
    taruh(warnai(new SphereGeometry(0.085, 10, 8), '#7a0000'), [0.15, 0.5, 0], [0, 0, 0], [1, 0.8, 1]),
    kotak(0.05, 0.1, 0.05, '#17181c', [-0.14, 0.03, 0], { r: 0.01 }),
    kotak(0.05, 0.1, 0.05, '#17181c', [0.14, 0.03, 0], { r: 0.01 }),
  ])
  const jam = new Mesh(badanWeker, matDiam)
  jam.castShadow = true
  weker.add(jam)
  const matJarum = new MeshBasicMaterial({ color: TINTA })
  const jarum = (panjang, tebal) => {
    const poros = new Group()
    poros.position.set(0, 0.26, 0.12)
    const geo = new PlaneGeometry(tebal, panjang)
    geo.translate(0, panjang / 2 - 0.01, 0)
    poros.add(new Mesh(geo, matJarum))
    weker.add(poros)
    buang.push(geo)
    return poros
  }
  const jarumJam = jarum(0.09, 0.025)
  const jarumMenit = jarum(0.14, 0.018)
  // Tanda getar di kiri dan kanan jam saat berbunyi.
  const matGetar = new MeshBasicMaterial({ color: TINTA })
  const getar = new Mesh(gabung([kotak(0.03, 0.14, 0.03, TINTA, [-0.36, 0.34, 0], { r: 0, rot: [0, 0, 0.5] }), kotak(0.03, 0.14, 0.03, TINTA, [0.36, 0.34, 0], { r: 0, rot: [0, 0, -0.5] }), kotak(0.03, 0.12, 0.03, TINTA, [-0.4, 0.14, 0], { r: 0, rot: [0, 0, 1.1] }), kotak(0.03, 0.12, 0.03, TINTA, [0.4, 0.14, 0], { r: 0, rot: [0, 0, -1.1] })]), matGetar)
  getar.visible = false
  weker.add(getar)
  grup.add(weker)
  buang.push(badanWeker, matJarum, matGetar, getar.geometry)

  return {
    grup,
    // Jam weker menunjuk jam alarm.
    aturJam(menit) {
      jarumJam.rotation.z = -((menit / 60) % 12) / 12 * Math.PI * 2
      jarumMenit.rotation.z = -(menit % 60) / 60 * Math.PI * 2
    },
    // t dalam detik. Mengembalikan true selama jam bergetar (adegan perlu digambar ulang).
    bunyi(aktif, t) {
      weker.rotation.z = aktif ? Math.sin(t * 55) * 0.07 : 0
      weker.position.y = 0.7 + (aktif ? Math.abs(Math.sin(t * 40)) * 0.015 : 0)
      getar.visible = aktif && Math.sin(t * 14) > 0
      return aktif
    },
    // l: nyala lampu tidur. siang: 0 sampai 1, kekuatan sinar jendela. langit: warna langit di luar.
    aturCahaya(l, siang, langit) {
      matKap.color.copy(warnaMati).lerp(warnaNyala, l)
      matLampuLantai.opacity = 0.6 * l
      lampuLantai.visible = l > 0.02
      matSinar.opacity = 0.2 * siang
      sinar.visible = siang > 0.02
      matKaca.color.copy(langit).lerp(PUTIH, 0.25 * siang)
    },
    buang() { for (const b of buang) b.dispose() },
  }
}
