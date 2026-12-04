<?php
declare(strict_types=1);

namespace App\Service\RateLimit;

use Symfony\Component\DependencyInjection\Attribute\Target;
use Symfony\Component\HttpFoundation\RequestStack;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;

/**
 * Throttles endpoints that send email (verification, password reset) so they
 * cannot be used to flood an inbox or spam many addresses.
 *
 * Call consume() before looking up the user, so the response does not reveal
 * whether an account exists.
 */
readonly class EmailRateLimiter
{
	public function __construct(
		#[Target('email_target')]
		private RateLimiterFactoryInterface $emailTargetLimiter,
		#[Target('email_ip')]
		private RateLimiterFactoryInterface $emailIpLimiter,
		private RequestStack $requestStack,
	) {}

	/**
	 * @param string $action e.g. 'password_reset' or 'verify_email'
	 * @param string $target the address or account the email would go to
	 * @throws TooManyRequestsHttpException
	 */
	public function consume(string $action, string $target): void
	{
		$ip = $this->requestStack->getCurrentRequest()?->getClientIp() ?? 'unknown';

		$limits = [
			$this->emailTargetLimiter->create($action . ':' . mb_strtolower(trim($target)))->consume(),
			$this->emailIpLimiter->create($ip)->consume(),
		];

		foreach ($limits as $limit) {
			if (!$limit->isAccepted()) {
				$retryAfter = max(0, $limit->getRetryAfter()->getTimestamp() - time());
				throw new TooManyRequestsHttpException($retryAfter, 'Too many email requests. Please try again later.');
			}
		}
	}
}
