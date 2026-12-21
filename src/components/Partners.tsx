const LOGOS = [
  { file: "pole-vehicule-du-futur", name: "Pôle Véhicule du Futur" },
  { file: "cymove", name: "CyMoVE" },
  { file: "campus-metiers-qualifications", name: "Campus des métiers et des qualifications d'excellence Automobile et mobilités du futur" },
  { file: "france-2030", name: "France 2030" },
  { file: "republique-francaise", name: "République française" },
  { file: "banque-des-territoires", name: "Banque des Territoires" },
  { file: "prefet-region-grand-est", name: "Préfet de la région Grand Est" },
  { file: "region-grand-est", name: "Région Grand Est" },
];

function Row({ hidden = false }: { hidden?: boolean }) {
  return (
    <div className="partners-track flex shrink-0 items-center gap-16 py-4 pr-16" aria-hidden={hidden || undefined}>
      {LOGOS.map((logo) => (
        <div key={logo.file} className="flex min-w-[150px] items-center justify-center">
          <img
            src={`/logos/partenaires/${logo.file}.png`}
            alt={hidden ? "" : logo.name}
            className="max-h-[112px] w-auto object-contain"
            draggable={false}
          />
        </div>
      ))}
    </div>
  );
}

/** Bandeau défilant des partenaires et institutions du projet CyMoVE. */
export default function Partners() {
  return (
    <section aria-labelledby="partenaires-titre">
      <h3 id="partenaires-titre" className="mb-6 text-sm font-bold uppercase tracking-wider text-blue-900">
        Nos partenaires &amp; institutions
      </h3>
      <div className="relative flex w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent_0,black_128px,black_calc(100%-128px),transparent_100%)]">
        <Row />
        <Row hidden />
      </div>
    </section>
  );
}
