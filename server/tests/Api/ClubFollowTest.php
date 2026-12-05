<?php
declare(strict_types=1);

namespace App\Tests\Api;

/**
 * Club following endpoints (POST/DELETE /club/{id}/follow) and /user/me exposure.
 */
final class ClubFollowTest extends ApiTestBase
{
	public function testUserCanFollowAndUnfollowClubs(): void
	{
		$clubA = $this->createClub('Alpha Club');
		$clubB = $this->createClub('Bravo Club');
		$this->createUser('alice');

		// Anonymous callers cannot follow
		self::assertSame(401, $this->request('POST', "/club/{$clubA->getId()}/follow")->getStatusCode());

		// Follow Alpha (idempotent on repeat)
		self::assertSame(204, $this->request('POST', "/club/{$clubA->getId()}/follow", 'alice')->getStatusCode());
		self::assertSame(204, $this->request('POST', "/club/{$clubA->getId()}/follow", 'alice')->getStatusCode());
		self::assertSame(204, $this->request('POST', "/club/{$clubB->getId()}/follow", 'alice')->getStatusCode());

		$me = $this->request('GET', '/user/me', 'alice')->toArray();
		$followedIds = array_map(static fn(array $c) => $c['id'], $me['followedClubs']);
		sort($followedIds);
		$expected = [$clubA->getId(), $clubB->getId()];
		sort($expected);
		self::assertSame($expected, $followedIds);

		// Unfollow Alpha
		self::assertSame(204, $this->request('DELETE', "/club/{$clubA->getId()}/follow", 'alice')->getStatusCode());
		$meAfter = $this->request('GET', '/user/me', 'alice')->toArray();
		self::assertCount(1, $meAfter['followedClubs']);
		self::assertSame($clubB->getId(), $meAfter['followedClubs'][0]['id']);

		// Non-existent club returns 404
		self::assertSame(
			404,
			$this->request('POST', '/club/00000000-0000-4000-8000-000000000000/follow', 'alice')->getStatusCode(),
		);
	}

	public function testClubManagerCanUpdateContactAndRangeDirections(): void
	{
		$club = $this->createClub('Range Club');
		$this->createUser('md', $club);

		$res = $this->request('PATCH', "/club/{$club->getId()}", 'md', [
			'contactName' => 'Jordan Hayes — Match Director',
			'phone' => '(512) 555-0148',
			'directions' => 'Turn left at the red barn; main gate opens at 7:30 AM.',
			'rangeRules' => "Cold range at all times.\nEye and ear protection required on all bays.",
		]);

		self::assertSame(200, $res->getStatusCode());
		$data = $res->toArray();
		self::assertSame('Jordan Hayes — Match Director', $data['contactName']);
		self::assertSame('(512) 555-0148', $data['phone']);
		self::assertStringContainsString('red barn', $data['directions']);
		self::assertStringContainsString('Cold range', $data['rangeRules']);
	}
}
