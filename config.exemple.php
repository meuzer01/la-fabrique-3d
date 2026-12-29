<?php
// Configuration privée de la Fabrique.
// Copiez ce fichier en config.php, à côté de lui (HORS du dossier public), puis adaptez-le.
// config.php, la clé et le dossier donnees/ ne sont jamais déployés depuis le poste local.

$fichierCle = __DIR__ . '/romeogate.key'; // clé de l'API, créée directement sur le serveur

return [
    'api_url'   => 'https://romeogate.univ-reims.fr/llm/v1/chat/completions',
    'api_key'   => is_readable($fichierCle) ? trim((string) file_get_contents($fichierCle)) : '',
    'model'     => 'ilaas/qwen-3.8-27b',

    // Les mots de passe d'accès. Seul leur hachage est écrit ici, jamais le mot de passe lui-même :
    //   php -r 'echo password_hash("votre-mot-de-passe", PASSWORD_DEFAULT), "\n";'
    // id : un nom court en minuscules, sans point. demos_max : nombre de démos permises, au total,
    // pour toutes les personnes qui utilisent ce mot de passe (null = sans limite).
    // indice : les 2 premiers caractères du mot de passe, pour le reconnaître dans la page /stats.
    'comptes' => [
        ['id' => 'enseignant', 'indice' => '', 'hash' => '', 'demos_max' => null],
        ['id' => 'invites',    'indice' => '', 'hash' => '', 'demos_max' => 10],
    ],

    // Hachage du mot de passe de la page /stats (historique des visites). Vide : la page est fermée.
    'stats_hash' => '',

    // Deux secrets différents (64 caractères hexadécimaux chacun : openssl rand -hex 32).
    // - jeton_acces : le MÊME doit figurer dans /etc/apache2/fabrique3d-jeton.conf (Define FABRIQUE3D_JETON …) ;
    // - secret_comptes : signe le cookie qui retient quel mot de passe a servi. Il ne quitte jamais le serveur.
    // Changer jeton_acces déconnecte tous les navigateurs.
    'jeton_acces'    => '',
    'secret_comptes' => '',

    // Limite anti-abus : nombre maximal d'appels à l'IA par fenêtre (en secondes).
    'debit_max'     => 400,
    'debit_fenetre' => 3600,
];
