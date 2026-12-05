<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Add optional logistics and capacity columns to gathering.
 */
final class Version20261204224000 extends AbstractMigration
{
	public function getDescription(): string
	{
		return 'Add optional capacity, round_count, and match_level columns to gathering';
	}

	public function up(Schema $schema): void
	{
		$table = $schema->getTable('gathering');
		$table->addColumn('capacity', 'integer', ['notnull' => false]);
		$table->addColumn('round_count', 'integer', ['notnull' => false]);
		$table->addColumn('match_level', 'string', ['length' => 50, 'notnull' => false]);
	}

	public function down(Schema $schema): void
	{
		$table = $schema->getTable('gathering');
		$table->dropColumn('match_level');
		$table->dropColumn('round_count');
		$table->dropColumn('capacity');
	}
}
