<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity]
#[ORM\Table(name: 'sauces')]
#[ORM\HasLifecycleCallbacks]
class Sauce
{
    use TranslatableTrait;

    public const BASES = ['tomato', 'cream', 'herb', 'vegetable'];

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column(type: Types::INTEGER)]
    private ?int $id = null;

    #[ORM\Column(type: Types::STRING, length: 160)]
    #[Assert\NotBlank]
    #[Assert\Length(max: 160)]
    private string $name;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $description = null;

    #[ORM\Column(type: Types::STRING, length: 32)]
    #[Assert\Choice(choices: self::BASES)]
    private string $base = 'tomato';

    #[ORM\Column(type: Types::SMALLINT)]
    #[Assert\PositiveOrZero]
    private int $prepTimeMinutes = 10;

    /** 0 means the sauce is used raw. */
    #[ORM\Column(type: Types::SMALLINT)]
    #[Assert\PositiveOrZero]
    private int $cookTimeMinutes = 0;

    #[ORM\Column(type: Types::STRING, length: 160, nullable: true)]
    #[Assert\Length(max: 160)]
    private ?string $yieldText = null;

    /**
     * @var list<array{name: string, amount: string}>
     */
    #[ORM\Column(type: Types::JSON)]
    private array $ingredients = [];

    /**
     * @var list<string>
     */
    #[ORM\Column(type: Types::JSON)]
    private array $instructions = [];

    #[ORM\Column(type: Types::BOOLEAN)]
    private bool $isPreset = false;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $updatedAt;

    /**
     * @param list<array{name: string, amount: string}> $ingredients
     * @param list<string> $instructions
     */
    public function __construct(
        string $name,
        string $base = 'tomato',
        ?string $description = null,
        int $prepTimeMinutes = 10,
        int $cookTimeMinutes = 0,
        ?string $yieldText = null,
        array $ingredients = [],
        array $instructions = [],
        bool $isPreset = false
    ) {
        $this->name = $name;
        $this->base = $base;
        $this->description = $description;
        $this->prepTimeMinutes = $prepTimeMinutes;
        $this->cookTimeMinutes = $cookTimeMinutes;
        $this->yieldText = $yieldText;
        $this->ingredients = $ingredients;
        $this->instructions = $instructions;
        $this->isPreset = $isPreset;
        $this->createdAt = new \DateTimeImmutable();
        $this->updatedAt = new \DateTimeImmutable();
    }

    #[ORM\PreUpdate]
    public function onPreUpdate(): void
    {
        $this->updatedAt = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function setName(string $name): self
    {
        $this->name = $name;
        return $this;
    }

    public function getDescription(): ?string
    {
        return $this->description;
    }

    public function setDescription(?string $description): self
    {
        $this->description = $description;
        return $this;
    }

    public function getBase(): string
    {
        return $this->base;
    }

    public function setBase(string $base): self
    {
        $this->base = $base;
        return $this;
    }

    public function getPrepTimeMinutes(): int
    {
        return $this->prepTimeMinutes;
    }

    public function setPrepTimeMinutes(int $prepTimeMinutes): self
    {
        $this->prepTimeMinutes = $prepTimeMinutes;
        return $this;
    }

    public function getCookTimeMinutes(): int
    {
        return $this->cookTimeMinutes;
    }

    public function setCookTimeMinutes(int $cookTimeMinutes): self
    {
        $this->cookTimeMinutes = $cookTimeMinutes;
        return $this;
    }

    public function getYieldText(): ?string
    {
        return $this->yieldText;
    }

    public function setYieldText(?string $yieldText): self
    {
        $this->yieldText = $yieldText;
        return $this;
    }

    /**
     * @return list<array{name: string, amount: string}>
     */
    public function getIngredients(): array
    {
        return $this->ingredients;
    }

    /**
     * @param list<array{name: string, amount: string}> $ingredients
     */
    public function setIngredients(array $ingredients): self
    {
        $this->ingredients = $ingredients;
        return $this;
    }

    /**
     * @return list<string>
     */
    public function getInstructions(): array
    {
        return $this->instructions;
    }

    /**
     * @param list<string> $instructions
     */
    public function setInstructions(array $instructions): self
    {
        $this->instructions = $instructions;
        return $this;
    }

    public function isPreset(): bool
    {
        return $this->isPreset;
    }

    public function setIsPreset(bool $isPreset): self
    {
        $this->isPreset = $isPreset;
        return $this;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getUpdatedAt(): \DateTimeImmutable
    {
        return $this->updatedAt;
    }

    /**
     * @return list<string>
     */
    public static function translatableFields(): array
    {
        return ['name', 'description', 'yieldText', 'ingredients', 'instructions'];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(?string $locale = null): array
    {
        return $this->localize([
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'base' => $this->base,
            'prepTimeMinutes' => $this->prepTimeMinutes,
            'cookTimeMinutes' => $this->cookTimeMinutes,
            'yieldText' => $this->yieldText,
            'ingredients' => $this->ingredients,
            'instructions' => $this->instructions,
            'isPreset' => $this->isPreset,
            'createdAt' => $this->createdAt->format(\DateTimeInterface::ATOM),
            'updatedAt' => $this->updatedAt->format(\DateTimeInterface::ATOM),
        ], $locale);
    }
}
