const FLOW_STEPS = [
  { label: 'Connexion', description: 'Identifiants sécurisés' },
  {
    label: 'Vérification du rôle',
    description: 'Profil détecté automatiquement',
  },
  { label: 'Redirection automatique', description: 'Vers le bon portail' },
  { label: 'Dashboard dédié', description: 'Interface adaptée au métier' },
];

const HowItWorksSection = () => (
  <section id="fonctionnement" className="py-16">
    <div className="mx-auto max-w-screen-lg px-4">
      <div className="mb-12 text-center">
        <h2 className="text-4xl font-bold text-gray-900">
          Comment fonctionne le système
        </h2>
        <p className="mt-4 text-xl text-gray-600">
          Un parcours fluide, du login au tableau de bord personnalisé
        </p>
      </div>
      <div className="flex flex-col items-center gap-6 md:flex-row md:justify-center">
        {FLOW_STEPS.map((step, index) => (
          <div key={step.label} className="flex items-center gap-4">
            <div className="flex flex-col items-center text-center md:max-w-[140px]">
              <div className="flex size-14 items-center justify-center rounded-full bg-primary-500 text-lg font-bold text-white">
                {index + 1}
              </div>
              <h3 className="mt-4 text-lg font-bold text-gray-900">
                {step.label}
              </h3>
              <p className="mt-1 text-sm text-gray-600">{step.description}</p>
            </div>
            {index < FLOW_STEPS.length - 1 && (
              <span
                className="hidden text-3xl text-primary-400 md:inline"
                aria-hidden
              >
                →
              </span>
            )}
          </div>
        ))}
      </div>
      <p className="mt-10 text-center text-gray-500">
        Connexion → Vérification du rôle → Redirection automatique → Dashboard
        dédié
      </p>
    </div>
  </section>
);

export { HowItWorksSection };
