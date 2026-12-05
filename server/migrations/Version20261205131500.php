<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Add multi-division classifications JSON column to user.
 */
final class Version20261205131500 extends AbstractMigration
{
	public function getDescription(): string
	{
		return 'Add classifications JSON column to user';
	}

	public function up(Schema $schema): void
	{
		$user = $schema->getTable('"user"');
		$user->addColumn('classifications', 'json', ['notnull' => false]);
	}

	public function down(Schema $schema): void
	{
		$user = $schema->getTable('"user"');
		$user->dropColumn('classifications');
	}
}
