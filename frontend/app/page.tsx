'use client';

import dynamic from 'next/dynamic';

const SafeSpaceApp = dynamic(() => import('../../src/App'), {
  ssr: false,
  loading: () => <main className="min-h-screen bg-[#F7F8FA]" aria-label="Loading SafeSpace" />,
});

export default function HomePage() {
  return <SafeSpaceApp />;
}
