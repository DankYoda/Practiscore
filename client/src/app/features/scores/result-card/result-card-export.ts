export interface ShareableResultCardData {
  shooterName: string;
  matchName: string;
  matchType?: string | null;
  matchDate?: string | null;
  location?: string | null;
  division?: string | null;
  classification?: string | null;
  powerFactor?: string | null;
  rank?: number | null;
  totalCompetitors?: number | null;
  points: number;
  percentOfLeader?: number | null;
  alphaPercent: number;
  alpha: number;
  charlie: number;
  delta: number;
  mike: number;
  noShoot: number;
}

export function formatResultSummaryText(data: ShareableResultCardData): string {
  const lines: string[] = [];
  const header = [data.matchName, data.matchType].filter(Boolean).join(' · ');
  lines.push(header);

  const metaParts = [data.shooterName];
  if (data.division) {
    metaParts.push(
      data.classification ? `${data.division} (${data.classification})` : data.division,
    );
  } else if (data.classification) {
    metaParts.push(`Class ${data.classification}`);
  }
  if (data.powerFactor) {
    metaParts.push(data.powerFactor === 'MAJOR' ? 'Major' : 'Minor');
  }
  lines.push(metaParts.join(' | '));

  const perfParts: string[] = [];
  if (data.rank && data.totalCompetitors) {
    perfParts.push(`#${data.rank} of ${data.totalCompetitors}`);
  } else if (data.rank) {
    perfParts.push(`#${data.rank}`);
  }
  if (data.percentOfLeader !== null && data.percentOfLeader !== undefined) {
    perfParts.push(`${data.percentOfLeader.toFixed(1)}% of leader`);
  }
  perfParts.push(`${data.points} pts`);
  perfParts.push(`${data.alphaPercent.toFixed(1)}% Alpha`);
  lines.push(perfParts.join(' · '));

  lines.push(
    `Hits: ${data.alpha}A / ${data.charlie}C / ${data.delta}D / ${data.mike}M / ${data.noShoot}NS`,
  );

  return lines.join('\n');
}

export function resultCardFilename(data: ShareableResultCardData): string {
  const slug = `${data.matchName}-${data.shooterName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `match-result-${slug || 'card'}.png`;
}

export function renderResultCardPngDataUrl(data: ShareableResultCardData): string | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }

  // Dark macOS-inspired gradient background
  const grad = ctx.createLinearGradient(0, 0, 1200, 630);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.6, '#1e293b');
  grad.addColorStop(1, '#111827');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 630);

  // Subtle accent glow
  const glow = ctx.createRadialGradient(1040, 110, 20, 1040, 110, 380);
  glow.addColorStop(0, 'rgba(59, 130, 246, 0.28)');
  glow.addColorStop(1, 'rgba(59, 130, 246, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1200, 630);

  // Inner card border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 1128, 558);

  // Top label
  ctx.fillStyle = '#60a5fa';
  ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const topLabel = [data.matchType || 'MATCH RESULT', data.location].filter(Boolean).join('  •  ');
  ctx.fillText(topLabel.toUpperCase(), 76, 98);

  // Match title
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 44px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(data.matchName.slice(0, 44), 76, 156);

  // Shooter & division subtitle
  const divLabel = [
    data.shooterName,
    data.division,
    data.classification ? `Class ${data.classification}` : null,
    data.powerFactor ? (data.powerFactor === 'MAJOR' ? 'Major' : 'Minor') : null,
  ]
    .filter(Boolean)
    .join('  ·  ');
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(divLabel.slice(0, 62), 76, 208);

  // Stat boxes
  const stats = [
    {
      label: 'FINISH',
      value:
        data.rank && data.totalCompetitors
          ? `#${data.rank} / ${data.totalCompetitors}`
          : `${data.points} pts`,
    },
    {
      label: 'POINTS',
      value:
        data.percentOfLeader !== null && data.percentOfLeader !== undefined
          ? `${data.points} (${data.percentOfLeader.toFixed(1)}%)`
          : `${data.points}`,
    },
    {
      label: 'ALPHA ACCURACY',
      value: `${data.alphaPercent.toFixed(1)}%`,
    },
  ];

  stats.forEach((stat, idx) => {
    const x = 76 + idx * 356;
    const y = 262;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(x, y, 332, 132);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, 332, 132);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(stat.label, x + 24, y + 42);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 38px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(stat.value, x + 24, y + 98);
  });

  // Hit distribution bar
  const totalShots = Math.max(1, data.alpha + data.charlie + data.delta + data.mike);
  const barX = 76;
  const barY = 434;
  const barW = 1044;
  const barH = 22;
  const segments = [
    { count: data.alpha, color: '#34c759' },
    { count: data.charlie, color: '#f59e0b' },
    { count: data.delta, color: '#f97316' },
    { count: data.mike, color: '#ef4444' },
  ];
  let cursor = barX;
  for (const seg of segments) {
    const segW = (seg.count / totalShots) * barW;
    if (segW > 0) {
      ctx.fillStyle = seg.color;
      ctx.fillRect(cursor, barY, segW, barH);
      cursor += segW;
    }
  }

  // Hit counts row
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(
    `A ${data.alpha}    C ${data.charlie}    D ${data.delta}    M ${data.mike}    NS ${data.noShoot}`,
    76,
    514,
  );

  // Footer
  ctx.fillStyle = '#64748b';
  ctx.font = '500 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('PractiScore Match Results', 76, 560);

  return canvas.toDataURL('image/png');
}
