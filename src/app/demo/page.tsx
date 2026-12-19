import type { Metadata } from 'next';
import Walkthrough from './Walkthrough';

export const metadata: Metadata = {
  title: 'Who’s asking to book? · Video Intent Scanner',
  description:
    'Review 88 sample YouTube comments, catch a missed appointment question and draft a pinned reply.',
};

export default function DemoPage() {
  return <Walkthrough />;
}
