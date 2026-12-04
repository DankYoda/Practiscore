<?php
declare(strict_types=1);

namespace App\Tests\Api;

use ApiPlatform\Symfony\Bundle\Test\ApiTestCase;
use ApiPlatform\Symfony\Bundle\Test\Client;
use App\Model\Entity\Club;
use App\Model\Entity\Gathering;
use App\Model\Entity\Registration;
use App\Model\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Tools\SchemaTool;
use Symfony\Component\BrowserKit\Cookie;
use Symfony\Contracts\HttpClient\ResponseInterface;

/**
 * Base class for API tests: gives every test a fresh SQLite schema, an empty
 * rate limiter, and helpers to seed data and make authenticated requests.
 */
abstract class ApiTestBase extends ApiTestCase
{
	protected const string PASSWORD = 'correct horse battery staple';

	protected static ?bool $alwaysBootKernel = true;

	protected Client $client;

	/** @var array<string, string> session cookie per username */
	private array $sessions = [];

	protected function setUp(): void
	{
		$this->client = static::createClient();

		$em = $this->em();
		$tool = new SchemaTool($em);
		$tool->dropDatabase();
		$tool->createSchema($em->getMetadataFactory()->getAllMetadata());

		static::getContainer()->get('cache.rate_limiter')->clear();
	}

	protected function em(): EntityManagerInterface
	{
		return static::getContainer()->get('doctrine')->getManager();
	}

	// ---- seeding ----

	protected function createUser(string $username, ?Club $managedClub = null, bool $admin = false): User
	{
		$em = $this->em();
		$user = new User($username, "$username@example.com");
		$user->setFirstName(ucfirst($username));
		$hasher = static::getContainer()->get('security.user_password_hasher');
		$user->setPassword($hasher->hashPassword($user, self::PASSWORD), new \DateTimeImmutable('-1 minute'));
		if ($managedClub) $user->setManagedClub($em->getReference(Club::class, $managedClub->getId()));
		if ($admin) $user->setAdmin(1);
		$em->persist($user);
		$em->flush();
		return $user;
	}

	protected function createClub(string $name = 'Range Club'): Club
	{
		$club = new Club($name, strtolower(str_replace(' ', '', $name)) . '@example.com', '1 Range Rd');
		$this->em()->persist($club);
		$this->em()->flush();
		return $club;
	}

	protected function createGathering(Club $club): Gathering
	{
		$em = $this->em();
		$gathering = new Gathering($em->getReference(Club::class, $club->getId()));
		foreach (['Address', 'State', 'City', 'Country', 'Description', 'Waiver', 'EventType', 'MatchType'] as $field)
			$gathering->{"set$field"}('x');
		foreach (['OpenDate', 'CloseDate', 'StartDate', 'EndDate'] as $field)
			$gathering->{"set$field"}(new \DateTimeImmutable());
		$em->persist($gathering);
		$em->flush();
		return $gathering;
	}

	protected function createRegistration(User $user, Gathering $gathering): Registration
	{
		$em = $this->em();
		$registration = new Registration(
			$em->getReference(User::class, $user->getId()),
			$em->getReference(Gathering::class, $gathering->getId()),
		);
		$em->persist($registration);
		$em->flush();
		return $registration;
	}

	/** Re-reads an entity from the database, bypassing the identity map. */
	protected function reload(string $class, string $id): ?object
	{
		$em = $this->em();
		$em->clear();
		return $em->find($class, $id);
	}

	// ---- requests ----

	/** Logs in through POST /login and returns the session cookie header. */
	protected function login(string $username, string $password = self::PASSWORD): string
	{
		if (isset($this->sessions[$username])) return $this->sessions[$username];

		$response = $this->client->request('POST', '/login', [
			'headers' => ['Content-Type' => 'application/json'],
			'body' => json_encode(['username' => $username, 'password' => $password]),
		]);
		self::assertSame(204, $response->getStatusCode(), "login as $username failed");
		$this->client->getCookieJar()->clear();

		$setCookie = $response->getHeaders()['set-cookie'][0];
		return $this->sessions[$username] = explode(';', $setCookie, 2)[0];
	}

	/**
	 * @param array<string, mixed>|null $json
	 * @param array<string, string> $headers A 'Cookie' header here is sent as the session cookie.
	 */
	protected function request(string $method, string $url, ?string $as = null, ?array $json = null, array $headers = []): ResponseInterface
	{
		$cookie = $headers['Cookie'] ?? ($as !== null ? $this->login($as) : null);
		unset($headers['Cookie']);

		// BrowserKit takes cookies only from its jar (a Cookie header is ignored), so put exactly
		// this request's session there. Not marked secure: the test client talks plain HTTP.
		$jar = $this->client->getCookieJar();
		$jar->clear();
		if ($cookie !== null) {
			[$name, $value] = explode('=', $cookie, 2);
			$jar->set(new Cookie($name, $value, null, '/', 'localhost', false, true, true));
		}

		$headers['Accept'] = 'application/ld+json';
		if ($json !== null)
			$headers['Content-Type'] = $method === 'PATCH' ? 'application/merge-patch+json' : 'application/ld+json';

		$options = ['headers' => $headers];
		if ($json !== null) $options['body'] = json_encode($json);

		return $this->client->request($method, $url, $options);
	}
}
