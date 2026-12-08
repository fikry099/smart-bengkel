import React from 'react';

interface Props {
  title: string;
  description?: string;
  children: React.ReactNode;
}

export const CustomerPageShell: React.FC<Props> = ({ title, description, children }) => (
  <section className="w-full max-w-5xl mx-auto space-y-5 animate-in fade-in duration-300">
    <header className={description ? 'space-y-1' : undefined}>
      <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">{title}</h2>
      {description && <p className="text-sm text-slate-500">{description}</p>}
    </header>
    <div className="space-y-5">{children}</div>
  </section>
);
