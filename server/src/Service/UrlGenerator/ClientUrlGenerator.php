<?php
declare(strict_types=1);

namespace App\Service\UrlGenerator;

use Symfony\Component\HttpFoundation\RequestStack;

/**
 * Base URL of the Angular client, used to build links in emails.
 */
readonly class ClientUrlGenerator {

    public function __construct(
        private RequestStack $requestStack,
        private string $clientUrl,
    ) {}

    /**
     * The configured CLIENT_URL; if it is empty, the origin of the current request
     * (for when the client is served from the same host as the API).
     * Always ends with a slash.
     */
    public function getClientUrl(): string {
        if ($this->clientUrl !== '')
            return rtrim($this->clientUrl, '/') . '/';

        $request = $this->requestStack->getCurrentRequest()
            ?? throw new \LogicException('CLIENT_URL must be set when generating client links outside a request.');

        return $request->getSchemeAndHttpHost() . '/';
    }
}
