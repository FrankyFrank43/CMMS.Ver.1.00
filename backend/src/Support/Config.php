<?php

declare(strict_types=1);

namespace App\Support;

final class Config
{
    public function __construct(
        public readonly string $appEnv,
        public readonly bool $debug,
        public readonly string $allowedOrigin,
        public readonly ?string $supabaseUrl,
        public readonly ?string $supabaseServiceKey,
    ) {
    }

    public static function fromEnvironment(): self
    {
        $env = $_ENV + $_SERVER;

        $debug = filter_var($env['APP_DEBUG'] ?? (getenv('APP_DEBUG') ?: 'true'), FILTER_VALIDATE_BOOL);
        $url = trim((string) ($env['SUPABASE_URL'] ?? (getenv('SUPABASE_URL') ?: '')));
        $key = trim((string) ($env['SUPABASE_SERVICE_ROLE_KEY'] ?? (getenv('SUPABASE_SERVICE_ROLE_KEY') ?: '')));

        return new self(
            appEnv: (string) ($env['APP_ENV'] ?? 'local'),
            debug: $debug,
            allowedOrigin: (string) ($env['ALLOWED_ORIGIN'] ?? 'http://localhost:5173'),
            supabaseUrl: $url !== '' ? rtrim($url, '/') : null,
            supabaseServiceKey: $key !== '' ? $key : null,
        );
    }

    public function hasSupabase(): bool
    {
        return $this->supabaseUrl !== null && $this->supabaseServiceKey !== null;
    }
}
