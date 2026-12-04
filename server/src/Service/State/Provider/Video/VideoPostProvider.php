<?php
declare(strict_types=1);

namespace App\Service\State\Provider\Video;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProviderInterface;
use App\Model\Entity\Video;
use App\Repository\UserRepository;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Creates the video for the user named in the URL. The operation's security
 * expression ensures that user is the caller (or the caller is an admin).
 */
readonly class VideoPostProvider implements ProviderInterface
{
	function __construct(
		private UserRepository $userRepository,
	)
	{

	}
	public function provide(Operation $operation, array $uriVariables = [], array $context = []): object|array|null
	{
		$user = $this->userRepository->find($uriVariables['idUser']);
		if (!$user)
			throw new NotFoundHttpException('User not found.');
		return new Video('', '', $user);
	}
}
