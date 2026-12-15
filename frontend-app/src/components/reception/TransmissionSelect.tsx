import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Settings2 } from 'lucide-react';

const transmissionOptions = [
  { value: 'AT', label: 'AT', description: 'Otomatis' },
  { value: 'MT', label: 'MT', description: 'Manual' },
  { value: 'CVT', label: 'CVT', description: 'Continuously Variable' },
] as const;

interface TransmissionSelectProps {
  value: string;
  hasError: boolean;
  describedBy?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
}

export const TransmissionSelect: React.FC<TransmissionSelectProps> = ({
  value,
  hasError,
  describedBy,
  onChange,
  onBlur,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedIndex = transmissionOptions.findIndex((option) => option.value === value);
  const selectedOption = transmissionOptions[selectedIndex];

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const openMenu = () => {
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setIsOpen(true);
  };

  const selectOption = (index: number) => {
    onChange(transmissionOptions[index].value);
    setActiveIndex(index);
    setIsOpen(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        openMenu();
        return;
      }

      const direction = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((index) => (index + direction + transmissionOptions.length) % transmissionOptions.length);
      return;
    }

    if (event.key === 'Home' || event.key === 'End') {
      if (isOpen) {
        event.preventDefault();
        setActiveIndex(event.key === 'Home' ? 0 : transmissionOptions.length - 1);
      }
      return;
    }

    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      setIsOpen(false);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (isOpen) {
        selectOption(activeIndex);
      } else {
        openMenu();
      }
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        id="transmission"
        type="button"
        role="combobox"
        aria-labelledby="transmission-label transmission-value"
        aria-required="true"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? 'transmission-listbox' : undefined}
        aria-activedescendant={isOpen ? `transmission-option-${transmissionOptions[activeIndex].value}` : undefined}
        aria-invalid={hasError}
        aria-describedby={describedBy}
        onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          onBlur();
          setIsOpen(false);
        }}
        className={`flex w-full items-center justify-between rounded-xl border ${
          hasError ? 'border-red-500 bg-red-50' : 'border-slate-300 bg-[#F4F5F3]'
        } px-3 py-2.5 text-left text-xs font-medium text-slate-900 transition focus:border-red-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-100`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className={`flex h-7 min-w-9 items-center justify-center rounded-lg px-2 text-[10px] font-black ${
            selectedOption ? 'bg-red-50 text-red-700' : 'bg-slate-200 text-slate-500'
          }`}>
            {selectedOption?.value || <Settings2 className="h-3.5 w-3.5" />}
          </span>
          <span id="transmission-value" className={selectedOption ? 'font-semibold text-slate-800' : 'text-slate-500'}>
            {selectedOption ? `${selectedOption.label} (${selectedOption.description})` : 'Pilih transmisi'}
          </span>
        </span>
        <ChevronDown className={`ml-3 h-4 w-4 shrink-0 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div
          id="transmission-listbox"
          role="listbox"
          aria-labelledby="transmission-label"
          className="absolute left-0 right-0 top-full z-30 mt-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10"
        >
          {transmissionOptions.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = index === activeIndex;

            return (
              <div
                id={`transmission-option-${option.value}`}
                key={option.value}
                role="option"
                aria-selected={isSelected}
                onMouseDown={(event) => event.preventDefault()}
                onMouseMove={() => setActiveIndex(index)}
                onClick={() => selectOption(index)}
                className={`flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 transition ${
                  isSelected
                    ? 'bg-red-50 text-red-700'
                    : isActive
                      ? 'bg-slate-50 text-slate-900'
                      : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className={`flex h-8 min-w-10 items-center justify-center rounded-lg px-2 text-[10px] font-black ${
                    isSelected ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {option.value}
                  </span>
                  <span>
                    <span className="block text-xs font-bold">{option.label}</span>
                    <span className={`block text-[10px] ${isSelected ? 'text-red-600/80' : 'text-slate-500'}`}>
                      {option.description}
                    </span>
                  </span>
                </span>
                {isSelected && <Check className="h-4 w-4 text-red-600" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
