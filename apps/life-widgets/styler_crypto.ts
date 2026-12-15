// Styler image pack: the photos are encrypted, so this public repo holds no readable personal images.
// The key is pasted once in Setup and lives only in the phone's Keychain.
// Cipher: SHA-256 in counter mode (keystream block i = SHA256(key || nonce || i)), plus a key check tag.
// Pure TypeScript, no app APIs: runs in Scripting and in Node (tests, pack builder).

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

export function sha256(msg: Uint8Array): Uint8Array {
  const len = msg.length, total = ((len + 9 + 63) >> 6) << 6
  const buf = new Uint8Array(total); buf.set(msg); buf[len] = 0x80
  const bits = len * 8, dv = new DataView(buf.buffer)
  dv.setUint32(total - 8, Math.floor(bits / 0x100000000)); dv.setUint32(total - 4, bits >>> 0)
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19])
  const w = new Uint32Array(64)
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4)
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2]
      const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3)
      const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7]
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))
      const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))
      const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h
  }
  const out = new Uint8Array(32), ov = new DataView(out.buffer)
  for (let i = 0; i < 8; i++) ov.setUint32(i * 4, H[i])
  return out
}

export const hex = (b: Uint8Array) => Array.from(b, x => x.toString(16).padStart(2, "0")).join("")
export const unhex = (s: string) => { const c = s.trim().toLowerCase(); if (!/^([0-9a-f]{2})+$/.test(c)) throw new Error("bad key"); return Uint8Array.from(c.match(/../g)!, x => parseInt(x, 16)) }
const utf8 = (s: string) => Uint8Array.from(unescape(encodeURIComponent(s)), c => c.charCodeAt(0))
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length } return o }

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
export function b64encode(b: Uint8Array): string {
  let s = ""
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0)
    s += B64[n >> 18] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : "=") + (i + 2 < b.length ? B64[n & 63] : "=")
  }
  return s
}
export function b64decode(s: string): Uint8Array {
  const clean = s.replace(/[^A-Za-z0-9+/]/g, ""), out = new Uint8Array(Math.floor(clean.length * 3 / 4))
  const map = new Int16Array(128).fill(-1); for (let i = 0; i < 64; i++) map[B64.charCodeAt(i)] = i
  let p = 0
  for (let i = 0; i < clean.length; i += 4) {
    const n = (map[clean.charCodeAt(i)] << 18) | (map[clean.charCodeAt(i + 1)] << 12) | ((map[clean.charCodeAt(i + 2)] ?? 0) & 63) << 6 | ((map[clean.charCodeAt(i + 3)] ?? 0) & 63)
    out[p++] = n >> 16; if (i + 2 < clean.length) out[p++] = (n >> 8) & 255; if (i + 3 < clean.length) out[p++] = n & 255
  }
  return out.subarray(0, p)
}

/** the tag stored next to the pack: tells a wrong key apart without decrypting anything */
export const keyTag = (key: Uint8Array) => hex(sha256(cat(key, utf8("styler-key-check")))).slice(0, 16)

/** XOR with the keystream; the same call encrypts and decrypts */
export function xcrypt(key: Uint8Array, nonce: Uint8Array, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(data.length), seed = cat(key, nonce, new Uint8Array(4)), ctr = new DataView(seed.buffer, key.length + nonce.length, 4)
  for (let off = 0, i = 0; off < data.length; off += 32, i++) {
    ctr.setUint32(0, i); const ks = sha256(seed)
    for (let j = 0; j < 32 && off + j < data.length; j++) out[off + j] = data[off + j] ^ ks[j]
  }
  return out
}

export type Pack = { v: 1; tag: string; nonce: string; sum: string; data: string }
export type Files = Record<string, Uint8Array>

/** files → one blob: [4-byte index length][index JSON {name: [offset, length]}][bytes] */
export function bundle(files: Files): Uint8Array {
  const names = Object.keys(files).sort(), idx: Record<string, [number, number]> = {}
  let off = 0; for (const n of names) { idx[n] = [off, files[n].length]; off += files[n].length }
  const head = utf8(JSON.stringify(idx)), len = new Uint8Array(4); new DataView(len.buffer).setUint32(0, head.length)
  return cat(len, head, ...names.map(n => files[n]))
}
export function unbundle(blob: Uint8Array): Files {
  const hl = new DataView(blob.buffer, blob.byteOffset, 4).getUint32(0)
  const idx = JSON.parse(decodeURIComponent(escape(String.fromCharCode(...blob.subarray(4, 4 + hl))))) as Record<string, [number, number]>
  const body = blob.subarray(4 + hl), out: Files = {}
  for (const [n, [o, l]] of Object.entries(idx)) out[n] = body.slice(o, o + l)
  return out
}

export function seal(files: Files, key: Uint8Array, nonce: Uint8Array): Pack {
  const plain = bundle(files)
  return { v: 1, tag: keyTag(key), nonce: hex(nonce), sum: hex(sha256(plain)).slice(0, 16), data: b64encode(xcrypt(key, nonce, plain)) }
}
export function open(pack: Pack, keyHex: string): Files {
  let key: Uint8Array
  try { key = unhex(keyHex) } catch { throw new Error("Wrong key") }
  if (keyTag(key) !== pack.tag) throw new Error("Wrong key")
  const plain = xcrypt(key, unhex(pack.nonce), b64decode(pack.data))
  if (hex(sha256(plain)).slice(0, 16) !== pack.sum) throw new Error("Image pack is damaged")
  return unbundle(plain)
}
