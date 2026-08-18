<?php
class Router {
    private $routes = [];

    public function get($path, $callback, $middleware = []) {
        $this->routes['GET'][$path] = ['callback' => $callback, 'middleware' => $middleware];
    }

    public function post($path, $callback, $middleware = []) {
        $this->routes['POST'][$path] = ['callback' => $callback, 'middleware' => $middleware];
    }

    public function put($path, $callback, $middleware = []) {
        $this->routes['PUT'][$path] = ['callback' => $callback, 'middleware' => $middleware];
    }

    public function delete($path, $callback, $middleware = []) {
        $this->routes['DELETE'][$path] = ['callback' => $callback, 'middleware' => $middleware];
    }

    public function handle($uri, $method) {
        $uri = trim($uri, '/');
        if (empty($uri)) {
            $this->sendResponse(200, ['message' => 'FPAS API is running']);
            return;
        }

        if (!isset($this->routes[$method])) {
            $this->sendResponse(405, ['error' => 'Method not allowed']);
            return;
        }

        foreach ($this->routes[$method] as $route => $config) {
            $pattern = $this->convertRouteToRegex($route);

            if (preg_match($pattern, $uri, $matches)) {
                $params = $this->extractParams($route, $matches);
                $callback = $config['callback'];
                $middleware = $config['middleware'];

                foreach ($middleware as $mw) {
                    $parts = explode(':', $mw);
                    $className = $parts[0];
                    $args = isset($parts[1]) ? explode(',', $parts[1]) : [];

                    if (class_exists($className)) {
                        $mwInstance = new $className();
                        $result = $mwInstance->handle($args);

                        if ($result !== true) {
                            $this->sendResponse($result['status'] ?? 403, $result);
                            return;
                        }
                    }
                }

                $controller = new $callback[0]();
                $action = $callback[1];

                $input = json_decode(file_get_contents('php://input'), true);
                $result = $controller->$action($params, $input);

                if ($result !== null) {
                    $this->sendResponse($result['status'] ?? 200, $result);
                }
                return;
            }
        }

        $this->sendResponse(404, ['error' => 'Route not found', 'path' => $uri]);
    }

    private function convertRouteToRegex($route) {
        $route = preg_replace('/\{([a-zA-Z0-9_]+)\}/', '([^/]+)', $route);
        return '#^' . $route . '$#';
    }

    private function extractParams($route, $matches) {
        preg_match_all('/\{([a-zA-Z0-9_]+)\}/', $route, $paramNames);
        $params = [];

        foreach ($paramNames[1] as $index => $name) {
            $params[$name] = $matches[$index + 1] ?? null;
        }

        return $params;
    }

    public static function sendResponse($status, $data) {
        http_response_code($status);
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        exit();
    }

    public static function getJSONInput() {
        $input = json_decode(file_get_contents('php://input'), true);
        return $input ?: [];
    }
}
