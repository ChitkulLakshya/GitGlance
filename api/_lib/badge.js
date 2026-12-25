const LABEL = 'GitGlance';
// Rough width of 11px Verdana, the convention for README badges.
const textWidth = (text) => Math.round(text.length * 6.9 + 14);

const renderBadge = (value, color = '#7c3aed') => {
  const left = textWidth(LABEL);
  const right = textWidth(value);
  const width = left + right;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="20" role="img" aria-label="${LABEL}: ${value}">
<title>${LABEL}: ${value}</title>
<clipPath id="r"><rect width="${width}" height="20" rx="4"/></clipPath>
<g clip-path="url(#r)"><rect width="${left}" height="20" fill="#0f172a"/><rect x="${left}" width="${right}" height="20" fill="${color}"/></g>
<g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11"><text x="${left / 2}" y="14">${LABEL}</text><text x="${left + right / 2}" y="14">${value}</text></g>
</svg>`;
};

module.exports = { renderBadge };
