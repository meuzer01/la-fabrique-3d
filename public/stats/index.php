<?php
declare(strict_types=1);
require __DIR__ . '/../../lib/commun.php';
require __DIR__ . '/../../lib/visites.php';

// Page /stats : l'historique des visites. Elle a son propre mot de passe (stats_hash dans config.php),
// différent de ceux de la Fabrique, et son propre cookie, valable 12 heures.

const COOKIE_STATS = 'fabrique_stats';
const LIGNES_MAX = 1000;

$hash = (string) (config()['stats_hash'] ?? '');
$secret = (string) (config()['secret_comptes'] ?? '');
$configuree = $hash !== '' && $secret !== '';
// Le hachage entre dans la signature : changer le mot de passe déconnecte tout le monde.
$signer = fn (string $expiration): string => hash_hmac('sha256', "stats|$expiration|$hash", $secret);
$poserCookie = function (string $valeur, int $expiration): void {
    setcookie(COOKIE_STATS, $valeur, [
        'expires' => $expiration, 'path' => '/stats', 'secure' => PHP_SAPI !== 'cli-server', 'httponly' => true, 'samesite' => 'Lax',
    ]);
};

$erreur = $configuree ? '' : 'La page n’est pas configurée : il manque stats_hash dans config.php.';
if ($configuree && $_SERVER['REQUEST_METHOD'] === 'POST') {
    if (isset($_POST['quitter'])) {
        $poserCookie('', time() - 3600);
        header('Location: /stats/', true, 303);
        exit;
    }
    if (is_string($_POST['mot_de_passe'] ?? null) && password_verify($_POST['mot_de_passe'], $hash)) {
        $expiration = (string) (time() + 12 * 3600);
        $poserCookie("$expiration." . $signer($expiration), (int) $expiration);
        header('Location: /stats/', true, 303);
        exit;
    }
    sleep(1); // ralentit les essais au hasard
    http_response_code(403);
    $erreur = 'Mot de passe incorrect.';
}

[$expiration, $signature] = explode('.', (string) ($_COOKIE[COOKIE_STATS] ?? ''), 2) + ['', ''];
$autorise = $configuree && ctype_digit($expiration) && (int) $expiration > time() && hash_equals($signer($expiration), $signature);
$visites = $autorise ? lire_visites(LIGNES_MAX) : [];

header('Cache-Control: no-store');
$e = fn (string $texte): string => htmlspecialchars($texte, ENT_QUOTES, 'UTF-8');

function duree_lisible(int $s): string
{
    if ($s < 60) {
        return "$s s";
    }
    if ($s < 3600) {
        return intdiv($s, 60) . ' min ' . str_pad((string) ($s % 60), 2, '0', STR_PAD_LEFT) . ' s';
    }
    return intdiv($s, 3600) . ' h ' . str_pad((string) intdiv($s % 3600, 60), 2, '0', STR_PAD_LEFT) . ' min';
}
?>
<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>La Fabrique 3D — visites</title>
  <link rel="stylesheet" href="/css/fabrique.css">
  <style>
    body { display: block; height: auto; min-height: 100vh; overflow: auto; padding: 24px 16px; }
    main { max-width: 860px; margin: 0 auto; background: var(--papier); border: 1.5px solid var(--trait); border-radius: 18px; box-shadow: var(--ombre); padding: 22px 26px; }
    main.connexion { max-width: 420px; margin-top: 12vh; }
    h1 { margin: 0 0 12px; font-size: 1.4rem; }
    .titre { display: flex; justify-content: space-between; align-items: start; gap: 12px; }
    label { display: block; font-weight: 700; margin-bottom: 4px; }
    input { width: 100%; font: inherit; padding: .6em .75em; border-radius: 10px; border: 1.5px solid var(--trait); background: #fff; }
    .connexion .bouton-principal { width: 100%; margin-top: 14px; }
    .defile { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--trait); white-space: nowrap; }
    th { font-size: .85rem; color: var(--encre-douce); }
    .note { color: var(--encre-douce); font-size: .88rem; }
    .ici { color: #15803d; font-weight: 700; }
  </style>
</head>
<body>
<?php if (!$autorise): ?>
  <main class="connexion">
    <h1>Visites de la Fabrique 3D</h1>
    <form method="post" action="/stats/">
      <label for="mot-de-passe">Mot de passe</label>
      <input type="password" id="mot-de-passe" name="mot_de_passe" autocomplete="current-password" required autofocus>
      <p class="erreur" role="alert"><?= $e($erreur) ?></p>
      <button type="submit" class="bouton-principal">Voir les visites</button>
    </form>
  </main>
<?php else: ?>
  <main>
    <div class="titre">
      <h1>Visites de la Fabrique 3D</h1>
      <form method="post" action="/stats/"><button type="submit" name="quitter" value="1" class="bouton-secondaire">Se déconnecter</button></form>
    </div>
<?php if ($visites === []): ?>
    <p>Aucune visite enregistrée pour l’instant.</p>
<?php else: ?>
    <div class="defile"><table>
      <thead><tr><th>Date et heure</th><th>Page</th><th>Compte</th><th>Adresse IP</th><th>Temps sur la page</th></tr></thead>
      <tbody>
<?php foreach ($visites as $v): ?>
        <tr>
          <td><?= date('d/m/Y H:i:s', (int) $v['debut']) ?></td>
          <td><?= $v['page'] === 'etudiant' ? '/etudiant' : 'factory2' ?></td>
          <td><?= $v['page'] === 'etudiant' ? '—' : ($v['compte'] === '' ? '?' : $e($v['compte']) . '…') ?></td>
          <td><?= $e($v['ip']) ?></td>
          <td><?= duree_lisible((int) $v['duree']) ?><?= time() - $v['signal'] < 40 ? ' <span class="ici">· en ce moment</span>' : '' ?></td>
        </tr>
<?php endforeach; ?>
      </tbody>
    </table></div>
<?php endif; ?>
    <p class="note">Compte : les 2 premiers caractères du mot de passe utilisé. Temps : seulement quand l’onglet est affiché à l’écran.
      Les <?= LIGNES_MAX ?> dernières visites sont affichées ; elles sont effacées après <?= intdiv(CONSERVATION_JOURS, 30) ?> mois.</p>
  </main>
<?php endif; ?>
</body>
</html>
