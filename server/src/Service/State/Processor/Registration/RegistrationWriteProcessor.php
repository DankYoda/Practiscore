<?php
declare(strict_types=1);

namespace App\Service\State\Processor\Registration;

use ApiPlatform\Doctrine\Common\State\PersistProcessor;
use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Model\Entity\Registration;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

/**
 * Validates squad bounds and per-squad capacity before persisting a registration.
 *
 * @implements ProcessorInterface<Registration, Registration>
 */
readonly class RegistrationWriteProcessor implements ProcessorInterface
{
	public function __construct(
		#[Autowire(service: PersistProcessor::class)]
		private ProcessorInterface $persistProcessor,
	) {
	}

	public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): mixed
	{
		if ($data instanceof Registration && $data->getSquad() !== null) {
			$squad = $data->getSquad();
			$gathering = $data->getGathering();
			$squadCount = $gathering->getSquadCount();
			if ($squadCount !== null && ($squad < 1 || $squad > $squadCount)) {
				throw new UnprocessableEntityHttpException("Squad must be between 1 and $squadCount.");
			}

			$squadCapacity = $gathering->getSquadCapacity();
			if ($squadCapacity !== null) {
				$occupied = 0;
				foreach ($gathering->getRegistrations() as $existing) {
					if ($existing->getId() !== $data->getId() && $existing->getSquad() === $squad) {
						$occupied++;
					}
				}
				if ($occupied >= $squadCapacity) {
					throw new ConflictHttpException("Squad $squad is full.");
				}
			}
		}

		return $this->persistProcessor->process($data, $operation, $uriVariables, $context);
	}
}
