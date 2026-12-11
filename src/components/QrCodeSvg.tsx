import React, { useMemo } from 'react';
import { buildQrMatrix } from '../domain/qrSvg';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  centerBadge?: string;
  className?: string;
}

export function QrCodeSvg({
  value,
  size = 160,
  fgColor = '#12211B',
  bgColor = '#FFFFFF',
  centerBadge,
  className = '',
}: QrCodeSvgProps) {
  const matrix = useMemo(() => buildQrMatrix(value, 21), [value]);
  const cells = matrix.length;

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-2xl p-3 bg-white border border-[#DCE6E0] ${className}`}
      style={{ width: size + 24, height: size + 24 }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${cells} ${cells}`}
        role="img"
        aria-label={`Kode QR ${value}`}
        shapeRendering="crispEdges"
      >
        <rect width={cells} height={cells} fill={bgColor} />
        {matrix.map((row, r) =>
          row.map((filled, c) =>
            filled ? (
              <rect
                key={`${r}-${c}`}
                x={c}
                y={r}
                width={1}
                height={1}
                fill={fgColor}
              />
            ) : null
          )
        )}
      </svg>
      {centerBadge && (
        <span className="absolute px-1.5 py-0.5 rounded-md bg-white border border-[#DCE6E0] text-[10px] font-extrabold tracking-tight text-[#0F6B54] shadow-xs">
          {centerBadge}
        </span>
      )}
    </div>
  );
}
