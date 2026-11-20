import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NotesField } from './notes-field';

const labels = { notes: 'What did you do?', notesPlaceholder: 'e.g.', parts: 'Parts used', partsPlaceholder: 'e.g.' };

describe('NotesField', () => {
  it('reports notes and parts as they are typed', async () => {
    const onNotesChange = vi.fn();
    const onPartsChange = vi.fn();
    render(<NotesField notes="" parts="" onNotesChange={onNotesChange} onPartsChange={onPartsChange} labels={labels} />);
    await userEvent.type(screen.getByLabelText('What did you do?'), 'C');
    await userEvent.type(screen.getByLabelText('Parts used'), 'R');
    expect(onNotesChange).toHaveBeenCalledWith('C');
    expect(onPartsChange).toHaveBeenCalledWith('R');
  });
});
