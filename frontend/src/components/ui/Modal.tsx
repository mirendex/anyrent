import type { ReactNode } from 'react';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/** Closes with Escape or a click outside. Keeps the focus inside and returns it afterwards. */
export const Modal = ({ isOpen, onClose, title, children }: ModalProps) => (
  <Dialog open={isOpen} onClose={onClose} className="relative z-[999] outline-none">
    <div className="fixed inset-0 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <DialogPanel className="bg-white rounded-[30px] w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col shadow-xl">
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-gray-100 flex-shrink-0">
          <DialogTitle className="text-lg sm:text-xl font-semibold text-gray-800">{title}</DialogTitle>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 sm:p-2 -m-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-300"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 overscroll-contain">{children}</div>
      </DialogPanel>
    </div>
  </Dialog>
);
