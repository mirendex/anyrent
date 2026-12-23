import { useState } from 'react';
import {
  MessageCircle,
  PackagePlus,
  RotateCcw,
  Search,
  Send,
  Smile,
  Star,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { Card } from '../ui/Card';

interface Step {
  icon: LucideIcon;
  title: string;
  description: string;
}

const RENTER_STEPS: Step[] = [
  {
    icon: Search,
    title: 'Find an item',
    description: 'Search by name, category, price and the dates you need.',
  },
  {
    icon: MessageCircle,
    title: 'Talk to the owner',
    description: 'Ask questions in the chat and send a booking request.',
  },
  {
    icon: Smile,
    title: 'Pick it up',
    description: 'Check the item, pay the owner and use it for as long as you agreed.',
  },
  {
    icon: RotateCcw,
    title: 'Return and review',
    description: 'Bring it back on time and tell others how it went.',
  },
];

const OWNER_STEPS: Step[] = [
  {
    icon: PackagePlus,
    title: 'Create a listing',
    description: "Add photos, a price and the terms. It's free.",
  },
  {
    icon: Send,
    title: 'Answer requests',
    description: 'You get a notification and decide who can rent your item.',
  },
  {
    icon: TrendingUp,
    title: 'Get paid',
    description: 'The renter pays you directly when you hand over the item.',
  },
  {
    icon: Star,
    title: 'Build your rating',
    description: 'Good reviews bring more requests.',
  },
];

/** Colors of the first, second, third and fourth step. */
const STEP_COLORS = [
  'bg-purple-50 text-purple-main',
  'bg-green-50 text-green-600',
  'bg-blue-50 text-blue-600',
  'bg-orange-50 text-orange-600',
];

const TAB =
  'relative flex-1 py-2.5 px-3 md:py-2 text-xs sm:text-sm font-medium transition-colors duration-300';

export const HowItWorksSection = () => {
  const [isOwner, setIsOwner] = useState(false);
  const steps = isOwner ? OWNER_STEPS : RENTER_STEPS;

  return (
    <Card className="border border-gray-100 py-10 md:py-14 px-4 sm:px-6 lg:px-8">
      <h2 className="text-2xl md:text-3xl font-bold text-center mb-8 md:mb-10">How it works</h2>

      <div className="flex max-w-xs sm:max-w-sm mx-auto mb-8 md:mb-10 p-1 rounded-full bg-gray-100">
        <div className="relative flex w-full">
          <div
            className={`absolute inset-y-0 left-0 w-1/2 bg-white rounded-full shadow-sm transition-transform duration-300 ${
              isOwner ? 'translate-x-full' : ''
            }`}
          />
          <button
            type="button"
            onClick={() => setIsOwner(false)}
            aria-pressed={!isOwner}
            className={`${TAB} ${isOwner ? 'text-gray-600 hover:text-gray-800' : 'text-purple-main'}`}
          >
            I want to rent
          </button>
          <button
            type="button"
            onClick={() => setIsOwner(true)}
            aria-pressed={isOwner}
            className={`${TAB} ${isOwner ? 'text-green-dark' : 'text-gray-600 hover:text-gray-800'}`}
          >
            I want to rent out
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto grid sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {steps.map(({ icon: Icon, title, description }, index) => (
          <div
            key={title}
            className="flex md:flex-col items-start md:items-center gap-4 md:gap-3 p-4 md:text-center rounded-xl md:rounded-2xl border border-gray-100 transition-shadow hover:shadow-md"
          >
            <div
              className={`flex-shrink-0 flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full ${STEP_COLORS[index]}`}
            >
              <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-semibold mb-1 md:mb-2 text-gray-800">{title}</h3>
              <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">{description}</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};
