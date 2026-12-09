<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Support\Config;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

final class HealthController
{
    public function __construct(private readonly Config $config)
    {
    }

    public function __invoke(Request $request, Response $response): Response
    {
        $payload = [
            'status' => 'ok',
            'service' => 'kossan-cmms-api',
            'environment' => $this->config->appEnv,
            'php' => PHP_VERSION,
            'supabase' => $this->config->hasSupabase() ? 'configured' : 'not-configured',
            'time' => gmdate('c'),
        ];

        $response->getBody()->write(json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));

        return $response
            ->withHeader('Content-Type', 'application/json')
            ->withHeader('Cache-Control', 'no-store');
    }
}
