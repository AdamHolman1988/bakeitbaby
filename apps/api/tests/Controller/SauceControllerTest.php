<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class SauceControllerTest extends WebTestCase
{
    public function testListSaucesReturnsSeededPresets(): void
    {
        $client = static::createClient();
        $client->request('GET', '/api/sauces');

        self::assertResponseIsSuccessful();
        self::assertResponseHeaderSame('content-type', 'application/json');

        $data = json_decode((string) $client->getResponse()->getContent(), true, 512, JSON_THROW_ON_ERROR);
        self::assertGreaterThanOrEqual(6, $data['total']);
        self::assertContains('Vodka omáčka', array_column($data['data'], 'name'));
    }

    public function testFilterSaucesByBase(): void
    {
        $client = static::createClient();
        $client->request('GET', '/api/sauces?base=cream');

        self::assertResponseIsSuccessful();
        $data = json_decode((string) $client->getResponse()->getContent(), true, 512, JSON_THROW_ON_ERROR);

        self::assertNotEmpty($data['data']);
        foreach ($data['data'] as $sauce) {
            self::assertSame('cream', $sauce['base']);
        }
    }

    public function testSaucesAreServedInEnglishWhenRequested(): void
    {
        $client = static::createClient();
        $client->request('GET', '/api/sauces?locale=en&search=Squash');

        self::assertResponseIsSuccessful();
        $data = json_decode((string) $client->getResponse()->getContent(), true, 512, JSON_THROW_ON_ERROR);

        self::assertCount(1, $data['data']);
        self::assertSame('Roasted Squash, Butter & Sage Cream', $data['data'][0]['name']);
        self::assertContains('Butter', array_column($data['data'][0]['ingredients'], 'name'));
    }

    public function testCreateUpdateDeleteCustomSauce(): void
    {
        $client = static::createClient();

        $client->request(
            'POST',
            '/api/sauces',
            [],
            [],
            ['CONTENT_TYPE' => 'application/json'],
            json_encode([
                'name' => 'Česneková smetanová omáčka',
                'base' => 'cream',
                'cookTimeMinutes' => 10,
                'ingredients' => [
                    ['name' => 'Smetana', 'amount' => '200 ml'],
                    ['name' => 'Česnek', 'amount' => '3 stroužky'],
                ],
                'instructions' => ['Česnek podlijte smetanou a provařte.'],
            ], JSON_THROW_ON_ERROR)
        );

        self::assertResponseStatusCodeSame(201);
        $res = json_decode((string) $client->getResponse()->getContent(), true, 512, JSON_THROW_ON_ERROR);
        $newId = $res['data']['id'];
        self::assertIsInt($newId);
        self::assertFalse($res['data']['isPreset']);
        self::assertCount(2, $res['data']['ingredients']);

        $client->request(
            'PUT',
            '/api/sauces/' . $newId,
            [],
            [],
            ['CONTENT_TYPE' => 'application/json'],
            json_encode(['cookTimeMinutes' => 12, 'yieldText' => '3 pizzy'], JSON_THROW_ON_ERROR)
        );

        self::assertResponseIsSuccessful();
        $up = json_decode((string) $client->getResponse()->getContent(), true, 512, JSON_THROW_ON_ERROR);
        self::assertSame(12, $up['data']['cookTimeMinutes']);
        self::assertSame('3 pizzy', $up['data']['yieldText']);

        $client->request('DELETE', '/api/sauces/' . $newId);
        self::assertResponseIsSuccessful();

        $client->request('GET', '/api/sauces/' . $newId);
        self::assertResponseStatusCodeSame(404);
    }

    public function testRejectsUnknownBase(): void
    {
        $client = static::createClient();
        $client->request(
            'POST',
            '/api/sauces',
            [],
            [],
            ['CONTENT_TYPE' => 'application/json'],
            json_encode(['name' => 'Mystery', 'base' => 'ketchup'], JSON_THROW_ON_ERROR)
        );

        self::assertResponseStatusCodeSame(422);
    }
}
