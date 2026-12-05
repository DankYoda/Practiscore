<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Add pre-match info and match book columns to gathering.
 */
final class Version20261204230000 extends AbstractMigration
{
	public function getDescription(): string
	{
		return 'Add check_in_time, gear_list, range_rules, match_book_url, and stage_briefings to gathering';
	}

	public function up(Schema $schema): void
	{
		$gathering = $schema->getTable('gathering');
		$gathering->addColumn('check_in_time', 'string', ['length' => 100, 'notnull' => false]);
		$gathering->addColumn('gear_list', 'text', ['notnull' => false]);
		$gathering->addColumn('range_rules', 'text', ['notnull' => false]);
		$gathering->addColumn('match_book_url', 'string', ['length' => 500, 'notnull' => false]);
		$gathering->addColumn('stage_briefings', 'text', ['notnull' => false]);
	}

	public function down(Schema $schema): void
	{
		$gathering = $schema->getTable('gathering');
		$gathering->dropColumn('stage_briefings');
		$gathering->dropColumn('match_book_url');
		$gathering->dropColumn('range_rules');
		$gathering->dropColumn('gear_list');
		$gathering->dropColumn('check_in_time');
	}
}
