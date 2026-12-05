<?php
declare(strict_types=1);

namespace App\Controller;

use App\Model\Entity\User;
use App\Repository\ClubRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\Requirement;

final class ClubFollowController extends AbstractController
{
	public function __construct(
		private readonly ClubRepository $clubRepository,
		private readonly EntityManagerInterface $entityManager,
	) {
	}

	#[Route('/club/{id}/follow', name: 'club_follow', requirements: ['id' => Requirement::UUID], methods: ['POST'])]
	public function follow(string $id): Response
	{
		$user = $this->currentUser();
		$club = $this->clubRepository->find($id);
		if (!$club) {
			throw new NotFoundHttpException('Club not found.');
		}

		$user->followClub($club);
		$this->entityManager->flush();

		return new Response(status: Response::HTTP_NO_CONTENT);
	}

	#[Route('/club/{id}/follow', name: 'club_unfollow', requirements: ['id' => Requirement::UUID], methods: ['DELETE'])]
	public function unfollow(string $id): Response
	{
		$user = $this->currentUser();
		$club = $this->clubRepository->find($id);
		if (!$club) {
			throw new NotFoundHttpException('Club not found.');
		}

		$user->unfollowClub($club);
		$this->entityManager->flush();

		return new Response(status: Response::HTTP_NO_CONTENT);
	}

	private function currentUser(): User
	{
		$user = $this->getUser();
		if (!$user instanceof User) {
			throw new AccessDeniedHttpException('Sign in to follow clubs.');
		}
		return $user;
	}
}
