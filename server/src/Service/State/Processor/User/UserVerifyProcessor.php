<?php
declare(strict_types=1);

namespace App\Service\State\Processor\User;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Service\Authentication\BearerTokenReader;
use App\Service\EmailVerifier;
use Doctrine\ORM\EntityManagerInterface;

readonly class UserVerifyProcessor implements ProcessorInterface
{
	public function __construct(
		private EntityManagerInterface $entityManager,
		private BearerTokenReader $tokenReader,
		private EmailVerifier $emailVerifier,
	) {}

	public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []) {
        $this->emailVerifier->verify($data, $this->tokenReader->read());
        $this->entityManager->persist($data);
        $this->entityManager->flush();
        return null;
	}
}
