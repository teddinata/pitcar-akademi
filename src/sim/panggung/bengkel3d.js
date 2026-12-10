// Bangunan bengkel sebagai diorama di atas kertas kotak: hampir semua benda diam digabung jadi satu bentuk.
// Sumbu: x kiri-kanan, z ke arah kamera. Gudang part di kiri, enam lift di tengah, meja SA dan ruang tunggu di kanan,
// parkir antrean di depan, dan dua petak serah terima di depan kanan.
import { AdditiveBlending, CanvasTexture, CircleGeometry, Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace, TorusGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { gabung, kotak, taruh, warnai } from './alat3d'
import { TITIK } from '../bengkelSim'

// Bengkel dilebarkan ke kiri sejauh dua lift: gudang part ikut bergeser, sayap kanan (SA dan ruang tunggu) tetap.
export const GESER = 7.4
export const LIFT_X = [-12.95, -9.25, -5.55, -1.85, 1.85, 5.55]
export const LIFT_Z = -2.4
export const JALUR_DALAM = 1.6
export const JALUR_MASUK = 5.85
export const SLOT_Z = 3.7
export const slotX = (i) => -9.6 + (i % 6) * 2.1
export const slotZ = (i) => SLOT_Z + (i >= 6 ? 0.5 : 0)
export const TEPI_KANAN = 13.0
export const BAY_X = [9.3, 11.5]
export const BAY_Z = 3.9
export const BATAS = { min: [-11.5 - GESER, -0.4, -6.4], max: [13.3, 3.6, 6.9] }
// Tempat orang berdiri dan duduk. Sudut hadap: 0 menghadap kamera, setengah pi menghadap kanan.
export const MEJA_SA = { sa: [11.8, -0.4], depan: [10.0, -0.4], kabeng: [9.1, 1.0], antre: [[9.2, -0.2], [8.4, 0], [7.6, 0.2], [6.8, 0.4]] }
export const MEJA_PART = { admin: [-9.6 - GESER, -2.3], rak: [-9.6 - GESER, -4.75] }
export const KURSI = [[9.2, -5.0, 0], [10.1, -5.0, 0], [11.0, -5.0, 0], [11.9, -5.0, 0], [12.3, -3.6, -Math.PI / 2], [12.3, -2.6, -Math.PI / 2]]
export const PINTU_KELUAR = [13.1, 1.1]
// Pulau di antara parkir antrean dan petak serah terima: area brief di kiri, pos mekanik di kanan.
// Area brief dan pos mekanik ada di sisi kiri depan, di muka gudang part, supaya tidak memotong jalur mobil ke lift.
const PX = -20.6
export const PULAU = { x0: 2.2 + PX, x1: 8.25 + PX, z0: 2.5, z1: 5.05, batas: 5.4 + PX }
export const BRIEF = { anda: [3.8 + PX, 3.15], jari: 1.4 }
export const KURSI_MEKANIK = [[5.8, 2.95, 0], [6.4, 2.95, 0], [7.0, 2.95, 0], [7.9, 3.6, -Math.PI / 2], [7.9, 4.2, -Math.PI / 2], [7.9, 4.8, -Math.PI / 2]].map(([x, z, a]) => [x + PX, z, a])

const MERAH = '#b70000'
const TINTA = '#141414'
const KUNING = '#f5c400'

function teksturKotak() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  g.fillStyle = '#f7f9fd'
  g.fillRect(0, 0, 128, 128)
  g.strokeStyle = '#a9bfe6'
  g.lineWidth = 7
  g.strokeRect(0, 0, 128, 128)
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}

function teksturAngka(n) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  g.fillStyle = TINTA
  g.font = "800 104px 'Bricolage Grotesque Variable', 'Poppins', sans-serif"
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(String(n), 64, 70)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

function teksturTulisan(teks) {
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 128
  const g = c.getContext('2d')
  g.fillStyle = TINTA
  g.font = "800 92px 'Bricolage Grotesque Variable', 'Poppins', sans-serif"
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(teks, 320, 70, 620)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}

// Logo Pitcar berlatar transparan diberi dasar putih supaya terbaca di papan. Dipakai papan dinding dan papan tiang.
export function teksturLogo(gambar) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 286
  const g = c.getContext('2d')
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, c.width, c.height)
  const skala = Math.min((c.width - 80) / gambar.width, (c.height - 50) / gambar.height)
  g.drawImage(gambar, (c.width - gambar.width * skala) / 2, (c.height - gambar.height * skala) / 2, gambar.width * skala, gambar.height * skala)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}

// Cahaya lembut berbentuk bulat, dipakai sebagai noda cahaya di lantai.
export function teksturCahaya() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.5, 'rgba(255,255,255,0.45)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return new CanvasTexture(c)
}

export function buatBengkel(logoUrl, saatMuat) {
  const grup = new Group()
  const buang = []
  const p = []

  const LEBAR = 24.8 + GESER
  const TENGAH = 0.9 - GESER / 2
  const AULA = 15.6 + GESER
  const AULA_X = -GESER / 2
  // Halaman dan jalan di sekeliling bengkel, supaya adegan memenuhi layar dan tidak tampak sebagai papan yang melayang.
  p.push(kotak(400, 0.1, 400, '#b9b2a4', [TENGAH, -0.3, 0], { r: 0 }))
  p.push(kotak(400, 0.1, 7, '#565a61', [TENGAH, -0.29, 12.2], { r: 0 }))
  for (let x = -60; x <= 60; x += 4) p.push(kotak(1.8, 0.1, 0.16, '#f4f1ea', [x, -0.285, 12.2], { r: 0 }))
  p.push(kotak(LEBAR + 0.5, 0.24, 13.9, '#8d877b', [TENGAH, -0.2, 0.2], { r: 0.05 }))
  p.push(kotak(LEBAR, 0.2, 13.5, '#fbfbf8', [TENGAH, -0.1, 0.2], { r: 0.06 }))

  p.push(kotak(AULA, 0.06, 6.7, '#cdd4df', [AULA_X, 0.03, -2.4], { r: 0.02 }))
  p.push(kotak(AULA, 3.4, 0.3, '#f4f1ea', [AULA_X, 1.7, -5.9], { r: 0.03 }))
  p.push(kotak(AULA + 0.06, 0.75, 0.34, '#3b4350', [AULA_X, 0.4, -5.9], { r: 0.03 }))
  p.push(kotak(AULA + 0.1, 0.34, 0.38, MERAH, [AULA_X, 3.3, -5.9], { r: 0.05 }))
  for (const sisi of [-1, 1]) {
    p.push(kotak(0.3, 3.4, 3.3, '#f4f1ea', [sisi * 7.65 - (sisi < 0 ? GESER : 0), 1.7, -4.25], { r: 0.03 }))
    p.push(kotak(0.34, 0.75, 3.34, '#3b4350', [sisi * 7.65 - (sisi < 0 ? GESER : 0), 0.4, -4.25], { r: 0.03 }))
    p.push(kotak(0.38, 0.34, 3.38, MERAH, [sisi * 7.65 - (sisi < 0 ? GESER : 0), 3.3, -4.25], { r: 0.05 }))
  }

  for (const x of LIFT_X) {
    for (const [w, d, dx, dz] of [[2.7, 0.09, 0, -2.05], [2.7, 0.09, 0, 2.05], [0.09, 4.19, -1.35, 0], [0.09, 4.19, 1.35, 0]]) {
      p.push(kotak(w, 0.02, d, KUNING, [x + dx, 0.07, LIFT_Z + 0.25 + dz], { r: 0 }))
    }
    for (const sisi of [-1, 1]) {
      p.push(kotak(0.24, 2.3, 0.34, '#c21414', [x + sisi * 1.12, 1.21, LIFT_Z], { r: 0.05 }))
      p.push(kotak(0.56, 0.07, 0.7, '#2b2f38', [x + sisi * 1.12, 0.09, LIFT_Z], { r: 0.02 }))
    }
  }

  // Lemari alat, meja kerja, dan papan alat di sela lift.
  p.push(kotak(1.3, 1.0, 0.55, '#c21414', [-2.3, 0.56, -5.4], { r: 0.05 }))
  p.push(kotak(1.36, 0.07, 0.6, '#2b2f38', [-2.3, 1.09, -5.4], { r: 0.02 }))
  for (const y of [0.3, 0.55, 0.8]) p.push(kotak(1.1, 0.03, 0.02, '#f4f1ea', [-2.3, y, -5.115], { r: 0 }))
  p.push(kotak(1.7, 0.08, 0.62, '#c99a5b', [2.3, 0.9, -5.4], { r: 0.03 }))
  for (const dx of [-0.75, 0.75]) p.push(kotak(0.08, 0.86, 0.5, '#3b4350', [2.3 + dx, 0.46, -5.4], { r: 0.02 }))
  p.push(kotak(4.5, 1.4, 0.06, TINTA, [0, 2.25, -5.76], { r: 0.03 }))
  p.push(kotak(1.7, 0.95, 0.05, '#e4dccb', [2.3, 2.0, -5.72], { r: 0.02 }))
  for (const [dx, h] of [[-0.6, 0.5], [-0.3, 0.34], [0, 0.6], [0.3, 0.4], [0.6, 0.28]]) p.push(kotak(0.07, h, 0.03, '#3b4350', [2.3 + dx, 2.05, -5.68], { r: 0.01 }))
  p.push(kotak(0.3, 0.2, 0.22, '#27508a', [2.75, 1.04, -5.4], { r: 0.03 }))

  // Kompresor di dinding kiri, ban dan drum di sudut.
  p.push(taruh(warnai(new CylinderGeometry(0.34, 0.34, 1.1, 18), '#c21414'), [-7.1 - GESER, 0.62, -3.9], [Math.PI / 2, 0, 0]))
  p.push(kotak(0.5, 0.26, 0.7, '#2b2f38', [-7.1 - GESER, 0.16, -3.9], { r: 0.03 }))
  p.push(kotak(0.3, 0.24, 0.3, '#2b2f38', [-7.1 - GESER, 1.06, -3.9], { r: 0.04 }))
  for (const y of [0.22, 0.5, 0.78]) p.push(taruh(warnai(new TorusGeometry(0.3, 0.14, 8, 20), '#17181c'), [-6.5 - GESER, y, -5.1], [Math.PI / 2, 0, 0]))
  p.push(taruh(warnai(new CylinderGeometry(0.3, 0.3, 0.9, 18), '#27508a'), [6.9, 0.51, -5.2]))
  p.push(taruh(warnai(new CylinderGeometry(0.3, 0.3, 0.9, 18), '#c21414'), [6.25, 0.51, -5.25]))
  for (const [x, z] of [[2.4 + PX, 5.45], [8.1 + PX, 5.45]]) {
    p.push(taruh(warnai(new CylinderGeometry(0.03, 0.16, 0.46, 12), '#f2742b'), [x, 0.29, z]))
    p.push(kotak(0.38, 0.04, 0.38, '#f2742b', [x, 0.08, z], { r: 0.01 }))
  }

  // Garis parkir antrean di atas kertas.
  for (let i = 0; i <= 6; i++) p.push(kotak(0.07, 0.012, 3.3, '#8fa9d8', [-10.65 + i * 2.1, 0.007, SLOT_Z], { r: 0 }))

  // Gudang part: sayap kiri dengan rak, kardus, dan meja layan.
  const DUS = '#c99a5b'
  const awalGudang = p.length
  p.push(kotak(3.9, 0.06, 4.5, '#dfe3ea', [-9.55, 0.03, -3.55], { r: 0.02 }))
  p.push(kotak(3.75, 3.4, 0.3, '#f4f1ea', [-9.5, 1.7, -5.9], { r: 0.03 }))
  p.push(kotak(3.79, 0.75, 0.34, '#3b4350', [-9.5, 0.4, -5.9], { r: 0.03 }))
  p.push(kotak(3.83, 0.34, 0.38, MERAH, [-9.5, 3.3, -5.9], { r: 0.05 }))
  p.push(kotak(0.3, 3.4, 4.6, '#f4f1ea', [-11.35, 1.7, -3.75], { r: 0.03 }))
  p.push(kotak(0.34, 0.75, 4.64, '#3b4350', [-11.35, 0.4, -3.75], { r: 0.03 }))
  p.push(kotak(0.38, 0.34, 4.68, MERAH, [-11.35, 3.3, -3.75], { r: 0.05 }))
  p.push(kotak(3.1, 2.3, 0.5, '#3b4350', [-9.6, 1.2, -5.5], { r: 0.03 }))
  for (const [x, y, w, warna] of [[-10.7, 0.5, 0.6, DUS], [-9.9, 0.5, 0.8, '#b98a4c'], [-8.8, 0.5, 0.9, DUS], [-10.5, 1.15, 0.9, '#b98a4c'], [-9.4, 1.15, 0.6, DUS], [-8.6, 1.15, 0.5, '#27508a'], [-10.6, 1.8, 0.7, DUS], [-9.6, 1.8, 0.9, DUS], [-8.7, 1.8, 0.6, '#b98a4c']]) {
    p.push(kotak(w, 0.42, 0.44, warna, [x, y, -5.36], { r: 0.03 }))
  }
  p.push(kotak(0.5, 2.0, 2.2, '#3b4350', [-10.95, 1.05, -3.3], { r: 0.03 }))
  for (const [y, z, w] of [[0.5, -3.9, 0.6], [0.5, -3.0, 0.8], [1.15, -3.6, 0.9], [1.15, -2.7, 0.5], [1.8, -3.3, 1.0]]) p.push(kotak(0.42, 0.4, w, DUS, [-10.82, y, z], { r: 0.03 }))
  p.push(kotak(3.0, 0.95, 0.6, '#f4f1ea', [-9.6, 0.53, -1.5], { r: 0.04 }))
  p.push(kotak(3.1, 0.08, 0.72, TINTA, [-9.6, 1.04, -1.5], { r: 0.02 }))
  p.push(kotak(3.0, 0.2, 0.04, MERAH, [-9.6, 0.7, -1.185], { r: 0 }))
  p.push(kotak(0.5, 0.3, 0.4, DUS, [-8.7, 1.23, -1.5], { r: 0.03 }))
  p.push(kotak(0.34, 0.04, 0.26, '#f4f1ea', [-10.3, 1.1, -1.45], { r: 0.01 }))
  for (const g of p.slice(awalGudang)) g.translate(-GESER, 0, 0)

  // Kantor depan: sayap kanan dengan meja SA di muka dan ruang tunggu di belakang.
  p.push(kotak(5.1, 0.06, 4.5, '#ecdfc8', [10.45, 0.03, -3.55], { r: 0.02 }))
  p.push(kotak(5.1, 0.05, 2.5, '#dfe3ea', [10.45, 0.025, -0.1], { r: 0.02 }))
  p.push(kotak(5.35, 3.4, 0.3, '#f4f1ea', [10.3, 1.7, -5.9], { r: 0.03 }))
  p.push(kotak(5.39, 0.75, 0.34, '#3b4350', [10.3, 0.4, -5.9], { r: 0.03 }))
  p.push(kotak(5.43, 0.34, 0.38, MERAH, [10.3, 3.3, -5.9], { r: 0.05 }))
  p.push(kotak(0.24, 1.1, 4.5, '#f4f1ea', [12.97, 0.55, -3.55], { r: 0.03 }))
  p.push(kotak(0.3, 0.1, 4.56, TINTA, [12.97, 1.13, -3.55], { r: 0.03 }))
  // Sofa panjang di dinding belakang dan dua kursi di sisi kanan.
  p.push(kotak(3.7, 0.36, 0.8, '#27508a', [10.55, 0.28, -5.15], { r: 0.1 }))
  p.push(kotak(3.7, 0.7, 0.24, '#1f3f6e', [10.55, 0.72, -5.55], { r: 0.1 }))
  for (const z of [-3.6, -2.6]) {
    p.push(kotak(0.8, 0.36, 0.8, '#27508a', [12.4, 0.28, z], { r: 0.1 }))
    p.push(kotak(0.22, 0.66, 0.8, '#1f3f6e', [12.74, 0.7, z], { r: 0.08 }))
  }
  p.push(kotak(1.3, 0.07, 0.75, '#c99a5b', [10.4, 0.42, -3.6], { r: 0.03 }))
  for (const [dx, dz] of [[-0.55, -0.28], [0.55, -0.28], [-0.55, 0.28], [0.55, 0.28]]) p.push(kotak(0.07, 0.36, 0.07, '#3b4350', [10.4 + dx, 0.22, -3.6 + dz], { r: 0.01 }))
  p.push(kotak(0.2, 0.03, 0.28, MERAH, [10.2, 0.47, -3.6], { r: 0.01 }))
  // Televisi, dispenser, dan tanaman.
  p.push(kotak(1.7, 0.95, 0.07, TINTA, [10.55, 2.25, -5.72], { r: 0.03 }))
  p.push(kotak(1.54, 0.8, 0.02, '#27508a', [10.55, 2.25, -5.68], { r: 0.01 }))
  p.push(kotak(0.42, 1.0, 0.42, '#f4f1ea', [8.35, 0.56, -5.35], { r: 0.05 }))
  p.push(taruh(warnai(new CylinderGeometry(0.17, 0.17, 0.42, 14), '#8fc1ea'), [8.35, 1.27, -5.35]))
  p.push(taruh(warnai(new CylinderGeometry(0.24, 0.18, 0.4, 14), '#b9612f'), [8.3, 0.26, -1.9]))
  for (const [dx, dz, h] of [[0, 0, 0.95], [0.14, 0.08, 0.7], [-0.13, 0.1, 0.75], [0.03, -0.14, 0.62]]) p.push(taruh(warnai(new CylinderGeometry(0.0, 0.16, h, 8), '#2f7d4f'), [8.3 + dx, 0.46 + h / 2, -1.9 + dz]))
  // Meja SA: pelanggan berdiri di sisi kiri, SA di sisi kanan.
  p.push(kotak(0.6, 0.95, 1.8, '#f4f1ea', [10.9, 0.53, -0.4], { r: 0.04 }))
  p.push(kotak(0.72, 0.08, 1.9, TINTA, [10.9, 1.04, -0.4], { r: 0.02 }))
  p.push(kotak(0.04, 0.2, 1.8, MERAH, [10.585, 0.7, -0.4], { r: 0 }))
  p.push(kotak(0.06, 0.34, 0.5, TINTA, [11.05, 1.27, -0.7], { r: 0.02 }))
  p.push(kotak(0.26, 0.04, 0.34, '#f4f1ea', [10.8, 1.1, 0.05], { r: 0.01 }))

  // Petak serah terima: garis merah di depan kantor.
  for (const x of BAY_X) {
    for (const [w, d, dx, dz] of [[1.9, 0.09, 0, -1.6], [0.09, 3.29, -0.95, 0], [0.09, 3.29, 0.95, 0]]) p.push(kotak(w, 0.014, d, MERAH, [x + dx, 0.008, BAY_Z + dz], { r: 0 }))
  }

  // Area brief: alas kuning muda, papan tulis di tepi belakang. Pos mekanik: alas abu, bangku di dua sisi, sekat rendah.
  const { x0, x1, z0, z1, batas } = PULAU
  p.push(kotak(batas - x0, 0.03, z1 - z0, '#fff3b0', [(x0 + batas) / 2, 0.02, (z0 + z1) / 2], { r: 0.01 }))
  p.push(kotak(x1 - batas, 0.03, z1 - z0, '#cdd4df', [(batas + x1) / 2, 0.02, (z0 + z1) / 2], { r: 0.01 }))
  p.push(kotak(1.7, 1.0, 0.06, '#f4f1ea', [BRIEF.anda[0], 1.45, z0 + 0.08], { r: 0.02 }))
  p.push(kotak(1.78, 0.07, 0.09, '#3b4350', [BRIEF.anda[0], 1.98, z0 + 0.08], { r: 0.02 }))
  p.push(kotak(1.78, 0.07, 0.16, '#3b4350', [BRIEF.anda[0], 0.93, z0 + 0.1], { r: 0.02 }))
  for (const dx of [-0.8, 0.8]) p.push(kotak(0.07, 1.95, 0.07, '#3b4350', [BRIEF.anda[0] + dx, 0.99, z0 + 0.08], { r: 0.01 }))
  for (const [dx, w, y] of [[-0.35, 0.8, 1.7], [-0.2, 1.1, 1.5], [-0.45, 0.6, 1.3]]) p.push(kotak(w, 0.04, 0.02, TINTA, [BRIEF.anda[0] + dx, y, z0 + 0.12], { r: 0 }))
  p.push(kotak(0.3, 0.3, 0.02, MERAH, [BRIEF.anda[0] + 0.55, 1.35, z0 + 0.12], { r: 0.02 }))
  p.push(kotak(x1 - batas, 1.05, 0.12, '#f4f1ea', [(batas + x1) / 2, 0.55, z0 - 0.02], { r: 0.03 }))
  p.push(kotak(x1 - batas + 0.04, 0.14, 0.16, MERAH, [(batas + x1) / 2, 1.1, z0 - 0.02], { r: 0.03 }))
  p.push(kotak(1.8, 0.1, 0.46, '#c99a5b', [6.4 + PX, 0.41, 2.95], { r: 0.03 }))
  p.push(kotak(0.46, 0.1, 1.8, '#c99a5b', [7.9 + PX, 0.41, 4.2], { r: 0.03 }))
  for (const [x, z] of [[5.65, 2.95], [7.15, 2.95], [7.9, 3.45], [7.9, 4.95]]) p.push(kotak(0.4, 0.36, 0.4, '#3b4350', [x + PX, 0.2, z], { r: 0.02 }))
  p.push(kotak(0.7, 0.06, 0.7, '#c99a5b', [6.5 + PX, 0.5, 4.2], { r: 0.03 }))
  p.push(kotak(0.12, 0.46, 0.12, '#3b4350', [6.5 + PX, 0.25, 4.2], { r: 0.02 }))
  p.push(taruh(warnai(new CylinderGeometry(0.09, 0.09, 0.26, 12), MERAH), [6.4 + PX, 0.66, 4.15]))
  p.push(taruh(warnai(new CylinderGeometry(0.05, 0.05, 0.1, 10), '#f4f1ea'), [6.65 + PX, 0.58, 4.3]))

  // Titik berdiri Kepala Bengkel: lingkaran stabilo bertepi tinta.
  for (const t of TITIK) {
    p.push(taruh(warnai(new CylinderGeometry(0.46, 0.46, 0.016, 28), TINTA), [t.x, 0.07, t.z]))
    p.push(taruh(warnai(new CylinderGeometry(0.37, 0.37, 0.02, 28), '#ffe14d'), [t.x, 0.074, t.z]))
  }

  // Jam dinding: bingkai tinta, muka putih.
  p.push(taruh(warnai(new CylinderGeometry(0.5, 0.5, 0.06, 28), TINTA), [5.9, 2.35, -5.72], [Math.PI / 2, 0, 0]))

  const matDiam = new MeshLambertMaterial({ vertexColors: true })
  const diam = new Mesh(gabung(p), matDiam)
  diam.castShadow = true
  diam.receiveShadow = true
  grup.add(diam)
  buang.push(diam.geometry, matDiam)

  const tKotak = teksturKotak()
  tKotak.repeat.set((LEBAR - 0.2) / 1.1, 13.3 / 1.1)
  const matLantai = new MeshLambertMaterial({ map: tKotak })
  const lantai = new Mesh(new PlaneGeometry(LEBAR - 0.2, 13.3), matLantai)
  lantai.rotation.x = -Math.PI / 2
  lantai.position.set(TENGAH, 0.002, 0.2)
  lantai.receiveShadow = true
  grup.add(lantai)
  buang.push(lantai.geometry, matLantai, tKotak)

  for (const [teks, x, lebar] of [['Area brief', (PULAU.x0 + PULAU.batas) / 2, 2.2], ['Pos mekanik', (PULAU.batas + PULAU.x1) / 2, 2.2]]) {
    const t = teksturTulisan(teks)
    const m = new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })
    const tulisan = new Mesh(new PlaneGeometry(lebar, lebar / 5), m)
    tulisan.rotation.x = -Math.PI / 2
    tulisan.position.set(x, 0.06, PULAU.z1 - 0.26)
    grup.add(tulisan)
    buang.push(tulisan.geometry, m, t)
  }

  LIFT_X.forEach((x, i) => {
    const t = teksturAngka(i + 1)
    const m = new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })
    const angka = new Mesh(new PlaneGeometry(0.9, 0.9), m)
    angka.rotation.x = -Math.PI / 2
    angka.position.set(x, 0.065, 0.35)
    grup.add(angka)
    buang.push(angka.geometry, m, t)
  })

  // Papan nama memakai logo Pitcar yang sudah ada di aplikasi.
  const matPapan = new MeshBasicMaterial({ color: '#ffffff' })
  const papan = new Mesh(new PlaneGeometry(4.3, 1.2), matPapan)
  papan.position.set(0, 2.25, -5.725)
  grup.add(papan)
  buang.push(papan.geometry, matPapan)
  const gambar = new Image()
  gambar.onload = () => {
    const t = teksturLogo(gambar)
    matPapan.map = t
    matPapan.needsUpdate = true
    buang.push(t)
    saatMuat?.()
  }
  gambar.src = logoUrl

  const matMuka = new MeshBasicMaterial({ color: '#ffffff' })
  const muka = new Mesh(new CircleGeometry(0.42, 28), matMuka)
  muka.position.set(5.9, 2.35, -5.685)
  grup.add(muka)
  buang.push(muka.geometry, matMuka)
  const matJarum = new MeshBasicMaterial({ color: TINTA })
  const jarum = (panjang, tebal) => {
    const poros = new Group()
    poros.position.set(5.9, 2.35, -5.675)
    const geo = new PlaneGeometry(tebal, panjang)
    geo.translate(0, panjang / 2 - 0.03, 0)
    poros.add(new Mesh(geo, matJarum))
    grup.add(poros)
    buang.push(geo)
    return poros
  }
  const jarumJam = jarum(0.24, 0.06)
  const jarumMenit = jarum(0.36, 0.04)
  buang.push(matJarum)

  // Lengan lift yang naik-turun membawa mobil.
  const matLengan = new MeshLambertMaterial({ vertexColors: true })
  buang.push(matLengan)
  const lift = LIFT_X.map((x) => {
    const bagian = []
    for (const sisi of [-1, 1]) {
      bagian.push(kotak(0.3, 0.16, 0.5, '#2b2f38', [sisi * 1.0, -0.02, 0], { r: 0.03 }))
      for (const dz of [-0.75, 0.75]) bagian.push(kotak(0.75, 0.07, 0.12, '#2b2f38', [sisi * 0.68, -0.05, dz * 0.6], { r: 0.02, rot: [0, -sisi * Math.sign(dz) * 0.55, 0] }))
    }
    const m = new Mesh(gabung(bagian), matLengan)
    m.castShadow = true
    m.position.set(x, 0.14, LIFT_Z)
    grup.add(m)
    buang.push(m.geometry)
    return m
  })

  // Lampu dinding di atas tiap area: badan emisif yang menyala setelah petang, ditambah noda cahaya di lantai.
  const LAMPU = [[-9.5 - GESER, -3.6, 4.4], [-12.0, -2.6, 5.2], [-8.3, -2.6, 5.2], [-4.6, -2.6, 5.2], [0, -2.6, 5.2], [4.6, -2.6, 5.2], [10.4, -3.0, 4.6]]
  const bagianLampu = []
  // Lampu tengah tidak dipasang di dinding supaya papan nama tidak tertutup; cahayanya tetap ada di lantai.
  for (const [x] of LAMPU.filter(([x]) => x !== 0)) {
    bagianLampu.push(kotak(0.12, 0.12, 0.62, '#ffffff', [x * 1.13, 2.98, -5.45], { r: 0.02 }), kotak(1.3, 0.12, 0.3, '#ffffff', [x * 1.13, 2.94, -5.15], { r: 0.04 }))
  }
  const matLampu = new MeshBasicMaterial({ color: '#cfd3da', vertexColors: true })
  const lampu = new Mesh(gabung(bagianLampu), matLampu)
  grup.add(lampu)
  buang.push(lampu.geometry, matLampu)
  const tCahaya = teksturCahaya()
  const matNoda = new MeshBasicMaterial({ map: tCahaya, color: '#ffc874', transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })
  const noda = new Mesh(mergeGeometries(LAMPU.map(([x, z, u]) => new PlaneGeometry(u, u).rotateX(-Math.PI / 2).translate(x, 0.09, z)), false), matNoda)
  noda.visible = false
  grup.add(noda)
  buang.push(noda.geometry, matNoda, tCahaya)
  const warnaMati = new Color('#cfd3da')
  const warnaNyala = new Color('#ffe2a0')

  // Perlengkapan kerja di samping tiap lift: roda yang dilepas, atau derek mesin dengan mesinnya.
  const geoRoda = gabung([[-1.9, -2.2], [-2.18, -2.2], [-1.9, -1.45], [-2.18, -1.45]].flatMap(([x, z]) => [
    taruh(warnai(new CylinderGeometry(0.3, 0.3, 0.2, 18), '#17181c'), [x, 0.3, z], [0, 0, Math.PI / 2]),
    taruh(warnai(new CylinderGeometry(0.17, 0.17, 0.22, 12), '#c9ced6'), [x, 0.3, z], [0, 0, Math.PI / 2]),
  ]))
  const geoMesin = gabung([
    kotak(0.16, 0.14, 1.9, '#2b2f38', [2.5, 0.09, -2.1], { r: 0.02 }),
    kotak(0.9, 0.14, 0.16, '#2b2f38', [2.5, 0.09, -3.0], { r: 0.02 }),
    kotak(0.9, 0.14, 0.16, '#2b2f38', [2.5, 0.09, -1.2], { r: 0.02 }),
    kotak(0.18, 2.2, 0.18, '#f5c400', [2.5, 1.2, -2.1], { r: 0.03 }),
    kotak(1.05, 0.14, 0.14, '#f5c400', [2.05, 2.24, -2.1], { r: 0.03 }),
    kotak(0.04, 0.5, 0.04, '#17181c', [1.58, 1.95, -2.1], { r: 0.01 }),
    kotak(0.7, 0.5, 0.55, '#6b7078', [1.58, 1.4, -2.1], { r: 0.05 }),
    kotak(0.62, 0.18, 0.5, '#9aa0a8', [1.58, 1.74, -2.1], { r: 0.04 }),
    kotak(0.12, 0.2, 0.12, '#b70000', [1.58, 1.93, -2.1], { r: 0.03 }),
    taruh(warnai(new CylinderGeometry(0.1, 0.1, 0.25, 10), '#8d939b'), [1.15, 1.4, -2.1], [0, 0, Math.PI / 2]),
    kotak(0.95, 0.12, 0.16, '#c99a5b', [2.0, 0.07, -2.95], { r: 0.02 }),
    kotak(0.95, 0.12, 0.16, '#c99a5b', [2.0, 0.07, -1.25], { r: 0.02 }),
  ])
  const matAlat = new MeshLambertMaterial({ vertexColors: true })
  buang.push(geoRoda, geoMesin, matAlat)
  const kerjaLift = LIFT_X.map((x) => {
    const roda = new Mesh(geoRoda, matAlat)
    const mesin = new Mesh(geoMesin, matAlat)
    for (const m of [roda, mesin]) { m.position.set(x, 0, 0); m.visible = false; m.castShadow = true; grup.add(m) }
    return { roda, mesin }
  })

  return {
    grup, lift,
    aturKerja(j, mode) {
      kerjaLift[j].roda.visible = mode === 'roda'
      kerjaLift[j].mesin.visible = mode === 'mesin'
    },
    // l: 0 (siang, mati) sampai 1 (menyala penuh).
    aturLampu(l) {
      matLampu.color.copy(warnaMati).lerp(warnaNyala, l)
      matNoda.opacity = 0.5 * l
      noda.visible = l > 0.02
    },
    aturJam(menit) {
      jarumJam.rotation.z = -((menit / 60) % 12) / 12 * Math.PI * 2
      jarumMenit.rotation.z = -(menit % 60) / 60 * Math.PI * 2
    },
    buang() { for (const b of buang) b.dispose() },
  }
}
