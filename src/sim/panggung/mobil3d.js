// Mobil mainan: bodi dari profil samping yang ditebalkan, kaca dan roda digabung jadi satu bentuk berwarna.
// Tiap mobil hanya dua kali gambar: cat (warna per mobil) dan detail (dipakai bersama per jenis bodi).
// Moncong menghadap +x, roda menapak di y = 0.
import { CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape } from 'three'
import { gabung, kotak, taruh, warnai } from './alat3d'

const JENIS = {
  hatch: { panjang: 2.3, lebar: 1.22, dasar: 0.24, sabuk: 0.64, atap: 1.04, kap: 0.62, kacaDepan: 0.34, buntut: 0.24, roda: 0.25 },
  mpv: { panjang: 2.72, lebar: 1.28, dasar: 0.25, sabuk: 0.68, atap: 1.12, kap: 0.62, kacaDepan: 0.4, buntut: 0.14, roda: 0.26 },
  suv: { panjang: 2.82, lebar: 1.36, dasar: 0.33, sabuk: 0.8, atap: 1.26, kap: 0.74, kacaDepan: 0.34, buntut: 0.16, roda: 0.31 },
}

const KACA = '#1b2330'
const BAN = '#17181c'
const PELEK = '#c9ced6'

function tebalkan(titik, lebar, bevel) {
  const bentuk = new Shape()
  bentuk.moveTo(...titik[0])
  for (const p of titik.slice(1)) bentuk.lineTo(...p)
  bentuk.closePath()
  const geo = new ExtrudeGeometry(bentuk, { depth: lebar - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 1 })
  geo.translate(0, 0, -(lebar - bevel * 2) / 2)
  return geo
}

function bentukJenis(j) {
  const h = j.panjang / 2
  const kapUjung = h - j.kap
  const atapDepan = kapUjung - j.kacaDepan
  const atapBelakang = -h + j.buntut + 0.1
  const cat = [
    tebalkan([[-h, j.dasar + 0.08], [-h + 0.08, j.dasar], [h - 0.1, j.dasar], [h, j.dasar + 0.12], [h, j.sabuk - 0.12], [h - 0.1, j.sabuk - 0.03], [kapUjung, j.sabuk], [-h + 0.04, j.sabuk], [-h, j.sabuk - 0.08]], j.lebar, 0.07),
    kotak(atapDepan - atapBelakang + 0.06, 0.07, j.lebar - 0.16, '#ffffff', [(atapDepan + atapBelakang) / 2, j.atap, 0], { r: 0.03 }),
    kotak(0.08, j.atap - j.sabuk, j.lebar - 0.14, '#ffffff', [(atapDepan + atapBelakang) / 2 + 0.12, (j.atap + j.sabuk) / 2, 0], { r: 0.02 }),
  ]
  const detail = [
    warnai(tebalkan([[kapUjung - 0.02, j.sabuk - 0.02], [atapDepan, j.atap - 0.02], [atapBelakang, j.atap - 0.02], [-h + 0.06, j.sabuk - 0.02]], j.lebar - 0.2, 0.03), KACA),
    kotak(0.05, 0.14, j.lebar * 0.5, '#23262d', [h, j.dasar + 0.2, 0], { r: 0.02 }),
    kotak(0.04, 0.1, 0.34, '#f6f6f4', [h + 0.02, j.dasar + 0.07, 0], { r: 0.01 }),
    kotak(0.04, 0.1, 0.34, '#f6f6f4', [-h - 0.02, j.dasar + 0.14, 0], { r: 0.01 }),
  ]
  const roda = []
  for (const sisi of [-1, 1]) {
    const z = sisi * (j.lebar / 2 - 0.2)
    detail.push(kotak(0.05, 0.1, 0.24, '#fff1b8', [h, j.sabuk - 0.16, z], { r: 0.02 }))
    detail.push(kotak(0.05, 0.12, 0.2, '#d21f1f', [-h, j.sabuk - 0.16, z], { r: 0.02 }))
    for (const x of [h * 0.6, -h * 0.6]) {
      const zr = sisi * (j.lebar / 2 - 0.09)
      roda.push(taruh(warnai(new CylinderGeometry(j.roda, j.roda, 0.2, 18), BAN), [x, j.roda, zr], [Math.PI / 2, 0, 0]))
      roda.push(taruh(warnai(new CylinderGeometry(j.roda * 0.56, j.roda * 0.56, 0.22, 14), PELEK), [x, j.roda, zr], [Math.PI / 2, 0, 0]))
    }
  }
  // Kap mesin terbuka: ruang mesin gelap di atas kap dan daun kap yang diputar di engselnya.
  const lebarKap = j.lebar - 0.16
  const kapBayi = kotak(j.kap - 0.16, 0.04, j.lebar - 0.32, '#23262d', [(kapUjung + h) / 2 - 0.02, j.sabuk + 0.1, 0], { r: 0.01 })
  const kapDaun = kotak(j.kap - 0.04, 0.05, lebarKap, '#ffffff', [(j.kap - 0.04) / 2, 0.03, 0], { r: 0.02 })
  const tanpaRoda = gabung(detail)
  return { cat: gabung(cat.map((g) => (g.attributes.color ? g : warnai(g, '#ffffff')))), detail: gabung([tanpaRoda.clone(), ...roda]), detailTanpa: tanpaRoda, kapBayi, kapDaun, engsel: [kapUjung, j.sabuk + 0.08], tinggi: j.atap + 0.06, panjang: j.panjang, lebar: j.lebar }
}

const cache = new Map()
const matDetail = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.05 })
const matCat = new Map()
let pantulan = null
let kekuatanPantulan = 0.7

export function aturPantulan(tekstur) {
  pantulan = tekstur
  for (const m of [matDetail, ...matCat.values()]) { m.envMap = tekstur; m.envMapIntensity = kekuatanPantulan; m.needsUpdate = true }
}

// Pantulan ikut gelap-terang hari, supaya cat mobil tidak berkilau di malam hari.
export function aturEnv(n) {
  kekuatanPantulan = n
  for (const m of [matDetail, ...matCat.values()]) m.envMapIntensity = n
}
export function buatMobil({ bodi, warna }) {
  if (!cache.has(bodi)) cache.set(bodi, bentukJenis(JENIS[bodi] || JENIS.mpv))
  const b = cache.get(bodi)
  if (!matCat.has(warna)) matCat.set(warna, new MeshStandardMaterial({ color: warna, roughness: 0.34, metalness: 0.15, envMap: pantulan, envMapIntensity: kekuatanPantulan }))
  const grup = new Group()
  const meshes = []
  for (const [geo, mat] of [[b.cat, matCat.get(warna)], [b.detail, matDetail]]) {
    const m = new Mesh(geo, mat)
    m.castShadow = true
    grup.add(m)
    meshes.push(m)
  }
  // Kap terbuka: disembunyikan sampai mobil dikerjakan.
  const kap = new Group()
  kap.visible = false
  kap.add(new Mesh(b.kapBayi, matDetail))
  const engsel = new Group()
  engsel.position.set(b.engsel[0], b.engsel[1], 0)
  engsel.rotation.z = 1.2
  const daun = new Mesh(b.kapDaun, matCat.get(warna))
  engsel.add(daun)
  kap.add(engsel)
  grup.add(kap)
  grup.userData = { tinggi: b.tinggi, panjang: b.panjang, lebar: b.lebar, b, detailMesh: meshes[1], kap }
  return grup
}

// mode: null | 'kap' (kap terbuka) | 'roda' (roda dilepas) | 'mesin' (kap terbuka, mesin diturunkan).
export function aturPekerjaan(grup, mode) {
  const u = grup.userData
  u.kap.visible = mode === 'kap' || mode === 'mesin'
  u.detailMesh.geometry = mode === 'roda' ? u.b.detailTanpa : u.b.detail
}

export function buangMobil() {
  for (const b of cache.values()) { b.cat.dispose(); b.detail.dispose(); b.detailTanpa.dispose(); b.kapBayi.dispose(); b.kapDaun.dispose() }
  cache.clear()
  for (const m of matCat.values()) m.dispose()
  matCat.clear()
  aturPantulan(null)
}
