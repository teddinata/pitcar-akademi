// Panggung 3D bengkel: membaca state simulasi lalu menggerakkan mobil, lift, dan orang ke tempatnya.
// Panggung tidak pernah mengubah state. Semua keputusan tetap lewat tombol di panel.
import {
  BoxGeometry, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera,
  Plane, PMREMGenerator, PointLight, Raycaster, RingGeometry, Scene, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { LAJU_JALAN, LORONG_Z, TAMU, TENAGA_LELAH, TITIK, jamAlarm, titikById } from '../bengkelSim'
import { BATAS, BAY_X, BAY_Z, BRIEF, KURSI_MEKANIK, PULAU, JALUR_DALAM, JALUR_MASUK, KURSI, LIFT_X, LIFT_Z, MEJA_PART, MEJA_SA, PINTU_KELUAR, TEPI_KANAN, buatBengkel, slotX, slotZ } from './bengkel3d'
import { LAJUR_SELATAN, LAJUR_UTARA, MASUK_X, buatLingkungan } from './lingkungan3d'
import { aturEnv, aturPantulan, aturPekerjaan, buangMobil, buatMobil } from './mobil3d'
import { BATAS_RUMAH, KASUR, RUMAH_X, buatRumah } from './rumah3d'
import { buangTokoh, buatTokoh, gerakkan, rebahkan, rupaPelanggan } from './tokoh3d'

const HADAP_TITIK = { terima: Math.PI / 2, tunggu: Math.PI * 0.75, lift: Math.PI, gudang: Math.PI, serah: 0 }
const STAF = ['sari', 'yanto', 'anda']
const LIFT_NAIK = 1.0
const LIFT_TURUN = 0.14
// Jalan masuk mobil dari jalan raya ke jalur depan bengkel.
const MASUK = [{ x: MASUK_X, z: LAJUR_SELATAN }, { x: MASUK_X, z: 9.6 }, { x: 14.0, z: JALUR_MASUK }]
// Langit dan cahaya mengikuti jam: [menit, latar/kabut, langit, tanah, kekuatan langit, matahari, kekuatan matahari, pantulan cat].
const SUASANA = [
  [405, '#f6dcba', '#ffe9cf', '#aab2cc', 1.8, '#ffd9a0', 2.0, 0.55],
  [480, '#f6dcb4', '#fff0d8', '#aab6d2', 1.6, '#ffe2b0', 2.3, 0.65],
  [600, '#d6e8f4', '#ffffff', '#a9b9d6', 1.75, '#ffffff', 2.6, 0.7],
  [780, '#dcebf5', '#ffffff', '#a9b9d6', 1.75, '#ffffff', 2.7, 0.7],
  [960, '#f1c79a', '#ffe0c0', '#a9a3b8', 1.6, '#ffc890', 2.5, 0.65],
  [1020, '#e39b6d', '#ffc9a0', '#8b88a6', 1.3, '#ff9a5a', 1.6, 0.45],
  [1050, '#4b5686', '#8e9cd0', '#3b4468', 0.8, '#7f93d6', 0.6, 0.2],
  [1110, '#232a4d', '#6d7cb8', '#2c3459', 0.65, '#6f85d0', 0.5, 0.15],
].map(([m, bg, sky, gnd, hi, sun, si, env]) => ({ m, bg: new Color(bg), sky: new Color(sky), gnd: new Color(gnd), hi, sun: new Color(sun), si, env }))
const MALAM_RUMAH = 1290
const kehalus = (a, b, x) => { const t = jepit((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
// Jenis pekerjaan dari keterangan mobil: kap terbuka, roda dilepas, atau mesin diturunkan.
function jenisKerja(teks = '') {
  if (/mesin/i.test(teks)) return 'mesin'
  if (/\b(rem|kampas|shock|spooring|balancing|roda|setir|ban)\b/i.test(teks)) return 'roda'
  return 'kap'
}
// Perjalanan pagi: motor Kepala Bengkel datang dari jalan raya, masuk lewat jalan masuk, lalu parkir di tepinya.
const RUTE_PAGI = [[46, LAJUR_SELATAN], [MASUK_X + 1.6, LAJUR_SELATAN], [MASUK_X + 0.3, 11.6], [MASUK_X + 0.3, 8.0], [16.55, 5.5]]
const PANJANG_RUTE = RUTE_PAGI.slice(1).map((t, i) => Math.hypot(t[0] - RUTE_PAGI[i][0], t[1] - RUTE_PAGI[i][1]))
const TOTAL_RUTE = PANJANG_RUTE.reduce((a, b) => a + b, 0)
// Dari tempat parkir motor, Kepala Bengkel berjalan lewat halaman depan ke lorong bengkel.
const DARI_PARKIR = [[13.6, 5.7], [12.65, 5.2], [12.65, LORONG_Z]]
// Lantai yang bisa dijalani dengan analog: lorong dan halaman depan lift, ditambah ruang tunggu. [x0, x1, z0, z1]
const AREA_JALAN = [[BATAS.min[0] + 0.5, 12.6, -0.7, 2.5], [8.5, 12.3, -4.3, -0.7], [PULAU.x0 + 0.2, PULAU.batas, 2.5, PULAU.z1 - 0.2], [PULAU.batas, PULAU.x1 - 0.85, 3.5, PULAU.z1 - 0.2]]
const JARAK_MASUK = 1.3
const JARAK_KELUAR = 1.7
// Mode ikut: kamera mendekat ke Kepala Bengkel sampai kira-kira separuh diorama terlihat.
const ZUM_IKUT = 0.56

// Turun satu tingkat setiap kali rata-rata waktu gambar terlalu lama, supaya HP lama tetap lancar.
const MUTU = [{ dpr: 2, bayang: true }, { dpr: 1.5, bayang: true }, { dpr: 1.25, bayang: false }, { dpr: 1, bayang: false }]

const sudutDekat = (dari, ke) => {
  let d = (ke - dari) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return d
}
const jepit = (n, a, b) => Math.max(a, Math.min(b, n))

export function buatPanggung(canvas, { logoUrl, tempel, tenang = false, saatHilang, saatZona, sisi = {} }) {
  const tepi = { atas: 0, bawah: 0, kiri: 0, kanan: 0, ...sisi }
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  let tingkat = 0
  const dprLayar = () => Math.min(window.devicePixelRatio || 1, MUTU[tingkat].dpr)
  renderer.setPixelRatio(dprLayar())

  const scene = new Scene()
  // Latar dan kabut sewarna supaya tepi tanah menyatu dengan cakrawala.
  scene.background = new Color('#f6dcb4')
  scene.fog = new Fog('#f6dcb4', 70, 150)
  const pmrem = new PMREMGenerator(renderer)
  const ruang = new RoomEnvironment()
  const env = pmrem.fromScene(ruang, 0.04).texture
  // Pantulan ruang hanya untuk cat mobil. Bila dipasang di scene, semua benda ikut terang dan bayangan hilang.
  aturPantulan(env)
  ruang.dispose?.()
  pmrem.dispose()

  const langit = new HemisphereLight('#ffffff', '#a9b9d6', 1.75)
  scene.add(langit)
  const matahari = new DirectionalLight('#ffffff', 2.6)
  matahari.castShadow = true
  matahari.shadow.mapSize.set(1024, 1024)
  Object.assign(matahari.shadow.camera, { left: -20, right: 20, top: 10, bottom: -10, near: 1, far: 48 })
  matahari.shadow.camera.updateProjectionMatrix()
  matahari.shadow.bias = -0.0006
  matahari.shadow.normalBias = 0.04
  scene.add(matahari, matahari.target)
  matahari.target.position.set(0.9, 0, 0)

  const bengkel = buatBengkel(logoUrl, () => { kotor = true })
  scene.add(bengkel.grup)
  const lingk = buatLingkungan(logoUrl, () => { kotor = true })
  scene.add(lingk.grup)
  const rumah = buatRumah()
  rumah.grup.position.x = RUMAH_X
  scene.add(rumah.grup)
  // Satu-satunya lampu tambahan: cahaya hangat tanpa bayangan, dipindah antara bengkel dan kamar.
  const cahaya = new PointLight('#ffc878', 0, 22, 1.4)
  cahaya.position.set(0.9, 3.4, -1.2)
  scene.add(cahaya)
  const liftY = LIFT_X.map(() => LIFT_TURUN)

  const kamera = new PerspectiveCamera(24, 1, 1, 700)
  const pusat = new Vector3(0.9, 1.2, 0.25)
  const arahKamera = new Vector3(Math.sin(0.22) * Math.cos(0.62), Math.sin(0.62), Math.cos(0.22) * Math.cos(0.62))
  const kananKamera = new Vector3()
  const atasKamera = new Vector3()
  const buatSudut = (b, geser = 0) => {
    const hasil = []
    for (const x of [b.min[0], b.max[0]]) for (const y of [b.min[1], b.max[1]]) for (const z of [b.min[2], b.max[2]]) hasil.push(new Vector3(x + geser, y, z))
    return hasil
  }
  const sudutBatas = buatSudut(BATAS)
  const sudutRumah = buatSudut(BATAS_RUMAH, RUMAH_X)
  const v3 = new Vector3()
  let lebar = 1
  let tinggi = 1
  // semua: bingkai yang memuat seluruh diorama. kam: posisi kamera saat ini, bergeser halus ke sasarannya.
  const semua = { sasaran: pusat.clone(), jarak: 60 }
  const dalamRumah = { sasaran: new Vector3(RUMAH_X, 1.2, 0), jarak: 60 }
  let mode = 'bengkel'
  const kam = { sasaran: pusat.clone(), jarak: 60 }
  const ikutSasaran = new Vector3()
  let ikut = false
  let kameraLompat = true
  // Kendali kamera pemain: zum (di atas 1 menjauh) dan geseran sasaran di lantai.
  let zum = 1
  const geserKam = new Vector3()
  const sasaranAkhir = new Vector3()
  const majuLantai = new Vector3()
  let tengahY = 0
  let tengahX = 0

  function pasangKamera(sasaran, jarak) {
    kamera.position.copy(sasaran).addScaledVector(arahKamera, jarak)
    kamera.lookAt(sasaran)
    kamera.updateMatrixWorld()
  }

  function muat(sasaran, jarak, sudut) {
    pasangKamera(sasaran, jarak)
    const k = { x0: 1, x1: -1, y0: 1, y1: -1 }
    for (const s of sudut) {
      v3.copy(s).project(kamera)
      k.x0 = Math.min(k.x0, v3.x)
      k.x1 = Math.max(k.x1, v3.x)
      k.y0 = Math.min(k.y0, v3.y)
      k.y1 = Math.max(k.y1, v3.y)
    }
    return k
  }

  function ukuran(w, h, lompat = true) {
    lebar = Math.max(1, w)
    tinggi = Math.max(1, h)
    renderer.setPixelRatio(dprLayar())
    renderer.setSize(lebar, tinggi, false)
    kamera.aspect = lebar / tinggi
    kamera.updateProjectionMatrix()
    // Cari jarak terdekat yang masih memuat seluruh diorama, lalu geser sasaran sampai bingkainya di tengah.
    // Kendali layar menutupi tepi atas dan bawah, jadi bingkainya hanya ruang di antaranya.
    const ruangY = Math.max(0.6, 2 - (2 * (tepi.atas + tepi.bawah)) / tinggi) * 0.96
    // Kartu yang menepi di kiri atau kanan menyisakan sisi sebelahnya untuk diorama.
    const ruangX = Math.max(0.5, 1 - (tepi.kiri + tepi.kanan) / lebar) * 1.92
    tengahY = (tepi.bawah - tepi.atas) / tinggi
    tengahX = (tepi.kiri - tepi.kanan) / lebar
    for (const [bingkai, awal, sudut] of [[semua, pusat, sudutBatas], [dalamRumah, new Vector3(RUMAH_X, 1.2, 0), sudutRumah]]) {
      const sasaran = bingkai.sasaran.copy(awal)
      let jarak = 60
      for (let putaran = 0; putaran < 6; putaran++) {
        let dekat = 8
        let jauh = 150
        for (let i = 0; i < 16; i++) {
          const tengah = (dekat + jauh) / 2
          const k = muat(sasaran, tengah, sudut)
          if (Math.max((k.x1 - k.x0) / ruangX, (k.y1 - k.y0) / ruangY) > 1) dekat = tengah
          else jauh = tengah
        }
        jarak = jauh
        const k = muat(sasaran, jarak, sudut)
        if (putaran === 5) break
        const setengahTinggi = Math.tan((kamera.fov * Math.PI) / 360) * jarak
        kananKamera.setFromMatrixColumn(kamera.matrixWorld, 0)
        atasKamera.setFromMatrixColumn(kamera.matrixWorld, 1)
        sasaran.addScaledVector(kananKamera, ((k.x0 + k.x1) / 2 - tengahX) * setengahTinggi * kamera.aspect)
        sasaran.addScaledVector(atasKamera, ((k.y0 + k.y1) / 2 - tengahY) * setengahTinggi)
      }
      bingkai.jarak = jarak
    }
    // Kabut mulai di luar diorama, jadi hanya tanah yang jauh yang memudar ke warna langit.
    // Garis atas layar jatuh di tanah pada jarak sekitar 1,46 kali jarak kamera; kabut sudah penuh sebelum itu.
    scene.fog.near = semua.jarak + 12
    scene.fog.far = Math.max(semua.jarak + 20, semua.jarak * 1.38)
    kameraLompat = kameraLompat || lompat
    // Pengukuran di atas meminjam kamera dan berakhir di bingkai kamar; kembalikan ke tempatnya semula.
    pasangKamera(kam.sasaran, kam.jarak)
    kotor = true
  }

  function majuKamera(ms) {
    const anda = tokoh.get('anda')
    const bingkai = mode === 'rumah' ? dalamRumah : semua
    let sasaran = bingkai.sasaran
    let jarak = bingkai.jarak
    if (perjalanan) {
      const m = lingk.motor.position
      sasaran = ikutSasaran.set(Math.min(m.x, perjalanan.kendali ? 46 : 17.5), 1.0, Math.min(m.z, 9.5) - 1.2)
      jarak = semua.jarak * (kamera.aspect < 0.7 ? 0.5 : 0.62)
    } else if (mode === 'bengkel' && ikut && anda) {
      sasaran = ikutSasaran.set(jepit(anda.x, BATAS.min[0] + 3, 8), 1.0, jepit(anda.z + 0.5, -1.8, 3.6))
      // Layar tegak hanya dibatasi lebarnya, jadi kamera boleh lebih dekat supaya orang dan mobil tetap besar.
      jarak = semua.jarak * (kamera.aspect < 0.7 ? ZUM_IKUT * 0.82 : ZUM_IKUT)
      atasKamera.setFromMatrixColumn(kamera.matrixWorld, 1)
      sasaran.addScaledVector(atasKamera, -tengahY * Math.tan((kamera.fov * Math.PI) / 360) * jarak)
    }
    if (!perjalanan && mode === 'rumah' && kamera.aspect < 0.7) {
      // Di layar tegak kartu alarm menutup separuh bawah, jadi kamar digeser ke separuh atas.
      jarak = bingkai.jarak * 1.2
      atasKamera.setFromMatrixColumn(kamera.matrixWorld, 1)
      // Saat pagi keterangan ada di atas, jadi kamar justru digeser ke separuh bawah.
      sasaran = ikutSasaran.copy(bingkai.sasaran).addScaledVector(atasKamera, (pagi ? 0.45 : -0.6) * Math.tan((kamera.fov * Math.PI) / 360) * jarak)
    }
    if (!perjalanan && mode === 'bengkel') {
      sasaran = sasaranAkhir.copy(sasaran).add(geserKam)
      jarak *= zum
    }
    const selisih = kam.sasaran.distanceToSquared(sasaran) + (kam.jarak - jarak) ** 2
    if (!kameraLompat && selisih < 1e-5) return false
    const k = tenang || kameraLompat ? 1 : 1 - Math.exp(-ms * 0.0042)
    kam.sasaran.lerp(sasaran, k)
    kam.jarak += (jarak - kam.jarak) * k
    kameraLompat = false
    pasangKamera(kam.sasaran, kam.jarak)
    return true
  }

  const matSorot = new MeshBasicMaterial({ color: '#ffe14d' })
  const sorotMesh = new Mesh(new RingGeometry(1.5, 1.72, 40), matSorot)
  sorotMesh.rotation.x = -Math.PI / 2
  sorotMesh.visible = false
  scene.add(sorotMesh)
  let idSorot = null

  // Cincin merah di kaki Kepala Bengkel dan di titik yang sedang ia tuju.
  const matAnda = new MeshBasicMaterial({ color: '#b70000' })
  const geoCincin = new RingGeometry(0.5, 0.62, 32)
  const cincinTuju = new Mesh(geoCincin, matAnda)
  cincinTuju.rotation.x = -Math.PI / 2
  cincinTuju.visible = false
  scene.add(cincinTuju)

  const matSentuh = new MeshBasicMaterial({ visible: false })
  const mobil = new Map()
  const tokoh = new Map()
  let kotor = true
  let tempo = 0
  let sapa = false
  let menitKini = 480
  // Keadaan adegan dari state: di rumah (pagi atau malam), atau brief pagi yang sedang berjalan.
  let modeRumah = false
  let malamRumah = false
  let menitAlarm = 405
  let menitBrief = null
  let lampuRumahTarget = 0
  let waktuRumah = 0
  let alarmBunyi = false
  let stateAkhir = null
  let perjalanan = null
  // Pagi: pemain bangun, berjalan sendiri ke luar kamar, lalu mengendarai motornya. luarRumah menahan adegan di jalan
  // selama mesin masih berfase rumah.
  let pagi = null
  // Tahajud: 'doa' berarti duduk bersila di atas karpet kamar, menghadap kiblat (dinding kiri).
  let ibadah = null
  let luarRumah = false
  const PINTU = [RUMAH_X + 1.6, 3.5]
  // Analog: arah dorong di layar (x ke kanan, y ke atas), panjangnya paling banyak 1.
  const analog = { x: 0, y: 0 }
  let bolehAnalog = false
  let lambatAnalog = 1
  let zonaKini

  function slotBebas() {
    const pakai = new Set([...mobil.values()].filter((a) => a.tempat === 'slot').map((a) => a.slot))
    let i = 0
    while (pakai.has(i)) i++
    return i
  }

  function rute(a, tempat, m) {
    const dariLift = a.diLift != null
    if (dariLift) a.turun = true
    const awal = dariLift ? [{ x: LIFT_X[a.diLift], z: JALUR_DALAM }] : a.z > JALUR_DALAM + 0.5 && tempat !== 'keluar' ? [{ x: a.x, z: JALUR_DALAM }] : []
    a.slot = null
    if (tempat === 'lift') {
      a.jalur = [...awal, { x: LIFT_X[m.lift], z: JALUR_DALAM }, { x: LIFT_X[m.lift], z: LIFT_Z, mundur: true, lift: m.lift }]
    } else if (tempat === 'slot') {
      a.slot = slotBebas()
      const x = slotX(a.slot)
      a.jalur = [...awal, { x, z: JALUR_DALAM }, { x, z: slotZ(a.slot), mundur: true }]
    } else if (tempat === 'bay') {
      a.jalur = [...awal, { x: BAY_X[m.bay], z: JALUR_DALAM }, { x: BAY_X[m.bay], z: BAY_Z, bay: true }]
    } else {
      // Dari petak serah terima mobil langsung maju ke jalur depan. Dari tempat lain lewat celah di kiri kantor.
      const lewat = a.x > 8 ? [] : [...awal, { x: 6.5, z: JALUR_DALAM }, { x: 6.5, z: JALUR_MASUK }]
      // Mobil yang sudah diserahkan keluar lewat jalan masuk, belok ke jalan raya, lalu pergi jauh.
      a.jalur = [...lewat, { x: a.x > 8 ? a.x : 6.5, z: JALUR_MASUK }, { x: MASUK_X, z: JALUR_MASUK }, { x: MASUK_X, z: 9.6 }, { x: MASUK_X + 1.8, z: LAJUR_UTARA }, { x: 48, z: LAJUR_UTARA, hilang: true, jauh: true }]
    }
    if (tenang) lompat(a)
  }

  // Tanpa animasi: langsung ke ujung rute.
  function lompat(a) {
    const akhir = a.jalur[a.jalur.length - 1]
    if (!akhir) return
    a.x = akhir.x
    a.z = akhir.z
    a.arah = akhir.lift != null || akhir.bay ? -Math.PI / 2 : Math.PI / 2
    a.jalur = []
    a.turun = false
    a.diLift = akhir.lift ?? null
    a.skala = 1
    if (akhir.hilang) a.pergi = true
  }

  function aktorMobil(m) {
    const grup = buatMobil(m)
    const u = grup.userData
    const sentuh = new Mesh(new BoxGeometry(u.panjang + 0.5, u.tinggi + 0.5, u.lebar + 0.6), matSentuh)
    sentuh.position.y = u.tinggi / 2
    sentuh.userData.id = m.id
    grup.add(sentuh)
    scene.add(grup)
    const a = { id: m.id, grup, sentuh, x: 32, z: LAJUR_SELATAN, y: 0, skala: tenang ? 1 : 0, arah: Math.PI, jalur: [], slot: null, tempat: null, lift: null, bay: null, diLift: null, turun: false, tinggi: u.tinggi, jenis: 'kap', modeTampil: null }
    mobil.set(m.id, a)
    return a
  }

  function aktorTokoh(id, [x, z], rupa) {
    const t = buatTokoh(id, rupa)
    scene.add(t.grup)
    const a = { id, t, x, z, arah: 0, jalur: [], tx: x, tz: z, hadap: 0, akhir: 'diam', gerak: 'diam', fase: tokoh.size * 1.7, laju: 2.6, ikutTempo: false, kerja: false, pergi: false, kursi: null, tungguMobil: null, pose: null, rebah: false, y0: 0, ragam: null }
    tokoh.set(id, a)
    return a
  }

  function hapusTokoh(a) {
    scene.remove(a.t.grup)
    buangTokoh(a.t)
    tokoh.delete(a.id)
  }

  // Menentukan tujuan seorang tokoh. Jalan jauh lewat lorong di depan lift supaya tidak menembus dinding.
  function arahkan(a, [x, z], hadap, { lorong = false, akhir = 'diam', seketika = false } = {}) {
    a.hadap = hadap
    a.akhir = akhir
    if (a.tx !== x || a.tz !== z) {
      a.tx = x
      a.tz = z
      a.jalur = [[x, z]]
      if (lorong && Math.abs(a.x - x) > 1.2) {
        a.jalur.unshift([x, LORONG_Z])
        if (Math.abs(a.z - LORONG_Z) > 0.2) a.jalur.unshift([a.x, LORONG_Z])
      }
    }
    if (seketika || tenang) {
      a.x = x
      a.z = z
      a.arah = hadap
      a.jalur = []
      a.tungguMobil = null
      a.t.grup.visible = !a.pergi
    }
  }

  const sisaJalur = (a) => {
    let [x, z] = [a.x, a.z]
    let total = 0
    for (const [tx, tz] of a.jalur) { total += Math.hypot(tx - x, tz - z); x = tx; z = tz }
    return total
  }

  function syncMobil(s, seketika) {
    const ada = new Set()
    for (const m of s.mobil) {
      ada.add(m.id)
      const tempat = m.status === 'diserahkan' ? 'keluar' : m.lift != null ? 'lift' : m.bay != null ? 'bay' : 'slot'
      let a = mobil.get(m.id)
      if (!a) {
        if (tempat === 'keluar') continue
        a = aktorMobil(m)
        a.tempat = tempat
        a.lift = m.lift
        a.bay = m.bay
        if (tempat === 'slot') {
          a.slot = slotBebas()
          a.jalur = [...MASUK, { x: slotX(a.slot), z: JALUR_MASUK }, { x: slotX(a.slot), z: slotZ(a.slot) }]
        } else if (tempat === 'lift') a.jalur = [...MASUK, { x: LIFT_X[m.lift], z: JALUR_MASUK }, { x: LIFT_X[m.lift], z: JALUR_DALAM }, { x: LIFT_X[m.lift], z: LIFT_Z, mundur: true, lift: m.lift }]
        else a.jalur = [{ x: BAY_X[m.bay], z: BAY_Z, bay: true }]
        if (seketika || tenang) lompat(a)
      } else if (a.tempat !== tempat || (tempat === 'lift' && a.lift !== m.lift) || (tempat === 'bay' && a.bay !== m.bay)) {
        a.tempat = tempat
        a.lift = m.lift
        a.bay = m.bay
        rute(a, tempat, m)
      }
      a.status = m.status
      a.jenis = jenisKerja(m.kerja)
    }
    for (const [id, a] of mobil) if (!ada.has(id)) hapusMobil(a)
  }

  const pingsanKini = (s) => s.diri.pingsanSampai != null && s.menit < s.diri.pingsanSampai
  const briefBerjalan = (s) => s.fase === 'brief' || (s.diri.absen && !pingsanKini(s) && !!s.diri.brief?.length && s.menit < s.diri.kembali)

  function syncMekanik(s, seketika) {
    s.mekanik.forEach((k, i) => {
      const kursi = KURSI_MEKANIK[i % KURSI_MEKANIK.length]
      const a = tokoh.get(k.id) || aktorTokoh(k.id, kursi)
      a.kursi = i % KURSI_MEKANIK.length
      const kerja = s.mobil.find((m) => m.status === 'dikerjakan' && m.mekanik.includes(k.id))
      a.kerja = false
      a.kumpul = !kerja
      a.pergi = k.status === 'izin'
      if (a.pergi) arahkan(a, PINTU_KELUAR, 0, { lorong: true, seketika })
      else if (briefBerjalan(s)) {
        // Brief pagi: setengah lingkaran di area brief, menghadap Kepala Bengkel dan papan tulis.
        const n = Math.max(1, s.mekanik.length - 1)
        const sudut = (i / n - 0.5) * 1.9
        const x = BRIEF.anda[0] + BRIEF.jari * Math.sin(sudut)
        const z = BRIEF.anda[1] + BRIEF.jari * 1.1 * Math.cos(sudut)
        arahkan(a, [x, z], Math.atan2(BRIEF.anda[0] - x, BRIEF.anda[1] - z), { lorong: true, seketika })
      } else if (kerja) {
        const sisi = kerja.mekanik.indexOf(k.id) === 0 ? -1 : 1
        // Berdiri di dekat bagian yang dikerjakan: depan untuk kap, tengah untuk roda.
        const jenis = jenisKerja(kerja.kerja)
        const geserZ = jenis === 'roda' ? 0 : jenis === 'mesin' ? 0.95 : 1.15
        arahkan(a, [LIFT_X[kerja.lift] + sisi * 0.98, LIFT_Z + geserZ], -sisi * Math.PI / 2, { lorong: true, seketika })
        a.kerja = true
        a.idMobil = kerja.id
      } else arahkan(a, [kursi[0], kursi[1]], kursi[2], { lorong: true, akhir: 'duduk', seketika })
    })
  }

  function syncStaf(s, seketika) {
    const sari = tokoh.get('sari') || aktorTokoh('sari', MEJA_SA.sa)
    const diserahkan = s.mobil.find((m) => m.status === 'serah' && m.pelayan === 'sa')
    const menyambut = s.mobil.some((m) => m.status === 'terima' && m.pelayan === 'sa')
    if (diserahkan) arahkan(sari, [BAY_X[diserahkan.bay] - 0.98, BAY_Z - 0.4], Math.PI / 2, { akhir: 'layan', seketika })
    else arahkan(sari, MEJA_SA.sa, -Math.PI / 2, { akhir: menyambut ? 'layan' : 'diam', seketika })

    const yanto = tokoh.get('yanto') || aktorTokoh('yanto', MEJA_PART.admin)
    const sibuk = s.gudang.antre.length > 0
    if (sibuk && s.gudang.sisa > 3) arahkan(yanto, MEJA_PART.rak, Math.PI, { akhir: 'kerja', seketika })
    else arahkan(yanto, MEJA_PART.admin, 0, { akhir: sibuk ? 'layan' : 'diam', seketika })

    const kb = s.kabeng
    const t = titikById(kb.tuju || kb.di)
    const anda = tokoh.get('anda') || aktorTokoh('anda', [t.x, t.z])
    if (perjalanan) return
    let dariRumah = false
    if (!anda.cincin) {
      anda.cincin = new Mesh(geoCincin, matAnda)
      anda.cincin.rotation.x = -Math.PI / 2
      anda.cincin.position.y = 0.1
      anda.t.grup.add(anda.cincin)
    }
    if (modeRumah && pagi) { bolehAnalog = false; return }
    if (modeRumah) {
      // Di rumah: berbaring di kasur (alarm pagi atau sudah tidur), atau duduk di tepi kasur (malam sebelum tidur).
      if (ibadah && s.fase === 'rumah') {
        Object.assign(anda, { pose: ibadah, rebah: false, y0: 0.04, x: RUMAH_X + 0.5, z: 0.5, tx: NaN, tz: NaN, arah: -Math.PI / 2, hadap: -Math.PI / 2, jalur: [] })
        anda.t.grup.visible = true
        anda.cincin.visible = false
        cincinTuju.visible = false
        bolehAnalog = false
        return
      }
      const duduk = malamRumah && s.diri.tidur == null
      const k = duduk ? KASUR.duduk : KASUR.baring
      Object.assign(anda, { pose: duduk ? 'duduk' : s.fase === 'rumah' ? 'raih' : 'tidur', rebah: !duduk, y0: k.y, x: RUMAH_X + k.x, z: k.z, tx: RUMAH_X + k.x, tz: k.z, arah: k.arah, hadap: k.arah, jalur: [] })
      anda.t.grup.visible = true
      anda.cincin.visible = false
      cincinTuju.visible = false
      bolehAnalog = false
      return
    }
    if (anda.pose) { Object.assign(anda, { pose: null, rebah: false, y0: 0 }); anda.cincin.visible = true; dariRumah = true }
    // Di jalan atau sedang istirahat: Kepala Bengkel tidak ada di lantai bengkel. Saat brief ia berdiri di depan mekanik.
    const lagiBrief = briefBerjalan(s)
    anda.t.grup.visible = !(s.diri.absen || s.diri.rehat) || lagiBrief
    // Pingsan: ia tergeletak di tempat terakhirnya sampai siuman.
    if (pingsanKini(s)) { Object.assign(anda, { pose: 'tidur', rebah: true, y0: 0.15, jalur: [], tx: NaN, tz: NaN, pingsan: true }); anda.t.grup.visible = true }
    else if (anda.pingsan) Object.assign(anda, { pose: null, rebah: false, y0: 0, pingsan: false })
    bolehAnalog = !lagiBrief && s.fase === 'kerja' && !s.diri.absen && !s.diri.rehat && !s.kejadian && !s.tutup && !s.selesai
    lambatAnalog = s.diri.tenaga <= 0 ? 2 : s.diri.tenaga < TENAGA_LELAH ? 1.5 : 1
    zonaKini = kb.tuju ? undefined : kb.lepas ? null : kb.di
    const didorong = bolehAnalog && (analog.x !== 0 || analog.y !== 0)
    const diam = seketika || dariRumah
    if (lagiBrief) arahkan(anda, BRIEF.anda, 0, { lorong: true, seketika: diam })
    else if (kb.lepas && diam) {
      // Dimuat ulang saat sedang berjalan bebas: posisinya tidak disimpan, jadi ia kembali ke titik terakhirnya.
      arahkan(anda, [t.x, t.z], HADAP_TITIK[t.id], { seketika: true })
      queueMicrotask(() => saatZona?.(kb.di))
    } else if (!didorong && !kb.lepas) arahkan(anda, [t.x, t.z], HADAP_TITIK[t.id], { lorong: true, seketika: diam })
    // Selama jam berjalan, langkahnya diatur supaya tiba tepat saat mesin simulasi menyatakan ia sampai.
    anda.ikutTempo = !!kb.tuju && !s.kejadian
    anda.laju = anda.ikutTempo ? Math.max(1.2, sisaJalur(anda) / Math.max(1, kb.sisa)) : 6
    cincinTuju.visible = !!kb.tuju && !lagiBrief
    if (kb.tuju) cincinTuju.position.set(t.x, 0.085, t.z)
  }

  function syncPelanggan(s, seketika) {
    const tamu = TAMU[s.kejadian]
    const antreSA = s.mobil.filter((m) => m.status === 'datang')
    const dipakai = new Set([...tokoh.values()].filter((a) => a.kursi != null && !a.pergi).map((a) => a.kursi))
    const perlu = new Set()
    const orang = [...s.mobil]
    if (tamu && !s.mobil.some((m) => m.id === tamu.id)) orang.push({ ...tamu, status: 'tamu' })

    for (const m of orang) {
      const kunci = 'p:' + m.id
      let a = tokoh.get(kunci)
      const diserahkan = m.status === 'serah' && m.sisaSerah != null
      const diTempat = ['tamu', 'datang', 'terima'].includes(m.status) || diserahkan || (m.tunggu && m.status !== 'diserahkan')
      if (m.status === 'diserahkan') continue
      perlu.add(kunci)
      if (!a) {
        if (!diTempat) continue
        const kendaraan = mobil.get(m.id)
        const baruDatang = m.status === 'datang' && kendaraan && kendaraan.jalur.length > 0 && !seketika && !tenang
        a = aktorTokoh(kunci, kendaraan && m.status !== 'tamu' && !diserahkan ? [kendaraan.x + 0.9, 2.2] : PINTU_KELUAR, rupaPelanggan(m))
        if (baruDatang) { a.tungguMobil = m.id; a.t.grup.visible = false }
      }
      if (!diTempat) {
        // Pelanggan yang menitipkan mobil pulang dulu, lalu kembali saat serah terima.
        if (!a.pergi) { a.pergi = true; a.kursi = null }
        arahkan(a, PINTU_KELUAR, 0, { lorong: true, seketika })
        continue
      }
      a.pergi = false
      if (!a.tungguMobil) a.t.grup.visible = true
      if (m.status === 'tamu') arahkan(a, MEJA_SA.kabeng, Math.PI * 0.6, { lorong: true, seketika })
      else if (m.status === 'datang') arahkan(a, MEJA_SA.antre[Math.min(antreSA.indexOf(m), MEJA_SA.antre.length - 1)], Math.PI / 2, { lorong: true, seketika })
      else if (m.status === 'terima') arahkan(a, m.pelayan === 'kabeng' ? MEJA_SA.kabeng : MEJA_SA.depan, m.pelayan === 'kabeng' ? Math.PI * 0.6 : Math.PI / 2, { lorong: true, seketika })
      else if (diserahkan) { a.kursi = null; arahkan(a, [BAY_X[m.bay] + 0.98, BAY_Z - 0.2], -Math.PI / 2, { lorong: true, seketika }) } else {
        if (a.kursi == null) {
          let i = 0
          while (dipakai.has(i)) i++
          a.kursi = i
          dipakai.add(i)
        }
        const k = KURSI[a.kursi]
        if (k) arahkan(a, [k[0], k[1] + (k[2] ? 0 : 0.32)], k[2], { lorong: true, akhir: 'duduk', seketika })
        else arahkan(a, [8.6 + (a.kursi - KURSI.length) * 0.8, -1.9], Math.PI, { lorong: true, seketika })
      }
    }
    for (const a of [...tokoh.values()]) {
      if (!a.id.startsWith('p:') || perlu.has(a.id)) continue
      // Mobilnya sudah diserahkan: pelanggan pergi bersama mobilnya. Tamu yang ditolak berjalan pulang.
      if (s.mobil.some((m) => 'p:' + m.id === a.id) || seketika || tenang) { hapusTokoh(a); continue }
      a.pergi = true
      a.hapusSaatTiba = true
      arahkan(a, PINTU_KELUAR, 0, { lorong: true })
    }
  }

  function sync(s, { seketika = false } = {}) {
    stateAkhir = s
    menitKini = s.menit
    // Pratinjau sampul (belum dimulai) tetap menampilkan bengkel; kamar hanya untuk permainan yang berjalan.
    if (s.fase !== 'rumah') { luarRumah = false; pagi = null }
    const baru = s.dimulai != null && !luarRumah && (s.fase === 'rumah' || s.fase === 'usai' || (s.selesai && s.diri.tidur == null && s.diri.tibaRumah != null))
    if (baru !== modeRumah) {
      modeRumah = baru
      mode = baru ? 'rumah' : 'bengkel'
      kameraLompat = kameraLompat || seketika || tenang
      pusatSinar(baru ? RUMAH_X : (BATAS.min[0] + BATAS.max[0]) / 2)
    }
    malamRumah = s.fase === 'usai' || s.selesai
    if (!perjalanan) {
      // Motor terparkir selama Kepala Bengkel ada di bengkel.
      if (s.dimulai != null && !modeRumah && (!s.diri.absen || pingsanKini(s) || !!s.diri.brief?.length)) pasangMotor(TOTAL_RUTE)
      else lingk.motor.visible = false
    }
    menitAlarm = jamAlarm(s)
    menitBrief = s.fase === 'brief' ? s.diri.tiba : null
    alarmBunyi = modeRumah && s.fase === 'rumah' && !pagi && !ibadah
    lampuRumahTarget = !modeRumah ? 0 : !malamRumah ? 0 : s.diri.tidur == null ? 1 : 0.12
    rumah.aturJam(menitAlarm)
    suasanaBaru(seketika)
    syncMobil(s, seketika)
    syncMekanik(s, seketika)
    syncStaf(s, seketika)
    syncPelanggan(s, seketika)
    kotor = true
  }

  function hapusMobil(a) {
    scene.remove(a.grup)
    a.sentuh.geometry.dispose()
    mobil.delete(a.id)
    if (idSorot === a.id) sorot(null)
  }

  function sorot(id) {
    idSorot = id
    sorotMesh.visible = !!id && mobil.has(id)
    kotor = true
  }

  // ---- langit dan cahaya: dihitung dari jam (atau dari adegan rumah), lalu digeser halus ke sasarannya.
  const nyala = () => ({ bg: new Color(), sky: new Color(), gnd: new Color(), sun: new Color(), hi: 1, si: 1, env: 0.7, siang: 1, lb: 0, lr: 0 })
  const alvo = nyala()
  const kini = nyala()
  let suasanaLompat = true
  let sinarX = 0.9
  let fMatahari = 0
  const warnaBeda = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b)

  function posisiMatahari() {
    matahari.target.position.set(sinarX, 0, 0)
    matahari.position.set(sinarX - 8.9 + fMatahari * 18, 9 + (1 - Math.abs(fMatahari * 2 - 1)) * 4, 7.5)
  }
  function pusatSinar(x) {
    sinarX = x
    posisiMatahari()
  }

  const menitSuasana = () => (modeRumah ? (malamRumah ? MALAM_RUMAH : menitAlarm) : menitBrief ?? menitKini)

  function suasanaBaru(lompat) {
    const m = menitSuasana()
    let i = 0
    while (i < SUASANA.length - 2 && m >= SUASANA[i + 1].m) i++
    const a = SUASANA[i]
    const b = SUASANA[i + 1]
    const u = jepit((m - a.m) / (b.m - a.m), 0, 1)
    for (const k of ['bg', 'sky', 'gnd', 'sun']) alvo[k].copy(a[k]).lerp(b[k], u)
    for (const k of ['hi', 'si', 'env']) alvo[k] = a[k] + (b[k] - a[k]) * u
    alvo.siang = 1 - kehalus(1005, 1050, m)
    alvo.lb = modeRumah ? 0 : kehalus(990, 1050, m)
    alvo.lr = lampuRumahTarget
    fMatahari = jepit((m - 480) / 540, 0, 1)
    posisiMatahari()
    if (lompat || tenang) suasanaLompat = true
    kotor = true
  }

  function terapkanSuasana() {
    scene.background.copy(kini.bg)
    scene.fog.color.copy(kini.bg)
    langit.color.copy(kini.sky)
    langit.groundColor.copy(kini.gnd)
    langit.intensity = kini.hi
    matahari.color.copy(kini.sun)
    matahari.intensity = kini.si
    aturEnv(kini.env)
    bengkel.aturLampu(kini.lb)
    lingk.aturLampu(kini.lb)
    rumah.aturCahaya(kini.lr, kini.siang, kini.bg)
    cahaya.position.set(modeRumah ? RUMAH_X - 0.9 : 0.9, modeRumah ? 2.0 : 3.4, modeRumah ? -2.0 : -1.2)
    cahaya.intensity = modeRumah ? kini.lr * 9 : kini.lb * 14
  }

  // Mengembalikan true selama suasana masih bergeser (adegan perlu digambar ulang).
  function langkahSuasana(dt) {
    const beda = warnaBeda(kini.bg, alvo.bg) + warnaBeda(kini.sky, alvo.sky) + warnaBeda(kini.gnd, alvo.gnd) + warnaBeda(kini.sun, alvo.sun)
      + Math.abs(kini.hi - alvo.hi) + Math.abs(kini.si - alvo.si) + Math.abs(kini.env - alvo.env) + Math.abs(kini.lb - alvo.lb) + Math.abs(kini.lr - alvo.lr) + Math.abs(kini.siang - alvo.siang)
    if (beda === 0 && !suasanaLompat) return false
    const k = suasanaLompat || beda < 0.004 ? 1 : 1 - Math.exp(-dt * 3)
    suasanaLompat = false
    for (const n of ['bg', 'sky', 'gnd', 'sun']) kini[n].lerp(alvo[n], k)
    for (const n of ['hi', 'si', 'env', 'siang', 'lb', 'lr']) kini[n] += (alvo[n] - kini[n]) * k
    terapkanSuasana()
    return true
  }

  function aturWaktu(menit) {
    menitKini = menit
    bengkel.aturJam(menit)
    suasanaBaru(false)
  }

  function majuMobil(a, dt) {
    if (a.turun) {
      if (liftY[a.diLift] <= LIFT_TURUN + 0.01) { a.turun = false; a.diLift = null } else return true
    }
    // Mobil muncul dan pergi seperti mainan yang ditaruh dan diangkat dari diorama.
    if (a.mengecil) {
      a.skala = Math.max(0, a.skala - dt * 5)
      if (a.skala <= 0) a.pergi = true
      return true
    }
    let tumbuh = false
    if (a.skala < 1) { a.skala = Math.min(1, a.skala + dt * 4); tumbuh = true }
    const tuju = a.jalur[0]
    if (!tuju) return tumbuh
    const dx = tuju.x - a.x
    const dz = tuju.z - a.z
    const jarak = Math.hypot(dx, dz)
    const langkah = 5.2 * dt
    if (jarak > 0.001) {
      const hadap = Math.atan2(-dz, dx) + (tuju.mundur ? Math.PI : 0)
      a.arah += sudutDekat(a.arah, hadap) * Math.min(1, dt * 9)
    }
    if (jarak <= langkah) {
      a.x = tuju.x
      a.z = tuju.z
      a.jalur.shift()
      if (tuju.lift != null) a.diLift = tuju.lift
      if (tuju.jauh) a.pergi = true
      else if (tuju.hilang) a.mengecil = true
    } else {
      a.x += (dx / jarak) * langkah
      a.z += (dz / jarak) * langkah
    }
    return true
  }

  function majuTokoh(a, dt, dtAsli) {
    if (a.tungguMobil) {
      // Pelanggan baru terlihat setelah mobilnya selesai parkir, lalu berjalan dari sisi mobilnya.
      const kendaraan = mobil.get(a.tungguMobil)
      if (kendaraan && kendaraan.jalur.length) return false
      if (kendaraan) { a.x = kendaraan.x + 0.9; a.z = kendaraan.z - 1.3 }
      a.tungguMobil = null
      a.t.grup.visible = true
      a.jalur = [[a.x, LORONG_Z], [a.tx, LORONG_Z], [a.tx, a.tz]]
    }
    if (a.analog) {
      a.t.grup.position.set(a.x, 0, a.z)
      a.t.grup.rotation.y = a.arah
      rebahkan(a.t, false)
      a.gerak = 'jalan'
      gerakkan(a.t, 'jalan', a.fase)
      return true
    }
    if (a.pose) {
      // Adegan rumah: tidak berjalan, hanya berbaring atau duduk di kasur.
      a.t.grup.position.set(a.x, a.y0, a.z)
      a.t.grup.rotation.y = a.arah
      rebahkan(a.t, a.rebah)
      const sembah = a.pose === 'doa'
      if (a.pose === 'raih' && !tenang) a.fase += dtAsli * 6
      if (sembah && !tenang) a.fase += dtAsli
      a.gerak = a.pose
      gerakkan(a.t, a.gerak, a.fase)
      if (sembah) a.t.grup.position.y = a.y0 - (a.t.turun || 0)
      return (a.pose === 'raih' || sembah) && !tenang
    }
    const waktu = a.id === 'anda' ? dtAsli * (a.ikutTempo ? tempo : 1) : dt
    const tuju = a.jalur[0]
    let bergerak = false
    if (tuju) {
      const dx = tuju[0] - a.x
      const dz = tuju[1] - a.z
      const jarak = Math.hypot(dx, dz)
      const langkah = a.laju * waktu
      if (jarak <= langkah) {
        a.x = tuju[0]
        a.z = tuju[1]
        a.jalur.shift()
      } else if (langkah > 0) {
        a.x += (dx / jarak) * langkah
        a.z += (dz / jarak) * langkah
        a.arah += sudutDekat(a.arah, Math.atan2(dx, dz)) * Math.min(1, waktu * 10)
      }
      a.gerak = langkah > 0 ? 'jalan' : 'diam'
      a.fase += waktu * 11
      bergerak = langkah > 0
    } else {
      if (a.pergi) {
        a.t.grup.visible = false
        if (a.hapusSaatTiba) { hapusTokoh(a); return true }
      }
      const selisih = sudutDekat(a.arah, a.hadap)
      a.arah += selisih * Math.min(1, dt * 10)
      const kendaraan = a.kerja ? mobil.get(a.idMobil) : null
      const sedangKerja = kendaraan && kendaraan.diLift != null && !kendaraan.turun
      const sibuk = sedangKerja || a.akhir === 'kerja' || a.akhir === 'layan'
      a.ragam = sedangKerja ? kendaraan.jenis : null
      a.gerak = sedangKerja ? (a.ragam === 'roda' ? 'jongkok' : 'kerja') : a.akhir !== 'diam' ? a.akhir : sapa && !a.id.startsWith('p:') ? 'lambai' : 'diam'
      if (!tenang && ((sibuk && tempo > 0) || a.gerak === 'lambai')) { a.fase += dt * 6; bergerak = true }
      if (Math.abs(selisih) > 0.02) bergerak = true
    }
    // Saat bekerja mekanik bergeser pelan menyusuri mobil: dekat roda bergantian, dekat kap sedikit saja.
    const goyang = a.ragam && (a.gerak === 'kerja' || a.gerak === 'jongkok') ? Math.sin(a.fase * 0.45) * (a.ragam === 'roda' ? 0.8 : a.ragam === 'kap' ? 0.22 : 0.12) : 0
    a.t.grup.position.set(a.x, 0, a.z + goyang)
    a.t.grup.rotation.y = a.arah
    rebahkan(a.t, false)
    gerakkan(a.t, a.gerak, a.fase, a.ragam)
    return bergerak
  }

  // Jalan bebas: arah dorong di layar diubah jadi arah di lantai menurut kamera, lalu dikurung di lantai yang bisa dijalani.
  function majuAnalog(dtAsli) {
    const anda = tokoh.get('anda')
    if (!anda) return
    anda.analog = false
    if (pagi && !perjalanan) { majuPagi(anda, dtAsli); return }
    if (!bolehAnalog || perjalanan || tempo <= 0 || (analog.x === 0 && analog.y === 0)) return
    kananKamera.setFromMatrixColumn(kamera.matrixWorld, 0)
    const pk = Math.hypot(kananKamera.x, kananKamera.z) || 1
    const pm = Math.hypot(arahKamera.x, arahKamera.z) || 1
    const dx = (kananKamera.x / pk) * analog.x - (arahKamera.x / pm) * analog.y
    const dz = (kananKamera.z / pk) * analog.x - (arahKamera.z / pm) * analog.y
    const langkah = (LAJU_JALAN * tempo * dtAsli) / lambatAnalog
    let dekat = null
    for (const [x0, x1, z0, z1] of AREA_JALAN) {
      const x = jepit(anda.x + dx * langkah, x0, x1)
      const z = jepit(anda.z + dz * langkah, z0, z1)
      const jauh = (x - anda.x - dx * langkah) ** 2 + (z - anda.z - dz * langkah) ** 2
      if (!dekat || jauh < dekat.jauh) dekat = { x, z, jauh }
    }
    anda.x = dekat.x
    anda.z = dekat.z
    anda.jalur = []
    anda.tx = NaN
    anda.arah += sudutDekat(anda.arah, Math.atan2(dx, dz)) * Math.min(1, dtAsli * 12)
    anda.fase += dtAsli * 11 * Math.min(2, tempo)
    anda.analog = true
    cincinTuju.visible = false
    let zona = null
    let jarakZona = Infinity
    for (const t of TITIK) {
      const d = Math.hypot(t.x - anda.x, t.z - anda.z)
      if (d < (t.id === zonaKini ? JARAK_KELUAR : JARAK_MASUK) && d < jarakZona) { zona = t.id; jarakZona = d }
    }
    if (zona !== zonaKini) { zonaKini = zona; saatZona?.(zona) }
  }

  function arahAnalog() {
    kananKamera.setFromMatrixColumn(kamera.matrixWorld, 0)
    const pk = Math.hypot(kananKamera.x, kananKamera.z) || 1
    const pm = Math.hypot(arahKamera.x, arahKamera.z) || 1
    return [(kananKamera.x / pk) * analog.x - (arahKamera.x / pm) * analog.y, (kananKamera.z / pk) * analog.x - (arahKamera.z / pm) * analog.y]
  }

  // Bangun: Kepala Bengkel berdiri di samping kasur dan pemain menjalankannya ke pintu. selesai(detik) dipanggil saat
  // motornya terparkir di bengkel. Mengembalikan false bila adegan tidak bisa dimainkan.
  function mulaiPagi(s, selesai) {
    const anda = tokoh.get('anda')
    if (!anda || s.fase !== 'rumah') return false
    luarRumah = false
    pagi = null
    sync(s, { seketika: true })
    pagi = { selesai, s }
    Object.assign(anda, { pose: null, rebah: false, y0: 0, x: RUMAH_X - 0.9, z: -0.9, tx: NaN, tz: NaN, arah: 0, hadap: 0, jalur: [] })
    anda.t.grup.visible = true
    if (anda.cincin) anda.cincin.visible = true
    cincinTuju.position.set(PINTU[0], 0.085, PINTU[1])
    cincinTuju.visible = true
    alarmBunyi = false
    kotor = true
    return true
  }

  function majuPagi(anda, dtAsli) {
    cincinTuju.visible = true
    if (analog.x === 0 && analog.y === 0) return
    const [dx, dz] = arahAnalog()
    const langkah = LAJU_JALAN * dtAsli
    let x = jepit(anda.x + dx * langkah, RUMAH_X - 4.6, RUMAH_X + 4.6)
    let z = jepit(anda.z + dz * langkah, -3.4, 3.8)
    // Kasur dan lemari di sisi belakang kamar tidak bisa ditembus.
    if (z < -1.2 && (x < RUMAH_X - 0.6 || x > RUMAH_X + 1.2)) { if (anda.z >= -1.2) z = -1.2; else x = anda.x }
    anda.x = x
    anda.z = z
    anda.arah += sudutDekat(anda.arah, Math.atan2(dx, dz)) * Math.min(1, dtAsli * 12)
    anda.fase += dtAsli * 11
    anda.analog = true
    kotor = true
    if (Math.hypot(x - PINTU[0], z - PINTU[1]) < 0.9) {
      const p = pagi
      luarRumah = true
      cincinTuju.visible = false
      mulaiPerjalanan(p.s, p.selesai, { kendali: true })
    }
  }

  function aturAnalog(x, y) {
    const lepas = x === 0 && y === 0 && (analog.x !== 0 || analog.y !== 0)
    analog.x = x
    analog.y = y
    kotor = true
    // Analog dilepas di dalam lingkaran titik: Kepala Bengkel merapat ke titiknya dan menghadap ke pekerjaannya.
    const anda = tokoh.get('anda')
    if (lepas && anda && bolehAnalog && typeof zonaKini === 'string') {
      const t = titikById(zonaKini)
      anda.laju = 6
      arahkan(anda, [t.x, t.z], HADAP_TITIK[t.id])
    }
  }

  function tempatMotor(jarak) {
    let sisa = jepit(jarak, 0, TOTAL_RUTE)
    let i = 0
    while (i < PANJANG_RUTE.length - 1 && sisa > PANJANG_RUTE[i]) sisa -= PANJANG_RUTE[i++]
    const [x0, z0] = RUTE_PAGI[i]
    const [x1, z1] = RUTE_PAGI[i + 1]
    const f = sisa / PANJANG_RUTE[i]
    return { x: x0 + (x1 - x0) * f, z: z0 + (z1 - z0) * f, dx: x1 - x0, dz: z1 - z0 }
  }

  function pasangMotor(jarak) {
    const m = tempatMotor(jarak)
    const g = lingk.motor
    g.visible = true
    g.position.set(m.x, 0, m.z)
    const balik = perjalanan?.pulang ? Math.PI : 0
    g.rotation.y += sudutDekat(g.rotation.y, Math.atan2(-m.dz, m.dx) + balik) * (jarak >= TOTAL_RUTE || !perjalanan?.jalan ? 1 : 0.2)
    return m
  }

  // Perjalanan motor. Tanpa `kendali` adegan berjalan sendiri (tiba terlambat); dengan `kendali` pemain yang memegang gas.
  // `pulang` membalik arahnya: dari parkiran ke jalan raya. selesai(detik) dipanggil saat motor sampai.
  function mulaiPerjalanan(s, selesai, { dekat = false, kendali = false, pulang = false } = {}) {
    sync(s, { seketika: !dekat })
    const anda = tokoh.get('anda')
    if ((tenang && !kendali) || !anda) { pasangMotor(TOTAL_RUTE); selesai?.(null); return }
    perjalanan = { jarak: pulang ? TOTAL_RUTE : dekat ? TOTAL_RUTE - 20 : 0, selesai, jalan: false, kendali, pulang, gas: false, laju: 0, detik: 0 }
    pasangMotor(perjalanan.jarak)
    perjalanan.jalan = true
    kameraLompat = true
    kotor = true
  }

  function majuPerjalanan(dtAsli) {
    const p = perjalanan
    const sisa = p.pulang ? p.jarak : TOTAL_RUTE - p.jarak
    if (p.kendali) {
      // Gas ditahan: motor menambah laju. Dilepas: motor melambat sampai berhenti.
      p.laju = jepit(p.laju + dtAsli * (p.gas || analog.x !== 0 || analog.y !== 0 ? 7 : -9), 0, 9)
      p.detik += dtAsli
    } else p.laju = 8.5
    p.jarak += (p.pulang ? -1 : 1) * dtAsli * p.laju * (p.pulang ? 1 : jepit(sisa / 4, 0.22, 1))
    const m = pasangMotor(p.jarak)
    const anda = tokoh.get('anda')
    Object.assign(anda, { pose: 'duduk', rebah: false, y0: 0.3, x: m.x, z: m.z, arah: Math.atan2(m.dx, m.dz) + (p.pulang ? Math.PI : 0), jalur: [] })
    anda.t.grup.visible = true
    if (anda.cincin) anda.cincin.visible = false
    cincinTuju.visible = false
    if (p.pulang ? p.jarak <= 0 : p.jarak >= TOTAL_RUTE) akhiriPerjalanan(false)
  }

  function akhiriPerjalanan(lewati) {
    const p = perjalanan
    if (!p) return
    perjalanan = null
    if (p.pulang) {
      // Motor sudah di jalan raya menuju rumah. Adegan berikutnya (kamar) dipasang oleh sync setelah state berubah.
      lingk.motor.visible = false
      kotor = true
      p.selesai?.(lewati ? null : p.detik)
      return
    }
    const m = pasangMotor(TOTAL_RUTE)
    const anda = tokoh.get('anda')
    Object.assign(anda, { pose: null, rebah: false, y0: 0, x: m.x - 0.75, z: m.z + 0.1, tx: NaN, tz: NaN, jalur: [] })
    if (anda.cincin) anda.cincin.visible = true
    if (stateAkhir) sync(stateAkhir, { seketika: lewati })
    // Dari parkiran ia berjalan lewat halaman depan, bukan menembus pagar.
    if (!lewati && anda.jalur.length) anda.jalur = [...DARI_PARKIR, ...anda.jalur.slice(anda.jalur.length > 1 ? 1 : 0)]
    kameraLompat = kameraLompat || lewati
    kotor = true
    p.selesai?.(lewati || !p.kendali ? null : p.detik)
  }

  const label = []
  function kirimLabel() {
    label.length = 0
    const titik = (kunci, x, y, z, tampil, lain) => {
      v3.set(x, y, z).project(kamera)
      label.push({ kunci, slot: null, kerja: false, duduk: false, ...lain, x: (v3.x * 0.5 + 0.5) * lebar, y: (-v3.y * 0.5 + 0.5) * tinggi, tampil: tampil && v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.1 })
    }
    for (const a of mobil.values()) titik('m:' + a.id, a.x, a.y + a.tinggi + 0.25, a.z, !a.pergi, { slot: a.slot })
    for (const a of tokoh.values()) {
      const pelanggan = a.id.startsWith('p:')
      // Mekanik yang berkumpul (duduk di pos, brief, atau sedang berjalan) diberi label ringkas berselang tinggi supaya tidak bertumpuk.
      const kumpul = !pelanggan && a.kursi != null && !a.kerja && (a.kumpul || a.gerak === 'jalan')
      titik(pelanggan ? a.id : 'k:' + a.id, a.x, (a.gerak === 'duduk' ? 1.5 : 1.62) + (kumpul && a.kursi % 2 ? 0.45 : 0), a.z, a.t.grup.visible && !a.pergi, { kerja: a.kerja, duduk: kumpul })
    }
    for (const t of TITIK) titik('t:' + t.id, t.x, 0.05, t.z, true, { bawah: true })
    tempel(label)
  }

  let raf = 0
  let lalu = 0
  let jalan = false
  let jumlahUkur = 0
  let totalUkur = 0
  let lambat = 0
  let pemanasan = 40
  let bunyiLalu = false
  const kerjaLift = LIFT_X.map(() => null)
  const kerjaLiftLalu = LIFT_X.map(() => null)

  function terapkanMutu() {
    matahari.castShadow = MUTU[tingkat].bayang
    lingk.aturMutu(tingkat)
    cahaya.visible = tingkat < 3
    renderer.setPixelRatio(dprLayar())
    renderer.setSize(lebar, tinggi, false)
    kotor = true
  }

  function ukurMutu(ms) {
    // Bingkai awal dipakai menyusun shader, jadi tidak ikut diukur.
    if (pemanasan > 0) { pemanasan--; return }
    totalUkur += ms
    if (++jumlahUkur < 50) return
    const rata = totalUkur / jumlahUkur
    jumlahUkur = 0
    totalUkur = 0
    lambat = rata > 26 ? lambat + 1 : 0
    if (lambat >= 2 && tingkat < MUTU.length - 1) {
      lambat = 0
      tingkat++
      terapkanMutu()
    }
  }

  function bingkai(kini) {
    raf = requestAnimationFrame(bingkai)
    const ms = lalu ? kini - lalu : 16
    lalu = kini
    const dtAsli = Math.min(0.05, ms / 1000)
    const dt = dtAsli * (1 + Math.max(0, tempo - 1) * 0.6)
    let bergerak = kotor
    if (langkahSuasana(dtAsli)) bergerak = true
    const bunyiKini = modeRumah && alarmBunyi && !tenang
    if (bunyiKini || bunyiLalu) { waktuRumah += dtAsli; rumah.bunyi(bunyiKini, waktuRumah); bergerak = true }
    bunyiLalu = bunyiKini
    if (lingk.maju(dtAsli, tempo > 0 && !tenang && !modeRumah)) bergerak = true

    for (let j = 0; j < LIFT_X.length; j++) {
      const naik = [...mobil.values()].some((a) => a.diLift === j && !a.turun && a.status === 'dikerjakan')
      const tuju = naik ? LIFT_NAIK : LIFT_TURUN
      if (Math.abs(liftY[j] - tuju) > 0.001) {
        liftY[j] = tenang ? tuju : liftY[j] + Math.sign(tuju - liftY[j]) * Math.min(Math.abs(tuju - liftY[j]), dt * 0.9)
        bengkel.lift[j].position.y = liftY[j]
        bergerak = true
      }
    }
    kerjaLift.fill(null)
    for (const a of [...mobil.values()]) {
      if (majuMobil(a, dt)) bergerak = true
      if (a.pergi) { hapusMobil(a); continue }
      a.y = a.diLift != null ? liftY[a.diLift] - LIFT_TURUN : 0
      a.grup.position.set(a.x, a.y, a.z)
      a.grup.rotation.y = a.arah
      a.grup.scale.setScalar(a.skala * (2 - a.skala))
      // Mobil yang sedang dikerjakan di lift terangkat: kap terbuka, roda dilepas, atau mesin diturunkan.
      const naik = a.diLift != null && !a.turun && a.status === 'dikerjakan' && liftY[a.diLift] > 0.5
      const modeK = naik ? a.jenis : null
      if (modeK !== a.modeTampil) { a.modeTampil = modeK; aturPekerjaan(a.grup, modeK); bergerak = true }
      if (naik) kerjaLift[a.diLift] = a.jenis
    }
    for (let j = 0; j < kerjaLiftLalu.length; j++) {
      if (kerjaLift[j] !== kerjaLiftLalu[j]) { kerjaLiftLalu[j] = kerjaLift[j]; bengkel.aturKerja(j, kerjaLift[j]); bergerak = true }
    }
    if (perjalanan) { majuPerjalanan(dtAsli); bergerak = true }
    majuAnalog(dtAsli)
    for (const a of [...tokoh.values()]) if (majuTokoh(a, dt, dtAsli)) bergerak = true
    if (majuKamera(Math.min(ms, 100))) bergerak = true

    if (!bergerak) return
    kotor = false
    const s = idSorot && mobil.get(idSorot)
    if (s) sorotMesh.position.set(s.x, 0.075, s.z)
    else sorotMesh.visible = false
    renderer.render(scene, kamera)
    kirimLabel()
    if (ms < 200) ukurMutu(ms)
  }

  const raycaster = new Raycaster()
  const ndc = new Vector2()
  const lantai = new Plane(new Vector3(0, 1, 0), 0)
  // Mengembalikan mobil yang diketuk, atau titik berdiri terdekat dari ketukan di lantai.
  function pilih(x, y) {
    ndc.set((x / lebar) * 2 - 1, -(y / tinggi) * 2 + 1)
    raycaster.setFromCamera(ndc, kamera)
    const kena = raycaster.intersectObjects([...mobil.values()].map((a) => a.sentuh), false)[0]
    if (kena) return { mobil: kena.object.userData.id }
    if (!raycaster.ray.intersectPlane(lantai, v3)) return null
    let dekat = null
    let jarak = 1.5
    for (const t of TITIK) {
      const d = Math.hypot(t.x - v3.x, t.z - v3.z)
      if (d < jarak) { jarak = d; dekat = t.id }
    }
    return dekat ? { titik: dekat } : null
  }

  const hilang = (e) => { e.preventDefault(); berhenti(); saatHilang?.() }
  canvas.addEventListener('webglcontextlost', hilang)

  function mulai() {
    if (jalan) return
    jalan = true
    lalu = 0
    kotor = true
    raf = requestAnimationFrame(bingkai)
  }
  function berhenti() {
    jalan = false
    cancelAnimationFrame(raf)
  }

  lingk.aturMutu(0)
  aturWaktu(menitKini)

  return {
    sync, sorot, pilih, ukuran, aturWaktu, mulai, berhenti,
    aturTempo(n) { tempo = n; kotor = true },
    // Untuk uji: memaksa tingkat mutu tertentu.
    paksaMutu(n) { tingkat = Math.max(0, Math.min(MUTU.length - 1, n)); terapkanMutu() },
    aturSapa(v) { sapa = v; kotor = true },
    aturIkut(v) { ikut = v; kotor = true },
    // Menggeser pandangan sejauh geseran jari di layar, dalam piksel.
    geserKamera(dx, dy) {
      if (mode !== 'bengkel' || perjalanan) return
      const perPiksel = (2 * Math.tan((kamera.fov * Math.PI) / 360) * kam.jarak) / tinggi
      kananKamera.setFromMatrixColumn(kamera.matrixWorld, 0)
      majuLantai.set(-arahKamera.x, 0, -arahKamera.z).normalize()
      const miring = Math.max(0.35, Math.abs(arahKamera.y) / arahKamera.length())
      geserKam.addScaledVector(kananKamera, -dx * perPiksel).addScaledVector(majuLantai, (dy * perPiksel) / miring)
      geserKam.y = 0
      geserKam.x = jepit(geserKam.x, -14, 14)
      geserKam.z = jepit(geserKam.z, -10, 10)
      kameraLompat = true
      kotor = true
    },
    zumKamera(kali) { zum = jepit(zum * kali, 0.55, 1.8); kotor = true; return zum },
    aturUlangKamera() { zum = 1; geserKam.set(0, 0, 0); kotor = true },
    kameraDiubah: () => zum !== 1 || geserKam.lengthSq() > 0.01,
    aturAnalog, mulaiPerjalanan, mulaiPagi,
    aturIbadah(v) { if (v === ibadah) return; ibadah = v || null; const a = tokoh.get('anda'); if (stateAkhir) sync(stateAkhir, { seketika: true }); kotor = true },
    lewatiPerjalanan: () => akhiriPerjalanan(true),
    gasPerjalanan(v) { if (perjalanan) { perjalanan.gas = !!v; kotor = true } },
    aturTepi(t) { Object.assign(tepi, { atas: 0, bawah: 0, kiri: 0, kanan: 0 }, t); ukuran(lebar, tinggi, false) },
    info: () => ({ jalan, ikut, zum: +(kam.jarak / semua.jarak).toFixed(2), tingkat, gambar: renderer.info.render.calls, segitiga: renderer.info.render.triangles, orang: tokoh.size, mobil: mobil.size }),
    buang() {
      berhenti()
      canvas.removeEventListener('webglcontextlost', hilang)
      for (const a of [...mobil.values()]) hapusMobil(a)
      for (const a of [...tokoh.values()]) hapusTokoh(a)
      buangMobil()
      bengkel.buang()
      lingk.buang()
      rumah.buang()
      sorotMesh.geometry.dispose()
      geoCincin.dispose()
      matSorot.dispose()
      matAnda.dispose()
      matSentuh.dispose()
      env.dispose()
      renderer.dispose()
    },
  }
}
