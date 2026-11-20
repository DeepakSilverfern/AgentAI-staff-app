import ar from '@/messages/ar.json';
import en from '@/messages/en.json';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));
}

describe('messages', () => {
  it('Arabic has every English key', () => {
    expect(keys(ar).sort()).toEqual(keys(en).sort());
  });
});
