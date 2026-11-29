import React, { useMemo } from 'react';
import Svg, { Rect } from 'react-native-svg';
import { toQR } from 'toqr';

export default function QRCode({ value, size = 210 }) {
  const matrix = useMemo(() => toQR(value), [value]);
  const modules = Math.sqrt(matrix.length);
  const quietZone = 4;
  const viewSize = modules + quietZone * 2;
  const squares = [];

  for (let index = 0; index < matrix.length; index += 1) {
    if (matrix[index]) {
      const x = index % modules + quietZone;
      const y = Math.floor(index / modules) + quietZone;
      squares.push(<Rect key={index} x={x} y={y} width="1" height="1" fill="#20352B" />);
    }
  }

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${viewSize} ${viewSize}`} accessibilityLabel="Personal contact QR code">
      <Rect width={viewSize} height={viewSize} fill="#FFFFFF" />
      {squares}
    </Svg>
  );
}
