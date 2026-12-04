<?php
declare(strict_types=1);

namespace App\Tests;

use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Tools\SchemaTool;
use Doctrine\ORM\Tools\SchemaValidator;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Console\Tester\CommandTester;

/**
 * The migrations must build exactly the schema the entities describe, and be reversible.
 */
final class MigrationTest extends KernelTestCase
{
	public function testMigrationsMatchTheEntityMapping(): void
	{
		self::bootKernel();
		$em = self::getContainer()->get('doctrine')->getManager();
		(new SchemaTool($em))->dropDatabase();

		$migrate = new CommandTester((new Application(self::$kernel))->find('doctrine:migrations:migrate'));

		$migrate->execute(['--no-interaction' => true]);
		$migrate->assertCommandIsSuccessful();
		self::assertSame([], $this->entitySchemaDiff($em), 'schema after migrating is in sync with the entities');

		$migrate->execute(['version' => 'first', '--no-interaction' => true]);
		$migrate->assertCommandIsSuccessful();

		$migrate->execute(['--no-interaction' => true]);
		$migrate->assertCommandIsSuccessful();
		self::assertSame([], $this->entitySchemaDiff($em));
	}

	/** Schema changes still needed to match the entities, ignoring the migrations' own bookkeeping table. */
	private function entitySchemaDiff(EntityManagerInterface $em): array
	{
		return array_values(array_filter(
			(new SchemaValidator($em))->getUpdateSchemaList(),
			static fn(string $sql) => !str_contains($sql, 'doctrine_migration_versions'),
		));
	}
}
