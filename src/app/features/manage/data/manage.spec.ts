import { serviceCode, toEmployee, toManagedService, toQualifiedIds } from './manage.models';

describe('management data', () => {
  it('builds a valid service code from any name', () => {
    expect(serviceCode('Vacinação anual')).toBe('VACINACAO_ANUAL');
    expect(serviceCode(' Raio-X (tórax) ')).toBe('RAIO_X_TORAX');
    expect(serviceCode('2.ª consulta')).toMatch(/^S_2/);
    for (const name of ['2.ª consulta', 'a'.repeat(100), '日本', `${'a'.repeat(63)} b`]) {
      expect(serviceCode(name)).toMatch(/^[A-Z][A-Z0-9_]{0,63}$/);
    }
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
