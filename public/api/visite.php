<?php
declare(strict_types=1);
require __DIR__ . '/../../lib/commun.php';
require __DIR__ . '/../../lib/visites.php';

// Historique des visites (affiché par /stats).
//   POST {"page": "normal" | "etudiant"}  : une visite commence → {"id": "…"}
//   POST {"id": "…", "duree": 42}         : temps passé jusqu'ici, en secondes

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    repondre_json(['erreur' => 'Méthode non autorisée.'], 405);
}
$entree = lire_json_entree(1_000);

if (isset($entree['id'])) {
    prolonger_visite((string) $entree['id'], max(0, (int) ($entree['duree'] ?? 0)), ($entree['parti'] ?? false) === true);
    repondre_json(['ok' => true]);
}

$page = $entree['page'] ?? '';
if (!in_array($page, ['normal', 'etudiant'], true)) {
    repondre_json(['erreur' => 'Page inconnue.'], 400);
}
// Le compte vient du cookie signé, jamais de la page. En mode étudiant, il n'y en a pas.
$indice = $page === 'normal' ? (string) (exiger_connexion()['indice'] ?? '') : '';
repondre_json(['id' => ouvrir_visite($page, $indice, (string) $_SERVER['REMOTE_ADDR'])]);
