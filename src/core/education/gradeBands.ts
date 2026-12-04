interface GradeBand {
  minimum: number;
  grade: string;
}

export function parseGradeBands(input: unknown): GradeBand[] | null {
  const lines = String(input ?? '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const bands: GradeBand[] = [];
  const seen = new Set<number>();
  for (const line of lines) {
    const match = /^(\d+(?:\.\d+)?)\s*=\s*(.+)$/.exec(line);
    if (!match) return null;
    const minimum = Number(match[1]);
    if (minimum > 100 || seen.has(minimum)) return null;
    seen.add(minimum);
    bands.push({ minimum, grade: match[2].trim() });
  }
  return !bands.length || seen.has(0) ? bands.sort((a, b) => b.minimum - a.minimum) : null;
}
