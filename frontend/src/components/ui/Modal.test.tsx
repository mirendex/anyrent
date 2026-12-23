import { useState, type ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { Modal } from './Modal';

const ModalWithButton = ({ title, children }: { title: string; children?: ReactNode }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button onClick={() => setIsOpen(true)}>{title}</button>
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title={title}>
        <input aria-label={`Field: ${title}`} />
        {children}
      </Modal>
    </>
  );
};

it('keeps the focus inside and closes one window at a time', async () => {
  const user = userEvent.setup();
  render(
    <ModalWithButton title="Filters">
      <ModalWithButton title="Dates" />
    </ModalWithButton>,
  );
  await user.click(screen.getByRole('button', { name: 'Filters' }));
  expect(screen.getByRole('dialog', { name: 'Filters' })).toContainElement(
    document.activeElement as HTMLElement,
  );

  await user.click(screen.getByRole('button', { name: 'Dates' }));
  await user.click(screen.getByLabelText('Field: Dates'));
  expect(screen.getByRole('dialog', { name: 'Dates' })).toBeInTheDocument();

  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog', { name: 'Dates' })).not.toBeInTheDocument();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Filters' })).toHaveFocus();
});
