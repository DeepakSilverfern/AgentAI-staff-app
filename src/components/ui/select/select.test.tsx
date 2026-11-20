import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Select } from './select';

it('renders options and reports changes', async () => {
  const onChange = vi.fn();
  render(
    <Select
      aria-label="Area"
      placeholder="Choose an area"
      options={[
        { value: 'pet', label: 'Pets' },
        { value: 'parking', label: 'Parking' },
      ]}
      onChange={(e) => onChange(e.target.value)}
    />,
  );
  expect(screen.getAllByRole('option')).toHaveLength(3);
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Area' }), 'parking');
  expect(onChange).toHaveBeenCalledWith('parking');
});
