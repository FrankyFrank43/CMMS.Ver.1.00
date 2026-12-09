<?php

declare(strict_types=1);

namespace App\Support;

use GuzzleHttp\Client;
use GuzzleHttp\Exception\GuzzleException;

final class Supabase
{
    private Client $client;

    public function __construct(private readonly Config $config)
    {
        $this->client = new Client([
            'base_uri' => $config->supabaseUrl . '/',
            'timeout' => 12,
            'http_errors' => false,
            'headers' => [
                'apikey' => (string) $config->supabaseServiceKey,
                'Authorization' => 'Bearer ' . $config->supabaseServiceKey,
                'Content-Type' => 'application/json',
                'Accept' => 'application/json',
            ],
        ]);
    }

    /**
     * Validate a user access token against Supabase Auth (GoTrue).
     *
     * @return array<string, mixed>|null
     */
    public function userFromToken(string $accessToken): ?array
    {
        if (!$this->config->hasSupabase()) {
            return null;
        }

        try {
            $response = $this->client->get('auth/v1/user', [
                'headers' => [
                    'Authorization' => 'Bearer ' . $accessToken,
                    'apikey' => (string) $this->config->supabaseServiceKey,
                ],
            ]);
        } catch (GuzzleException) {
            return null;
        }

        if ($response->getStatusCode() !== 200) {
            return null;
        }

        $payload = json_decode((string) $response->getBody(), true);

        return is_array($payload) ? $payload : null;
    }

    /**
     * Read rows through PostgREST using the service role (server-side only).
     *
     * @return array<int, array<string, mixed>>
     */
    public function select(string $table, string $query = ''): array
    {
        if (!$this->config->hasSupabase()) {
            return [];
        }

        try {
            $response = $this->client->get('rest/v1/' . ltrim($table, '/') . ($query !== '' ? '?' . $query : ''));
        } catch (GuzzleException) {
            return [];
        }

        if ($response->getStatusCode() >= 300) {
            return [];
        }

        $payload = json_decode((string) $response->getBody(), true);

        return is_array($payload) ? $payload : [];
    }
}
