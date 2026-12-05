<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Add optional latitude and longitude coordinates to club and gathering.
 */
final class Version20261205120000 extends AbstractMigration
{
	public function getDescription(): string
	{
		return 'Add optional latitude and longitude columns to club and gathering';
	}

	public function up(Schema $schema): void
	{
		$club = $schema->getTable('club');
		$club->addColumn('latitude', 'float', ['notnull' => false]);
		$club->addColumn('longitude', 'float', ['notnull' => false]);

		$gathering = $schema->getTable('gathering');
		$gathering->addColumn('latitude', 'float', ['notnull' => false]);
		$gathering->addColumn('longitude', 'float', ['notnull' => false]);
	}

	public function down(Schema $schema): void
	{
		$gathering = $schema->getTable('gathering');
		$gathering->dropColumn('longitude');
		$gathering->dropColumn('latitude');

		$club = $schema->getTable('club');
		$club->dropColumn('longitude');
		$club->dropColumn('latitude');
	}
}
