import { PackagePlus } from 'lucide-react';
import { LinkButton } from '../ui/LinkButton';
import { EmptyState } from '../ui/EmptyState';

export const NoListingsYet = ({ title }: { title: string }) => (
  <EmptyState icon={PackagePlus} title={title} message="Be the first to rent something out here.">
    <LinkButton to="/create">Create a listing</LinkButton>
  </EmptyState>
);
