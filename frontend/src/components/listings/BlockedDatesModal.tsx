import { useState } from 'react';
import { useUpdateItem } from '../../hooks/useItems';
import type { Item } from '../../types';
import { AvailabilityCalendar } from '../ui/AvailabilityCalendar';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Modal } from '../ui/Modal';
import { appendBlockedRanges, getBlockedRanges } from './listingFormValues';

interface BlockedDatesModalProps {
  item: Item;
  onClose: () => void;
}

/** Quick change of the dates when the thing is not available, without opening the whole form. */
export const BlockedDatesModal = ({ item, onClose }: BlockedDatesModalProps) => {
  const [ranges, setRanges] = useState(() => getBlockedRanges(item));
  const { mutate: updateItem, isPending, error } = useUpdateItem();

  const handleSave = () => {
    const data = new FormData();
    appendBlockedRanges(data, ranges);
    updateItem(
      { id: item.id, data, photos: { added: [], removedIds: [], order: [] } },
      { onSuccess: onClose },
    );
  };

  return (
    <Modal isOpen onClose={onClose} title={`Blocked dates: ${item.name}`}>
      <AvailabilityCalendar ranges={ranges} onChange={setRanges} />
      <div className="mt-6 pt-4 border-t border-gray-200 space-y-4">
        <ErrorMessage error={error} />
        <Button fullWidth onClick={handleSave} loading={isPending}>
          Save dates
        </Button>
      </div>
    </Modal>
  );
};
