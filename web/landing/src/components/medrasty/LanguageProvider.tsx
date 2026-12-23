'use client';

import { createContext, useContext, useEffect, useState } from 'react';

export type Lang = 'fr' | 'en' | 'ar';

export const translations = {
  fr: {
    nav: { home: 'Accueil', about: 'À propos', contact: 'Contact', login: 'Connexion' },
    hero: {
      tag: "L'ÉDUCATION, EN UNE SEULE PLATEFORME",
      title: 'MEDRASTY',
      subtitle: 'Plateforme complète de gestion des établissements scolaires',
      desc: "Réunissez l'administration, les enseignants, les parents et les élèves dans un espace numérique unique pour simplifier la gestion quotidienne et renforcer la communication au sein de votre établissement.",
      cta: 'Se connecter',
      learn: 'En savoir plus',
      stats: [],
    },
    footer: {
      subtitle: 'Plateforme Intelligente de Gestion Scolaire',
      copy: `© ${new Date().getFullYear()} Medrasty — Administration · Enseignement · Supervision · Parents`,
      back: "Retour à l'accueil",
    },
    about: {
      tag: 'À propos',
      title: 'Medrasty',
      desc: "Medrasty est une plateforme intelligente de gestion scolaire et universitaire. Elle connecte dans un seul environnement sécurisé l'administration, les directeurs, les secrétaires, les enseignants, les superviseurs et les parents — permettant une gestion fluide des absences, des notes, des inscriptions, des annonces et du suivi scolaire en temps réel.",
      desc2: "Conçue pour les écoles et les universités, Medrasty réunit l'administration, les enseignants, les surveillants, les parents et les étudiants au sein d'une plateforme unique. Elle simplifie la gestion quotidienne et favorise un suivi académique efficace ainsi qu'une meilleure communication entre tous les acteurs de la communauté éducative.",
    },
    contact: {
      title: 'Nous contacter',
      subtitle: 'Notre équipe est à votre disposition',
      name: 'Votre nom',
      namePlaceholder: 'Entrez votre nom',
      email: 'Votre email',
      emailPlaceholder: 'Entrez votre email',
      message: 'Votre message',
      messagePlaceholder: 'Entrez votre message',
      send: 'Envoyer le message',
      success: '✅ Message envoyé ! Nous vous répondrons rapidement.',
    },
    login: {
      title: 'Connexion',
      subtitle: 'Accédez à votre espace Medrasty',
      phone: 'Numéro de téléphone',
      password: 'Mot de passe',
      submit: 'Se connecter',
      loading: 'Connexion en cours...',
      forgot: 'Mot de passe oublié ?',
      invalidPhone: 'Numéro invalide — 8 chiffres commençant par 2, 3 ou 4.',
      errorMsg: 'Identifiants incorrects.',
    },
  },
  en: {
    nav: { home: 'Home', about: 'About', contact: 'Contact', login: 'Login' },
    hero: {
      tag: 'EDUCATION, IN ONE PLATFORM',
      title: 'MEDRASTY',
      subtitle: 'Complete school management platform',
      desc: 'Bring together administration, teachers, parents and students in a unique digital space to simplify daily management and strengthen communication within your institution.',
      cta: 'Log in',
      learn: 'Learn more',
      stats: [],
    },
    footer: {
      subtitle: 'Intelligent School Management Platform',
      copy: `© ${new Date().getFullYear()} Medrasty — Administration · Teaching · Supervision · Parents`,
      back: 'Back to home',
    },
    about: {
      tag: 'About',
      title: 'Medrasty',
      desc: 'Medrasty is an intelligent school and university management platform. It connects administration, principals, secretaries, teachers, supervisors and parents in one secure environment — enabling smooth management of absences, grades, registrations, announcements and real-time academic tracking.',
      desc2: 'Designed for schools and universities, Medrasty brings together administration, teachers, supervisors, parents and students within a single platform. It simplifies daily management and promotes effective academic monitoring as well as better communication between all stakeholders in the educational community.',
    },
    contact: {
      title: 'Contact Us',
      subtitle: 'Our team is at your disposal',
      name: 'Your name',
      namePlaceholder: 'Enter your name',
      email: 'Your email',
      emailPlaceholder: 'Enter your email',
      message: 'Your message',
      messagePlaceholder: 'Enter your message',
      send: 'Send message',
      success: '✅ Message sent! We will get back to you shortly.',
    },
    login: {
      title: 'Login',
      subtitle: 'Access your Medrasty space',
      phone: 'Phone number',
      password: 'Password',
      submit: 'Log in',
      loading: 'Logging in...',
      forgot: 'Forgot password?',
      invalidPhone: 'Invalid number — 8 digits starting with 2, 3 or 4.',
      errorMsg: 'Incorrect credentials.',
    },
  },
  ar: {
    nav: { home: 'الرئيسية', about: 'حول', contact: 'اتصل بنا', login: 'تسجيل الدخول' },
    hero: {
      tag: 'التعليم، في منصة واحدة',
      title: 'مدرستي',
      subtitle: 'منصة متكاملة لإدارة المؤسسات التعليمية',
      desc: 'اجمع الإدارة والمعلمين وأولياء الأمور والطلاب في فضاء رقمي واحد لتبسيط الإدارة اليومية وتعزيز التواصل داخل مؤسستك.',
      cta: 'تسجيل الدخول',
      learn: 'اعرف المزيد',
      stats: [],
    },
    footer: {
      subtitle: 'منصة ذكية لإدارة المدارس',
      copy: `© ${new Date().getFullYear()} مدرستي — الإدارة · التعليم · الإشراف · أولياء الأمور`,
      back: 'العودة إلى الرئيسية',
    },
    about: {
      tag: 'حول',
      title: 'مدرستي',
      desc: 'مدرستي منصة ذكية لإدارة المدارس والجامعات. تربط في بيئة آمنة واحدة الإدارة والمدراء والسكرتاريا والمعلمين والمشرفين وأولياء الأمور — مما يتيح إدارة سلسة للغيابات والنقاط والتسجيلات والإعلانات والمتابعة الأكاديمية في الوقت الفعلي.',
      desc2: 'صُممت للمدارس والجامعات، تجمع مدرستي الإدارة والمعلمين والمشرفين وأولياء الأمور والطلاب في منصة واحدة. تبسّط الإدارة اليومية وتعزز المتابعة الأكاديمية والتواصل الفعّال بين جميع أطراف المجتمع التعليمي.',
    },
    contact: {
      title: 'اتصل بنا',
      subtitle: 'فريقنا في خدمتك',
      name: 'اسمك',
      namePlaceholder: 'أدخل اسمك',
      email: 'بريدك الإلكتروني',
      emailPlaceholder: 'أدخل بريدك الإلكتروني',
      message: 'رسالتك',
      messagePlaceholder: 'أدخل رسالتك',
      send: 'إرسال الرسالة',
      success: '✅ تم إرسال الرسالة! سنرد عليك قريبًا.',
    },
    login: {
      title: 'تسجيل الدخول',
      subtitle: 'ادخل إلى فضائك في مدرستي',
      phone: 'رقم الهاتف',
      password: 'كلمة المرور',
      submit: 'تسجيل الدخول',
      loading: 'جارٍ التسجيل...',
      forgot: 'نسيت كلمة المرور؟',
      invalidPhone: 'رقم غير صالح — 8 أرقام تبدأ بـ 2 أو 3 أو 4.',
      errorMsg: 'بيانات الاعتماد غير صحيحة.',
    },
  },
};

type ContextType = { lang: Lang; setLang: (l: Lang) => void; t: typeof translations['fr'] };

const LanguageContext = createContext<ContextType>({
  lang: 'fr',
  setLang: () => {},
  t: translations.fr,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('fr');

  useEffect(() => {
    const stored = (localStorage.getItem('lang') as Lang) || 'fr';
    setLangState(stored);
    document.documentElement.lang = stored;
    document.documentElement.dir = stored === 'ar' ? 'rtl' : 'ltr';
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem('lang', l);
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: translations[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
