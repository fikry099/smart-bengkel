import React from 'react';
import { RotateCcw, ArrowRight } from 'lucide-react';

interface ReceptionActionBarProps {
  onReset: () => void;
  onSubmit: (e: React.FormEvent) => void;
  submitting: boolean;
  isDisabled: boolean;
}

export const ReceptionActionBar: React.FC<ReceptionActionBarProps> = ({
  onReset,
  onSubmit,
  submitting,
  isDisabled,
}) => {
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <button
        type="button"
        onClick={onReset}
        className="flex-1 bg-white hover:bg-slate-100 text-slate-700 font-bold py-2.5 px-5 rounded-xl flex items-center justify-center gap-2 text-xs border border-slate-300 transition shadow-xs active:scale-95 cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" />
        <span>Reset</span>
      </button>

      <button
        type="button"
        onClick={onSubmit}
        disabled={submitting || isDisabled}
        className="flex-1 bg-red-600 hover:bg-red-700 text-white font-black py-2.5 px-5 rounded-xl flex items-center justify-center gap-2 text-xs md:text-sm transition shadow-lg shadow-red-600/25 disabled:opacity-50 active:scale-95 cursor-pointer"
      >
        <span>{submitting ? 'Menyimpan Work Order...' : 'Simpan Work Order'}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
};