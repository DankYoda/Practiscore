<?php
declare(strict_types=1);

namespace App\Tests\Api;

use App\Model\Entity\Registration;
use App\Model\Entity\User;

/**
 * Registration, login, profile and password-change behaviour.
 */
final class AccountTest extends ApiTestBase
{
	private function register(array $user, string $password = self::PASSWORD): int
	{
		return $this->request('POST', '/user/register', json: ['user' => $user, 'plainPassword' => $password])->getStatusCode();
	}

	public function testRegisterWithOnlyRequiredFields(): void
	{
		self::assertSame(201, $this->register(['username' => 'carol', 'email' => 'carol@example.com']));
		self::assertSame(204, $this->client->request('POST', '/login', [
			'headers' => ['Content-Type' => 'application/json'],
			'body' => json_encode(['username' => 'carol', 'password' => self::PASSWORD]),
		])->getStatusCode());
	}

	public function testRegisterRejectsDuplicatesAndShortPasswords(): void
	{
		$this->createUser('carol');

		self::assertSame(409, $this->register(['username' => 'carol', 'email' => 'new@example.com']));
		self::assertSame(409, $this->register(['username' => 'new', 'email' => 'carol@example.com']));
		self::assertSame(422, $this->register(['username' => 'dave', 'email' => 'dave@example.com'], 'short'));
	}

	public function testLoginWithWrongPasswordFails(): void
	{
		$this->createUser('carol');
		$response = $this->client->request('POST', '/login', [
			'headers' => ['Content-Type' => 'application/json'],
			'body' => json_encode(['username' => 'carol', 'password' => 'wrong password']),
		]);
		self::assertSame(422, $response->getStatusCode());
	}

	public function testUserLinksUseTheUserIdNotMe(): void
	{
		$carol = $this->createUser('carol');
		$gathering = $this->createGathering($this->createClub());
		$this->createRegistration($carol, $gathering);

		$me = $this->request('GET', '/user/me', 'carol')->toArray();
		self::assertSame("/user/{$carol->getId()}", $me['@id']);

		$registrations = $this->request('GET', "/user/{$carol->getId()}/registration", 'carol')->toArray()['member'];
		self::assertSame("/user/{$carol->getId()}", $registrations[0]['user']);
	}

	public function testUsersCanShareAHomeClub(): void
	{
		$club = $this->createClub();
		$em = $this->em();
		foreach (['carol', 'dave'] as $name) {
			$user = $em->find(User::class, $this->createUser($name)->getId());
			$user->setHomeClub($club);
		}
		$em->flush();

		self::assertSame($club->getId(), $this->reload(User::class, $user->getId())->getHomeClub()->getId());
	}

	public function testUserCanSetAndClearHomeClubViaPatch(): void
	{
		$club = $this->createClub('Home Range');
		$carol = $this->createUser('carol');

		$set = $this->request('PATCH', "/user/{$carol->getId()}", 'carol', [
			'homeClub' => "/club/{$club->getId()}",
		]);
		self::assertSame(200, $set->getStatusCode());
		self::assertSame($club->getId(), $set->toArray()['homeClub']['id']);

		$cleared = $this->request('PATCH', "/user/{$carol->getId()}", 'carol', [
			'homeClub' => null,
		]);
		self::assertSame(200, $cleared->getStatusCode());
		self::assertArrayNotHasKey('homeClub', $cleared->toArray());
	}

	public function testUserCanConfigurePublicAliasAndPrivacyPreferences(): void
	{
		$carol = $this->createUser('carol');

		$patched = $this->request('PATCH', "/user/{$carol->getId()}", 'carol', [
			'displayAlias' => 'Carol B.',
			'useAliasPublicly' => true,
			'hideGearPublicly' => true,
		]);
		self::assertSame(200, $patched->getStatusCode());

		$public = $this->request('GET', "/user/{$carol->getId()}/profile")->toArray();
		self::assertSame('Carol B.', $public['displayAlias']);
		self::assertTrue($public['useAliasPublicly']);
		self::assertTrue($public['hideGearPublicly']);
		self::assertSame('Carol B.', $public['publicDisplayName']);
	}

	public function testUserCanManageMultiDivisionClassifications(): void
	{
		$carol = $this->createUser('carol');

		$patched = $this->request('PATCH', "/user/{$carol->getId()}", 'carol', [
			'classifications' => [
				[
					'matchType' => 'USPSA',
					'division' => 'Carry Optics',
					'classification' => 'A',
					'memberNumber' => 'A128490',
					'powerFactor' => 'MINOR',
				],
				[
					'matchType' => 'Steel Challenge',
					'division' => 'RFPO',
					'classification' => 'M',
					'memberNumber' => 'A128490',
				],
				[
					'matchType' => '',
					'division' => 'Ignored Invalid',
					'classification' => 'U',
				],
			],
		]);
		self::assertSame(200, $patched->getStatusCode());

		$public = $this->request('GET', "/user/{$carol->getId()}/profile")->toArray();
		self::assertCount(2, $public['classifications']);
		self::assertSame('USPSA', $public['classifications'][0]['matchType']);
		self::assertSame('Carry Optics', $public['classifications'][0]['division']);
		self::assertSame('A', $public['classifications'][0]['classification']);
		self::assertSame('A128490', $public['classifications'][0]['memberNumber']);
		self::assertSame('MINOR', $public['classifications'][0]['powerFactor']);
		self::assertSame('RFPO', $public['classifications'][1]['division']);
		self::assertArrayNotHasKey('powerFactor', $public['classifications'][1]);
	}

	public function testRegisterForGatheringWithoutOptionalFields(): void
	{
		$this->createUser('carol');
		$gathering = $this->createGathering($this->createClub());

		$response = $this->request('POST', "/gathering/{$gathering->getId()}/registration", 'carol', ['memberNumber' => 'A123']);

		self::assertSame(201, $response->getStatusCode());
		self::assertNull($this->reload(Registration::class, $response->toArray()['id'])->getDivision());
	}

	public function testChangePassword(): void
	{
		$carol = $this->createUser('carol');
		$url = "/user/{$carol->getId()}/password/change";

		self::assertSame(422, $this->request('PUT', $url, 'carol', ['oldPassword' => 'wrong', 'newPassword' => 'a brand new password'])->getStatusCode());
		self::assertSame(422, $this->request('PUT', $url, 'carol', ['oldPassword' => self::PASSWORD, 'newPassword' => self::PASSWORD])->getStatusCode(), 'new password must differ');

		$oldSession = $this->login('carol');
		sleep(1); // session tokens and notBefore have one-second resolution
		self::assertSame(200, $this->request('PUT', $url, 'carol', ['oldPassword' => self::PASSWORD, 'newPassword' => 'a brand new password'])->getStatusCode());

		self::assertSame(401, $this->request('GET', '/user/me', headers: ['Cookie' => $oldSession])->getStatusCode(), 'old sessions are revoked');
		self::assertSame(200, $this->request('GET', '/user/me', headers: ['Cookie' => $this->freshLogin('carol', 'a brand new password')])->getStatusCode());
	}

	private function freshLogin(string $username, string $password): string
	{
		sleep(1);
		$response = $this->client->request('POST', '/login', [
			'headers' => ['Content-Type' => 'application/json'],
			'body' => json_encode(['username' => $username, 'password' => $password]),
		]);
		self::assertSame(204, $response->getStatusCode());
		$this->client->getCookieJar()->clear();
		return explode(';', $response->getHeaders()['set-cookie'][0], 2)[0];
	}

	public function testOthersCannotChangeYourPassword(): void
	{
		$carol = $this->createUser('carol');
		$this->createUser('dave');
		self::assertSame(403, $this->request('PUT', "/user/{$carol->getId()}/password/change", 'dave', ['oldPassword' => self::PASSWORD, 'newPassword' => 'a brand new password'])->getStatusCode());
	}
}
