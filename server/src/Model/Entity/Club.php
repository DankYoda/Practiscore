<?php
declare(strict_types=1);

namespace App\Model\Entity;

use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use ApiPlatform\Metadata\Link;
use ApiPlatform\Metadata\Patch;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Attribute\Groups;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity]
#[Get(
	uriTemplate: '/club/{id}',
	uriVariables: [
		'id' => new Link(fromClass: Club::class),
	],
)]
#[GetCollection(
	uriTemplate: '/club',
)]
#[Patch(
	uriTemplate: '/club/{id}',
	uriVariables: [
		'id' => new Link(fromClass: Club::class),
	],
	security : "object === user.getManagedClub()"
)]
class Club{
	#[ORM\Id]
	#[ORM\Column(
		length: 36,
		options: [
			'fixed' => true,
		]
	)]
	#[Groups(['user:default:read'])]
	private readonly string $id;
	#[ORM\Column(length: 255)]
	#[Groups(['user:default:read'])]
	private string $name;
	#[ORM\Column(
		length: 255,
		unique: true,
	)]
	#[Assert\Email]
	#[Groups(['user:default:read'])]
	private string $email;
	#[ORM\Column(length: 255)]
	#[Groups(['user:default:read'])]
	private string $address;
	#[ORM\Column(length: 255)]
	#[Groups(['user:default:read'])]
	private string $socials = '';
	#[ORM\Column(length: 255)]
	#[Groups(['user:default:read'])]
	private string $website = '';
	#[ORM\Column(nullable: true)]
	#[Assert\Range(min: -90, max: 90)]
	#[Groups(['user:default:read'])]
	private ?float $latitude = null;
	#[ORM\Column(nullable: true)]
	#[Assert\Range(min: -180, max: 180)]
	#[Groups(['user:default:read'])]
	private ?float $longitude = null;
	#[ORM\Column(length: 40, nullable: true)]
	#[Groups(['user:default:read'])]
	private ?string $phone = null;
	#[ORM\Column(length: 120, nullable: true)]
	#[Groups(['user:default:read'])]
	private ?string $contactName = null;
	#[ORM\Column(type: Types::TEXT, nullable: true)]
	#[Groups(['user:default:read'])]
	private ?string $directions = null;
	#[ORM\Column(type: Types::TEXT, nullable: true)]
	#[Groups(['user:default:read'])]
	private ?string $rangeRules = null;
	
	#[ORM\OneToMany(targetEntity: Gathering::class, mappedBy: 'club')]
	private Collection $gatherings;
	
	public function __construct(
		string $name,
		string $email,
		string $address,
	){
		$this->id = Uuid::v4()->toRfc4122();
		$this->name = $name;
		$this->email = $email;
		$this->address = $address;
		$this->gatherings = new ArrayCollection();
	}
	
	public function getId(): string
	{
		return $this->id;
	}
	
	public function getEmail(): string
	{
		return $this->email;
	}
	
	public function getName(): string
	{
		return $this->name;
	}
	
	public function setName(string $name): void
	{
		$this->name = $name;
	}
	
	public function setEmail(string $email): void
	{
		$this->email = $email;
	}
	
	public function getAddress(): string
	{
		return $this->address;
	}
	
	public function setAddress(string $address): void
	{
		$this->address = $address;
	}
	
	public function getSocials(): string
	{
		return $this->socials;
	}
	
	public function setSocials(string $socials): void
	{
		$this->socials = $socials;
	}
	
	public function getWebsite(): string
	{
		return $this->website;
	}
	
	public function setWebsite(string $website): void
	{
		$this->website = $website;
	}

	public function getLatitude(): ?float
	{
		return $this->latitude;
	}

	public function setLatitude(?float $latitude): void
	{
		$this->latitude = $latitude;
	}

	public function getLongitude(): ?float
	{
		return $this->longitude;
	}

	public function setLongitude(?float $longitude): void
	{
		$this->longitude = $longitude;
	}

	public function getPhone(): ?string
	{
		return $this->phone;
	}

	public function setPhone(?string $phone): void
	{
		$this->phone = $phone;
	}

	public function getContactName(): ?string
	{
		return $this->contactName;
	}

	public function setContactName(?string $contactName): void
	{
		$this->contactName = $contactName;
	}

	public function getDirections(): ?string
	{
		return $this->directions;
	}

	public function setDirections(?string $directions): void
	{
		$this->directions = $directions;
	}

	public function getRangeRules(): ?string
	{
		return $this->rangeRules;
	}

	public function setRangeRules(?string $rangeRules): void
	{
		$this->rangeRules = $rangeRules;
	}
}