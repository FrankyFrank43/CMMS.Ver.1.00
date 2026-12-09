<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Support\Config;
use App\Support\Supabase;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

final class MeController
{
    public function __construct(
        private readonly Config $config,
        private readonly Supabase $supabase,
    ) {
    }

    public function __invoke(Request $request, Response $response): Response
    {
        if (!$this->config->hasSupabase()) {
            return $this->json($response, [
                'error' => 'supabase_not_configured',
                'message' => 'Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env.',
            ], 503);
        }

        $header = $request->getHeaderLine('Authorization');
        if (!preg_match('/^Bearer\s+(.+)$/i', $header, $matches)) {
            return $this->json($response, [
                'error' => 'unauthorized',
                'message' => 'Send a Supabase access token as a Bearer token.',
            ], 401);
        }

        $user = $this->supabase->userFromToken(trim($matches[1]));
        if ($user === null || empty($user['id'])) {
            return $this->json($response, [
                'error' => 'invalid_token',
                'message' => 'The access token could not be verified.',
            ], 401);
        }

        $id = (string) $user['id'];
        $rows = $this->supabase->select(
            'profiles',
            'select=*,plant:plants(id,code,name)&id=eq.' . rawurlencode($id) . '&limit=1'
        );

        if ($rows === []) {
            return $this->json($response, [
                'error' => 'profile_missing',
                'message' => 'No profile exists for this account yet.',
                'user' => ['id' => $id, 'email' => $user['email'] ?? null],
            ], 404);
        }

        return $this->json($response, [
            'user' => ['id' => $id, 'email' => $user['email'] ?? null],
            'profile' => $rows[0],
        ]);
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
