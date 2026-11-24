/** Minimal WAV I/O (PCM16 / float32 read, float32 or PCM16 write). */
import fs from "node:fs";

export type Wav = { sr: number; ch: number; data: Float32Array /* mono mixdown */; chans: Float32Array[] };

export const readWav = (file: string): Wav => {
  const b = fs.readFileSync(file);
  let o = 12, sr = 48000, ch = 1, fmt = 1, bits = 16;
  while (o < b.length) {
    const id = b.toString("ascii", o, o + 4);
    const sz = b.readUInt32LE(o + 4);
    if (id === "fmt ") {
      fmt = b.readUInt16LE(o + 8);
      ch = b.readUInt16LE(o + 10);
      sr = b.readUInt32LE(o + 12);
      bits = b.readUInt16LE(o + 22);
    }
    if (id === "data") {
      const bps = bits / 8;
      const n = Math.floor(sz / (bps * ch));
      const chans = Array.from({ length: ch }, () => new Float32Array(n));
      for (let i = 0; i < n; i++)
        for (let c = 0; c < ch; c++) {
          const p = o + 8 + (i * ch + c) * bps;
          chans[c][i] = fmt === 3 ? b.readFloatLE(p) : bits === 24 ? (b.readIntLE(p, 3) / 8388608) : b.readInt16LE(p) / 32768;
        }
      const data = new Float32Array(n);
      for (let i = 0; i < n; i++) { let s = 0; for (let c = 0; c < ch; c++) s += chans[c][i]; data[i] = s / ch; }
      return { sr, ch, data, chans };
    }
    o += 8 + sz + (sz % 2);
  }
  throw new Error(`no data chunk: ${file}`);
};

export const writeWav = (file: string, chans: Float32Array[], sr: number, float = false) => {
  const ch = chans.length, n = chans[0].length, bps = float ? 4 : 2;
  const data = Buffer.alloc(n * ch * bps);
  for (let i = 0; i < n; i++)
    for (let c = 0; c < ch; c++) {
      const p = (i * ch + c) * bps;
      if (float) data.writeFloatLE(chans[c][i], p);
      else data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, chans[c][i])) * 32767), p);
    }
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + data.length, 4); h.write("WAVE", 8); h.write("fmt ", 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(float ? 3 : 1, 20); h.writeUInt16LE(ch, 22); h.writeUInt32LE(sr, 24);
  h.writeUInt32LE(sr * ch * bps, 28); h.writeUInt16LE(ch * bps, 32); h.writeUInt16LE(bps * 8, 34);
  h.write("data", 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([h, data]));
};
