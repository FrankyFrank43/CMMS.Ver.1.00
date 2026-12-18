<?php

declare(strict_types=1);

namespace App;

use App\Controllers\AuthAdminController;
use App\Controllers\HealthController;
use App\Controllers\MeController;
use App\Middleware\CorsMiddleware;
use App\Support\Config;
use App\Support\Supabase;
use Dotenv\Dotenv;
use Slim\Factory\AppFactory;
use Slim\Routing\RouteCollectorProxy;

final class Application
{
    public static function create(): \Slim\App
    {
        $root = dirname(__DIR__);
        Dotenv::createImmutable($root)->safeLoad();

        $config = Config::fromEnvironment();
        $supabase = new Supabase($config);

        $app = AppFactory::create();

        $app->addBodyParsingMiddleware();
        $app->add(new CorsMiddleware($config->allowedOrigin));
        $app->addRoutingMiddleware();
        $app->addErrorMiddleware($config->debug, true, true);

        $app->get('/', function ($request, $response) {
            $response->getBody()->write(json_encode([
                'service' => 'Kossan CMMS API',
                'health' => '/api/health',
            ], JSON_UNESCAPED_SLASHES));

            return $response->withHeader('Content-Type', 'application/json');
        });

        $app->group('/api', function (RouteCollectorProxy $group) use ($config, $supabase) {
            $group->get('/health', new HealthController($config));
            $group->get('/me', new MeController($config, $supabase));
            $authAdmin = new AuthAdminController($config);
            $group->post('/admin/users', [$authAdmin, 'createUser']);
            $group->post('/admin/users/{id}/reset-password', [$authAdmin, 'resetPassword']);
        });

        $app->options('/{routes:.+}', function ($request, $response) {
            return $response;
        });

        return $app;
    }
}
