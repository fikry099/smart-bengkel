import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Activity, ArrowRight, ArrowUpRight, Check, ClipboardCheck, Clock, Disc,
  Droplet, MapPin, Menu, MessageCircle, Scan, Wrench, X,
} from 'lucide-react';

const publicPages = [
  { label: 'Beranda', id: 'beranda' },
  { label: 'Layanan', id: 'layanan' },
  { label: 'Keunggulan & Alur', id: 'keunggulan-alur' },
  { label: 'Tentang Kami', id: 'tentang-kami' },
  { label: 'Pantau Servis', id: 'pantau-servis' },
] as const;

const services = [
  {
    title: 'Engine scan & analisa',
    description: 'Pemeriksaan untuk membantu mencari penyebab gangguan pada mesin dan sistem injeksi.',
    Icon: Scan,
  },
  {
    title: 'Tune up & ganti oli',
    description: 'Perawatan mesin dan penggantian oli sesuai kondisi serta kebutuhan kendaraan.',
    Icon: Droplet,
  },
  {
    title: 'Gurah mesin',
    description: 'Konsultasikan kebutuhan gurah mesin dengan mekanik berdasarkan kondisi kendaraan.',
    Icon: Activity,
  },
  {
    title: 'Servis rem',
    description: 'Pemeriksaan komponen pengereman jika respons rem berubah atau terdengar bunyi.',
    Icon: Disc,
  },
  {
    title: 'Cek kaki-kaki',
    description: 'Pemeriksaan kaki-kaki ketika terdengar bunyi atau kenyamanan berkendara berubah.',
    Icon: Wrench,
  },
  {
    title: 'Kelistrikan',
    description: 'Pemeriksaan gangguan pada aki, lampu, starter, dan sistem kelistrikan kendaraan.',
    Icon: Activity,
  },
  {
    title: 'Servis AC',
    description: 'Pemeriksaan sistem AC ketika pendinginan atau kinerjanya terasa kurang optimal.',
    Icon: Clock,
  },
  {
    title: 'Overhaul',
    description: 'Pengerjaan kopling, transmisi, atau mesin sesuai hasil pemeriksaan dan persetujuan.',
    Icon: Wrench,
  },
  {
    title: 'Keluhan lainnya',
    description: 'Ada gejala lain pada mobil? Ceritakan kepada kami agar dapat dibantu pemeriksaannya.',
    Icon: MessageCircle,
  },
] as const;

const maintenanceImpacts = [
  {
    title: 'Oli terlambat diganti',
    description: 'Oli yang kualitasnya menurun dapat mengurangi perlindungan komponen mesin.',
  },
  {
    title: 'Aki dan kelistrikan',
    description: 'Aki melemah dapat menimbulkan kendala starter atau membuat lampu redup.',
  },
  {
    title: 'Filter kotor',
    description: 'Filter udara atau bahan bakar yang kotor dapat mengganggu aliran dan pembakaran.',
  },
  {
    title: 'Komponen rem aus',
    description: 'Keausan pada sistem pengereman dapat menurunkan respons rem.',
  },
  {
    title: 'Kerusakan lanjutan',
    description: 'Gangguan kecil yang dibiarkan berisiko berkembang dan menambah biaya perbaikan.',
  },
] as const;

const serviceSteps = [
  ['01', 'Sampaikan keluhan', 'Ceritakan gejala dan informasi kendaraan kepada admin.'],
  ['02', 'Pemeriksaan kendaraan', 'Mekanik memeriksa kondisi kendaraan dan mencatat temuan.'],
  ['03', 'Tinjau dan setujui estimasi', 'Admin menjelaskan temuan serta estimasi sebelum pekerjaan dimulai.'],
  ['04', 'Ikuti progres servis', 'Setelah disetujui, progres servis dapat dipantau melalui portal pelanggan.'],
] as const;

const advantages = [
  {
    title: 'Pemeriksaan terlebih dahulu',
    description: 'Keluhan dan kondisi mobil diperiksa sebelum pekerjaan yang disarankan ditentukan.',
    Icon: Scan,
  },
  {
    title: 'Estimasi dijelaskan',
    description: 'Temuan dan perkiraan pekerjaan disampaikan agar dapat ditinjau bersama admin.',
    Icon: ClipboardCheck,
  },
  {
    title: 'Progres dapat dipantau',
    description: 'Setelah servis tercatat, informasi pengerjaan tersedia di portal pelanggan.',
    Icon: Activity,
  },
] as const;

const whatsappUrl = 'https://wa.me/6282245829969';
const whatsappConsultationUrl = `${whatsappUrl}?text=Saya%20ingin%20berkonsultasi%20tentang%20servis%20mobil.`;

export const LandingPage: React.FC = () => {
  const { pathname, hash } = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const revealTargets = document.querySelectorAll<HTMLElement>('[data-scroll-reveal]');

    if (!('IntersectionObserver' in window)) {
      revealTargets.forEach((target) => target.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        } else {
          entry.target.classList.remove('is-visible');
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -32px 0px',
    });

    revealTargets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 8);

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);

    if (hash) {
      window.requestAnimationFrame(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView();
      });
      return;
    }

    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col scroll-smooth bg-[#F4F5F3] font-sans text-slate-900 selection:bg-red-600 selection:text-white">
      <header className={`sticky top-0 z-50 flex items-center justify-between border-b px-5 py-3 text-slate-900 transition-all duration-300 md:px-12 ${
        isScrolled
          ? 'border-slate-200/70 bg-white/85 shadow-sm backdrop-blur-md'
          : 'border-slate-200/80 bg-white shadow-xs'
      }`}>
        <Link to="/#beranda" className="flex items-center gap-3" aria-label="Bekti Auto Solution, beranda">
          <img
            src="/BASaja.png"
            alt="Bekti Auto Solution"
            className="h-10 w-auto rounded-lg object-contain"
          />
          <div>
            <p className="text-sm font-extrabold uppercase leading-none tracking-tight text-slate-900">Bekti Auto</p>
            <p className="text-[10px] font-bold tracking-wide text-red-600">SOLUTION</p>
          </div>
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-7 text-xs font-bold text-slate-700 lg:flex">
          {publicPages.map((page) => (
            <Link key={page.id} to={`/#${page.id}`} className="transition hover:text-red-600">
              {page.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a
            href="/auth"
            className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-xs transition hover:bg-slate-100"
          >
            Masuk <ArrowUpRight className="h-3.5 w-3.5 text-slate-600" />
          </a>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileMenuOpen}
            className="p-1 text-slate-800 focus:outline-hidden lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <nav aria-label="Navigasi seluler" className="space-y-3 border-b border-slate-200 bg-white px-5 py-4 text-sm font-bold text-slate-800 shadow-md lg:hidden">
          {publicPages.map((page) => (
            <Link
              key={page.id}
              to={`/#${page.id}`}
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1 transition hover:text-red-600"
            >
              {page.label}
            </Link>
          ))}
        </nav>
      )}

      <main className="flex-1">
        <section id="beranda" className="relative scroll-mt-24 overflow-hidden bg-[#1A1D20] px-5 py-14 text-white md:px-12 md:py-20">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="ambient-orb absolute -left-32 top-0 h-80 w-80 rounded-full bg-red-600/10 blur-3xl" />
            <div className="ambient-orb ambient-orb--slow absolute bottom-[-8rem] left-[35%] h-72 w-72 rounded-full bg-red-500/5 blur-3xl" />
            <div className="ambient-ring absolute -right-36 -top-32 h-[34rem] w-[34rem] rounded-full border border-white/[0.06]" />
          </div>
          <div className="relative z-10 mx-auto grid max-w-screen-2xl grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-14">
            <div className="space-y-6">
              <span className="inline-flex rounded-full border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-red-300">
                Bengkel Mobil Injeksi · Spesialis Nissan · Jogja
              </span>
              <h1 className="max-w-xl text-4xl font-black leading-[1.05] tracking-tight text-white md:text-6xl">
                Rawat mobil dengan tepat.
                <span className="block text-red-500">Berkendara lebih tenang.</span>
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-slate-300 md:text-base">
                Bekti Auto Solution membantu merawat dan memeriksa mobil Anda. Ditangani mekanik berpengalaman dengan proses yang jelas, dari pemeriksaan hingga estimasi servis.
              </p>
              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <a
                  href={whatsappConsultationUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-red-600/20 transition hover:bg-red-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  Konsultasi via WhatsApp
                </a>
                <Link
                  to="/#layanan"
                  className="flex items-center justify-center rounded-xl border border-slate-700 bg-slate-800/80 px-6 py-3.5 text-sm font-bold text-slate-200 transition hover:bg-slate-800"
                >
                  Lihat layanan
                </Link>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs font-medium text-slate-300 md:text-sm">
                <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-red-500" /> Pemeriksaan sebelum estimasi</span>
                <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-red-500" /> Konfirmasi sebelum pengerjaan</span>
              </div>
            </div>
            <div className="relative overflow-hidden rounded-3xl border border-white/10 shadow-2xl shadow-black/30">
              <img
                src="/bgLogin.png"
                alt="Tampak depan bengkel Bekti Auto Solution"
                className="h-72 w-full object-cover object-center md:h-[420px]"
              />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white/95 p-4 text-slate-900 shadow-xl backdrop-blur-md">
                <div>
                  <p className="text-sm font-extrabold">Bekti Auto Solution</p>
                  <p className="text-xs font-medium text-slate-500">Spesialis Nissan · Melayani mobil umum</p>
                </div>
                <MapPin className="h-4 w-4 shrink-0 text-red-600" />
              </div>
            </div>
          </div>
        </section>

        <section id="perawatan" data-scroll-reveal className="scroll-reveal scroll-mt-24 bg-white px-5 py-12 md:px-12 md:py-14">
          <div className="mx-auto max-w-screen-2xl">
            <div className="mb-7 max-w-3xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">PENTINGNYA SERVIS RUTIN</span>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900 md:text-3xl">
                Perawatan berkala membantu menjaga performa dan keamanan kendaraan.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Pemeriksaan mesin, rem, ban, dan komponen lainnya membantu mengetahui kondisi mobil lebih awal. Jika perawatan tertunda, gangguan kecil dapat berkembang menjadi kerusakan yang lebih serius.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {maintenanceImpacts.map((item, index) => (
                <article key={item.title} className="rounded-2xl border border-slate-200 bg-[#F4F5F3] p-5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-600">
                    {index === 0 ? <Droplet className="h-4 w-4" /> : index === 3 ? <Disc className="h-4 w-4" /> : <Activity className="h-4 w-4" />}
                  </span>
                  <h3 className="mt-3 text-sm font-extrabold text-slate-900">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="layanan" data-scroll-reveal className="scroll-reveal relative isolate scroll-mt-24 overflow-hidden bg-[#F4F5F3] px-5 py-14 md:px-12">
          <div aria-hidden="true" className="workshop-light pointer-events-none absolute inset-0" />
          <div className="relative z-10 mx-auto max-w-screen-2xl">
            <div className="mb-7 max-w-3xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">LAYANAN BENGKEL</span>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900 md:text-3xl">
                Bengkel mobil injeksi Bekti Auto Solution siap melayani.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Dari servis berkala hingga keluhan mesin, ceritakan gejalanya kepada kami. Kendaraan akan diperiksa sebelum pekerjaan dan estimasi dijelaskan.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {services.map(({ title, description, Icon }) => (
                <article key={title} className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-red-300 hover:shadow-md">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-100 bg-red-50 text-red-600">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-extrabold text-slate-900">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{description}</p>
                </article>
              ))}
            </div>
            <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-red-100 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Belum yakin layanan yang dibutuhkan?</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">Ceritakan jenis mobil, gejala, dan kapan keluhan mulai terasa. Tim kami akan membantu mengarahkan.</p>
              </div>
              <a
                href={whatsappConsultationUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-red-700"
              >
                Tanya layanan <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </section>

        <section id="keunggulan-alur" data-scroll-reveal className="scroll-reveal scroll-mt-24 bg-white px-5 py-14 md:px-12">
          <div className="mx-auto max-w-screen-2xl">
            <div className="max-w-3xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">KENAPA BEKTI AUTO?</span>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900 md:text-3xl">
                Ditangani mekanik berpengalaman, dengan kualitas pengerjaan terjaga dan harga terjangkau.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Pelanggan dapat memahami kondisi kendaraan dan estimasi pekerjaan sebelum mengambil keputusan servis.
              </p>
            </div>
            <div className="mt-7 grid gap-4 md:grid-cols-3">
              {advantages.map(({ title, description, Icon }) => (
                <article key={title} className="rounded-2xl border border-slate-200 bg-[#F4F5F3] p-5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3 font-extrabold text-slate-900">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{description}</p>
                </article>
              ))}
            </div>

            <div className="mt-10 border-t border-slate-200 pt-8">
              <div className="max-w-2xl">
                <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">ALUR SERVIS</span>
                <h3 className="mt-1 text-xl font-black tracking-tight text-slate-900 md:text-2xl">
                  Anda tetap mengetahui dan menyetujui pekerjaan.
                </h3>
              </div>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {serviceSteps.map(([step, title, description]) => (
                  <article key={step} className="border-l-2 border-red-200 pl-4">
                    <span className="text-sm font-black text-red-600">{step}</span>
                    <h4 className="mt-2 font-extrabold text-slate-900">{title}</h4>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{description}</p>
                  </article>
                ))}
              </div>
              <p className="mt-6 flex items-start gap-2 rounded-xl border border-slate-200 bg-[#F4F5F3] p-4 text-xs leading-relaxed text-slate-600">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                Lama pengerjaan bergantung pada kondisi kendaraan dan komponen yang dibutuhkan. Admin menyampaikan perkiraan setelah pemeriksaan.
              </p>
            </div>
          </div>
        </section>

        <section id="pantau-servis" data-scroll-reveal className="scroll-reveal relative isolate scroll-mt-24 overflow-hidden bg-[#1A1D20] px-5 py-14 text-white md:px-12">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="ambient-orb ambient-orb--slow absolute -right-32 -top-28 h-[30rem] w-[30rem] rounded-full bg-red-600/10 blur-3xl" />
            <div className="ambient-ring absolute -bottom-56 -left-32 h-[34rem] w-[34rem] rounded-full border border-white/[0.06]" />
          </div>
          <div className="relative z-10 mx-auto grid max-w-screen-2xl gap-8 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-400">PORTAL PELANGGAN</span>
              <h2 className="mt-2 text-2xl font-black tracking-tight md:text-3xl">
                Informasi servis Anda, mudah ditemukan kembali.
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
                Masuk ke portal untuk melihat progres servis aktif, catatan pemeriksaan, rincian estimasi, dan riwayat kendaraan.
              </p>
            </div>
            <a
              href="/auth"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-red-700"
            >
              Masuk portal pelanggan <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </section>

        <section id="tentang-kami" data-scroll-reveal className="scroll-reveal scroll-mt-24 bg-white px-5 py-14 md:px-12">
          <div className="mx-auto grid max-w-screen-2xl gap-8 md:grid-cols-2 md:items-center">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">TENTANG KAMI</span>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900 md:text-3xl">
                Bekti Auto Solution, bengkel mobil injeksi di Jogja.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Bekti Auto Solution (BAS) merupakan bengkel mobil injeksi terpercaya di Jogja, spesialis Nissan dan melayani mobil umum. Berbekal pengalaman saat bekerja di dealer, kami berupaya memberikan kualitas pengerjaan sekelas dealer dengan harga yang lebih terjangkau.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Mekanik berpengalaman siap membantu pemeriksaan dan perawatan mobil Anda. Konsultasikan keluhan terlebih dahulu agar kami dapat mengarahkan langkah berikutnya.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href={whatsappConsultationUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#1EBE5D]"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp 0822-4582-9969
                </a>
                <a
                  href="https://maps.app.goo.gl/LFwsAofVuSc72ex79"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold text-slate-800 transition hover:border-red-300 hover:text-red-700"
                >
                  Petunjuk arah <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
              <div className="mt-6 border-t border-slate-200 pt-5">
                <h3 className="text-sm font-extrabold text-slate-900">Ikuti Bekti Auto Solution</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href="https://www.facebook.com/BektiAutosolution" target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-red-300 hover:text-red-700">Facebook · Bekti Autosolution</a>
                  <a href="https://www.instagram.com/bektiautosolution/" target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-red-300 hover:text-red-700">Instagram · @bektiautosolution</a>
                  <a href="https://www.tiktok.com/@bektiautosolution" target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-red-300 hover:text-red-700">TikTok · @bektiautosolution</a>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
              <div className="h-52 bg-slate-100 md:h-60">
                <iframe
                  title="Peta lokasi Bekti Auto Solution"
                  src="https://maps.google.com/maps?q=-7.7938308,110.3316456&z=15&output=embed"
                  className="block h-full w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
              <div className="space-y-3 p-5 md:p-6">
                <div className="flex items-start gap-3 text-slate-900">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                  <div>
                    <h3 className="text-base font-extrabold">Bekti Auto Solution</h3>
                    <p className="mt-1 text-xs text-slate-500">Bengkel mobil injeksi · Jogja</p>
                  </div>
                </div>
                <address className="not-italic text-sm leading-relaxed text-slate-600">
                  684J+FM6, Banyuraden, Kabupaten Sleman, Daerah Istimewa Yogyakarta
                </address>
                <a
                  href="https://maps.app.goo.gl/LFwsAofVuSc72ex79"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-bold text-slate-800 transition hover:text-red-600"
                >
                  Buka petunjuk arah <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer data-scroll-reveal className="scroll-reveal border-t border-slate-800 bg-[#1A1D20] px-5 py-10 text-white md:px-12">
        <div className="mx-auto grid max-w-screen-2xl gap-8 border-b border-slate-800/80 pb-8 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.8fr_1fr] lg:gap-14">
          <section>
            <div className="flex items-center gap-3">
              <img src="/BAS-putih.png" alt="Logo Bekti Auto Solution" className="h-10 w-auto object-contain" />
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wide">Bekti Auto Solution</h2>
                <p className="mt-1 text-xs text-slate-400">Bengkel mobil injeksi · Jogja</p>
              </div>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              Mekanik berpengalaman membantu memeriksa kendaraan, menjelaskan estimasi, dan memberikan informasi progres servis.
            </p>
          </section>

          <nav aria-label="Navigasi footer">
            <h3 className="text-sm font-extrabold">Jelajahi</h3>
            <ul className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-400 sm:grid-cols-1">
              {publicPages.map((page) => (
                <li key={page.id}>
                  <Link to={`/#${page.id}`} className="transition hover:text-white">{page.label}</Link>
                </li>
              ))}
              <li><a href="/auth" className="transition hover:text-white">Masuk pelanggan</a></li>
            </ul>
          </nav>

          <section>
            <h3 className="text-sm font-extrabold">Hubungi kami</h3>
            <address className="mt-4 flex items-start gap-2 text-sm not-italic leading-relaxed text-slate-400">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              684J+FM6, Banyuraden, Kabupaten Sleman, Daerah Istimewa Yogyakarta
            </address>
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#25D366] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#1EBE5D]">
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp 0822-4582-9969
            </a>
          </section>
        </div>
        <div className="mx-auto flex max-w-screen-2xl flex-col gap-3 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Bekti Auto Solution. Hak cipta dilindungi.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>Dikembangkan oleh <strong className="font-bold text-slate-300">Tim UNITRA</strong></span>
            <span>Versi <strong className="font-bold text-slate-300">1.0.0</strong></span>
            <a href="/privacy" className="transition hover:text-slate-300">Privasi pelanggan</a>
          </div>
        </div>
      </footer>

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="Hubungi Bekti Auto Solution melalui WhatsApp"
        title="WhatsApp"
        className="fixed bottom-5 right-5 z-[60] inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl shadow-green-950/25 transition hover:bg-[#1EBE5D] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-green-300"
      >
        <MessageCircle className="h-6 w-6" />
        <span className="sr-only">WhatsApp</span>
      </a>
    </div>
  );
};
