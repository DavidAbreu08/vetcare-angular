import { splitCandidates } from './candidates';
import { freeServiceCode, serviceCode, toEmployee, toManagedService, toPerson, toQualifiedIds } from './manage.models';

describe('management data', () => {
  it('builds a valid service code from any name', () => {
    expect(serviceCode('Vacinação anual')).toBe('VACINACAO_ANUAL');
    expect(serviceCode(' Raio-X (tórax) ')).toBe('RAIO_X_TORAX');
    expect(serviceCode('2.ª consulta')).toMatch(/^S_2/);
    for (const name of ['2.ª consulta', 'a'.repeat(100), '日本', `${'a'.repeat(63)} b`]) {
      expect(serviceCode(name)).toMatch(/^[A-Z][A-Z0-9_]{0,63}$/);
    }
  });

  it('finds another code when a renamed service kept the first one', () => {
    expect(freeServiceCode('Consulta', new Set([null]))).toBe('CONSULTA');
    expect(freeServiceCode('Consulta', new Set(['CONSULTA', 'CONSULTA_2']))).toBe('CONSULTA_3');
    expect(freeServiceCode('a'.repeat(100), new Set(['A'.repeat(64)]))).toMatch(/^A{60}_2$/);
  });

  it('reads who is qualified from employees or from links to them', () => {
    expect(toPerson({ id: '1', user: { name: 'Inês' } })).toEqual({ employeeId: '1', name: 'Inês' });
    expect(toPerson({ id: 'link', employeeId: '1', employee: { id: '1', name: 'Rui' } })).toEqual({ employeeId: '1', name: 'Rui' });
    expect(toPerson({ id: '1' })).toBeNull();
  });

  it('separates who is free at the requested time from everyone else qualified', () => {
    const slot = (startAt: string) => ({ startAt, endAt: startAt, localStart: '' });
    const available = [
      { employeeId: 'a', name: 'A', slots: [slot('2026-12-16T10:00:00.000Z')] },
      { employeeId: 'b', name: 'B', slots: [slot('2026-12-16T10:15:00.000Z')] },
    ];
    const qualified = [{ employeeId: 'a', name: 'A' }, { employeeId: 'c', name: 'C' }];
    const { free, others } = splitCandidates(available, qualified, '2026-12-16T10:00:00Z');
    expect(free.map((p) => p.employeeId)).toEqual(['a']);
    expect(others.map((p) => p.employeeId).sort()).toEqual(['b', 'c']);
    expect(splitCandidates([], qualified, '2026-12-16T10:00:00Z').others).toHaveLength(2);
  });

  it('reads employees with the account nested or flat', () => {
    expect(toEmployee({ id: '1', isAvailableForBookings: true, user: { name: 'Inês', email: 'i@x.pt' } })).toEqual({
      id: '1',
      name: 'Inês',
      email: 'i@x.pt',
      isAvailableForBookings: true,
    });
    expect(toEmployee({ id: '1', name: 'Rui' })).toMatchObject({ name: 'Rui', email: null, isAvailableForBookings: false });
    expect(toEmployee({ name: 'x' })).toBeNull();
  });

  it('keeps inactive services', () => {
    expect(toManagedService({ id: '1', name: 'A', durationMinutes: 20, isActive: false })?.isActive).toBe(false);
  });

  it('never guesses the qualifications, because saving replaces them', () => {
    const known = new Set(['a', 'b']);
    expect(toQualifiedIds([{ id: 'a' }, { id: 'link', serviceId: 'b' }], known)).toEqual(['a', 'b']);
    expect(toQualifiedIds([{ id: 'link', service: { id: 'b' } }], known)).toEqual(['b']);
    expect(toQualifiedIds([], known)).toEqual([]);
    for (const bad of [null, {}, [{ id: 'unknown' }], [{ id: 'a' }, {}]]) {
      expect(() => toQualifiedIds(bad, known)).toThrow();
    }
  });
});
