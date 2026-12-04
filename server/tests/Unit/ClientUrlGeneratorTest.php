<?php
declare(strict_types=1);

namespace App\Tests\Unit;

use App\Service\UrlGenerator\ClientUrlGenerator;
use PHPUnit\Framework\Attributes\TestWith;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\RequestStack;

final class ClientUrlGeneratorTest extends TestCase
{
	#[TestWith(['https://practiscore.example', 'https://practiscore.example/'])]
	#[TestWith(['https://practiscore.example/', 'https://practiscore.example/'])]
	#[TestWith(['http://localhost:4200/app//', 'http://localhost:4200/app/'])]
	public function testUsesConfiguredUrlWithOneTrailingSlash(string $configured, string $expected): void
	{
		self::assertSame($expected, (new ClientUrlGenerator(new RequestStack(), $configured))->getClientUrl());
	}

	public function testFallsBackToTheRequestOrigin(): void
	{
		$stack = new RequestStack();
		$stack->push(Request::create('https://api.example:8443/user/register'));

		self::assertSame('https://api.example:8443/', (new ClientUrlGenerator($stack, ''))->getClientUrl());
	}

	public function testRequiresConfigurationOutsideARequest(): void
	{
		$this->expectException(\LogicException::class);
		(new ClientUrlGenerator(new RequestStack(), ''))->getClientUrl();
	}
}
