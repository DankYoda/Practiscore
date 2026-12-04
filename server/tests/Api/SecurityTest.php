<?php
declare(strict_types=1);

namespace App\Tests\Api;

use App\Model\Entity\Club;
use App\Model\Entity\Gathering;
use App\Model\Entity\Registration;
use App\Model\Entity\User;
use App\Model\Entity\Video;

/**
 * Ownership and authorization rules: users can only change their own data,
 * club managers only their own club's gatherings and scores.
 */
final class SecurityTest extends ApiTestBase
{
	private Club $club;
	private Gathering $gathering;
	private User $alice;
	private User $bob;
	private User $manager;
	private Registration $bobRegistration;

	protected function setUp(): void
	{
		parent::setUp();
		$this->club = $this->createClub();
		$this->gathering = $this->createGathering($this->club);
		$this->alice = $this->createUser('alice');
		$this->bob = $this->createUser('bob');
		$this->manager = $this->createUser('manager', managedClub: $this->club);
		$this->bobRegistration = $this->createRegistration($this->bob, $this->gathering);
		$this->createRegistration($this->alice, $this->gathering);
	}

	private function bobRegistrationUrl(): string
	{
		return "/user/{$this->bob->getId()}/registration/{$this->bobRegistration->getId()}";
	}

	// ---- Registrations ----

	public function testUserCannotReadEditOrDeleteSomeoneElsesRegistration(): void
	{
		self::assertSame(403, $this->request('GET', $this->bobRegistrationUrl(), 'alice')->getStatusCode());
		self::assertSame(403, $this->request('GET', "/user/{$this->bob->getId()}/registration", 'alice')->getStatusCode());
		self::assertSame(403, $this->request('PATCH', $this->bobRegistrationUrl(), 'alice', ['memberNumber' => 'X'])->getStatusCode());
		self::assertSame(403, $this->request('DELETE', $this->bobRegistrationUrl(), 'alice')->getStatusCode());
		self::assertNotNull($this->reload(Registration::class, $this->bobRegistration->getId()));
	}

	public function testUserCanManageOwnRegistration(): void
	{
		self::assertSame(200, $this->request('GET', "/user/{$this->bob->getId()}/registration", 'bob')->getStatusCode());
		self::assertSame(200, $this->request('PATCH', $this->bobRegistrationUrl(), 'bob', ['memberNumber' => 'B1'])->getStatusCode());
		self::assertSame(204, $this->request('DELETE', $this->bobRegistrationUrl(), 'bob')->getStatusCode());
	}

	public function testAdminCanManageAnyRegistration(): void
	{
		$this->createUser('admin', admin: true);
		self::assertSame(200, $this->request('PATCH', $this->bobRegistrationUrl(), 'admin', ['memberNumber' => 'A1'])->getStatusCode());
	}

	public function testRegistrationOwnerCannotBeReassignedOnPatch(): void
	{
		$response = $this->request('PATCH', $this->bobRegistrationUrl(), 'bob', ['user' => "/user/{$this->alice->getId()}", 'memberNumber' => 'B2']);

		self::assertSame(200, $response->getStatusCode());
		$registration = $this->reload(Registration::class, $this->bobRegistration->getId());
		self::assertSame($this->bob->getId(), $registration->getUser()->getId());
		self::assertSame('B2', $registration->getMemberNumber());
	}

	public function testRegistrationIsCreatedForCallerEvenIfBodyNamesAnotherUser(): void
	{
		$other = $this->createGathering($this->club);
		$response = $this->request('POST', "/gathering/{$other->getId()}/registration", 'alice', ['user' => "/user/{$this->bob->getId()}"]);

		self::assertSame(201, $response->getStatusCode());
		$registration = $this->reload(Registration::class, $response->toArray()['id']);
		self::assertSame($this->alice->getId(), $registration->getUser()->getId());
	}

	public function testCannotRegisterTwiceForTheSameGathering(): void
	{
		self::assertSame(409, $this->request('POST', "/gathering/{$this->gathering->getId()}/registration", 'bob', [])->getStatusCode());
	}

	// ---- Videos ----

	public function testUserCannotCreateEditOrDeleteSomeoneElsesVideo(): void
	{
		$video = new Video('https://example.com/v', 'bob video', $this->em()->getReference(User::class, $this->bob->getId()));
		$this->em()->persist($video);
		$this->em()->flush();
		$url = "/user/{$this->bob->getId()}/video/{$video->getId()}";

		self::assertSame(403, $this->request('POST', "/user/{$this->bob->getId()}/video", 'alice', ['url' => 'u', 'description' => 'd'])->getStatusCode());
		self::assertSame(403, $this->request('PATCH', $url, 'alice', ['url' => 'https://evil.example'])->getStatusCode());
		self::assertSame(403, $this->request('DELETE', $url, 'alice')->getStatusCode());

		self::assertSame(200, $this->request('GET', "/user/{$this->bob->getId()}/video", 'alice')->getStatusCode(), 'videos stay readable');
		self::assertSame(200, $this->request('PATCH', $url, 'bob', ['url' => 'https://example.com/v2'])->getStatusCode());
	}

	public function testUserCanHaveSeveralVideos(): void
	{
		$url = "/user/{$this->bob->getId()}/video";
		self::assertSame(201, $this->request('POST', $url, 'bob', ['url' => 'https://example.com/1', 'description' => 'one'])->getStatusCode());
		self::assertSame(201, $this->request('POST', $url, 'bob', ['url' => 'https://example.com/2', 'description' => 'two'])->getStatusCode());
		self::assertCount(2, $this->request('GET', $url, 'bob')->toArray()['member']);
	}

	// ---- Scores ----

	private const array SCORE = ['alpha' => 10, 'charlie' => 2, 'delta' => 0, 'mike' => 0, 'noShoot' => 0];

	public function testOnlyShooterManagerOrAdminCanEnterScores(): void
	{
		$g = $this->gathering->getId();

		self::assertSame(403, $this->request('POST', "/gathering/$g/user/{$this->bob->getId()}/score", 'alice', self::SCORE)->getStatusCode());

		$response = $this->request('POST', "/gathering/$g/user/{$this->bob->getId()}/score", 'bob', self::SCORE);
		self::assertSame(201, $response->getStatusCode(), 'shooters enter their own scores');
		$scoreUrl = "/gathering/$g/user/{$this->bob->getId()}/score/{$response->toArray()['id']}";

		self::assertSame(201, $this->request('POST', "/gathering/$g/user/{$this->alice->getId()}/score", 'manager', self::SCORE)->getStatusCode());

		self::assertSame(403, $this->request('PATCH', $scoreUrl, 'alice', ['alpha' => 99])->getStatusCode());
		self::assertSame(200, $this->request('PATCH', $scoreUrl, 'manager', ['alpha' => 11])->getStatusCode());
	}

	public function testScoreRequiresRegistration(): void
	{
		$url = "/gathering/{$this->gathering->getId()}/user/{$this->manager->getId()}/score";
		self::assertSame(422, $this->request('POST', $url, 'manager', self::SCORE)->getStatusCode());
	}

	// ---- Gatherings ----

	private function gatheringBody(): array
	{
		return [
			'address' => 'a', 'state' => 's', 'city' => 'c', 'country' => 'US', 'description' => 'd', 'waiver' => 'w',
			'eventType' => 'match', 'matchType' => 'USPSA',
			'openDate' => '2027-01-01T08:00:00+00:00', 'closeDate' => '2027-01-02T08:00:00+00:00', 'startDate' => '2027-01-03T08:00:00+00:00', 'endDate' => '2027-01-04T17:00:00+00:00',
		];
	}

	public function testOnlyTheClubManagerCanCreateOrEditGatherings(): void
	{
		$otherClub = $this->createClub('Other Club');

		self::assertSame(403, $this->request('POST', "/club/{$this->club->getId()}/gathering", 'alice', $this->gatheringBody())->getStatusCode());
		self::assertSame(403, $this->request('POST', "/club/{$otherClub->getId()}/gathering", 'manager', $this->gatheringBody())->getStatusCode());
		self::assertSame(403, $this->request('PATCH', "/club/{$this->club->getId()}/gathering/{$this->gathering->getId()}", 'alice', ['description' => 'pwned'])->getStatusCode());

		self::assertSame(201, $this->request('POST', "/club/{$this->club->getId()}/gathering", 'manager', $this->gatheringBody())->getStatusCode());
		self::assertSame(200, $this->request('PATCH', "/club/{$this->club->getId()}/gathering/{$this->gathering->getId()}", 'manager', ['description' => 'updated'])->getStatusCode());
	}

	// ---- Sessions ----

	public function testGarbageSessionCookieIsRejectedNot500(): void
	{
		$response = $this->request('GET', "/user/{$this->bob->getId()}/registration", headers: ['Cookie' => 'practiscore=not-a-token']);
		self::assertSame(401, $response->getStatusCode());
	}

	public function testWritesRequireLogin(): void
	{
		self::assertSame(401, $this->request('PATCH', $this->bobRegistrationUrl(), json: ['memberNumber' => 'X'])->getStatusCode());
	}
}
