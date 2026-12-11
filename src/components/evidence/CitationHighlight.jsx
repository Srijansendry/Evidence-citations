export default function CitationHighlight({ regions, visible = true }) {
  if (!visible || !Array.isArray(regions) || regions.length === 0) {
    return null;
  }

  const validRegions = regions.filter(
    (r) =>
      r &&
      Number.isFinite(Number(r.x)) &&
      Number.isFinite(Number(r.y)) &&
      Number.isFinite(Number(r.width)) &&
      Number.isFinite(Number(r.height))
  );

  if (validRegions.length === 0) {
    return null;
  }

  return (
    <svg
      className="viewer-svg-overlay"
      viewBox="0 0 1 1"
      preserveAspectRatio="none"
      aria-hidden="true"
      data-testid="citation-highlight-svg"
    >
      {validRegions.map((reg, idx) => (
        <rect
          key={idx}
          x={Number(reg.x)}
          y={Number(reg.y)}
          width={Number(reg.width)}
          height={Number(reg.height)}
          rx={0.004}
          ry={0.004}
          fill="rgba(250, 204, 21, 0.38)"
          stroke="#CA8A04"
          strokeWidth={0.0025}
        />
      ))}
    </svg>
  );
}
