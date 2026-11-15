import { ClinicHours } from '../models/reservation.model';
export function clinicDate(value: Date | string): string {
  if (typeof value === 'string') return value.slice(0,10);
  return [value.getFullYear(), String(value.getMonth()+1).padStart(2,'0'), String(value.getDate()).padStart(2,'0')].join('-');
}
export function withinClinicHours(start: Date, end: Date, hours: ClinicHours | null): boolean {
  if (!hours || start.toDateString() !== end.toDateString() || end <= start) return false;
  const hhmm = (value: Date) => String(value.getHours()).padStart(2,'0')+':'+String(value.getMinutes()).padStart(2,'0');
  return (hours.days ?? [1,2,3,4,5]).includes(start.getDay()) && hhmm(start) >= hours.start && hhmm(end) <= hours.end;
}
