import { Measurement } from './tutor.models';

export type DatedMeasurement = Measurement & { measuredAt: string };

/** Everything measured of one type. */
export interface HealthMetric {
  type: Measurement['measurementType'];
  latest: Measurement;
  /** The one before the latest, when both have a date. */
  previous: DatedMeasurement | null;
  /** Dated measurements, oldest first. */
  series: DatedMeasurement[];
}

const isDated = (m: Measurement): m is DatedMeasurement => m.measuredAt !== null;

/** Groups by type, weight first. The API orders by when it was recorded; what matters here is when it was measured. */
export function healthOf(measurements: readonly Measurement[]): HealthMetric[] {
  const byType = new Map<string, Measurement[]>();
  for (const m of measurements) {
    byType.set(m.measurementType.id, [...(byType.get(m.measurementType.id) ?? []), m]);
  }
  return [...byType.values()]
    .map((all) => {
      const series = all.filter(isDated).sort((a, b) => Date.parse(a.measuredAt) - Date.parse(b.measuredAt));
      return {
        type: all[0].measurementType,
        latest: series.at(-1) ?? all[0],
        previous: series.at(-2) ?? null,
        series,
      };
    })
    .sort((a, b) => Number(isWeight(b)) - Number(isWeight(a)) || a.type.name.localeCompare(b.type.name));
}

export const isWeight = (metric: HealthMetric): boolean => metric.type.code === 'WEIGHT';

/** Undated ones last. */
export function newestFirst(measurements: readonly Measurement[]): Measurement[] {
  const when = (m: Measurement) => (m.measuredAt ? Date.parse(m.measuredAt) : 0);
  return [...measurements].sort((a, b) => when(b) - when(a));
}
