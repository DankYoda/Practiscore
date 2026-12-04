<?php
declare(strict_types=1);

namespace App\Service\State\Processor\User;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Model\PasswordResetInput;
use App\Repository\UserRepository;
use App\Service\Authentication\BearerTokenReader;
use App\Service\PasswordSetter;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Security\Core\Exception\UserNotFoundException;

readonly class PasswordResetProcessor implements ProcessorInterface
{
	function __construct(
		private PasswordSetter $passwordSetter,
		private EntityManagerInterface $entityManager,
		private BearerTokenReader $tokenReader,
        private UserRepository $userRepository
	)
	{
	}

	/**
	 * @param PasswordResetInput $data
	 */
	public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []) {
		$user = $this->userRepository->find($uriVariables['userId']);

        if (!$user)
            throw new UserNotFoundException('User does not exist!');

		// Verifies the token belongs to this user, then sets the password. Setting it moves the
		// user's notBefore forward, which also invalidates this reset token and existing sessions.
		$this->passwordSetter->reset($user, $this->tokenReader->read(), $data->newPassword);

		$this->entityManager->persist($user);
		$this->entityManager->flush();
        return null;
	}
}
