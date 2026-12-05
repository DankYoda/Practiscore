<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Add privacy and alias display preference columns to user.
 */
final class Version20261205130500 extends AbstractMigration
{
	public function getDescription(): string
	{
		return 'Add display_alias, use_alias_publicly, and hide_gear_publicly columns to user';
	}

	public function up(Schema $schema): void
	{
		$user = $schema->getTable('"user"');
		$user->addColumn('display_alias', 'string', ['length' => 80, 'notnull' => false]);
		$user->addColumn('use_alias_publicly', 'boolean', ['notnull' => true, 'default' => false]);
		$user->addColumn('hide_gear_publicly', 'boolean', ['notnull' => true, 'default' => false]);
	}

	public function down(Schema $schema): void
	{
		$user = $schema->getTable('"user"');
		$user->dropColumn('hide_gear_publicly');
		$user->dropColumn('use_alias_publicly');
		$user->dropColumn('display_alias');
	}
}
