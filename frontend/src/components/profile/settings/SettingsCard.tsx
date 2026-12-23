import type { ReactNode } from 'react';
import { Card } from '../../ui/Card';

export const SettingsCard = ({ title, children }: { title: string; children: ReactNode }) => (
  <Card>
    <h2 className="text-xl font-semibold mb-6">{title}</h2>
    {children}
  </Card>
);
