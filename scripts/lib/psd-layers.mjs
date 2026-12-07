import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

const COMPRESSION_RAW = 0;
const COMPRESSION_RLE = 1;
const COMPRESSION_ZIP = 2;
const COMPRESSION_ZIP_PREDICTED = 3;
const ALPHA_CHANNEL = -1;

class Cursor {
  constructor(buffer) {
    this.buffer = buffer;
    this.offset = 0;
  }
  skip(count) {
    this.offset += count;
  }
  uint8() {
    return this.buffer[this.offset++];
  }
  uint16() {
    const value = this.buffer.readUInt16BE(this.offset);
    this.offset += 2;
    return value;
  }
  int16() {
    const value = this.buffer.readInt16BE(this.offset);
    this.offset += 2;
    return value;
  }
  uint32() {
    const value = this.buffer.readUInt32BE(this.offset);
    this.offset += 4;
    return value;
  }
  int32() {
    const value = this.buffer.readInt32BE(this.offset);
    this.offset += 4;
    return value;
  }
  ascii(count) {
    const text = this.buffer.toString("latin1", this.offset, this.offset + count);
    this.offset += count;
    return text;
  }
  skipBlock() {
    const length = this.uint32();
    this.skip(length);
  }
}

function unpackBitsRow(source, start, packedLength, rowLength) {
  const row = Buffer.alloc(rowLength);
  const end = start + packedLength;
  let read = start;
  let written = 0;
  while (read < end && written < rowLength) {
    const header = source.readInt8(read++);
    if (header >= 0) {
      const count = header + 1;
      source.copy(row, written, read, read + count);
      read += count;
      written += count;
    } else if (header !== -128) {
      const count = 1 - header;
      row.fill(source[read++], written, written + count);
      written += count;
    }
  }
  return row;
}

function decodeChannel(buffer, start, byteLength, width, height) {
  const compression = buffer.readUInt16BE(start);
  const dataStart = start + 2;
  if (compression === COMPRESSION_RAW) {
    return buffer.subarray(dataStart, dataStart + width * height);
  }
  if (compression === COMPRESSION_RLE) {
    const plane = Buffer.alloc(width * height);
    let packedStart = dataStart + height * 2;
    for (let y = 0; y < height; y++) {
      const packedLength = buffer.readUInt16BE(dataStart + y * 2);
      unpackBitsRow(buffer, packedStart, packedLength, width).copy(plane, y * width);
      packedStart += packedLength;
    }
    return plane;
  }
  if (compression === COMPRESSION_ZIP || compression === COMPRESSION_ZIP_PREDICTED) {
    const plane = inflateSync(buffer.subarray(dataStart, start + byteLength));
    if (compression === COMPRESSION_ZIP_PREDICTED) {
      for (let y = 0; y < height; y++) {
        for (let x = 1; x < width; x++) {
          const index = y * width + x;
          plane[index] = (plane[index] + plane[index - 1]) & 255;
        }
      }
    }
    return plane;
  }
  throw new Error(`Unsupported PSD channel compression ${compression}`);
}

function readLayerRecord(cursor) {
  const top = cursor.int32();
  const left = cursor.int32();
  const bottom = cursor.int32();
  const right = cursor.int32();
  const channelCount = cursor.uint16();
  const channels = [];
  for (let i = 0; i < channelCount; i++) {
    channels.push({ id: cursor.int16(), byteLength: cursor.uint32() });
  }
  cursor.skip(12);
  const extraLength = cursor.uint32();
  const extraEnd = cursor.offset + extraLength;
  cursor.skipBlock();
  cursor.skipBlock();
  const nameLength = cursor.uint8();
  const name = cursor.ascii(nameLength);
  cursor.offset = extraEnd;
  return { name, left, top, width: right - left, height: bottom - top, channels };
}

function composeRgba(planes, width, height) {
  const rgba = Buffer.alloc(width * height * 4);
  const alpha = planes.get(ALPHA_CHANNEL);
  for (let i = 0; i < width * height; i++) {
    rgba[i * 4] = planes.get(0)?.[i] ?? 0;
    rgba[i * 4 + 1] = planes.get(1)?.[i] ?? 0;
    rgba[i * 4 + 2] = planes.get(2)?.[i] ?? 0;
    rgba[i * 4 + 3] = alpha ? alpha[i] : 255;
  }
  return rgba;
}

export function readPsdLayers(file) {
  const buffer = readFileSync(file);
  const cursor = new Cursor(buffer);
  if (cursor.ascii(4) !== "8BPS") throw new Error(`${file} is not a PSD file`);
  const version = cursor.uint16();
  cursor.skip(6 + 2 + 4 + 4);
  const depth = cursor.uint16();
  const colorMode = cursor.uint16();
  if (version !== 1 || depth !== 8 || colorMode !== 3) {
    throw new Error("Only 8-bit RGB PSD files are supported");
  }
  cursor.skipBlock();
  cursor.skipBlock();
  cursor.skip(4 + 4);
  const layerCount = Math.abs(cursor.int16());
  const records = [];
  for (let i = 0; i < layerCount; i++) records.push(readLayerRecord(cursor));

  return records.map((record) => {
    const planes = new Map();
    for (const channel of record.channels) {
      const isPixelChannel = channel.id >= ALPHA_CHANNEL;
      if (isPixelChannel && record.width > 0 && record.height > 0) {
        planes.set(
          channel.id,
          decodeChannel(buffer, cursor.offset, channel.byteLength, record.width, record.height)
        );
      }
      cursor.skip(channel.byteLength);
    }
    return {
      name: record.name,
      left: record.left,
      top: record.top,
      width: record.width,
      height: record.height,
      rgba: composeRgba(planes, record.width, record.height),
    };
  });
}
