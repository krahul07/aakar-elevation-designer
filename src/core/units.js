export const METERS_TO_FEET = 3.28084;

export function formatLength(meters, unit = 'm', decimals = 1) {
  if (unit === 'ft') {
    const totalInches = Math.round(meters * METERS_TO_FEET * 12);
    const ft = Math.floor(totalInches / 12);
    const inches = totalInches % 12;
    return inches === 0 ? `${ft}'` : `${ft}'${inches}"`;
  }
  return `${Number(meters).toFixed(decimals)} m`;
}

export function formatLengthShort(meters, unit = 'm') {
  if (unit === 'ft') {
    return `${(meters * METERS_TO_FEET).toFixed(1)} ft`;
  }
  return `${Number(meters).toFixed(1)} m`;
}

export function formatArea(sqMeters, unit = 'm') {
  if (unit === 'ft') {
    const sqFt = Math.round(sqMeters * METERS_TO_FEET * METERS_TO_FEET);
    return `${sqFt.toLocaleString()} sq ft`;
  }
  return `${Math.round(sqMeters).toLocaleString()} sq m`;
}

export function convertForDisplay(meters, unit = 'm') {
  return unit === 'ft'
    ? Number((meters * METERS_TO_FEET).toFixed(1))
    : Number(meters.toFixed(2));
}
