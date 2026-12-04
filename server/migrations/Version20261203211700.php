<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\PrimaryKeyConstraint;
use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Initial schema.
 *
 * Written with the Schema API rather than raw SQL so the same migration runs on
 * PostgreSQL (production) and SQLite (the test suite).
 */
final class Version20261203211700 extends AbstractMigration
{
	public function getDescription(): string
	{
		return 'Initial schema: users, clubs, gatherings, registrations, scores, videos and match-type lookups';
	}

	public function up(Schema $schema): void
	{
		$t = $schema->createTable('classification');
		$t->addColumn('name', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('ordinal', 'integer', ['notnull' => true]);
		$t->addColumn('id_match_type', 'string', ['length' => 255, 'notnull' => false]);
		$t->addPrimaryKeyConstraint(PrimaryKeyConstraint::editor()->setUnquotedColumnNames('name')->create());
		$t->addIndex(['id_match_type'], 'IDX_456BD231483B668C');

		$t = $schema->createTable('club');
		$t->addColumn('id', 'string', ['length' => 36, 'fixed' => true, 'notnull' => true]);
		$t->addColumn('name', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('email', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('address', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('socials', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('website', 'string', ['length' => 255, 'notnull' => true]);
		$t->addPrimaryKeyConstraint(PrimaryKeyConstraint::editor()->setUnquotedColumnNames('id')->create());
		$t->addUniqueIndex(['email'], 'UNIQ_B8EE3872E7927C74');

		$t = $schema->createTable('division');
		$t->addColumn('name', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('id_match_type', 'string', ['length' => 255, 'notnull' => false]);
		$t->addPrimaryKeyConstraint(PrimaryKeyConstraint::editor()->setUnquotedColumnNames('name')->create());
		$t->addIndex(['id_match_type'], 'IDX_10174714483B668C');

		$t = $schema->createTable('gathering');
		$t->addColumn('id', 'string', ['length' => 36, 'fixed' => true, 'notnull' => true]);
		$t->addColumn('address', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('state', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('city', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('country', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('description', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('open_date', 'datetime_immutable', ['notnull' => true]);
		$t->addColumn('close_date', 'datetime_immutable', ['notnull' => true]);
		$t->addColumn('start_date', 'datetime_immutable', ['notnull' => true]);
		$t->addColumn('end_date', 'datetime_immutable', ['notnull' => true]);
		$t->addColumn('price', 'float', ['notnull' => true]);
		$t->addColumn('waiver', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('event_type', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('match_type', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('id_club', 'string', ['length' => 36, 'fixed' => true, 'notnull' => true]);
		$t->addPrimaryKeyConstraint(PrimaryKeyConstraint::editor()->setUnquotedColumnNames('id')->create());
		$t->addIndex(['id_club'], 'IDX_C180F3BE33CE2470');

		$t = $schema->createTable('match_type');
		$t->addColumn('name', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('category', 'integer', ['notnull' => true]);
		$t->addPrimaryKeyConstraint(PrimaryKeyConstraint::editor()->setUnquotedColumnNames('name')->create());

		$t = $schema->createTable('registration');
		$t->addColumn('id', 'string', ['length' => 36, 'fixed' => true, 'notnull' => true]);
		$t->addColumn('division', 'string', ['length' => 255, 'notnull' => false]);
		$t->addColumn('classification', 'string', ['length' => 255, 'notnull' => false]);
		$t->addColumn('power_factor', 'string', ['length' => 255, 'notnull' => false]);
		$t->addColumn('member_number', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('category', 'integer', ['notnull' => true]);
		$t->addColumn('id_user', 'string', ['length' => 36, 'fixed' => true, 'notnull' => false]);
		$t->addColumn('id_gathering', 'string', ['length' => 36, 'fixed' => true, 'notnull' => false]);
		$t->addPrimaryKeyConstraint(PrimaryKeyConstraint::editor()->setUnquotedColumnNames('id')->create());
		$t->addIndex(['id_user'], 'IDX_62A8A7A76B3CA4B');
		$t->addIndex(['id_gathering'], 'IDX_62A8A7A741B54F99');

		$t = $schema->createTable('score');
		$t->addColumn('id', 'string', ['length' => 36, 'fixed' => true, 'notnull' => true]);
		$t->addColumn('alpha', 'integer', ['notnull' => true]);
		$t->addColumn('charlie', 'integer', ['notnull' => true]);
		$t->addColumn('delta', 'integer', ['notnull' => true]);
		$t->addColumn('mike', 'integer', ['notnull' => true]);
		$t->addColumn('no_shoot', 'integer', ['notnull' => true]);
		$t->addColumn('id_user', 'string', ['length' => 36, 'fixed' => true, 'notnull' => true]);
		$t->addColumn('id_gathering', 'string', ['length' => 36, 'fixed' => true, 'notnull' => true]);
		$t->addPrimaryKeyConstraint(PrimaryKeyConstraint::editor()->setUnquotedColumnNames('id')->create());
		$t->addIndex(['id_user'], 'IDX_329937516B3CA4B');
		$t->addIndex(['id_gathering'], 'IDX_3299375141B54F99');

		$t = $schema->createTable('"user"');
		$t->addColumn('id', 'string', ['length' => 36, 'fixed' => true, 'notnull' => true]);
		$t->addColumn('first_name', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('last_name', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('username', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('email', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('email_verified', 'boolean', ['notnull' => true]);
		$t->addColumn('password', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('titles', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('guns', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('optics', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('ammo', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('instagram_handle', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('bio', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('admin', 'integer', ['notnull' => true]);
		$t->addColumn('password_changed', 'datetime_immutable', ['notnull' => true]);
		$t->addColumn('not_before', 'datetime_immutable', ['notnull' => false]);
		$t->addColumn('id_home_club', 'string', ['length' => 36, 'fixed' => true, 'notnull' => false]);
		$t->addColumn('id_managed_club', 'string', ['length' => 36, 'fixed' => true, 'notnull' => false]);
		$t->addPrimaryKeyConstraint(PrimaryKeyConstraint::editor()->setUnquotedColumnNames('id')->create());
		$t->addUniqueIndex(['username'], 'UNIQ_8D93D649F85E0677');
		$t->addUniqueIndex(['email'], 'UNIQ_8D93D649E7927C74');
		$t->addIndex(['id_home_club'], 'IDX_8D93D64919FD359A');
		$t->addUniqueIndex(['id_managed_club'], 'UNIQ_8D93D64948A90EFF');

		$t = $schema->createTable('video');
		$t->addColumn('id', 'string', ['length' => 36, 'fixed' => true, 'notnull' => true]);
		$t->addColumn('url', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('description', 'string', ['length' => 255, 'notnull' => true]);
		$t->addColumn('id_user', 'string', ['length' => 36, 'fixed' => true, 'notnull' => true]);
		$t->addPrimaryKeyConstraint(PrimaryKeyConstraint::editor()->setUnquotedColumnNames('id')->create());
		$t->addIndex(['id_user'], 'IDX_7CC7DA2C6B3CA4B');

		$schema->getTable('classification')->addForeignKeyConstraint('match_type', ['id_match_type'], ['name'], [], 'FK_456BD231483B668C');
		$schema->getTable('division')->addForeignKeyConstraint('match_type', ['id_match_type'], ['name'], [], 'FK_10174714483B668C');
		$schema->getTable('gathering')->addForeignKeyConstraint('club', ['id_club'], ['id'], [], 'FK_C180F3BE33CE2470');
		$schema->getTable('registration')->addForeignKeyConstraint('"user"', ['id_user'], ['id'], [], 'FK_62A8A7A76B3CA4B');
		$schema->getTable('registration')->addForeignKeyConstraint('gathering', ['id_gathering'], ['id'], [], 'FK_62A8A7A741B54F99');
		$schema->getTable('score')->addForeignKeyConstraint('"user"', ['id_user'], ['id'], [], 'FK_329937516B3CA4B');
		$schema->getTable('score')->addForeignKeyConstraint('gathering', ['id_gathering'], ['id'], [], 'FK_3299375141B54F99');
		$schema->getTable('"user"')->addForeignKeyConstraint('club', ['id_home_club'], ['id'], [], 'FK_8D93D64919FD359A');
		$schema->getTable('"user"')->addForeignKeyConstraint('club', ['id_managed_club'], ['id'], [], 'FK_8D93D64948A90EFF');
		$schema->getTable('video')->addForeignKeyConstraint('"user"', ['id_user'], ['id'], [], 'FK_7CC7DA2C6B3CA4B');
	}

	public function down(Schema $schema): void
	{
		$schema->dropTable('video');
		$schema->dropTable('"user"');
		$schema->dropTable('score');
		$schema->dropTable('registration');
		$schema->dropTable('match_type');
		$schema->dropTable('gathering');
		$schema->dropTable('division');
		$schema->dropTable('club');
		$schema->dropTable('classification');
	}
}
