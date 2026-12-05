<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\PrimaryKeyConstraint;
use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Add club_follow join table for users following clubs.
 */
final class Version20261204231000 extends AbstractMigration
{
	public function getDescription(): string
	{
		return 'Create club_follow join table for user followed clubs';
	}

	public function up(Schema $schema): void
	{
		$t = $schema->createTable('club_follow');
		$t->addColumn('id_user', 'string', ['length' => 36, 'fixed' => true, 'notnull' => true]);
		$t->addColumn('id_club', 'string', ['length' => 36, 'fixed' => true, 'notnull' => true]);
		$t->addPrimaryKeyConstraint(
			PrimaryKeyConstraint::editor()->setUnquotedColumnNames('id_user', 'id_club')->create(),
		);
		$t->addIndex(['id_user'], 'IDX_4DFBF8FA6B3CA4B');
		$t->addIndex(['id_club'], 'IDX_4DFBF8FA33CE2470');
		$t->addForeignKeyConstraint('"user"', ['id_user'], ['id'], ['onDelete' => 'CASCADE'], 'FK_CLUB_FOLLOW_USER');
		$t->addForeignKeyConstraint('club', ['id_club'], ['id'], ['onDelete' => 'CASCADE'], 'FK_CLUB_FOLLOW_CLUB');
	}

	public function down(Schema $schema): void
	{
		$schema->dropTable('club_follow');
	}
}
