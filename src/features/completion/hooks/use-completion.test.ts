import { completionNotes } from './use-completion';

describe('completionNotes', () => {
  it('adds parts used on their own line', () => {
    expect(completionNotes(' Cleared blocked drain ', ' R32 0.5 kg ')).toBe('Cleared blocked drain\nParts used: R32 0.5 kg');
    expect(completionNotes('Cleared blocked drain', '')).toBe('Cleared blocked drain');
  });

  it('never sends parts alone as work notes, so the backend still asks for notes', () => {
    expect(completionNotes('   ', 'R32 refrigerant, drain pump')).toBeUndefined();
  });
});
