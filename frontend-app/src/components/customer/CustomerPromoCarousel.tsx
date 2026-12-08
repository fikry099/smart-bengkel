import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  onNavigate?: (tab: 'service' | 'history') => void;
}

const slides = [
  {
    image: '/bgLogin.png',
    imageAlt: 'Mobil di depan bengkel Bekti Auto Solution',
    title: 'Pantau progres servis dengan mudah',
    description: 'Lihat status dan estimasi kendaraan langsung dari portal pelanggan.',
    action: 'Lihat progres',
    tab: 'service',
  },
  {
    image: '/bgLoginAdmin.png',
    imageAlt: 'Rak suku cadang dan perlengkapan bengkel',
    title: 'Riwayat servis tersimpan rapi',
    description: 'Temukan kembali rincian pekerjaan dan biaya servis kendaraan Anda.',
    action: 'Buka riwayat',
    tab: 'history',
  },
] as const;

export const CustomerPromoCarousel: React.FC<Props> = ({ onNavigate }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const activeSlide = slides[activeIndex];

  useEffect(() => {
    if (isPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const intervalId = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 6500);

    return () => window.clearInterval(intervalId);
  }, [isPaused]);

  const showPrevious = () => {
    setActiveIndex((index) => (index - 1 + slides.length) % slides.length);
  };

  const showNext = () => {
    setActiveIndex((index) => (index + 1) % slides.length);
  };

  return (
    <section
      aria-label="Informasi layanan Bekti Auto Solution"
      aria-roledescription="carousel"
      className="relative isolate h-56 overflow-hidden rounded-2xl bg-[#1A1D20] text-white shadow-sm sm:h-64"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <img
        key={activeSlide.image}
        src={activeSlide.image}
        alt={activeSlide.imageAlt}
        className="absolute inset-0 h-full w-full animate-in fade-in object-cover duration-500"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#1A1D20]/95 via-[#1A1D20]/75 to-[#1A1D20]/20" />

      <div className="relative z-10 flex h-full max-w-xl flex-col items-start justify-center p-5 pr-16 sm:p-7 sm:pr-20">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-red-200">Info pelanggan</p>
        <h2 className="mt-2 text-xl font-black leading-tight sm:text-2xl">{activeSlide.title}</h2>
        <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-200 sm:text-sm">
          {activeSlide.description}
        </p>
        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate(activeSlide.tab)}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-[#1A1D20] transition hover:bg-red-50"
          >
            {activeSlide.action}
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="absolute right-3 top-3 z-20 flex gap-2">
        <button
          type="button"
          onClick={showPrevious}
          aria-label="Tampilkan informasi sebelumnya"
          className="rounded-full bg-black/40 p-2 text-white transition hover:bg-black/70"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={showNext}
          aria-label="Tampilkan informasi berikutnya"
          className="rounded-full bg-black/40 p-2 text-white transition hover:bg-black/70"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div role="group" aria-label="Pilih informasi" className="absolute bottom-4 right-5 z-20 flex items-center gap-1.5">
        {slides.map((slide, index) => (
          <button
            key={slide.image}
            type="button"
            onClick={() => setActiveIndex(index)}
            aria-label={`Tampilkan informasi ${index + 1}`}
            aria-current={index === activeIndex}
            className={`h-2 rounded-full transition-all ${
              index === activeIndex ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
            }`}
          />
        ))}
      </div>
    </section>
  );
};
