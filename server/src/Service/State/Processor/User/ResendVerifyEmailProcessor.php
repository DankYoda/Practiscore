<?php
declare(strict_types=1);

namespace App\Service\State\Processor\User;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Repository\UserRepository;
use App\Service\EmailVerifier;
use App\Service\RateLimit\EmailRateLimiter;
use Symfony\Component\Security\Core\Exception\UserNotFoundException;

readonly class ResendVerifyEmailProcessor implements ProcessorInterface
{
	function __construct(
		private UserRepository $userRepository,
		private EmailVerifier  $emailVerifier,
		private EmailRateLimiter $emailRateLimiter,
	)
	{

	}

	public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = [])
	{
		$this->emailRateLimiter->consume('verify_email', (string) $uriVariables['userId']);
		$user = $this->userRepository->find($uriVariables['userId']);

		if (!$user)
			throw new UserNotFoundException('User does not exist!');

		if(!$user->isEmailVerified())
			$this->emailVerifier->sendEmail($user);
	}
}
