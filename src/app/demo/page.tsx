import type { Metadata } from 'next';
import Walkthrough from './Walkthrough';

export const metadata: Metadata = {
  title: 'Video Intent Scanner · Guided demo',
  description:
    'Scan a dermatologist’s channel, explore 88 sample comments and draft a pinned reply.',
};

export default function DemoPage() {
  return <Walkthrough />;
}
