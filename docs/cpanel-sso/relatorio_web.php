<?php
session_start();
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/lib/users.php';

$ssoConfigCandidates = [
    __DIR__ . '/data/relatorio_sso_config.php',
    __DIR__ . '/../relatorio_sso_config.php',
    __DIR__ . '/../../relatorio_sso_config.php',
];
$ssoConfigPath = null;
foreach ($ssoConfigCandidates as $candidate) {
    if (is_file($candidate)) {
        $ssoConfigPath = $candidate;
        break;
    }
}
if ($ssoConfigPath === null) {
    http_response_code(500);
    exit('Configuração SSO não encontrada.');
}
require_once $ssoConfigPath;

if (
    empty($_SESSION['authenticated']) ||
    empty($_SESSION['login_time']) ||
    (time() - $_SESSION['login_time']) > SESSION_DURATION ||
    empty($_SESSION['user_email'])
) {
    header('Location: login.php');
    exit;
}

$user = users_find_by_email($_SESSION['user_email']);
if (!$user || password_is_expired($user)) {
    header('Location: change-password.php');
    exit;
}

$ALLOWED_TEST_EMAILS = [];
if (!empty($ALLOWED_TEST_EMAILS)) {
    $allowed = array_map('strtolower', $ALLOWED_TEST_EMAILS);
    if (!in_array(strtolower($_SESSION['user_email']), $allowed, true)) {
        http_response_code(403);
        exit('Acesso restrito a testes internos.');
    }
}

$semana = isset($_GET['semana']) ? preg_replace('/[^0-9]/', '', $_GET['semana']) : '';
$reportUrl = gerarUrlRelatorioWeb($_SESSION['user_email'], $semana);
?>
<!doctype html>
<html lang="pt-PT">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Relatório Shopping — Pingo Doce</title>
  <link rel="icon" type="image/png" href="https://levelsource.pt/wp-content/uploads/2022/10/cropped-Imagem7-2.png" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { height: 100%; overflow: hidden; background: #f3f4f6; font-family: Inter, -apple-system, Arial, sans-serif; }
    .bar { height: 44px; padding: 0 16px; background: #fff; border-bottom: 1px solid #e5e7eb; display: flex; align-items: center; justify-content: space-between; font-size: 13px; color: #374151; }
    .btn-back { display: inline-flex; align-items: center; gap: 6px; text-decoration: none; color: #374151; background: #f9fafb; border: 1px solid #d1d5db; border-radius: 8px; padding: 5px 12px; font-weight: 600; }
    .btn-back:hover { background: #f3f4f6; border-color: #9ca3af; }
    iframe { width: 100%; height: calc(100vh - 44px); border: none; display: block; }
  </style>
</head>
<body>
  <div class="bar">
    <a class="btn-back" href="choose_option.php">← Voltar ao Menu</a>
    <span>Sessão: <strong><?= htmlspecialchars($_SESSION['user_email']) ?></strong></span>
  </div>
  <iframe src="<?= htmlspecialchars($reportUrl) ?>" allowfullscreen></iframe>
</body>
</html>
