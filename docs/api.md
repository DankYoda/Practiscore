# Endpoints

All requests and responses use JSON-LD (`Accept: application/ld+json`). PATCH requests use
`Content-Type: application/merge-patch+json`.

Signing in (`POST /login`) sets an httpOnly session cookie; "signed in" below means that cookie is sent.
"Owner" means the user named in the URL. Admins can do everything an owner can.

## Session

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/login` | anyone | Body `{"username", "password"}`. 204 with the session cookie; 422 on bad credentials. |
| POST | `/logout` | signed in | Clears the session cookie. |

## User

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/user/register` | anyone | Body `{"user": {"username", "email", …}, "plainPassword"}` (14+ characters). Sends a verification email. 409 if the username or email is taken. |
| GET | `/user/me` | signed in | The current user. |
| GET | `/user` | admin | All users. |
| GET | `/user/search` | anyone | Public profiles. |
| GET | `/user/{id}` | owner | Full profile. |
| GET | `/user/{id}/profile` | anyone | Public profile. |
| PATCH | `/user/{userId}` | owner | Profile fields. |
| PUT | `/user/{userId}/email/change` | owner | Body `{"email"}`. Marks the email unverified and sends a new verification email. |
| POST | `/user/{userId}/email/verify/send` | anyone | Resends the verification email. Rate limited (429). |
| PUT | `/user/{userId}/email/verify` | anyone with the emailed token | Header `Authorization: Bearer <token>`. 400 if the token is bad or expired. |
| PUT | `/user/{userId}/password/change` | owner | Body `{"oldPassword", "newPassword"}`. Signs out existing sessions. |
| POST | `/user/{email}/password/reset/send` | anyone | Always 204, whether or not the address exists. Rate limited (429). |
| PUT | `/user/{userId}/password/reset` | anyone with the emailed token | Header `Authorization: Bearer <token>`, body `{"newPassword"}`. The link works once. |

Email links point at the client: `{CLIENT_URL}verify?userId=…&token=…` and
`{CLIENT_URL}reset-password?userId=…&token=…`. Tokens expire after 10 minutes.

## Club

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/club` | anyone | |
| GET | `/club/{id}` | anyone | |
| PATCH | `/club/{id}` | the club's manager | |

## Gathering (matches and events)

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/gathering` | anyone | |
| GET | `/club/{idClub}/gathering/{id}` | anyone | |
| POST | `/club/{idClub}/gathering` | the club's manager | Dates as ISO-8601 timestamps. |
| PATCH | `/club/{idClub}/gathering/{id}` | the club's manager | |

## Registration

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/gathering/{idGather}/registration` | anyone | Who is registered for a gathering. |
| POST | `/gathering/{idGather}/registration` | signed in | Registers the caller. 409 if already registered. |
| GET | `/user/{idUser}/registration` | owner | |
| GET | `/user/{idUser}/registration/{id}` | owner | |
| PATCH | `/user/{idUser}/registration/{id}` | owner | Division, classification, power factor, member number, category. |
| DELETE | `/user/{idUser}/registration/{id}` | owner | |

`category` is a bitmask of the flags in `App\Model\Enum\Category`.

## Score

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/gathering/{idGather}/score` | anyone | All scores for a gathering. |
| GET | `/gathering/{idGather}/user/{idUser}/score` | anyone | One shooter's scores at a gathering. |
| GET | `/gathering/{idGather}/user/{idUser}/score/{id}` | anyone | |
| POST | `/gathering/{idGather}/user/{idUser}/score` | owner or the hosting club's manager | 422 if the shooter isn't registered for the gathering. |
| PATCH | `/gathering/{idGather}/user/{idUser}/score/{id}` | owner or the hosting club's manager | |

## Video

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/user/{idUser}/video` | signed in | |
| GET | `/user/{idUser}/video/{id}` | signed in | |
| POST | `/user/{idUser}/video` | owner | Body `{"url", "description"}`. |
| PATCH | `/user/{idUser}/video/{id}` | owner | |
| DELETE | `/user/{idUser}/video/{id}` | owner | |

## Lookups

| Method | Path | Who |
|---|---|---|
| GET | `/match_type` | anyone |
| GET | `/match_type/{name}` | anyone |
| GET | `/division/{name}` | anyone |
| GET | `/classification/{name}` | anyone |

Interactive docs are served at `/docs`.
