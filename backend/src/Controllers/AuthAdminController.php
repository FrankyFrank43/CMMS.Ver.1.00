<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Support\Config;
use GuzzleHttp\Client;
use GuzzleHttp\Exception\GuzzleException;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

final class AuthAdminController
{
    public function __construct(private readonly Config $config)
    {
    }

    public function createUser(Request $request, Response $response): Response
    {
        if (!$this->config->hasSupabase()) {
            return $this->json($response, [
                'error' => 'supabase_not_configured',
                'message' => 'Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env.',
            ], 503);
        }

        $body = (array) ($request->getParsedBody() ?? []);
        $email = trim((string) ($body['email'] ?? ''));
        $password = (string) ($body['password'] ?? '');
        $fullName = trim((string) ($body['full_name'] ?? ''));
        $authProvider = (string) ($body['auth_provider'] ?? 'local');
        $mustChange = (bool) ($body['must_change_password'] ?? false);

        if ($email === '' || $fullName === '') {
            return $this->json($response, ['error' => 'validation_error', 'message' => 'Email and full_name are required.'], 422);
        }

        if ($authProvider === 'local' && strlen($password) < 8) {
            return $this->json($response, ['error' => 'validation_error', 'message' => 'Password must meet minimum length requirements.'], 422);
        }

        try {
            $client = new Client(['base_uri' => $this->config->supabaseUrl, 'timeout' => 10]);
            $res = $client->post('/auth/v1/admin/users', [
                'headers' => [
                    'apikey' => $this->config->supabaseServiceKey,
                    'Authorization' => 'Bearer ' . $this->config->supabaseServiceKey,
                    'Content-Type' => 'application/json',
                ],
                'json' => [
                    'email' => $email,
                    'password' => $authProvider === 'local' ? $password : bin2hex(random_bytes(16)),
                    'email_confirm' => true,
                    'user_metadata' => [
                        'full_name' => $fullName,
                        'auth_provider' => $authProvider,
                        'must_change_password' => $mustChange,
                    ],
                ],
            ]);
            $data = json_decode((string) $res->getBody(), true);
            return $this->json($response, ['ok' => true, 'user' => $data], 201);
        } catch (GuzzleException $e) {
            return $this->json($response, ['error' => 'supabase_admin_error', 'message' => $e->getMessage()], 502);
        }
    }

    public function resetPassword(Request $request, Response $response, array $args): Response
    {
        if (!$this->config->hasSupabase()) {
            return $this->json($response, [
                'error' => 'supabase_not_configured',
                'message' => 'Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env.',
            ], 503);
        }

        $userId = trim((string) ($args['id'] ?? ''));
        $body = (array) ($request->getParsedBody() ?? []);
        $password = (string) ($body['password'] ?? '');
        $mustChange = (bool) ($body['must_change_password'] ?? true);

        if ($userId === '' || strlen($password) < 8) {
            return $this->json($response, ['error' => 'validation_error', 'message' => 'Valid user id and password are required.'], 422);
        }

        try {
            $client = new Client(['base_uri' => $this->config->supabaseUrl, 'timeout' => 10]);
            $res = $client->put('/auth/v1/admin/users/' . rawurlencode($userId), [
                'headers' => [
                    'apikey' => $this->config->supabaseServiceKey,
                    'Authorization' => 'Bearer ' . $this->config->supabaseServiceKey,
                    'Content-Type' => 'application/json',
                ],
                'json' => [
                    'password' => $password,
                    'user_metadata' => [
                        'must_change_password' => $mustChange,
                    ],
                ],
            ]);
            $data = json_decode((string) $res->getBody(), true);
            return $this->json($response, ['ok' => true, 'user' => $data]);
        } catch (GuzzleException $e) {
            return $this->json($response, ['error' => 'supabase_admin_error', 'message' => $e->getMessage()], 502);
        }
    }

    /**
     * @param array<string, mixed> $payload
     */
    private function json(Response $response, array $payload, int $status = 200): Response
    {
        $response->getBody()->write(json_encode($payload, JSON_UNESCAPED_SLASHES));

        return $response
            ->withStatus($status)
            ->withHeader('Content-Type', 'application/json')
            ->withHeader('Cache-Control', 'no-store');
    }
}
