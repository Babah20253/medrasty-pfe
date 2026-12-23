'use client';

import { useState } from 'react';
import { MedrastyFooter } from '@/components/medrasty/MedrastyFooter';
import { MedrastyNavbar } from '@/components/medrasty/MedrastyNavbar';
import { useLanguage } from '@/components/medrasty/LanguageProvider';

const ContactPage = () => {
  const { t } = useLanguage();
  const c = t.contact;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <div
        className="relative flex flex-1 flex-col"
        style={{ backgroundImage: 'url(/images/pixelbackground.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundAttachment: 'fixed' }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary-900/85 via-primary-800/70 to-primary-600/50 pointer-events-none" />

        <MedrastyNavbar />

        <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-24 md:py-32">
          <div className="w-full max-w-md rounded-2xl bg-white/10 p-8 shadow-2xl backdrop-blur-md border border-white/20">
            <div className="mb-6 text-center">
              <h1 className="text-3xl font-bold text-white">{c.title}</h1>
              <p className="mt-1 text-sm text-white/60">{c.subtitle}</p>
            </div>
            {sent ? (
              <p className="rounded-xl bg-green-500/20 px-4 py-3 text-center text-sm text-green-200 border border-green-400/30">
                {c.success}
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-white/80" htmlFor="name">{c.name}</label>
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={c.namePlaceholder}
                    required
                    className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white placeholder-white/40 backdrop-blur-sm focus:border-white/50 focus:outline-none focus:ring-2 focus:ring-white/20"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-white/80" htmlFor="email">{c.email}</label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={c.emailPlaceholder}
                    required
                    className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white placeholder-white/40 backdrop-blur-sm focus:border-white/50 focus:outline-none focus:ring-2 focus:ring-white/20"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-white/80" htmlFor="message">{c.message}</label>
                  <textarea
                    id="message"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={c.messagePlaceholder}
                    required
                    className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white placeholder-white/40 backdrop-blur-sm focus:border-white/50 focus:outline-none focus:ring-2 focus:ring-white/20"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-white py-3 text-base font-bold text-primary-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-primary-50 hover:shadow-xl active:scale-95"
                >
                  {c.send}
                </button>
              </form>
            )}
          </div>
        </main>
      </div>

      <MedrastyFooter variant="blue" />
    </div>
  );
};

export default ContactPage;
