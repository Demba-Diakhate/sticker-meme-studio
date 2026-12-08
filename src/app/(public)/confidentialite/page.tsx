export const metadata = { title: 'Confidentialité' };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold text-ink">Confidentialité</h1>
      <div className="space-y-4 text-base leading-relaxed text-muted">
        <p>
          La création dans l’éditeur se fait sur votre appareil : les images que vous
          importez ne sont envoyées à aucun service tiers pendant que vous travaillez.
        </p>
        <p>
          Si vous créez un compte, votre adresse e-mail et vos projets sont stockés par
          le prestataire d’authentification et d’hébergement utilisé par le site. Vos
          projets restent privés tant que vous ne choisissez pas de les partager.
        </p>
        <p>
          Un brouillon local peut être conservé dans le stockage de votre navigateur
          pour retrouver votre travail après un rechargement de la page. Vous pouvez
          l’effacer en vidant les données du site dans les réglages de votre navigateur.
        </p>
      </div>
    </main>
  );
}
