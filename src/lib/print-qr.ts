import QRCodeStyling, { type Options } from "qr-code-styling";

const PRINT_SIZE = 1024;
const QUIET_ZONE_MODULES = 4;

export function printOptions(preview: Partial<Options>, moduleCount: number): Partial<Options> {
  const { width = PRINT_SIZE, imageOptions } = preview;
  const previewModuleSize = Math.floor(width / moduleCount);
  const moduleSize = Math.floor(PRINT_SIZE / (moduleCount + 2 * QUIET_ZONE_MODULES));

  return {
    ...preview,
    width: PRINT_SIZE,
    height: PRINT_SIZE,
    margin: (PRINT_SIZE - moduleCount * moduleSize) / 2,
    imageOptions: {
      ...imageOptions,
      margin: ((imageOptions?.margin ?? 0) * moduleSize) / previewModuleSize,
    },
  };
}

export function createPrintQR(preview: Partial<Options>): QRCodeStyling {
  const { data, qrOptions } = preview;
  const measured = new QRCodeStyling({ type: "svg", data, qrOptions });
  return new QRCodeStyling(printOptions(preview, measured._qr!.getModuleCount()));
}
