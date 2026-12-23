import { Info } from 'lucide-react';
import { Card } from '../ui/Card';

const TIPS = [
  {
    title: 'Photos',
    description: 'Add at least three clear photos from different angles.',
  },
  {
    title: 'Description',
    description: 'Say what condition the item is in and what comes with it.',
  },
  {
    title: 'Price',
    description: 'Look at the prices of similar items first.',
  },
];

export const ListingTips = () => (
  <Card>
    <div className="flex items-center gap-2 text-purple-main mb-4">
      <Info className="h-5 w-5" />
      <h2 className="font-semibold">Tips for a good listing</h2>
    </div>
    <div className="space-y-4">
      {TIPS.map(({ title, description }) => (
        <div key={title}>
          <h3 className="font-medium mb-1">{title}</h3>
          <p className="text-sm text-gray-600">{description}</p>
        </div>
      ))}
    </div>
  </Card>
);
