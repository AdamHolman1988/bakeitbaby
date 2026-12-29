<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class FlourUnknownStrengthTest extends WebTestCase
{
    public function testWheatFlourWithoutPublishedWIsNotGlutenFree(): void
    {
        $client = static::createClient();

        $client->request('GET', '/api/flours?strength=unknown');
        self::assertResponseIsSuccessful();
        $unknown = json_decode((string) $client->getResponse()->getContent(), true, 512, JSON_THROW_ON_ERROR)['data'];
        self::assertContains('Pernerka Hladká extra silná', array_column($unknown, 'name'));
        foreach ($unknown as $flour) {
            self::assertNull($flour['wIndex']);
            self::assertFalse($flour['isGlutenFree']);
            self::assertSame('unknown', $flour['strengthCategory']);
        }

        $client->request('GET', '/api/flours?strength=gluten_free');
        $glutenFree = json_decode((string) $client->getResponse()->getContent(), true, 512, JSON_THROW_ON_ERROR)['data'];
        foreach ($glutenFree as $flour) {
            self::assertTrue($flour['isGlutenFree']);
        }
    }
}
