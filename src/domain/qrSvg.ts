/**
 * Deterministic visual QR-style matrix generator (21x21) for prototype QRIS
 * payment modals and pickup ticket verification without external dependencies.
 */
export function buildQrMatrix(payload: string, size: number = 21): boolean[][] {
  const matrix: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const drawFinder = (top: number, left: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        matrix[top + r][left + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    matrix[6][i] = i % 2 === 0;
    matrix[i][6] = i % 2 === 0;
  }

  // Deterministic PRNG seeded from payload string
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const nextBit = () => {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    return (hash >>> 0) % 2 === 0;
  };

  const isReserved = (r: number, c: number) => {
    const inTopLeft = r < 8 && c < 8;
    const inTopRight = r < 8 && c >= size - 8;
    const inBottomLeft = r >= size - 8 && c < 8;
    const isTiming = r === 6 || c === 6;
    const inCenterLogo =
      r >= Math.floor(size / 2) - 1 &&
      r <= Math.floor(size / 2) + 1 &&
      c >= Math.floor(size / 2) - 1 &&
      c <= Math.floor(size / 2) + 1;
    return inTopLeft || inTopRight || inBottomLeft || isTiming || inCenterLogo;
  };

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!isReserved(r, c)) {
        matrix[r][c] = nextBit();
      }
    }
  }

  return matrix;
}
