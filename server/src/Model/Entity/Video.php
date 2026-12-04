<?php
declare(strict_types=1);

namespace App\Model\Entity;

use ApiPlatform\Metadata\Delete;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use ApiPlatform\Metadata\Link;
use ApiPlatform\Metadata\Patch;
use ApiPlatform\Metadata\Post;
use App\Service\State\Provider\Video\VideoPostProvider;
use Doctrine\ORM\Mapping\JoinColumn;
use Doctrine\ORM\Mapping\ManyToOne;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Attribute\Groups;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity]
#[Get(
	uriTemplate: '/user/{idUser}/video/{id}',
	uriVariables: [
		'idUser' => new Link(toProperty: 'user', fromClass: User::class),
		'id' => new Link(fromClass: Video::class),
	],
	normalizationContext: ['groups' => ['video:read']],
)]
#[GetCollection(
	uriTemplate: '/user/{idUser}/video',
	uriVariables: [
		'idUser' => new Link(toProperty: 'user', fromClass: User::class),
	],
	normalizationContext: ['groups' => ['video:read']],
)]
#[Post(
	uriTemplate: '/user/{idUser}/video',
	uriVariables: [
		'idUser' => new Link(toProperty: 'user', fromClass: User::class),
	],
	provider: VideoPostProvider::class,
	security: "is_granted('ROLE_ADMIN') or user.getId() === request.attributes.get('idUser')",
	normalizationContext: ['groups' => ['video:read']],
	denormalizationContext: ['groups' => ['video:write']],
)]
#[Patch(
	uriTemplate: '/user/{idUser}/video/{id}',
	uriVariables: [
		'idUser' => new Link(toProperty: 'user', fromClass: User::class),
		'id' => new Link(fromClass: Video::class),
	],
	security: "is_granted('ROLE_ADMIN') or object.getUser() === user",
	normalizationContext: ['groups' => ['video:read']],
	denormalizationContext: ['groups' => ['video:write']],
)]
#[Delete(
	uriTemplate: '/user/{idUser}/video/{id}',
	uriVariables: [
		'idUser' => new Link(toProperty: 'user', fromClass: User::class),
		'id' => new Link(fromClass: Video::class),
	],
	security: "is_granted('ROLE_ADMIN') or object.getUser() === user",
)]
class Video
{
	#[ORM\Id]
	#[ORM\Column(
		length: 36,
		options: [
			'fixed' => true,
		]
	)]
	#[Groups(['video:read'])]
	private readonly string $id;
	#[ORM\Column(length: 255)]
	#[Groups(['video:read', 'video:write'])]
	private string $url;

	#[ORM\Column(length: 255)]
	#[Groups(['video:read', 'video:write'])]
	private string $description;
	#[ManyToOne(targetEntity: User::class)]
	#[JoinColumn(name: 'id_user', referencedColumnName: 'id', nullable: false)]
	private User $user;

	public function __construct(
		string $url,
		string $description,
		User $user
	)
	{
		$this->id = Uuid::v4()->toRfc4122();
		$this->url = $url;
		$this->description = $description;
		$this->user = $user;
	}

	public function getId(): string
	{
		return $this->id;
	}

	public function getUrl(): string
	{
		return $this->url;
	}

	public function getUser(): User
	{
		return $this->user;
	}

	public function setUser(User $user): void
	{
		$this->user = $user;
	}

	public function getDescription(): string
	{
		return $this->description;
	}

	public function setUrl(string $url): void
	{
		$this->url = $url;
	}

	public function setDescription(string $description): void
	{
		$this->description = $description;
	}

}
