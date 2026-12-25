import { prepareZXingModule, readBarcodes } from "zxing-wasm/reader";

const wasmFile = Bun.file(new URL(import.meta.resolve("zxing-wasm/reader/zxing_reader.wasm")));

// Without the bytes, zxing-wasm downloads its wasm file from a CDN.
prepareZXingModule({ overrides: { wasmBinary: await wasmFile.arrayBuffer() } });

export async function readQR(image: Uint8Array): Promise<string | undefined> {
  const [code] = await readBarcodes(image, {
    formats: ["QRCode"],
    tryInvert: true,
    textMode: "Plain",
  });
  return code?.text;
}
