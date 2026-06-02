import { SYSTEM_FEATURES } from '@/lib/roles';

const FeaturesSection = () => (
  <section id="fonctionnalites" className="bg-gray-100 py-16">
    <div className="mx-auto max-w-screen-xl px-4">
      <div className="mb-12 text-center">
        <h2 className="text-4xl font-bold text-gray-900">Fonctionnalités</h2>
        <p className="mt-4 text-xl text-gray-600">
          Tout ce dont un établissement moderne a besoin
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {SYSTEM_FEATURES.map((feature) => (
          <div
            key={feature.title}
            className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
          >
            <div className="mb-3 h-1 w-12 rounded bg-primary-500" />
            <h3 className="text-lg font-bold text-gray-900">{feature.title}</h3>
            <p className="mt-2 text-gray-600">{feature.description}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export { FeaturesSection };
