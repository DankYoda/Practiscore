<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Add optional contact, directions, and range rules columns to club.
 */
final class Version20261205121000 extends AbstractMigration
{
	public function getDescription(): string
	{
		return 'Add optional phone, contact_name, directions, and range_rules columns to club';
	}

	public function up(Schema $schema): void
	{
		$club = $schema->getTable('club');
		$club->addColumn('phone', 'string', ['length' => 40, 'notnull' => false]);
		$club->addColumn('contact_name', 'string', ['length' => 120, 'notnull' => false]);
		$club->addColumn('directions', 'text', ['notnull' => false]);
		$club->addColumn('range_rules', 'text', ['notnull' => false]);
	}

	public function down(Schema $schema): void
	{
		$club = $schema->getTable('club');
		$club->dropColumn('range_rules');
		$club->dropColumn('directions');
		$club->dropColumn('contact_name');
		$club->dropColumn('phone');
	}
}
