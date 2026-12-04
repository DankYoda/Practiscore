<?php
declare(strict_types=1);

namespace App\Service\State\Processor\User;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Service\PasswordSetter;
use App\Service\RateLimit\EmailRateLimiter;

readonly class SendResetPasswordProcessor implements ProcessorInterface
{
	public function __construct(
        private PasswordSetter $passwordSetter,
        private EmailRateLimiter $emailRateLimiter,
	) {}

	public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): void {
        // Throttle by the requested address whether or not an account exists, so 429s don't leak which emails are registered.
        $this->emailRateLimiter->consume('password_reset', (string) ($uriVariables['email'] ?? ''));
        if (!$data) return;
		$this->passwordSetter->sendEmail($data);
	}
}
