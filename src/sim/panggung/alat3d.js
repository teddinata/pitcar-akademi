// Pembantu geometri untuk diorama: setiap bentuk diberi warna per titik lalu digabung,
// supaya satu benda (atau seluruh bangunan) cukup satu kali gambar di GPU.
import { BoxGeometry, BufferAttribute, Color, Matrix4, Euler, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const warnaTmp = new Color()
const m4 = new Matrix4()
const q = new Quaternion()
const e = new Euler()

export function warnai(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo
  const n = g.attributes.position.count
  const data = new Float32Array(n * 3)
  warnaTmp.set(hex)
  for (let i = 0; i < n; i++) data.set([warnaTmp.r, warnaTmp.g, warnaTmp.b], i * 3)
  g.setAttribute('color', new BufferAttribute(data, 3))
  return g
}

export function taruh(geo, pos = [0, 0, 0], rot = [0, 0, 0], skala = [1, 1, 1]) {
  e.set(rot[0], rot[1], rot[2])
  q.setFromEuler(e)
  m4.compose(new Vector3(...pos), q, new Vector3(...skala))
  geo.applyMatrix4(m4)
  return geo
}

export function kotak(w, h, d, hex, pos, { r = 0.04, rot } = {}) {
  const geo = r > 0 ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2, h / 2, d / 2)) : new BoxGeometry(w, h, d)
  return taruh(warnai(geo, hex), pos, rot)
}

export function gabung(list) {
  const siap = list.map((g) => {
    const x = g.index ? g.toNonIndexed() : g
    for (const nama of Object.keys(x.attributes)) if (!['position', 'normal', 'color'].includes(nama)) x.deleteAttribute(nama)
    return x
  })
  const hasil = mergeGeometries(siap, false)
  for (const g of siap) g.dispose()
  return hasil
}
