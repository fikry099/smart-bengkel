import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { 
  Menu, X, MessageCircle, Check, ArrowUpRight,
  Scan, Droplet, Disc, Clock, MapPin, ArrowRight, Wrench, ClipboardCheck, Activity
} from 'lucide-react';

const publicPages = [
  { label: 'Layanan', path: '/layanan', description: 'Kenali jenis perawatan dan pemeriksaan kendaraan.' },
  { label: 'Keunggulan', path: '/keunggulan', description: 'Pelajari cara kami menjaga proses tetap jelas.' },
  { label: 'Alur servis', path: '/alur-servis', description: 'Lihat tahapan servis dari awal hingga selesai.' },
  { label: 'Pantau servis', path: '/pantau-servis', description: 'Ketahui informasi yang tersedia di portal pelanggan.' },
  { label: 'Lokasi', path: '/lokasi', description: 'Temukan alamat dan petunjuk arah bengkel.' },
] as const;

export const LandingPage: React.FC = () => {
  const { pathname } = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 8);

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    setMobileMenuOpen(false);
  }, [pathname]);

  const isHomePage = pathname === '/';

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F5F3] text-slate-900 font-sans selection:bg-red-600 selection:text-white">
      
      {/* 1. TOP NAVBAR */}
      <header className={`sticky top-0 z-50 flex items-center justify-between border-b px-5 py-3 text-slate-900 transition-all duration-300 md:px-12 ${
        isScrolled
          ? 'border-slate-200/70 bg-white/85 shadow-sm backdrop-blur-md'
          : 'border-slate-200/80 bg-white shadow-xs'
      }`}>
        <Link to="/" className="flex items-center gap-3" aria-label="Bekti Auto Solution, beranda">
          {/* Logo Resmi dari public/LOGO.jpeg */}
          <img 
            src="/BASaja.png" 
            alt="Bekti Auto Solution Logo" 
            className="h-10 w-auto object-contain rounded-lg"
          />
          <div>
            <h1 className="font-extrabold text-sm tracking-tight leading-none uppercase text-slate-900">Bekti Auto</h1>
            <p className="text-[10px] text-red-600 font-bold tracking-wide">SOLUTION</p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-8 text-xs font-bold text-slate-700">
          {publicPages.map((page) => (
            <NavLink
              key={page.path}
              to={page.path}
              className={({ isActive }) => `transition hover:text-red-600 ${isActive ? 'text-red-600' : ''}`}
            >
              {page.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a
            href="/auth"
            className="bg-white hover:bg-slate-100 text-slate-900 font-bold px-4 py-2 rounded-xl text-xs transition border border-slate-300 flex items-center gap-1.5 shadow-xs"
          >
            Masuk <ArrowUpRight className="w-3.5 h-3.5 text-slate-600" />
          </a>
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
            className="text-slate-800 md:hidden p-1 focus:outline-hidden"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </header>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-5 py-4 space-y-3 text-sm font-bold text-slate-800 animate-in slide-in-from-top duration-200 shadow-md">
          {publicPages.map((page) => (
            <NavLink
              key={page.path}
              to={page.path}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) => `block py-1 transition hover:text-red-600 ${isActive ? 'text-red-600' : ''}`}
            >
              {page.label}
            </NavLink>
          ))}
        </div>
      )}

      <main className="flex-1">
      {/* 2. HERO SECTION */}
      {isHomePage && (
        <>
      <section className="relative overflow-hidden bg-[#1A1D20] text-white px-5 md:px-12 py-14 md:py-20">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="ambient-orb absolute -left-32 top-0 h-80 w-80 rounded-full bg-red-600/10 blur-3xl" />
          <div className="ambient-orb ambient-orb--slow absolute bottom-[-8rem] left-[35%] h-72 w-72 rounded-full bg-red-500/5 blur-3xl" />
          <div className="ambient-ring absolute -right-36 -top-32 h-[34rem] w-[34rem] rounded-full border border-white/[0.06]" />
          <div className="ambient-ring ambient-ring--reverse absolute -right-24 -top-20 h-[30rem] w-[30rem] rounded-full border border-red-400/[0.08]" />
        </div>
        <div className="relative z-10 mx-auto grid max-w-screen-2xl grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-14">
          
          <div className="space-y-6">

            <h2 className="max-w-xl text-4xl md:text-6xl font-black leading-[1.05] tracking-tight text-white">
              Servis mobil dengan proses yang jelas.
              <span className="block text-red-500">Anda tahu perkembangannya.</span>
            </h2>

            <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-lg">
              Bekti Auto Solution menangani servis mobil injeksi, spesialis Nissan dan melayani mobil umum. Dari pemeriksaan sampai progres pengerjaan, informasinya bisa Anda ikuti melalui portal pelanggan.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                to="/lokasi"
                className="bg-red-600 hover:bg-red-700 text-white font-extrabold py-3.5 px-6 rounded-xl flex items-center justify-center gap-2 text-sm transition shadow-lg shadow-red-600/20"
              >
                <MessageCircle className="w-4 h-4 fill-white stroke-none" />
                Konsultasi & tanya jadwal
              </Link>
              <Link
                to="/alur-servis"
                className="bg-slate-800/80 hover:bg-slate-800 text-slate-200 font-bold py-3.5 px-6 rounded-xl flex items-center justify-center text-sm transition border border-slate-700"
              >
                Lihat alur servis
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-slate-300 text-xs md:text-sm font-medium pt-2">
              <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-red-500 stroke-[3]" /> Pemeriksaan sebelum estimasi</span>
              <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-red-500 stroke-[3]" /> Konfirmasi sebelum pengerjaan</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="rounded-3xl overflow-hidden border border-white/10 shadow-2xl shadow-black/30 relative group">
              <img
                src="/bgLogin.png"
                alt="Tampak depan bengkel Bekti Auto Solution"
                className="w-full h-72 md:h-[420px] object-cover object-center group-hover:scale-105 transition duration-500"
              />
              <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 flex justify-between items-center text-slate-900 shadow-xl">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900">Bekti Auto Solution</h4>
                  <p className="text-xs text-slate-500 font-medium">Bengkel mobil injeksi • Spesialis Nissan & mobil umum</p>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-700 flex-shrink-0" />
              </div>
            </div>
          </div>

        </div>
      </section>
      <section className="bg-white px-5 py-12 md:px-12 md:py-14">
        <div className="mx-auto max-w-screen-2xl">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">JELAJAHI BEKTI AUTO</span>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900">Informasi bengkel dalam satu tempat.</h2>
            </div>
            <p className="max-w-lg text-sm text-slate-600">Pilih halaman yang ingin Anda kunjungi.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {publicPages.map((page, index) => (
              <Link
                key={page.path}
                to={page.path}
                className="group rounded-2xl border border-slate-200 bg-[#F4F5F3] p-4 transition hover:-translate-y-0.5 hover:border-red-200 hover:shadow-md"
              >
                <span className="text-xs font-black text-red-600">0{index + 1}</span>
                <h3 className="mt-3 font-extrabold text-slate-900 group-hover:text-red-700">{page.label}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{page.description}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-slate-700">
                  Buka halaman <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="relative isolate overflow-hidden bg-[#F4F5F3] px-5 py-14 md:px-12">
        <div aria-hidden="true" className="workshop-light pointer-events-none absolute inset-0" />
        <div className="relative z-10 mx-auto max-w-screen-2xl">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">LAYANAN UNGGULAN</span>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900 md:text-3xl">
                Mulai dari keluhan, kami bantu cari tahu.
              </h2>
            </div>
            <Link to="/layanan" className="inline-flex items-center gap-2 text-sm font-bold text-red-600 hover:text-red-700">
              Lihat semua layanan <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Scan className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-extrabold text-slate-900">Mesin dan sistem injeksi</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Ceritakan perubahan yang terasa pada mesin. Pemeriksaan membantu mencari tahu kondisi kendaraan.
              </p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Droplet className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-extrabold text-slate-900">Perawatan berkala</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Konsultasikan kebutuhan penggantian oli, filter, atau pengecekan rutin sesuai kondisi mobil.
              </p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Disc className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-extrabold text-slate-900">Rem dan kaki-kaki</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Sampaikan jika terdengar bunyi atau ada perubahan saat berkendara agar dapat diperiksa lebih lanjut.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="bg-white px-5 py-14 md:px-12">
        <div className="mx-auto max-w-screen-2xl">
          <div className="max-w-2xl">
            <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">LANGKAH SERVIS</span>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900 md:text-3xl">
              Jelas prosesnya, Anda tetap ikut menentukan.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Setiap kendaraan punya kondisi berbeda. Karena itu, proses dimulai dengan memahami keluhan dan memeriksa kendaraan terlebih dahulu.
            </p>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['01', 'Sampaikan keluhan', 'Ceritakan gejala dan informasi kendaraan kepada admin.'],
              ['02', 'Pemeriksaan', 'Tim bengkel memeriksa kendaraan sebelum menentukan pekerjaan.'],
              ['03', 'Tinjau estimasi', 'Admin menjelaskan temuan dan estimasi untuk Anda konfirmasi.'],
              ['04', 'Ikuti progres', 'Setelah disetujui, pengerjaan dan statusnya dapat dipantau.'],
            ].map(([step, title, description]) => (
              <article key={step} className="border-l-2 border-red-200 pl-4">
                <span className="text-sm font-black text-red-600">{step}</span>
                <h3 className="mt-2 font-extrabold text-slate-900">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{description}</p>
              </article>
            ))}
          </div>
          <Link
            to="/alur-servis"
            className="mt-7 inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-sm font-extrabold text-slate-800 transition hover:border-red-300 hover:text-red-700"
          >
            Pelajari alur servis <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="relative isolate overflow-hidden bg-[#1A1D20] px-5 py-14 text-white md:px-12">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="ambient-orb absolute -right-32 -top-32 h-96 w-96 rounded-full bg-red-600/10 blur-3xl" />
          <div className="ambient-ring absolute -bottom-64 -left-20 h-[32rem] w-[32rem] rounded-full border border-white/[0.06]" />
        </div>
        <div className="relative z-10 mx-auto grid max-w-screen-2xl gap-8 md:grid-cols-[1fr_0.9fr] md:items-center">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-red-400">PORTAL PELANGGAN</span>
            <h2 className="mt-2 text-2xl font-black tracking-tight md:text-3xl">
              Informasi servis Anda, mudah ditemukan kembali.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
              Masuk ke portal untuk melihat progres servis aktif, catatan pemeriksaan, rincian estimasi, dan riwayat kendaraan.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href="/auth"
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-red-700"
              >
                Masuk portal pelanggan <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                to="/pantau-servis"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 text-sm font-bold text-slate-100 transition hover:border-slate-400 hover:bg-white/5"
              >
                Cara pantau servis
              </Link>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-1">
            {[
              ['Status', 'Tahapan servis yang sedang berjalan.'],
              ['Rincian', 'Catatan pemeriksaan dan estimasi pekerjaan.'],
              ['Riwayat', 'Servis sebelumnya dan nota yang tersedia.'],
            ].map(([title, description]) => (
              <div key={title} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <div>
                  <h3 className="text-sm font-bold">{title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
        </>
      )}

      {/* 3. LAYANAN BENGKEL SECTION */}
      {pathname === '/layanan' && <section className="relative isolate overflow-hidden bg-[#F4F5F3] px-5 py-14 md:px-12">
        <div aria-hidden="true" className="workshop-light pointer-events-none absolute inset-0" />
        <div className="relative z-10 mx-auto max-w-screen-2xl space-y-8">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-red-600 tracking-wider uppercase">LAYANAN BENGKEL</span>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Kami bantu cek dan rawat mobil Anda.
          </h2>
          <p className="max-w-2xl pt-2 text-sm text-slate-600 leading-relaxed">
            Dari servis berkala sampai keluhan mesin, ceritakan gejalanya kepada kami. Kendaraan akan diperiksa sebelum pekerjaan dan estimasi dijelaskan.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1 */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4 hover:border-red-300 hover:shadow-md transition">
            <div className="space-y-3">
              <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center border border-red-100">
                <Scan className="w-5 h-5 text-red-600" />
              </div>
              <h3 className="font-extrabold text-base text-slate-900">Mesin & sistem injeksi</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Pemeriksaan untuk membantu mencari penyebab mesin terasa tidak normal.
              </p>
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4 hover:border-red-300 hover:shadow-md transition">
            <div className="space-y-3">
              <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center border border-red-100">
                <Droplet className="w-5 h-5 text-red-600" />
              </div>
              <h3 className="font-extrabold text-base text-slate-900">Ganti oli & filter</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Perawatan berkala disesuaikan dengan kondisi dan kebutuhan kendaraan.
              </p>
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4 hover:border-red-300 hover:shadow-md transition">
            <div className="space-y-3">
              <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center border border-red-100">
                <Disc className="w-5 h-5 text-red-600" />
              </div>
              <h3 className="font-extrabold text-base text-slate-900">Rem & kaki-kaki</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Ada bunyi atau pengereman terasa berbeda? Kami bantu periksa kondisinya.
              </p>
            </div>
          </div>

          {/* Card 4 */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4 hover:border-red-300 hover:shadow-md transition">
            <div className="space-y-3">
              <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center border border-red-100">
                <Wrench className="w-5 h-5 text-red-600" />
              </div>
              <h3 className="font-extrabold text-base text-slate-900">Perawatan rutin</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Pengecekan berkala agar kendaraan tetap nyaman digunakan.
              </p>
            </div>
          </div>
        </div>
        <aside className="rounded-2xl border border-red-100 bg-white p-5 shadow-xs sm:flex sm:items-center sm:gap-4">
          <div className="mb-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 sm:mb-0">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Biar konsultasi lebih lancar</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Ceritakan jenis kendaraan, gejala yang dirasakan, dan sejak kapan muncul. Jika tahu, sampaikan juga kilometer terakhir.
            </p>
          </div>
        </aside>
        <Link
          to="/lokasi"
          className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-red-600/20 transition hover:bg-red-700"
        >
          Lihat kontak bengkel <ArrowUpRight className="h-4 w-4" />
        </Link>
        </div>
      </section>}

      {pathname === '/layanan' && (
        <section className="bg-white px-5 py-14 md:px-12">
          <div className="mx-auto max-w-screen-2xl">
            <div className="max-w-2xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">SEBELUM KONSULTASI</span>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900">Sedikit informasi bisa membantu pemeriksaan lebih terarah.</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Tidak perlu menebak penyebabnya. Ceritakan apa yang Anda rasakan, lalu tim bengkel akan membantu memeriksa kendaraan.
              </p>
            </div>
            <div className="mt-6 grid gap-3 md:grid-cols-3">
              {[
                ['Kenali kendaraannya', 'Sampaikan merek, model, dan nomor polisi kendaraan.'],
                ['Ceritakan gejalanya', 'Kapan keluhan muncul, dan apakah ada bunyi atau perubahan saat berkendara?'],
                ['Sebutkan riwayatnya', 'Jika ingat, ceritakan servis atau penggantian komponen terakhir dan kilometer saat ini.'],
              ].map(([title, description], index) => (
                <article key={title} className="rounded-2xl border border-slate-200 bg-[#F4F5F3] p-5">
                  <span className="text-xs font-black text-red-600">0{index + 1}</span>
                  <h3 className="mt-3 font-extrabold text-slate-900">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {pathname === '/keunggulan' && <section className="bg-white px-5 py-14 md:px-12">
        <div className="mx-auto max-w-screen-2xl space-y-8">
          <div className="max-w-2xl space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">KENAPA BEKTI AUTO</span>
            <h2 className="text-2xl font-black tracking-tight text-slate-900 md:text-3xl">
              Servis dengan informasi yang jelas di setiap tahap.
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Kami membantu Anda memahami kondisi kendaraan dan keputusan servis yang perlu diambil, dari pemeriksaan hingga progres pengerjaan.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <article className="rounded-2xl border border-slate-200 bg-[#F4F5F3] p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Scan className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-extrabold text-slate-900">Periksa sebelum menentukan</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Keluhan dan kondisi mobil diperiksa terlebih dahulu agar temuan serta estimasi dapat dijelaskan.
              </p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-[#F4F5F3] p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <ClipboardCheck className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-extrabold text-slate-900">Anda menyetujui pekerjaan</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Estimasi dan pekerjaan dikonfirmasi bersama admin sebelum pengerjaan dimulai.
              </p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-[#F4F5F3] p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Activity className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-extrabold text-slate-900">Pantau perkembangan servis</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Setelah servis tercatat, status dan informasi pengerjaan dapat dilihat melalui portal pelanggan.
              </p>
            </article>
          </div>
          <a
            href="/auth"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-sm font-extrabold text-slate-800 transition hover:border-red-300 hover:text-red-700"
          >
            Buka portal pelanggan <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>}

      {pathname === '/keunggulan' && (
        <section className="bg-[#1A1D20] px-5 py-12 text-white md:px-12">
          <div className="mx-auto grid max-w-screen-2xl gap-6 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-400">KEPUTUSAN TETAP DI TANGAN ANDA</span>
              <h2 className="mt-2 text-2xl font-black tracking-tight">Tidak ada pengerjaan sebelum Anda menyetujui estimasi.</h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
                Setelah pemeriksaan, admin menyampaikan temuan dan perkiraan pekerjaan. Anda dapat berdiskusi dan mengonfirmasi terlebih dahulu sebelum servis dilanjutkan.
              </p>
            </div>
            <Link
              to="/alur-servis"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-slate-900 transition hover:bg-red-50"
            >
              Pelajari alur servis <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      {/* 4. ALUR SERVIS SECTION */}
      {pathname === '/alur-servis' && <section className="relative isolate overflow-hidden bg-[#F4F5F3] border-y border-slate-200/80 px-5 md:px-12 py-14">
        <div aria-hidden="true" className="workshop-light pointer-events-none absolute inset-0" />
        <div className="relative z-10 max-w-screen-2xl mx-auto space-y-8">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-red-600 tracking-wider uppercase">ALUR SERVIS</span>
            <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
              Begini proses servis di Bekti Auto.
            </h2>
            <p className="text-sm text-slate-600">Kami kabari hasil pemeriksaan dan estimasinya. Pengerjaan dilakukan setelah Anda mengonfirmasi melalui admin.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Step 01 */}
            <div className="space-y-2">
              <span className="text-xl font-black text-red-600 block">01</span>
              <h3 className="font-extrabold text-base text-slate-900">Ceritakan keluhannya</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Admin mencatat keluhan dan informasi kendaraan Anda.</p>
            </div>

            {/* Step 02 */}
            <div className="space-y-2">
              <span className="text-xl font-black text-red-600 block">02</span>
              <h3 className="font-extrabold text-base text-slate-900">Kami periksa dulu</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Mekanik memeriksa kendaraan, lalu admin menyampaikan temuan dan estimasi.</p>
            </div>

            {/* Step 03 */}
            <div className="space-y-2">
              <span className="text-xl font-black text-red-600 block">03</span>
              <h3 className="font-extrabold text-base text-slate-900">Anda konfirmasi</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Pengerjaan dimulai setelah Anda menyetujui estimasi bersama admin melalui WhatsApp.</p>
            </div>

            {/* Step 04 */}
            <div className="space-y-2">
              <span className="text-xl font-black text-red-600 block">04</span>
              <h3 className="font-extrabold text-base text-slate-900">Pantau sampai selesai</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Progres dicatat tim bengkel dan bisa Anda pantau di portal pelanggan.</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-3 text-xs text-slate-600 shadow-xs">
            <Clock className="w-5 h-5 text-slate-700 flex-shrink-0" />
            <span>Lama pengerjaan bergantung pada kondisi kendaraan dan komponen yang dibutuhkan. Admin menyampaikan perkiraan setelah pemeriksaan.</span>
          </div>
        </div>
      </section>}

      {pathname === '/alur-servis' && (
        <section className="bg-white px-5 py-12 md:px-12">
          <div className="mx-auto grid max-w-screen-2xl gap-8 md:grid-cols-2 md:items-center">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">SETELAH PEMERIKSAAN</span>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900">Pahami estimasi sebelum memberi persetujuan.</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Admin akan menyampaikan hasil pemeriksaan dan rincian pekerjaan yang disarankan. Jika ada yang belum jelas, tanyakan dulu melalui admin sebelum mengonfirmasi.
              </p>
            </div>
            <div className="rounded-2xl border border-red-100 bg-red-50 p-5">
              <h3 className="font-extrabold text-slate-900">Yang bisa Anda lakukan</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-red-600" /> Tinjau temuan dan estimasi bersama admin.</li>
                <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-red-600" /> Sampaikan pekerjaan yang ingin ditanyakan.</li>
                <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-red-600" /> Konfirmasi sebelum pengerjaan dimulai.</li>
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* 5. CUSTOMER SERVICE TRACKING */}
      {pathname === '/pantau-servis' && <section className="relative isolate overflow-hidden bg-[#1A1D20] px-5 py-14 text-white md:px-12 md:py-16">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="ambient-orb ambient-orb--slow absolute -right-32 -top-28 h-[30rem] w-[30rem] rounded-full bg-red-600/10 blur-3xl" />
          <div className="ambient-ring absolute -bottom-56 -left-32 h-[34rem] w-[34rem] rounded-full border border-white/[0.06]" />
          <div className="ambient-ring ambient-ring--reverse absolute -bottom-48 -left-20 h-[28rem] w-[28rem] rounded-full border border-red-400/[0.08]" />
        </div>
        <div className="relative z-10 mx-auto grid max-w-screen-2xl grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-14">
          <div className="space-y-5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-red-400">PORTAL PELANGGAN</span>
            <h2 className="text-2xl font-black leading-tight tracking-tight md:text-4xl">
              Sedang servis? Ikuti progresnya dari portal.
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Setelah servis tercatat, masuk menggunakan WhatsApp untuk melihat status, catatan pemeriksaan, dan rincian estimasi kendaraan. Riwayat servis sebelumnya juga tersedia di akun.
            </p>
            <ul className="space-y-2 text-sm text-slate-200">
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-red-400" /> Status pengerjaan diperbarui oleh tim bengkel</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-red-400" /> Detail servis dan estimasi kendaraan</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-red-400" /> Riwayat servis sebelumnya</li>
            </ul>
            <a
              href="/auth"
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-red-600/20 transition hover:bg-red-700"
            >
              Masuk portal pelanggan <ArrowRight className="h-4 w-4" />
            </a>
            <p className="text-xs leading-relaxed text-slate-400">
              Persetujuan estimasi dan pertanyaan servis tetap dikonfirmasi bersama admin melalui WhatsApp.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white p-5 text-slate-900 shadow-2xl md:p-7">
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-extrabold">Tahapan servis</h3>
                <p className="mt-1 text-xs text-slate-500">Contoh informasi yang dapat dipantau</p>
              </div>
              <span className="rounded-full bg-red-50 px-3 py-1 text-[10px] font-bold text-red-700">Portal pelanggan</span>
            </div>
            <ol className="space-y-4">
              <li className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">1</span>
                <div><p className="text-sm font-bold">Pemeriksaan</p><p className="mt-0.5 text-xs text-slate-500">Keluhan dan kondisi kendaraan dicek.</p></div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">2</span>
                <div><p className="text-sm font-bold">Persetujuan</p><p className="mt-0.5 text-xs text-slate-500">Estimasi dikonfirmasi bersama admin.</p></div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">3</span>
                <div><p className="text-sm font-bold">Pengerjaan</p><p className="mt-0.5 text-xs text-slate-500">Servis berjalan sesuai pekerjaan yang disetujui.</p></div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">4</span>
                <div><p className="text-sm font-bold">Siap diambil</p><p className="mt-0.5 text-xs text-slate-500">Status akhir servis tercatat di portal.</p></div>
              </li>
            </ol>
          </div>
        </div>
      </section>}

      {pathname === '/pantau-servis' && (
        <section className="bg-[#F4F5F3] px-5 py-12 md:px-12">
          <div className="mx-auto max-w-screen-2xl">
            <div className="max-w-2xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">INFORMASI PELANGGAN</span>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900">Apa saja yang bisa Anda lihat?</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Portal merangkum informasi servis yang sudah tercatat agar mudah ditemukan kembali.
              </p>
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <article className="rounded-2xl border border-slate-200 bg-white p-5">
                <Activity className="h-5 w-5 text-red-600" />
                <h3 className="mt-3 font-extrabold text-slate-900">Status pengerjaan</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">Ketahui tahapan servis yang sedang berlangsung dari pemeriksaan hingga siap diambil.</p>
              </article>
              <article className="rounded-2xl border border-slate-200 bg-white p-5">
                <ClipboardCheck className="h-5 w-5 text-red-600" />
                <h3 className="mt-3 font-extrabold text-slate-900">Catatan dan estimasi</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">Lihat informasi pemeriksaan, rincian pekerjaan, dan estimasi yang tercatat.</p>
              </article>
              <article className="rounded-2xl border border-slate-200 bg-white p-5">
                <Clock className="h-5 w-5 text-red-600" />
                <h3 className="mt-3 font-extrabold text-slate-900">Riwayat servis</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">Buka kembali catatan servis sebelumnya dan nota untuk servis yang sudah selesai.</p>
              </article>
            </div>
          </div>
        </section>
      )}

      {/* 6. HUBUNGI & LOKASI MAPS SECTION */}
      {pathname === '/lokasi' && <section className="bg-[#F4F5F3] border-t border-slate-200/80 px-5 md:px-12 py-14">
        <div className="max-w-screen-2xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          
          <div className="space-y-4">
            <span className="text-[10px] font-bold text-red-600 tracking-wider uppercase">KONTAK & LOKASI</span>
            <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
              Punya keluhan soal mobil? Ceritakan ke kami.
            </h2>
            <p className="text-xs md:text-sm text-slate-600">
              Untuk konsultasi atau tanya jadwal, gunakan tombol WhatsApp di kanan bawah. Tim kami akan membantu mengarahkan.
            </p>
            <div className="grid gap-3 pt-2">
              <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white/80 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                  <Wrench className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Spesialis Nissan & mobil injeksi</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">Kami juga melayani berbagai kebutuhan servis mobil umum.</p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white/80 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                  <Check className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Proses servis bisa dipantau</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">Informasi pemeriksaan dan progres servis tersedia di portal pelanggan.</p>
                </div>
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
                  <h3 className="font-extrabold text-base">Bekti Auto Solution</h3>
                  <p className="mt-1 text-xs text-slate-500">Bengkel mobil injeksi · Spesialis Nissan dan mobil umum</p>
                </div>
              </div>
              <address className="not-italic text-xs leading-relaxed text-slate-600">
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
      </section>}

      {pathname === '/lokasi' && (
        <section className="bg-white px-5 py-12 md:px-12">
          <div className="mx-auto grid max-w-screen-2xl gap-6 rounded-3xl border border-slate-200 bg-[#F4F5F3] p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">KONSULTASI LEBIH MUDAH</span>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900">Sampaikan kebutuhan Anda sebelum berkunjung.</h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
                Ceritakan model kendaraan, keluhan yang dirasakan, dan waktu yang Anda rencanakan. Admin dapat membantu menjawab pertanyaan serta mengarahkan langkah berikutnya.
              </p>
            </div>
            <a
              href="https://wa.me/628123456789?text=Saya%20ingin%20berkonsultasi%20tentang%20servis%20mobil."
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#1EBE5D]"
            >
              <MessageCircle className="h-4 w-4" /> Chat WhatsApp
            </a>
          </div>
        </section>
      )}
      </main>

      {/* 7. FOOTER */}
      <footer className="border-t border-slate-800 bg-[#1A1D20] px-5 py-12 text-white md:px-12 md:py-14">
        <div className="mx-auto max-w-screen-2xl">
          <div className="grid gap-10 border-b border-slate-800/80 pb-10 sm:grid-cols-2 lg:grid-cols-[1.25fr_0.8fr_1fr] lg:gap-16">
            <section>
              <div className="flex items-center gap-4">
                <img
                  src="/BAS-putih.png"
                  alt="Logo BAS Bekti Auto Solution"
                  className="h-11 w-auto object-contain"
                />
                <div>
                  <h2 className="font-extrabold uppercase tracking-wide">Bekti Auto Solution</h2>
                  <p className="mt-1 text-xs text-slate-400">Bengkel mobil injeksi</p>
                </div>
              </div>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
                Spesialis Nissan dan melayani mobil umum. Kami membantu Anda memahami kondisi kendaraan, estimasi, dan progres servis.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-300">
                <span className="rounded-full border border-slate-700 px-3 py-1.5">Pemeriksaan sebelum estimasi</span>
                <span className="rounded-full border border-slate-700 px-3 py-1.5">Konfirmasi sebelum pengerjaan</span>
              </div>
            </section>

            <nav aria-label="Navigasi footer">
              <h3 className="text-sm font-extrabold">Jelajahi</h3>
              <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm text-slate-400 sm:grid-cols-1">
                {publicPages.map((page) => (
                  <li key={page.path}>
                    <Link to={page.path} className="transition hover:text-white">{page.label}</Link>
                  </li>
                ))}
                <li><a href="/auth" className="transition hover:text-white">Masuk pelanggan</a></li>
              </ul>
            </nav>

            <section>
              <h3 className="text-sm font-extrabold">Kunjungi atau hubungi kami</h3>
              <address className="mt-4 flex items-start gap-2 text-sm not-italic leading-relaxed text-slate-400">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                684J+FM6, Banyuraden, Kabupaten Sleman, Daerah Istimewa Yogyakarta
              </address>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  to="/lokasi"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-200 transition hover:border-slate-500 hover:bg-white/5"
                >
                  Petunjuk arah <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <a
                  href="https://wa.me/628123456789"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#25D366] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#1EBE5D]"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
              </div>
            </section>
          </div>

          <div className="flex flex-col gap-4 pt-6 pr-16 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:pr-20">
            <p>© 2026 Bekti Auto Solution. Hak cipta dilindungi.</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <span>Dikembangkan oleh <strong className="font-bold text-slate-300">Tim UNITRA</strong></span>
              <span>Versi <strong className="font-bold text-slate-300">1.0.0</strong></span>
              <a href="/privacy" className="transition hover:text-slate-300">Privasi pelanggan</a>
            </div>
          </div>
        </div>
      </footer>

      <a
        href="https://wa.me/628123456789"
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