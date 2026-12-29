// Signale la visite au serveur, pour l'historique de la page /stats : la page ouverte et le temps passé dessus.
// Seul le temps où l'onglet est visible est compté : un onglet oublié en arrière-plan ne fausse pas la durée.
// Si le serveur ne répond pas (site ouvert en local sans PHP, par exemple), la démo n'en est pas affectée.

const SIGNAL = 15_000; // ms entre deux signaux

export async function suivreLaVisite(page) {
  let total = 0;
  let depuis = document.hidden ? null : performance.now();
  const duree = () => Math.round((total + (depuis === null ? 0 : performance.now() - depuis)) / 1000);

  let id = null;
  const signaler = (parti = false) => {
    if (id) navigator.sendBeacon('/api/visite.php', JSON.stringify({ id, duree: duree(), parti }));
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && depuis !== null) {
      total += performance.now() - depuis;
      depuis = null;
      signaler(true);
    } else if (!document.hidden && depuis === null) {
      depuis = performance.now();
    }
  });
  addEventListener('pagehide', () => signaler(true));

  try {
    const reponse = await fetch('/api/visite.php', { method: 'POST', body: JSON.stringify({ page }), keepalive: true });
    if (!reponse.ok) return;
    ({ id } = await reponse.json());
  } catch { return; }
  setInterval(() => { if (!document.hidden) signaler(); }, SIGNAL);
}
