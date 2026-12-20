'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Startmatch from '@/components/Startmatch';
import { createMatch } from '@/lib/cricketEngine';
import { saveActiveMatch } from '@/lib/cricketStore';

export default function MatchSetupPage() {
  const router = useRouter();
  const [mode, setMode] = useState('normal');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const m = localStorage.getItem('cric_mgmt_mode_v1');
      if (m === 'tournament' || m === 'normal') {
        setMode(m);
      }
    }
  }, []);

  const handleStartMatch = (config) => {
    const newMatch = createMatch(config);
    saveActiveMatch(newMatch);
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <Navbar />
      <main className="w-full px-4 sm:px-8 py-6">
        <Startmatch onStartMatch={handleStartMatch} initialMode={mode} />
      </main>
    </div>
  );
}
