import { describe, expect, test } from "bun:test";
import { printOptions } from "./print-qr";

const everyModuleCount = Array.from({ length: 40 }, (_, i) => 21 + 4 * i);

function layout(options: ReturnType<typeof printOptions>, moduleCount: number) {
  const { width = 0, height = 0, margin = 0 } = options;
  const moduleSize = Math.floor((width - 2 * margin) / moduleCount);
  return { width, height, moduleSize, border: Math.floor((width - moduleCount * moduleSize) / 2) };
}

describe("printOptions", () => {
  test.each(everyModuleCount)("a %d module code fills the image inside its quiet zone", (count) => {
    const { width, height, moduleSize, border } = layout(
      printOptions({ width: 220, height: 220 }, count),
      count,
    );
    expect(width).toBeGreaterThanOrEqual(1000);
    expect(height).toBe(width);
    expect(border).toBeGreaterThanOrEqual(4 * moduleSize);
    expect((moduleSize + 1) * (count + 8)).toBeGreaterThan(width);
  });

  test.each(everyModuleCount)("a %d module code keeps the logo padding of its preview", (count) => {
    const options = printOptions({ width: 220, height: 220, imageOptions: { margin: 6 } }, count);
    const { moduleSize } = layout(options, count);
    const previewModuleSize = Math.floor(220 / count);
    expect((options.imageOptions?.margin ?? 0) / moduleSize).toBeCloseTo(6 / previewModuleSize, 6);
  });
});
