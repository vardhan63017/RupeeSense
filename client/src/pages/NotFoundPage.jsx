import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Home } from 'lucide-react';
import PrimaryButton from '../components/ui/PrimaryButton';

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
      <div className="w-14 h-14 rounded-2xl bg-amber-400/10 text-amber-600 flex items-center justify-center mb-4 border border-amber-500/30">
        <AlertTriangle className="w-7 h-7" />
      </div>
      <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">
        Page Not Found
      </h1>
      <p className="text-xs sm:text-sm text-slate-500 max-w-md mb-6 leading-relaxed">
        The destination you requested does not exist or may have been moved. Return to your RupeeSense financial overview.
      </p>
      <PrimaryButton
        icon={Home}
        onClick={() => navigate('/dashboard')}
      >
        Back to Overview
      </PrimaryButton>
    </div>
  );
}
