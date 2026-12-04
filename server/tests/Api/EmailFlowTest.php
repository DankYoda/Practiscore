<?php
declare(strict_types=1);

namespace App\Tests\Api;

use App\Model\Entity\User;
use Symfony\Component\Mime\Email;

/**
 * Email verification and password reset, driven end to end through the emails
 * the API actually sends.
 */
final class EmailFlowTest extends ApiTestBase
{
	/** @return array{0: string, 1: string, 2: string} [path, userId, token] from the only link in the last email */
	private function linkFromLastEmail(): array
	{
		$email = self::getMailerMessage();
		self::assertInstanceOf(Email::class, $email);
		self::assertSame(1, preg_match("/href='([^']+)'/", (string) $email->getHtmlBody(), $m), 'email has a link');

		$url = html_entity_decode($m[1], ENT_QUOTES | ENT_HTML5);
		parse_str((string) parse_url($url, PHP_URL_QUERY), $query);
		return [(string) parse_url($url, PHP_URL_PATH), $query['userId'], $query['token']];
	}

	private function bearer(string $token): array
	{
		return ['Authorization' => "Bearer $token"];
	}

	// ---- Email verification ----

	public function testRegistrationEmailVerifiesTheAccount(): void
	{
		$this->request('POST', '/user/register', json: [
			'user' => ['username' => 'carol', 'email' => 'carol@example.com', 'firstName' => '<b>Carol</b>'],
			'plainPassword' => self::PASSWORD,
		]);
		self::assertEmailCount(1);

		$html = (string) self::getMailerMessage()->getHtmlBody();
		self::assertStringContainsString('&lt;b&gt;Carol&lt;/b&gt;', $html, 'user input is escaped');
		self::assertStringNotContainsString('<b>Carol</b>', $html);

		[$path, $userId, $token] = $this->linkFromLastEmail();
		self::assertSame('/verify', $path);

		$response = $this->request('PUT', "/user/$userId/email/verify", headers: $this->bearer($token));
		self::assertSame(200, $response->getStatusCode());
		self::assertTrue($this->reload(User::class, $userId)->isEmailVerified());
	}

	public function testVerificationRejectsBadTokens(): void
	{
		$carol = $this->createUser('carol');
		$dave = $this->createUser('dave');
		$this->request('POST', "/user/{$dave->getId()}/email/verify/send");
		[, , $daveToken] = $this->linkFromLastEmail();

		$url = "/user/{$carol->getId()}/email/verify";
		self::assertSame(400, $this->request('PUT', $url, headers: $this->bearer($daveToken))->getStatusCode(), "someone else's token");
		self::assertSame(400, $this->request('PUT', $url, headers: $this->bearer('v3.local.garbage'))->getStatusCode());
		self::assertSame(400, $this->request('PUT', $url, headers: ['Authorization' => 'garbage'])->getStatusCode());
		self::assertSame(401, $this->request('PUT', $url)->getStatusCode());
		self::assertFalse($this->reload(User::class, $carol->getId())->isEmailVerified());
	}

	// ---- Password reset ----

	public function testPasswordResetEndToEnd(): void
	{
		$this->createUser('carol');

		self::assertSame(204, $this->request('POST', '/user/carol@example.com/password/reset/send')->getStatusCode());
		self::assertEmailCount(1);
		[$path, $userId, $token] = $this->linkFromLastEmail();
		self::assertSame('/reset-password', $path);

		$url = "/user/$userId/password/reset";
		self::assertSame(422, $this->request('PUT', $url, json: ['newPassword' => 'short'], headers: $this->bearer($token))->getStatusCode());
		self::assertSame(200, $this->request('PUT', $url, json: ['newPassword' => 'a brand new password'], headers: $this->bearer($token))->getStatusCode());

		self::assertSame(400, $this->request('PUT', $url, json: ['newPassword' => 'yet another password'], headers: $this->bearer($token))->getStatusCode(), 'reset links are single-use');

		$login = fn(string $password) => $this->client->request('POST', '/login', [
			'headers' => ['Content-Type' => 'application/json'],
			'body' => json_encode(['username' => 'carol', 'password' => $password]),
		])->getStatusCode();
		self::assertSame(204, $login('a brand new password'));
		self::assertSame(422, $login(self::PASSWORD));
	}

	public function testResetRequestAcceptsUrlEncodedAddresses(): void
	{
		// The client URL-encodes the address (encodeURIComponent), so "+" and "@" arrive as %2B and %40.
		$user = new User('plus', 'carol+test@example.com');
		$user->setPassword('x', new \DateTimeImmutable('-1 minute'));
		$this->em()->persist($user);
		$this->em()->flush();

		self::assertSame(204, $this->request('POST', '/user/carol%2Btest%40example.com/password/reset/send')->getStatusCode());
		self::assertEmailCount(1);
		self::assertSame('carol+test@example.com', self::getMailerMessage()->getTo()[0]->getAddress());
	}

	public function testPasswordResetRejectsOtherTokenTypes(): void
	{
		$carol = $this->createUser('carol');
		$this->request('POST', "/user/{$carol->getId()}/email/verify/send");
		[, , $verifyToken] = $this->linkFromLastEmail();

		$response = $this->request('PUT', "/user/{$carol->getId()}/password/reset", json: ['newPassword' => 'a brand new password'], headers: $this->bearer($verifyToken));
		self::assertSame(400, $response->getStatusCode());
	}

	public function testResetForUnknownEmailLooksTheSameButSendsNothing(): void
	{
		self::assertSame(204, $this->request('POST', '/user/nobody@example.com/password/reset/send')->getStatusCode());
		self::assertEmailCount(0);
	}

	// ---- Rate limiting ----

	public function testResetEmailsAreRateLimitedPerAddress(): void
	{
		$this->createUser('carol');
		for ($i = 0; $i < 3; $i++)
			self::assertSame(204, $this->request('POST', '/user/carol@example.com/password/reset/send')->getStatusCode());

		self::assertSame(429, $this->request('POST', '/user/carol@example.com/password/reset/send')->getStatusCode());
		self::assertSame(429, $this->request('POST', '/user/CAROL@example.com/password/reset/send')->getStatusCode(), 'case-insensitive');
	}

	public function testVerificationEmailsAreRateLimitedPerUser(): void
	{
		$carol = $this->createUser('carol');
		for ($i = 0; $i < 3; $i++)
			self::assertSame(204, $this->request('POST', "/user/{$carol->getId()}/email/verify/send")->getStatusCode());

		self::assertSame(429, $this->request('POST', "/user/{$carol->getId()}/email/verify/send")->getStatusCode());
	}
}
