<?php

declare(strict_types=1);

namespace App\Command;

use App\Entity\Flour;
use App\Seed\SeedTranslator;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;

#[AsCommand(
    name: 'app:seed:flours',
    description: 'Seeds reference and popular pizza flours into the database'
)]
final class SeedFloursCommand extends Command
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly SeedTranslator $translator
    ) {
        parent::__construct();
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);
        $repo = $this->entityManager->getRepository(Flour::class);

        // W is the range the mill publishes, or null when it publishes none.
        $presets = [
            [
                'name' => 'Babiččina volba Hladká pšeničná',
                'brand' => 'GoodMills Česko',
                'wIndex' => null,
                'wRangeMax' => null,
                'elasticityPL' => null,
                'proteinPercentage' => 12.0,
                'flourType' => 'hladka_psenicna',
                'minHydration' => 50,
                'maxHydration' => 55,
                'recommendedFermentationHours' => '2–4 h (RT)',
                'usageNotes' => 'Sušenky, grissini, křehká a rychlá nekynutá nebo krátce kynutá těsta. Mlýn uvádí 12 g bílkovin, hodnotu W nezveřejňuje.',
                'showInCalculator' => true,
                'isGlutenFree' => false,
            ],
            [
                'name' => 'Caputo Classica Tipo 00',
                'brand' => 'Mulino Caputo (Neapol)',
                'wIndex' => 220,
                'wRangeMax' => 240,
                'elasticityPL' => '0.50–0.60',
                'proteinPercentage' => 12.0,
                'flourType' => 'tipo_00',
                'minHydration' => 55,
                'maxHydration' => 60,
                'recommendedFermentationHours' => '8–12 h (RT)',
                'usageNotes' => 'Tradiční lehká těsta, tenká křehká pizza, rychlá příprava.',
                'showInCalculator' => true,
                'isGlutenFree' => false,
            ],
            [
                'name' => 'Caputo Pizzeria Tipo 00',
                'brand' => 'Mulino Caputo (Neapol)',
                'wIndex' => 260,
                'wRangeMax' => 280,
                'elasticityPL' => '0.50–0.60',
                'proteinPercentage' => 12.5,
                'flourType' => 'tipo_00',
                'minHydration' => 55,
                'maxHydration' => 62,
                'recommendedFermentationHours' => '8–14 h (RT)',
                'usageNotes' => 'Světový etalon pro klasickou neapolskou pizzu na stejný den, přímé těsto, pečení v peci 450°C.',
                'showInCalculator' => true,
                'isGlutenFree' => false,
            ],
            [
                'name' => 'Babiččina volba Hladká na pizzu',
                'brand' => 'GoodMills Česko',
                'wIndex' => null,
                'wRangeMax' => null,
                'elasticityPL' => null,
                'proteinPercentage' => 12.0,
                'flourType' => 'tipo_00',
                'minHydration' => 55,
                'maxHydration' => 60,
                'recommendedFermentationHours' => '8–12 h (RT)',
                'usageNotes' => 'Vysokolepková česká mouka na pizzu, focacciu i ciabattu. Mlýn uvádí 12 g bílkovin a lepek nad 35 % v sušině, hodnotu W nezveřejňuje.',
                'showInCalculator' => true,
                'isGlutenFree' => false,
            ],
            [
                'name' => 'Le 5 Stagioni Pizza Napoletana',
                'brand' => 'Agugiaro & Figna',
                'wIndex' => 300,
                'wRangeMax' => 330,
                'elasticityPL' => '0.60',
                'proteinPercentage' => 13.0,
                'flourType' => 'tipo_00',
                'minHydration' => 55,
                'maxHydration' => 62,
                'recommendedFermentationHours' => '24–48 h (chlad)',
                'usageNotes' => 'Mouka na neapolskou pizzu s delším zráním, vyvinutá s pizzaioly AVPN. Mlýn ji dnes prodává jako Pizza Napoletana Rossa, W je z jeho katalogu z roku 2020.',
                'showInCalculator' => true,
                'isGlutenFree' => false,
            ],
            [
                'name' => 'Caputo Nuvola Tipo 0',
                'brand' => 'Mulino Caputo (Neapol)',
                'wIndex' => 270,
                'wRangeMax' => 290,
                'elasticityPL' => '0.50–0.60',
                'proteinPercentage' => 12.5,
                'flourType' => 'tipo_0',
                'minHydration' => 65,
                'maxHydration' => 72,
                'recommendedFermentationHours' => '18–36 h (chlad)',
                'usageNotes' => 'Vyvinuta speciálně pro moderní styl Pizza Canotto s extrémně vzdušnými a nadýchanými okraji.',
                'showInCalculator' => true,
                'isGlutenFree' => false,
            ],
            [
                'name' => 'Caputo Cuoco / Chef Tipo 00',
                'brand' => 'Mulino Caputo (Neapol)',
                'wIndex' => 300,
                'wRangeMax' => 320,
                'elasticityPL' => '0.50–0.60',
                'proteinPercentage' => 13.0,
                'flourType' => 'tipo_00',
                'minHydration' => 62,
                'maxHydration' => 70,
                'recommendedFermentationHours' => '24–48 h (chlad)',
                'usageNotes' => 'Silná mouka s elastickým lepkem pro dlouhé zrání v lednici, klasická neapolská pizza i focaccia. Ve velkém balení se prodává jako Saccorosso.',
                'showInCalculator' => true,
                'isGlutenFree' => false,
            ],
            [
                'name' => 'Le 5 Stagioni Superiore',
                'brand' => 'Agugiaro & Figna',
                'wIndex' => 320,
                'wRangeMax' => 360,
                'elasticityPL' => '0.50–0.70',
                'proteinPercentage' => 13.0,
                'flourType' => 'tipo_00',
                'minHydration' => 62,
                'maxHydration' => 70,
                'recommendedFermentationHours' => '24–48 h (chlad)',
                'usageNotes' => 'Silná pšeničná mouka pro těsta s dlouhým odpočinkem a vyšší hydratací.',
                'showInCalculator' => true,
                'isGlutenFree' => false,
            ],
            [
                'name' => 'Caputo Nuvola Super (Super Cloud)',
                'brand' => 'Mulino Caputo (Neapol)',
                'wIndex' => 320,
                'wRangeMax' => 340,
                'elasticityPL' => '0.50–0.60',
                'proteinPercentage' => 13.5,
                'flourType' => 'tipo_0',
                'minHydration' => 70,
                'maxHydration' => 80,
                'recommendedFermentationHours' => '36–48 h (chlad)',
                'usageNotes' => 'Prémiová silná mouka pro Contemporary Canotto, Bigu a dlouhé zrání s masivními alveolami a lehkostí.',
                'showInCalculator' => true,
                'isGlutenFree' => false,
            ],
            [
                'name' => 'Perteghella Manitoba Tipo 0',
                'brand' => 'Molino Perteghella',
                'wIndex' => 360,
                'wRangeMax' => 440,
                'elasticityPL' => '0.50–0.90',
                'proteinPercentage' => 14.5,
                'flourType' => 'manitoba',
                'minHydration' => 70,
                'maxHydration' => 82,
                'recommendedFermentationHours' => '48–72 h (chlad)',
                'usageNotes' => 'Extrémní vaznost vody, vynikající do směsí pro posílení slabších mouk a prefermenty. Údaje mlýna jsou pro mouku Corona Manitoba.',
                'showInCalculator' => true,
                'isGlutenFree' => false,
            ],
            [
                'name' => 'Caputo Manitoba Oro Tipo 0',
                'brand' => 'Mulino Caputo (Neapol)',
                'wIndex' => 360,
                'wRangeMax' => 380,
                'elasticityPL' => '0.45–0.55',
                'proteinPercentage' => 14.0,
                'flourType' => 'manitoba',
                'minHydration' => 70,
                'maxHydration' => 85,
                'recommendedFermentationHours' => '48–72 h (chlad)',
                'usageNotes' => 'Velmi silná mouka z prémiové severoamerické pšenice. Ideální základ pro Bigu, Poolish a hydrataci 75 %+.',
                'showInCalculator' => true,
                'isGlutenFree' => false,
            ],
            [
                'name' => 'Pernerka Hladká extra silná',
                'brand' => 'Mlýn Perner Svijany',
                'wIndex' => null,
                'wRangeMax' => null,
                'elasticityPL' => null,
                'proteinPercentage' => 14.0,
                'flourType' => 'hladka_psenicna',
                'minHydration' => 60,
                'maxHydration' => 83,
                'recommendedFermentationHours' => '12–24 h (chlad)',
                'usageNotes' => '„Černá“ Pernerka. Mlýn uvádí 14 g bílkovin a doporučuje ji na těsta s delším kynutím, pizzu, ciabattu i chleba. Hodnotu W nezveřejňuje. Rozsah hydratace a zrání je z receptů mlýna.',
                'showInCalculator' => true,
                'isGlutenFree' => false,
            ],
            [
                'name' => 'Pernerka Hladká pšeničná',
                'brand' => 'Mlýn Perner Svijany',
                'wIndex' => null,
                'wRangeMax' => null,
                'elasticityPL' => null,
                'proteinPercentage' => 12.5,
                'flourType' => 'hladka_psenicna',
                'minHydration' => 50,
                'maxHydration' => 67,
                'recommendedFermentationHours' => '1–4 h (RT)',
                'usageNotes' => 'Univerzální pšeničná mouka, mlýn uvádí 12,5 g bílkovin. Hodnotu W nezveřejňuje. Rozsah hydratace a zrání je z receptů mlýna na pizzu, bagely a domácí chleba kynuté tentýž den.',
                'showInCalculator' => true,
                'isGlutenFree' => false,
            ],
            [
                'name' => 'Caputo Fioreglut (Gluten-Free)',
                'brand' => 'Mulino Caputo (Neapol)',
                'wIndex' => null,
                'wRangeMax' => null,
                'elasticityPL' => 'N/A',
                'proteinPercentage' => 1.0,
                'flourType' => 'gluten_free',
                'minHydration' => 80,
                'maxHydration' => 85,
                'recommendedFermentationHours' => '3–6 h (RT) / 24 h (chlad)',
                'usageNotes' => 'Špičková bezlepková směs na bázi deglutinovaného pšeničného škrobu, rýžové mouky a psylliové vlákniny. Vytváří neuvěřitelně vláčnou a křupavou kůrku.',
                'showInCalculator' => true,
                'isGlutenFree' => true,
            ],
        ];

        $count = 0;
        foreach ($presets as $item) {
            $existing = $repo->findOneBy(['name' => $item['name']]);
            if ($existing instanceof Flour) {
                $existing->setBrand($item['brand']);
                $existing->setWIndex($item['wIndex']);
                $existing->setWRangeMax($item['wRangeMax']);
                $existing->setElasticityPL($item['elasticityPL']);
                $existing->setProteinPercentage((float) $item['proteinPercentage']);
                $existing->setFlourType($item['flourType']);
                $existing->setMinHydration($item['minHydration']);
                $existing->setMaxHydration($item['maxHydration']);
                $existing->setRecommendedFermentationHours($item['recommendedFermentationHours']);
                $existing->setUsageNotes($item['usageNotes']);
                $existing->setShowInCalculator($item['showInCalculator']);
                $existing->setIsGlutenFree($item['isGlutenFree']);
                $existing->setIsPreset(true);
                $existing->setTranslations(['en' => $this->translator->translateItem($item, Flour::translatableFields())]);
            } else {
                $flour = new Flour(
                    name: $item['name'],
                    wIndex: $item['wIndex'],
                    proteinPercentage: (float) $item['proteinPercentage'],
                    flourType: $item['flourType'],
                    minHydration: $item['minHydration'],
                    maxHydration: $item['maxHydration'],
                    recommendedFermentationHours: $item['recommendedFermentationHours'],
                    brand: $item['brand'],
                    usageNotes: $item['usageNotes'],
                    elasticityPL: $item['elasticityPL'],
                    showInCalculator: $item['showInCalculator'],
                    isGlutenFree: $item['isGlutenFree'],
                    isPreset: true
                );
                if ($item['wRangeMax'] !== null) {
                    $flour->setWRangeMax($item['wRangeMax']);
                }
                $flour->setTranslations(['en' => $this->translator->translateItem($item, Flour::translatableFields())]);
                $this->entityManager->persist($flour);
            }
            $count++;
        }

        $this->entityManager->flush();

        $io->success(sprintf('Seeded/Updated %d pizza flours with elasticity P/L and calculator visibility successfully.', $count));
        return Command::SUCCESS;
    }
}
