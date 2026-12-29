<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\Sauce;
use App\Http\RequestLocale;
use App\Repository\SauceRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api/sauces', name: 'api_sauces_')]
final class SauceController extends AbstractController
{
    public function __construct(
        private readonly SauceRepository $sauceRepository,
        private readonly EntityManagerInterface $entityManager,
        private readonly ValidatorInterface $validator
    ) {}

    #[Route('', name: 'list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        $search = $request->query->getString('search', '');
        $base = $request->query->getString('base', 'all');

        $locale = RequestLocale::fromRequest($request);

        // Localized content isn't searchable in SQL, so translated searches are filtered below.
        $sauces = $this->sauceRepository->searchAndFilter(
            search: $search !== '' && $locale === null ? $search : null,
            base: $base !== '' ? $base : null
        );

        if ($search !== '' && $locale !== null) {
            $sauces = array_values(array_filter(
                $sauces,
                static fn (Sauce $s) => $s->matchesSearch($search, $locale, ['name', 'description'])
            ));
        }

        return new JsonResponse([
            'data' => array_map(static fn (Sauce $s) => $s->toArray($locale), $sauces),
            'total' => count($sauces),
        ]);
    }

    #[Route('/{id}', name: 'show', methods: ['GET'])]
    public function show(int $id, Request $request): JsonResponse
    {
        $sauce = $this->sauceRepository->find($id);
        if (!$sauce instanceof Sauce) {
            return new JsonResponse(['error' => 'Sauce not found'], Response::HTTP_NOT_FOUND);
        }

        return new JsonResponse(['data' => $sauce->toArray(RequestLocale::fromRequest($request))]);
    }

    #[Route('', name: 'create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        /** @var array<string, mixed> $payload */
        $payload = json_decode($request->getContent(), true, 512, JSON_THROW_ON_ERROR);

        $sauce = new Sauce(
            name: isset($payload['name']) ? (string) $payload['name'] : '',
            base: isset($payload['base']) ? (string) $payload['base'] : 'tomato',
            description: isset($payload['description']) ? (string) $payload['description'] : null,
            prepTimeMinutes: isset($payload['prepTimeMinutes']) ? (int) $payload['prepTimeMinutes'] : 10,
            cookTimeMinutes: isset($payload['cookTimeMinutes']) ? (int) $payload['cookTimeMinutes'] : 0,
            yieldText: isset($payload['yieldText']) ? (string) $payload['yieldText'] : null,
            ingredients: self::ingredientsFrom($payload),
            instructions: self::instructionsFrom($payload),
            isPreset: false
        );

        $errors = $this->validate($sauce);
        if ($errors !== null) {
            return $errors;
        }

        $this->entityManager->persist($sauce);
        $this->entityManager->flush();

        return new JsonResponse(['data' => $sauce->toArray(RequestLocale::fromRequest($request))], Response::HTTP_CREATED);
    }

    #[Route('/{id}', name: 'update', methods: ['PUT'])]
    public function update(int $id, Request $request): JsonResponse
    {
        $sauce = $this->sauceRepository->find($id);
        if (!$sauce instanceof Sauce) {
            return new JsonResponse(['error' => 'Sauce not found'], Response::HTTP_NOT_FOUND);
        }

        /** @var array<string, mixed> $payload */
        $payload = json_decode($request->getContent(), true, 512, JSON_THROW_ON_ERROR);

        // Editing in a translated locale updates that translation rather than the base content.
        $locale = RequestLocale::fromRequest($request);
        if ($locale !== null && $sauce->hasTranslation($locale)) {
            $translatable = array_flip(Sauce::translatableFields());
            $sauce->mergeTranslation($locale, array_intersect_key($payload, $translatable));
            $payload = array_diff_key($payload, $translatable);
        }

        if (isset($payload['name'])) $sauce->setName((string) $payload['name']);
        if (isset($payload['description'])) $sauce->setDescription((string) $payload['description']);
        if (isset($payload['base'])) $sauce->setBase((string) $payload['base']);
        if (isset($payload['prepTimeMinutes'])) $sauce->setPrepTimeMinutes((int) $payload['prepTimeMinutes']);
        if (isset($payload['cookTimeMinutes'])) $sauce->setCookTimeMinutes((int) $payload['cookTimeMinutes']);
        if (array_key_exists('yieldText', $payload)) $sauce->setYieldText($payload['yieldText'] !== null ? (string) $payload['yieldText'] : null);
        if (isset($payload['ingredients']) && is_array($payload['ingredients'])) {
            $sauce->setIngredients(self::ingredientsFrom($payload));
        }
        if (isset($payload['instructions']) && is_array($payload['instructions'])) {
            $sauce->setInstructions(self::instructionsFrom($payload));
        }

        $errors = $this->validate($sauce);
        if ($errors !== null) {
            return $errors;
        }

        $this->entityManager->flush();

        return new JsonResponse(['data' => $sauce->toArray($locale)]);
    }

    #[Route('/{id}', name: 'delete', methods: ['DELETE'])]
    public function delete(int $id): JsonResponse
    {
        $sauce = $this->sauceRepository->find($id);
        if (!$sauce instanceof Sauce) {
            return new JsonResponse(['error' => 'Sauce not found'], Response::HTTP_NOT_FOUND);
        }

        $this->entityManager->remove($sauce);
        $this->entityManager->flush();

        return new JsonResponse(['status' => 'deleted', 'id' => $id]);
    }

    private function validate(Sauce $sauce): ?JsonResponse
    {
        $errors = $this->validator->validate($sauce);
        if (count($errors) === 0) {
            return null;
        }

        $errorMessages = [];
        foreach ($errors as $error) {
            $errorMessages[$error->getPropertyPath()] = $error->getMessage();
        }
        return new JsonResponse(['errors' => $errorMessages], Response::HTTP_UNPROCESSABLE_ENTITY);
    }

    /**
     * @param array<string, mixed> $payload
     * @return list<array{name: string, amount: string}>
     */
    private static function ingredientsFrom(array $payload): array
    {
        if (!isset($payload['ingredients']) || !is_array($payload['ingredients'])) {
            return [];
        }

        $ingredients = [];
        foreach ($payload['ingredients'] as $item) {
            if (!is_array($item)) {
                continue;
            }
            $ingredients[] = [
                'name' => isset($item['name']) ? (string) $item['name'] : '',
                'amount' => isset($item['amount']) ? (string) $item['amount'] : '',
            ];
        }

        return $ingredients;
    }

    /**
     * @param array<string, mixed> $payload
     * @return list<string>
     */
    private static function instructionsFrom(array $payload): array
    {
        if (!isset($payload['instructions']) || !is_array($payload['instructions'])) {
            return [];
        }

        return array_values(array_map('strval', $payload['instructions']));
    }
}
