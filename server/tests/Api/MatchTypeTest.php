<?php
declare(strict_types=1);

namespace App\Tests\Api;

use App\Model\Entity\Classification;
use App\Model\Entity\MatchType;

final class MatchTypeTest extends ApiTestBase
{
	public function testClassificationsAreListedBestFirst(): void
	{
		$uspsa = new MatchType('USPSA');
		$uspsa->setCategory(0);
		$this->em()->persist($uspsa);
		// Inserted out of order: the ids sort alphabetically, not by rank.
		foreach (['A' => 3, 'U' => 7, 'GM' => 1, 'D' => 6, 'M' => 2, 'C' => 5, 'B' => 4] as $name => $ordinal) {
			$classification = new Classification($name, $uspsa);
			$classification->setOrdinal($ordinal);
			$this->em()->persist($classification);
		}
		$this->em()->flush();
		$this->em()->clear();

		$body = $this->request('GET', '/match_type/USPSA')->toArray();
		self::assertSame(['GM', 'M', 'A', 'B', 'C', 'D', 'U'], array_column($body['classifications'], 'name'));
	}
}
