<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Add optional squadding columns to gathering and registration.
 */
final class Version20261204225000 extends AbstractMigration
{
	public function getDescription(): string
	{
		return 'Add squad_count and squad_capacity to gathering, and squad to registration';
	}

	public function up(Schema $schema): void
	{
		$gathering = $schema->getTable('gathering');
		$gathering->addColumn('squad_count', 'integer', ['notnull' => false]);
		$gathering->addColumn('squad_capacity', 'integer', ['notnull' => false]);

		$registration = $schema->getTable('registration');
		$registration->addColumn('squad', 'integer', ['notnull' => false]);
	}

	public function down(Schema $schema): void
	{
		$registration = $schema->getTable('registration');
		$registration->dropColumn('squad');

		$gathering = $schema->getTable('gathering');
		$gathering->dropColumn('squad_capacity');
		$gathering->dropColumn('squad_count');
	}
}
