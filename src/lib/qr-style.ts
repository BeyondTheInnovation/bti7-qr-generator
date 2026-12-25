import type { CornerDotType, CornerSquareType, DotType, Options } from "qr-code-styling";

export interface QRGradient {
  type: "linear" | "radial";
  rotation?: number;
  colorStops: { offset: number; color: string }[];
}

export interface QRStyle {
  dotColor: string;
  bgColor: string;
  transparentBg: boolean;
  dotType: DotType;
  cornerSquareType: CornerSquareType;
  cornerDotType: CornerDotType;
  bgRound: number;
  logo: string;
  logoSize: number;
  logoMargin: number;
  dotGradient?: QRGradient | null;
}

export function styleOptions(style: QRStyle): Partial<Options> {
  return {
    dotsOptions: {
      color: style.dotColor,
      type: style.dotType,
      ...(style.dotGradient ? { gradient: style.dotGradient } : {}),
    },
    backgroundOptions: {
      color: style.transparentBg ? "transparent" : style.bgColor,
      round: style.bgRound,
    },
    cornersSquareOptions: { type: style.cornerSquareType },
    cornersDotOptions: { type: style.cornerDotType },
    qrOptions: { errorCorrectionLevel: style.logo ? "Q" : "M" },
    ...(style.logo
      ? {
          image: style.logo,
          imageOptions: {
            hideBackgroundDots: true,
            imageSize: style.logoSize,
            margin: style.logoMargin,
            crossOrigin: "anonymous",
          },
        }
      : {}),
  };
}
