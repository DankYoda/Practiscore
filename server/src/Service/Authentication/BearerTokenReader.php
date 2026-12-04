<?php
declare(strict_types=1);

namespace App\Service\Authentication;

use App\Exception\TokenInvalid;
use Symfony\Component\HttpFoundation\RequestStack;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpException;

/**
 * Reads the one-time token (email verification, password reset) that the client
 * sends as `Authorization: Bearer <token>`.
 */
readonly class BearerTokenReader
{
	public function __construct(private RequestStack $requestStack) {}

	public function read(): string
	{
		$authorization = $this->requestStack->getCurrentRequest()?->headers->get('Authorization');

		if (!$authorization)
			throw new HttpException(Response::HTTP_UNAUTHORIZED, 'Missing token.');

		$parts = explode(' ', $authorization, 2);
		if (count($parts) < 2 || $parts[0] !== 'Bearer' || $parts[1] === '')
			throw new TokenInvalid();

		return $parts[1];
	}
}
