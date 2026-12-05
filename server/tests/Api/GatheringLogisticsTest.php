<?php
declare(strict_types=1);

namespace App\Tests\Api;

/**
 * Logistics fields (capacity, roundCount, matchLevel, price) and capacity enforcement.
 */
final class GatheringLogisticsTest extends ApiTestBase
{
	public function testClubManagerCanSetLogisticsAndRegistrationCountIsExposed(): void
	{
		$club = $this->createClub('Austin Range');
		$this->createUser('md', $club);
		$this->createUser('alice');

		$create = $this->request('POST', "/club/{$club->getId()}/gathering", 'md', [
			'address' => '1 Range Rd',
			'city' => 'Austin',
			'state' => 'TX',
			'country' => 'US',
			'latitude' => 30.2145,
			'longitude' => -97.7681,
			'description' => 'Sectional Match',
			'openDate' => '2026-12-01T00:00:00Z',
			'closeDate' => '2026-12-20T00:00:00Z',
			'startDate' => '2026-12-22T00:00:00Z',
			'endDate' => '2026-12-22T00:00:00Z',
			'price' => 45.0,
			'capacity' => 2,
			'roundCount' => 180,
			'matchLevel' => 'Level II',
			'checkInTime' => '8:00 AM check-in · 9:00 AM start',
			'gearList' => "Eye & ear protection\nHolster & 4 magazines",
			'rangeRules' => 'Cold range. Handle firearms only in designated safety areas.',
			'matchBookUrl' => 'https://austinpractical.example.com/matchbook.pdf',
			'stageBriefings' => "Stage 1 — Fast Draw (24 rds): Engage all targets as visible.",
			'waiver' => 'Standard range waiver.',
			'eventType' => 'match',
			'matchType' => 'USPSA',
		]);

		self::assertSame(201, $create->getStatusCode());
		$data = $create->toArray();
		self::assertSame(45, $data['price']);
		self::assertSame(30.2145, $data['latitude']);
		self::assertSame(-97.7681, $data['longitude']);
		self::assertSame(2, $data['capacity']);
		self::assertSame(180, $data['roundCount']);
		self::assertSame('Level II', $data['matchLevel']);
		self::assertSame('8:00 AM check-in · 9:00 AM start', $data['checkInTime']);
		self::assertSame('https://austinpractical.example.com/matchbook.pdf', $data['matchBookUrl']);
		self::assertStringContainsString('Stage 1', $data['stageBriefings']);
		self::assertSame(0, $data['registrationCount']);

		$reg = $this->request('POST', "/gathering/{$data['id']}/registration", 'alice', ['memberNumber' => 'A100']);
		self::assertSame(201, $reg->getStatusCode());

		$fetched = $this->request('GET', "/club/{$club->getId()}/gathering/{$data['id']}")->toArray();
		self::assertSame(1, $fetched['registrationCount']);
	}

	public function testRegistrationRejectedWhenGatheringIsAtCapacity(): void
	{
		$club = $this->createClub('Limited Club');
		$this->createUser('alice');
		$this->createUser('bob');

		$gathering = $this->createGathering($club);
		$gathering->setCapacity(1);
		$this->em()->flush();

		self::assertSame(201, $this->request('POST', "/gathering/{$gathering->getId()}/registration", 'alice', ['memberNumber' => 'A100'])->getStatusCode());
		self::assertSame(409, $this->request('POST', "/gathering/{$gathering->getId()}/registration", 'bob', ['memberNumber' => 'A200'])->getStatusCode());
	}

	public function testSquaddingBoundsAndPerSquadCapacityAreEnforced(): void
	{
		$club = $this->createClub('Squad Club');
		$alice = $this->createUser('alice');
		$bob = $this->createUser('bob');

		$gathering = $this->createGathering($club);
		$gathering->setSquadCount(2);
		$gathering->setSquadCapacity(1);
		$this->em()->flush();

		// Out-of-bounds squad rejected with 422
		$badSquad = $this->request('POST', "/gathering/{$gathering->getId()}/registration", 'alice', [
			'memberNumber' => 'A100',
			'squad' => 3,
		]);
		self::assertSame(422, $badSquad->getStatusCode(), $badSquad->getContent(false));

		// Alice joins Squad 1
		$aliceReg = $this->request('POST', "/gathering/{$gathering->getId()}/registration", 'alice', [
			'memberNumber' => 'A100',
			'squad' => 1,
		]);
		self::assertSame(201, $aliceReg->getStatusCode());
		self::assertSame(1, $aliceReg->toArray()['squad']);

		// Bob cannot join full Squad 1 (409)
		self::assertSame(409, $this->request('POST', "/gathering/{$gathering->getId()}/registration", 'bob', [
			'memberNumber' => 'A200',
			'squad' => 1,
		])->getStatusCode());

		// Bob joins Squad 2
		$bobReg = $this->request('POST', "/gathering/{$gathering->getId()}/registration", 'bob', [
			'memberNumber' => 'A200',
			'squad' => 2,
		]);
		self::assertSame(201, $bobReg->getStatusCode());

		// Alice cannot move to full Squad 2, but can leave her squad (null)
		$aliceRegId = $aliceReg->toArray()['id'];
		self::assertSame(409, $this->request('PATCH', "/user/{$alice->getId()}/registration/$aliceRegId", 'alice', ['squad' => 2])->getStatusCode());
		$left = $this->request('PATCH', "/user/{$alice->getId()}/registration/$aliceRegId", 'alice', ['squad' => null]);
		self::assertSame(200, $left->getStatusCode());
		self::assertArrayNotHasKey('squad', $left->toArray());

		// Now Bob can switch to Squad 1
		$bobRegId = $bobReg->toArray()['id'];
		$moved = $this->request('PATCH', "/user/{$bob->getId()}/registration/$bobRegId", 'bob', ['squad' => 1]);
		self::assertSame(200, $moved->getStatusCode());
		self::assertSame(1, $moved->toArray()['squad']);
	}
}
