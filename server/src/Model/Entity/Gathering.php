<?php
declare(strict_types=1);

namespace App\Model\Entity;

use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use ApiPlatform\Metadata\Link;
use ApiPlatform\Metadata\Patch;
use ApiPlatform\Metadata\Post;
use App\Service\State\Provider\Gathering\GatheringPatchProvider;
use App\Service\State\Provider\Gathering\GatheringPostProvider;
use DateTimeImmutable;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping\JoinColumn;
use Doctrine\ORM\Mapping\ManyToOne;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Validator\Constraints as Assert;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[Get(
	uriTemplate: '/club/{idClub}/gathering/{id}',
	uriVariables: [
		'idClub' => new Link(toProperty: 'club', fromClass: Club::class),
		'id' => new Link(fromClass: Gathering::class),
	],
)]
#[GetCollection(
	uriTemplate: '/gathering',
)]
#[Post(
	uriTemplate: '/club/{idClub}/gathering',
	uriVariables: [
		'idClub' => new Link(toProperty: 'club', fromClass: Club::class),
	],
	provider: GatheringPostProvider::class
)]
#[Patch(
	uriTemplate: '/club/{idClub}/gathering/{id}',
	uriVariables: [
		'idClub' => new Link(toProperty: 'club', fromClass: Club::class),
		'id' => new Link(fromClass: Gathering::class),
	],
	provider: GatheringPatchProvider::class
)]
class Gathering
{
	#[ORM\Id]
	#[ORM\Column(
		length: 36,
		options: [
			'fixed' => true,
		]
	)]
	private readonly string $id;
	#[ORM\Column(length: 255)]
	private string $address;
	#[ORM\Column(length: 255)]
	private string $state;
	#[ORM\Column(length: 255)]
	private string $city;
	#[ORM\Column(length: 255)]
	private string $country;
	#[ORM\Column(nullable: true)]
	#[Assert\Range(min: -90, max: 90)]
	private ?float $latitude = null;
	#[ORM\Column(nullable: true)]
	#[Assert\Range(min: -180, max: 180)]
	private ?float $longitude = null;
	#[ORM\Column(length: 255)]
	private string $description;
	#[ORM\Column(
		type: Types::DATETIME_IMMUTABLE
	)]
	private DateTimeImmutable $openDate;
	#[ORM\Column(
		type: Types::DATETIME_IMMUTABLE
	)]
	private DateTimeImmutable $closeDate;
	#[ORM\Column(
		type: Types::DATETIME_IMMUTABLE
	)]
	private DateTimeImmutable $startDate;
	#[ORM\Column(
		type: Types::DATETIME_IMMUTABLE
	)]
	private DateTimeImmutable $endDate;
	#[ORM\Column]
	#[Assert\GreaterThanOrEqual(0)]
	private float $price = 0;
	#[ORM\Column(nullable: true)]
	#[Assert\Positive]
	private ?int $capacity = null;
	#[ORM\Column(nullable: true)]
	#[Assert\Positive]
	private ?int $squadCount = null;
	#[ORM\Column(nullable: true)]
	#[Assert\Positive]
	private ?int $squadCapacity = null;
	#[ORM\Column(nullable: true)]
	#[Assert\PositiveOrZero]
	private ?int $roundCount = null;
	#[ORM\Column(length: 50, nullable: true)]
	private ?string $matchLevel = null;
	#[ORM\Column(length: 100, nullable: true)]
	private ?string $checkInTime = null;
	#[ORM\Column(type: Types::TEXT, nullable: true)]
	private ?string $gearList = null;
	#[ORM\Column(type: Types::TEXT, nullable: true)]
	private ?string $rangeRules = null;
	#[ORM\Column(length: 500, nullable: true)]
	#[Assert\Url]
	private ?string $matchBookUrl = null;
	#[ORM\Column(type: Types::TEXT, nullable: true)]
	private ?string $stageBriefings = null;
	#[ORM\Column(length: 255)]
	private string $waiver;
	#[ORM\Column(length: 255)]
	private string $eventType;
	#[ORM\Column(length: 255)]
	private string $matchType;
	#[ManyToOne(targetEntity: Club::class, inversedBy: 'gatherings')]
	#[JoinColumn(name: 'id_club', referencedColumnName: 'id', nullable: false)]
	private Club $club;
	
	#[ORM\OneToMany(targetEntity: Registration::class, mappedBy: 'gathering')]
	private Collection $registrations;

	#[ORM\OneToMany(targetEntity: Score::class, mappedBy: 'gathering')]
	private Collection $scores;
	
	public function __construct(
		Club $club,
	)
	{
		$this->id = Uuid::v4()->toRfc4122();
		$this->club = $club;
		$this->registrations = new ArrayCollection();
		$this->scores = new ArrayCollection();
	}
	
	public function getId(): string
	{
		return $this->id;
	}
	
	public function getAddress(): string
	{
		return $this->address;
	}
	
	public function setAddress(string $address): void
	{
		$this->address = $address;
	}
	
	public function getState(): string
	{
		return $this->state;
	}
	
	public function setState(string $state): void
	{
		$this->state = $state;
	}
	
	public function getCity(): string
	{
		return $this->city;
	}
	
	public function setCity(string $city): void
	{
		$this->city = $city;
	}
	
	public function getCountry(): string
	{
		return $this->country;
	}
	
	public function setCountry(string $country): void
	{
		$this->country = $country;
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
	
	public function getDescription(): string
	{
		return $this->description;
	}
	
	public function setDescription(string $description): void
	{
		$this->description = $description;
	}
	
	public function getOpenDate(): DateTimeImmutable
	{
		return $this->openDate;
	}
	
	public function setOpenDate(DateTimeImmutable $openDate): void
	{
		$this->openDate = $openDate;
	}
	
	public function getCloseDate(): DateTimeImmutable
	{
		return $this->closeDate;
	}
	
	public function setCloseDate(DateTimeImmutable $closeDate): void
	{
		$this->closeDate = $closeDate;
	}
	
	public function getStartDate(): DateTimeImmutable
	{
		return $this->startDate;
	}
	
	public function setStartDate(DateTimeImmutable $startDate): void
	{
		$this->startDate = $startDate;
	}
	
	public function getEndDate(): DateTimeImmutable
	{
		return $this->endDate;
	}
	
	public function setEndDate(DateTimeImmutable $endDate): void
	{
		$this->endDate = $endDate;
	}

	public function getPrice(): float
	{
		return $this->price;
	}

	public function setPrice(float $price): void
	{
		$this->price = $price;
	}

	public function getCapacity(): ?int
	{
		return $this->capacity;
	}

	public function setCapacity(?int $capacity): void
	{
		$this->capacity = $capacity;
	}

	public function getSquadCount(): ?int
	{
		return $this->squadCount;
	}

	public function setSquadCount(?int $squadCount): void
	{
		$this->squadCount = $squadCount;
	}

	public function getSquadCapacity(): ?int
	{
		return $this->squadCapacity;
	}

	public function setSquadCapacity(?int $squadCapacity): void
	{
		$this->squadCapacity = $squadCapacity;
	}

	public function getRoundCount(): ?int
	{
		return $this->roundCount;
	}

	public function setRoundCount(?int $roundCount): void
	{
		$this->roundCount = $roundCount;
	}

	public function getMatchLevel(): ?string
	{
		return $this->matchLevel;
	}

	public function setMatchLevel(?string $matchLevel): void
	{
		$this->matchLevel = $matchLevel;
	}

	public function getCheckInTime(): ?string
	{
		return $this->checkInTime;
	}

	public function setCheckInTime(?string $checkInTime): void
	{
		$this->checkInTime = $checkInTime;
	}

	public function getGearList(): ?string
	{
		return $this->gearList;
	}

	public function setGearList(?string $gearList): void
	{
		$this->gearList = $gearList;
	}

	public function getRangeRules(): ?string
	{
		return $this->rangeRules;
	}

	public function setRangeRules(?string $rangeRules): void
	{
		$this->rangeRules = $rangeRules;
	}

	public function getMatchBookUrl(): ?string
	{
		return $this->matchBookUrl;
	}

	public function setMatchBookUrl(?string $matchBookUrl): void
	{
		$this->matchBookUrl = $matchBookUrl;
	}

	public function getStageBriefings(): ?string
	{
		return $this->stageBriefings;
	}

	public function setStageBriefings(?string $stageBriefings): void
	{
		$this->stageBriefings = $stageBriefings;
	}

	public function getRegistrationCount(): int
	{
		return $this->registrations->count();
	}
	
	public function getWaiver(): string
	{
		return $this->waiver;
	}
	
	public function setWaiver(string $waiver): void
	{
		$this->waiver = $waiver;
	}
	
	public function getEventType(): string
	{
		return $this->eventType;
	}
	
	public function setEventType(string $eventType): void
	{
		$this->eventType = $eventType;
	}
	
	public function getMatchType(): string
	{
		return $this->matchType;
	}
	
	public function setMatchType(string $matchType): void
	{
		$this->matchType = $matchType;
	}
	
	public function getClub(): ?Club
	{
		return $this->club;
	}
	
	public function getRegistrations(): Collection
	{
		return $this->registrations;
	}

	public function getScores(): Collection
	{
		return $this->scores;
	}
}