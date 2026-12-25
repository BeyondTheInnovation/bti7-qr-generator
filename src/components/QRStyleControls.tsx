"use client";

import type { CornerDotType, CornerSquareType, DotType } from "qr-code-styling";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import type { QRStyle } from "@/lib/qr-style";

const dotTypes: { label: string; value: DotType }[] = [
  { label: "Rounded", value: "rounded" },
  { label: "Dots", value: "dots" },
  { label: "Square", value: "square" },
  { label: "Classy", value: "classy" },
  { label: "Classy Rounded", value: "classy-rounded" },
  { label: "Extra Rounded", value: "extra-rounded" },
];

const cornerSquareTypes: { label: string; value: CornerSquareType }[] = [
  { label: "Square", value: "square" },
  { label: "Extra Rounded", value: "extra-rounded" },
  { label: "Dot", value: "dot" },
];

const cornerDotTypes: { label: string; value: CornerDotType }[] = [
  { label: "Square", value: "square" },
  { label: "Dot", value: "dot" },
];

interface QRStyleControlsProps {
  style: QRStyle;
  onChange: (changes: Partial<QRStyle>) => void;
}

export function QRStyleControls({ style, onChange }: QRStyleControlsProps) {
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert("Logo must be under 5MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onChange({ logo: reader.result as string });
    reader.readAsDataURL(file);
  };

  return (
    <>
      <div className="border-b border-border px-6 py-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Style</p>
      </div>

      <div className="border-b border-dashed border-border px-6 py-4 space-y-3">
        <div className="flex gap-4">
          <div className="flex-1 space-y-1.5">
            <Label className="text-xs text-muted-foreground">Foreground</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={style.dotColor}
                onChange={(e) => onChange({ dotColor: e.target.value, dotGradient: null })}
                className="h-8 w-10 cursor-pointer rounded border border-border bg-transparent p-0.5"
              />
              <span className="text-xs text-muted-foreground font-mono">{style.dotColor}</span>
            </div>
          </div>
          <div className="flex-1 space-y-1.5">
            <Label className="text-xs text-muted-foreground">Background</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={style.bgColor}
                onChange={(e) => onChange({ bgColor: e.target.value })}
                className={`h-8 w-10 cursor-pointer rounded border border-border bg-transparent p-0.5 ${style.transparentBg ? "opacity-40 pointer-events-none" : ""}`}
              />
              <span className="text-xs text-muted-foreground font-mono">
                {style.transparentBg ? "transparent" : style.bgColor}
              </span>
            </div>
          </div>
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={style.transparentBg}
            onChange={(e) => onChange({ transparentBg: e.target.checked })}
            className="h-4 w-4 rounded border-border"
          />
          <span className="text-xs text-muted-foreground">Transparent background</span>
        </label>
      </div>

      <div className="border-b border-dashed border-border px-6 py-4 space-y-2">
        <Label className="text-xs text-muted-foreground">Dot Pattern</Label>
        <div className="flex flex-wrap gap-1.5">
          {dotTypes.map((dt) => (
            <Button
              key={dt.value}
              variant={style.dotType === dt.value ? "default" : "outline"}
              size="sm"
              onClick={() => onChange({ dotType: dt.value })}
              className="text-xs"
            >
              {dt.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-b border-dashed border-border px-6 py-4 space-y-2">
        <Label className="text-xs text-muted-foreground">Corner Square</Label>
        <div className="flex flex-wrap gap-1.5">
          {cornerSquareTypes.map((ct) => (
            <Button
              key={ct.value}
              variant={style.cornerSquareType === ct.value ? "default" : "outline"}
              size="sm"
              onClick={() => onChange({ cornerSquareType: ct.value })}
              className="text-xs"
            >
              {ct.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-b border-dashed border-border px-6 py-4 space-y-2">
        <Label className="text-xs text-muted-foreground">Corner Dot</Label>
        <div className="flex flex-wrap gap-1.5">
          {cornerDotTypes.map((cd) => (
            <Button
              key={cd.value}
              variant={style.cornerDotType === cd.value ? "default" : "outline"}
              size="sm"
              onClick={() => onChange({ cornerDotType: cd.value })}
              className="text-xs"
            >
              {cd.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-b border-dashed border-border px-6 py-4 space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-muted-foreground">Frame Rounding</Label>
          <span className="text-xs text-muted-foreground font-mono">
            {Math.round(style.bgRound * 100)}%
          </span>
        </div>
        <Slider
          min={0}
          max={50}
          step={1}
          value={[Math.round(style.bgRound * 100)]}
          onValueChange={([v]) => onChange({ bgRound: v / 100 })}
        />
      </div>

      <div className="border-b border-border px-6 py-4 space-y-3">
        <Label className="text-xs text-muted-foreground">Center Logo</Label>
        {style.logo ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              {/* oxlint-disable-next-line nextjs/no-img-element -- an uploaded picture has no URL to optimize */}
              <img
                src={style.logo}
                alt="Logo"
                className="h-10 w-10 rounded border border-border object-contain"
              />
              <Button variant="destructive" size="sm" onClick={() => onChange({ logo: "" })}>
                Remove
              </Button>
            </div>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Size</Label>
                  <span className="text-xs text-muted-foreground font-mono">
                    {Math.round(style.logoSize * 100)}%
                  </span>
                </div>
                <Slider
                  min={15}
                  max={50}
                  step={1}
                  value={[Math.round(style.logoSize * 100)]}
                  onValueChange={([v]) => onChange({ logoSize: v / 100 })}
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Margin</Label>
                  <span className="text-xs text-muted-foreground font-mono">
                    {style.logoMargin}px
                  </span>
                </div>
                <Slider
                  min={0}
                  max={20}
                  step={1}
                  value={[style.logoMargin]}
                  onValueChange={([v]) => onChange({ logoMargin: v })}
                />
              </div>
            </div>
          </div>
        ) : (
          <Button variant="outline" size="sm" className="relative" asChild>
            <label>
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="sr-only" />
              Upload Logo
            </label>
          </Button>
        )}
      </div>
    </>
  );
}
