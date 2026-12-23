import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/** Title of a profile subpage on phones, where the menu is on a page of its own. */
export const MobileProfileHeader = ({ title }: { title: string }) => (
  <div className="md:hidden flex items-center gap-3 pt-4 mb-6">
    <Link
      to="/profile"
      className="p-2 -ml-2 hover:bg-gray-100 rounded-full transition-colors"
      aria-label="Back to the profile"
    >
      <ArrowLeft className="w-5 h-5" />
    </Link>
    <h1 className="text-xl font-bold">{title}</h1>
  </div>
);
