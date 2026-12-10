<?php
/**
 * Exemplo de configuração SSO para cPanel (guardar FORA do public_html com chmod 600).
 * NUNCA comitar a chave real. Obter em DEV via: cat /home/ubuntu/.report_sso_secret
 */
define('REPORT_SSO_SECRET', 'REPLACE_WITH_DEV_SECRET');
define('REPORT_WEB_BASE_URL', 'https://relatorios.levelsourcelda.com');

function gerarUrlRelatorioWeb(string $email, string $semana = ''): string {
    $b64u = fn(string $d) => rtrim(strtr(base64_encode($d), '+/', '-_'), '=');

    $header  = $b64u(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $payload = $b64u(json_encode([
        'sub' => $email,
        'exp' => time() + (8 * 3600),
    ]));
    $sig   = $b64u(hash_hmac('sha256', "$header.$payload", REPORT_SSO_SECRET, true));
    $token = "$header.$payload.$sig";

    $url = rtrim(REPORT_WEB_BASE_URL, '/') . '/ver?token=' . urlencode($token);
    if ($semana !== '') {
        $url .= '&semana=' . urlencode($semana);
    }
    return $url;
}
