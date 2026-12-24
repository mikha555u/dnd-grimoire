import React, { useMemo } from 'react';
import { encode } from 'uqr';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  className?: string;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, size = 168, className = '' }) => {
  const { modules, count } = useMemo(() => {
    const res = encode(value, { ecc: 'M', border: 2 });
    return { modules: res.data, count: res.size };
  }, [value]);

  const pathData = useMemo(() => {
    let d = '';
    for (let y = 0; y < count; y++) {
      const row = modules[y];
      for (let x = 0; x < count; x++) {
        if (row[x]) {
          d += `M${x},${y}h1v1h-1z`;
        }
      }
    }
    return d;
  }, [modules, count]);

  return (
    <div
      className={`inline-flex items-center justify-center rounded-xl bg-white p-2.5 border border-black/15 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox={`0 0 ${count} ${count}`}
        width="100%"
        height="100%"
        shapeRendering="crispEdges"
        role="img"
        aria-label="QR-код подключения к комнате"
      >
        <rect width={count} height={count} fill="#ffffff" />
        <path d={pathData} fill="#111827" />
      </svg>
    </div>
  );
};
