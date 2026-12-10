// Tokoh mainan berkepala besar: badan dan kepala satu bentuk, lengan dan kaki terpisah supaya bisa digerakkan.
// Menghadap +z, kaki di y = 0, tinggi sekitar 1,35.
import { CapsuleGeometry, CylinderGeometry, Group, Mesh, MeshLambertMaterial, SphereGeometry, TorusGeometry } from 'three'
import { gabung, kotak, taruh, warnai } from './alat3d'

const WEARPACK = '#3b4350'
const MERAH = '#b70000'

export const TOKOH = {
  joko: { kulit: '#c98e66', rambut: '#b4b6bd', gaya: 'uban', baju: WEARPACK, kerah: MERAH, kumis: true, alat: true },
  rina: { kulit: '#e2ad86', rambut: '#22304f', gaya: 'hijab', baju: WEARPACK, kerah: MERAH, alat: true },
  dimas: { kulit: '#bf8560', rambut: '#b70000', gaya: 'topi', baju: WEARPACK, kerah: MERAH, alat: true },
  bayu: { kulit: '#d9a077', rambut: '#19161a', gaya: 'jabrik', baju: WEARPACK, kerah: '#ffe14d', alat: true },
  arif: { kulit: '#c98e66', rambut: '#2a1c14', gaya: 'belah', baju: WEARPACK, kerah: MERAH, alat: true, kacamata: true },
  eko: { kulit: '#e0aa82', rambut: '#4a3524', gaya: 'belah', baju: WEARPACK, kerah: '#ffe14d', alat: true },
  tamu: { kulit: '#e0aa82', rambut: '#2a1c14', gaya: 'belah', baju: '#27508a', kerah: '#f4f1ea', celana: '#2b2f3a' },
  anda: { kulit: '#d9a077', rambut: '#19161a', gaya: 'belah', baju: MERAH, kerah: '#f4f1ea', celana: '#17181c', papan: true },
  sari: { kulit: '#e2ad86', rambut: '#2a1c14', gaya: 'kuncir', baju: '#f4f1ea', kerah: MERAH, celana: '#17181c' },
  yanto: { kulit: '#c98e66', rambut: '#19161a', gaya: 'belah', baju: '#27508a', kerah: '#ffe14d', celana: '#2b2f3a', kacamata: true },
}

// Pelanggan dibedakan dari sapaan dan huruf id mobilnya, supaya tiap orang tampil sama di setiap permainan.
const KULIT = ['#e2ad86', '#c98e66', '#d9a077', '#bf8560']
const BAJU = ['#2f7d4f', '#7a4a9e', '#c9772b', '#27508a', '#8f1d1d', '#3f8c8c', '#5b5f6b', '#b0486b']
const RAMBUT = ['#19161a', '#2a1c14', '#4a3524', '#b4b6bd']
export function rupaPelanggan(m) {
  const n = m.id.charCodeAt(0)
  const perempuan = /^(Bu|Mbak)\b/.test(m.pemilik)
  return {
    kulit: KULIT[n % 4], baju: BAJU[n % 8], kerah: '#f4f1ea', celana: '#2b2f3a',
    rambut: perempuan && n % 2 ? BAJU[(n + 3) % 8] : RAMBUT[(n >> 1) % 4],
    gaya: perempuan ? (n % 2 ? 'hijab' : 'kuncir') : ['belah', 'uban', 'topi'][n % 3],
    kumis: !perempuan && n % 4 === 1,
  }
}

// Kunci pas di tangan kanan mekanik, hanya tampak saat bekerja.
const alatTangan = () => gabung([kotak(0.04, 0.3, 0.04, '#c9ced6', [0, -0.46, 0.0], { r: 0.015 }), taruh(warnai(new TorusGeometry(0.06, 0.025, 6, 10), '#c9ced6'), [0, -0.63, 0], [0, Math.PI / 2, 0])])
const mat = new MeshLambertMaterial({ vertexColors: true })
const bola = (r, hex, pos, skala) => taruh(warnai(new SphereGeometry(r, r < 0.05 ? 8 : 14, r < 0.05 ? 6 : 10), hex), pos, [0, 0, 0], skala)

function rambut(c) {
  const y = 1.08
  if (c.gaya === 'hijab') {
    return [bola(0.3, c.rambut, [0, y - 0.01, -0.03], [1, 1.04, 1]), bola(0.24, c.rambut, [0, y - 0.28, -0.02], [1.05, 0.7, 0.9])]
  }
  if (c.gaya === 'topi') {
    return [
      taruh(warnai(new SphereGeometry(0.285, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), c.rambut), [0, y + 0.03, 0]),
      kotak(0.34, 0.035, 0.22, c.rambut, [0, y + 0.05, 0.3], { r: 0.015 }),
    ]
  }
  const tutup = taruh(warnai(new SphereGeometry(0.285, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2.1), c.rambut), [0, y + 0.02, -0.02])
  if (c.gaya === 'kuncir') return [tutup, bola(0.11, c.rambut, [0, y + 0.02, -0.3], [1, 1.5, 1])]
  if (c.gaya === 'jabrik') {
    return [tutup, ...[-0.12, 0, 0.12].map((x) => bola(0.09, c.rambut, [x, y + 0.27, 0.06], [1, 1.5, 1]))]
  }
  return [tutup]
}

function badan(c) {
  const y = 1.08
  const bagian = [
    taruh(warnai(new CapsuleGeometry(0.2, 0.24, 3, 12), c.baju), [0, 0.62, 0], [0, 0, 0], [1, 1, 0.82]),
    taruh(warnai(new TorusGeometry(0.12, 0.045, 8, 16), c.kerah), [0, 0.86, 0], [Math.PI / 2, 0, 0]),
    bola(0.27, c.kulit, [0, y, 0]),
    bola(0.032, '#17181c', [-0.095, y + 0.02, 0.245]),
    bola(0.032, '#17181c', [0.095, y + 0.02, 0.245]),
    ...rambut(c),
  ]
  if (c.kumis) bagian.push(kotak(0.16, 0.035, 0.04, c.rambut, [0, y - 0.09, 0.255], { r: 0.015 }))
  if (c.kacamata) bagian.push(kotak(0.34, 0.07, 0.03, '#17181c', [0, y + 0.02, 0.262], { r: 0.02 }))
  return gabung(bagian)
}

function lengan(c, papan) {
  const bagian = [
    taruh(warnai(new CapsuleGeometry(0.062, 0.2, 2, 8), c.baju), [0, -0.15, 0]),
    bola(0.068, c.kulit, [0, -0.32, 0]),
  ]
  // Papan catatan di tangan kiri, penanda Kepala Bengkel.
  if (papan) bagian.push(kotak(0.035, 0.3, 0.22, '#f4f1ea', [-0.07, -0.3, 0.02], { r: 0.01 }), kotak(0.04, 0.05, 0.1, '#17181c', [-0.07, -0.17, 0.02], { r: 0.01 }))
  return gabung(bagian)
}

function kaki(c) {
  return gabung([
    taruh(warnai(new CapsuleGeometry(0.08, 0.2, 2, 8), c.celana || c.baju), [0, -0.19, 0]),
    taruh(warnai(new CylinderGeometry(0.095, 0.1, 0.07, 10), '#17181c'), [0, -0.39, 0.03], [0, 0, 0], [1, 1, 1.35]),
  ])
}

export function buatTokoh(id, rupa) {
  const c = rupa || TOKOH[id] || TOKOH.tamu
  const grup = new Group()
  const add = (geo, pos) => {
    const m = new Mesh(geo, mat)
    m.castShadow = true
    const g = new Group()
    g.position.set(...pos)
    g.add(m)
    grup.add(g)
    return g
  }
  const b = add(badan(c), [0, 0, 0])
  const t = {
    grup, badan: b,
    lenganKi: add(lengan(c, c.papan), [-0.25, 0.8, 0]), lenganKa: add(lengan(c), [0.25, 0.8, 0]),
    kakiKi: add(kaki(c), [-0.1, 0.43, 0]), kakiKa: add(kaki(c), [0.1, 0.43, 0]),
  }
  grup.rotation.order = 'YXZ'
  if (c.alat) {
    t.alat = new Mesh(alatTangan(), mat)
    t.alat.visible = false
    t.lenganKa.add(t.alat)
  }
  t.lenganKi.rotation.z = -0.12
  t.lenganKa.rotation.z = 0.12
  return t
}

// gerak: 'diam' | 'jalan' | 'kerja' | 'layan' | 'lambai' | 'duduk'. fase dalam radian, terus bertambah.
// ragam: 'kap' | 'roda' | 'mesin' untuk gerak kerja.
// Berdoa: duduk bersila di lantai dengan kedua tangan menengadah.
const SIKAP = { doa: { badan: 0.06, mundur: 0, kaki: -1.45, lengan: -1.95, turun: 0.36, sila: 0.55 } }
function pasangSikap(t, p, goyang = 0) {
  t.kakiKi.rotation.x = p.kaki
  t.kakiKa.rotation.x = p.kaki
  // Bersila: kedua kaki terbuka ke samping.
  t.kakiKi.rotation.y = -(p.sila || 0)
  t.kakiKa.rotation.y = p.sila || 0
  t.lenganKi.rotation.x = p.lengan + goyang
  t.lenganKa.rotation.x = p.lengan + goyang
  t.badan.rotation.x = p.badan
  t.badan.position.set(0, 0, -p.mundur)
  // Bahu ikut condong bersama badan, supaya lengan tidak tertinggal di udara.
  const by = 0.8 * Math.cos(p.badan)
  const bz = 0.8 * Math.sin(p.badan) - p.mundur
  t.lenganKi.position.set(-0.25, by, bz)
  t.lenganKa.position.set(0.25, by, bz)
  t.turun = p.turun
}

export function gerakkan(t, gerak, fase, ragam) {
  const ayun = Math.sin(fase)
  if (t.turun != null) {
    t.turun = 0
    t.kakiKi.rotation.y = 0
    t.kakiKa.rotation.y = 0
    t.badan.position.z = 0
    t.lenganKi.position.set(-0.25, 0.8, 0)
    t.lenganKa.position.set(0.25, 0.8, 0)
  }
  if (gerak === 'doa') {
    pasangSikap(t, SIKAP.doa, Math.sin(fase * 1.4) * 0.05)
    if (t.alat) t.alat.visible = false
    t.lenganKa.rotation.z = 0.12
    return
  }
  if (gerak === 'jalan') {
    t.kakiKi.rotation.x = ayun * 0.6
    t.kakiKa.rotation.x = -ayun * 0.6
    t.lenganKi.rotation.x = -ayun * 0.5
    t.lenganKa.rotation.x = ayun * 0.5
    t.badan.position.y = Math.abs(Math.cos(fase)) * 0.03
    t.badan.rotation.x = 0
  } else if (gerak === 'kerja') {
    // Membungkuk ke arah mobil, lengan naik-turun bergantian memegang alat.
    const tinggi = ragam === 'mesin' ? -2.4 : -2.0
    t.kakiKi.rotation.x = 0
    t.kakiKa.rotation.x = 0
    t.lenganKi.rotation.x = tinggi + Math.sin(fase * 1.7) * 0.3
    t.lenganKa.rotation.x = tinggi - 0.15 + Math.sin(fase * 1.7 + 2.4) * 0.45
    t.badan.position.y = 0
    t.badan.rotation.x = 0.22 + Math.sin(fase * 0.8) * 0.06
  } else if (gerak === 'jongkok') {
    // Jongkok di dekat roda: badan turun, lengan memutar baut.
    t.kakiKi.rotation.x = -1.25
    t.kakiKa.rotation.x = -1.25
    t.lenganKi.rotation.x = -1.3 + Math.sin(fase * 1.5) * 0.25
    t.lenganKa.rotation.x = -1.5 + Math.sin(fase * 2.2) * 0.35
    t.badan.position.y = -0.2
    t.badan.rotation.x = 0.3
  } else if (gerak === 'tidur') {
    t.kakiKi.rotation.x = 0
    t.kakiKa.rotation.x = 0
    t.lenganKi.rotation.x = 0.1
    t.lenganKa.rotation.x = 0.1
    t.badan.position.y = Math.sin(fase * 0.6) * 0.012
    t.badan.rotation.x = 0
  } else if (gerak === 'raih') {
    // Alarm berbunyi: satu tangan menggapai jam weker.
    t.kakiKi.rotation.x = 0
    t.kakiKa.rotation.x = 0
    t.lenganKi.rotation.x = 0.1
    t.lenganKa.rotation.x = -2.7 + Math.sin(fase * 2) * 0.12
    t.badan.position.y = 0
    t.badan.rotation.x = 0
  } else if (gerak === 'layan') {
    t.kakiKi.rotation.x = 0
    t.kakiKa.rotation.x = 0
    t.lenganKi.rotation.x = -0.95 + Math.sin(fase * 1.3) * 0.12
    t.lenganKa.rotation.x = -1.05 + Math.sin(fase * 1.3 + 1.9) * 0.16
    t.badan.position.y = 0
    t.badan.rotation.x = 0
  } else if (gerak === 'duduk') {
    t.kakiKi.rotation.x = -1.45
    t.kakiKa.rotation.x = -1.45
    t.lenganKi.rotation.x = -0.5
    t.lenganKa.rotation.x = -0.5
    t.badan.position.y = 0
    t.badan.rotation.x = 0
  } else {
    t.kakiKi.rotation.x = 0
    t.kakiKa.rotation.x = 0
    t.lenganKi.rotation.x = 0
    t.lenganKa.rotation.x = 0
    t.badan.position.y = 0
    t.badan.rotation.x = 0
  }
  if (t.alat) t.alat.visible = gerak === 'kerja' || gerak === 'jongkok'
  t.lenganKa.rotation.z = gerak === 'lambai' ? 2.6 + Math.sin(fase * 2) * 0.35 : 0.12
}

// Tokoh berbaring telentang (kepala ke arah -z dari hadapnya, lalu diputar oleh arah).
export function rebahkan(t, ya) {
  t.grup.rotation.x = ya ? -Math.PI / 2 : 0
}

export function buangTokoh(t) {
  t.grup.traverse((o) => { if (o.isMesh) o.geometry.dispose() })
}
