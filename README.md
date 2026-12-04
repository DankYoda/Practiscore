# PractiScore

This is my own iteration of the Practiscore app...at least the back end. The actual website is kinda trash, but as a beck end developer (primarily),
I wanted to give it my best shot at building how I think it does/should function. I also needed to build my portfolio, so here we are.




## Running the API (`server/`)

Requires PHP 8.4+ and Composer.

```sh
cd server
composer install
```

Create `server/.env.local` (not committed) with at least:

```sh
APP_ENV=dev
APP_SECRET=<random string>
TOKEN_PASSWORD=<random string, 32+ characters>
DATABASE_URL="postgresql://app:password@127.0.0.1:5432/practiscore?serverVersion=16&charset=utf8"
CLIENT_URL=http://localhost:4200/
```

Then create the schema:

```sh
php bin/console doctrine:migrations:migrate
```

After changing an entity, generate a migration with `php bin/console doctrine:migrations:diff`.

## Tests

```sh
cd server
./vendor/bin/phpunit
```

The suite runs against a throwaway SQLite database (`var/test.db`) using the settings in `server/.env.test`, so it needs no database server.
