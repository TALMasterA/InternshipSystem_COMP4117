const PROGRAMME_LABEL_MAP = {
  'bsc-computing': 'HSWB Health and Social Wellness',
  'bsc-data-science': 'HSWB Health Technology and Informatics',
};

export function formatProgramme(programme) {
  if (!programme) return '';

  const normalized = String(programme).trim();
  return PROGRAMME_LABEL_MAP[normalized] || normalized;
}
