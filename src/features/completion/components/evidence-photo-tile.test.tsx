import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EvidencePhotoTile } from './evidence-photo-tile';

const labels = { add: 'Add after photo', taken: 'After photo', savedOffline: 'Saved offline' };

describe('EvidencePhotoTile', () => {
  it('opens the rear camera and hands over the photo', async () => {
    const onCapture = vi.fn();
    render(<EvidencePhotoTile labels={labels} state="empty" onCapture={onCapture} />);
    const input = screen.getByLabelText('Add after photo');
    expect(input).toHaveAttribute('type', 'file');
    expect(input).toHaveAttribute('accept', 'image/*');
    expect(input).toHaveAttribute('capture', 'environment');
    const photo = new File(['x'], 'IMG_1.jpg', { type: 'image/jpeg' });
    await userEvent.upload(input, photo);
    expect(onCapture).toHaveBeenCalledWith(photo);
  });

  it('shows the photo is taken, and when it is still only on the phone', () => {
    const { rerender } = render(<EvidencePhotoTile labels={labels} state="saved-offline" onCapture={() => {}} />);
    expect(screen.getByText('✓ After photo')).toBeInTheDocument();
    expect(screen.getByText('Saved offline')).toBeInTheDocument();
    rerender(<EvidencePhotoTile labels={labels} state="done" onCapture={() => {}} />);
    expect(screen.queryByText('Saved offline')).not.toBeInTheDocument();
  });
});
