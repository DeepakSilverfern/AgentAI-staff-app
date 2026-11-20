import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export interface NotesFieldProps {
  notes: string;
  parts: string;
  onNotesChange: (value: string) => void;
  onPartsChange: (value: string) => void;
  labels: { notes: string; notesPlaceholder: string; parts: string; partsPlaceholder: string };
  disabled?: boolean;
}

/** "What did you do?" and "Parts used" for the completion form. */
export function NotesField({ notes, parts, onNotesChange, onPartsChange, labels, disabled }: NotesFieldProps) {
  return (
    <>
      <FormField label={labels.notes}>
        <Textarea value={notes} maxLength={1800} placeholder={labels.notesPlaceholder} onChange={(e) => onNotesChange(e.target.value)} disabled={disabled} />
      </FormField>
      <FormField label={labels.parts}>
        <Input value={parts} maxLength={180} placeholder={labels.partsPlaceholder} onChange={(e) => onPartsChange(e.target.value)} disabled={disabled} />
      </FormField>
    </>
  );
}
