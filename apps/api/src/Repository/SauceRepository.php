<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Sauce;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Sauce>
 */
class SauceRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Sauce::class);
    }

    /**
     * @return Sauce[]
     */
    public function searchAndFilter(?string $search = null, ?string $base = null): array
    {
        $qb = $this->createQueryBuilder('s')
            ->orderBy('s.id', 'ASC');

        if ($search !== null && trim($search) !== '') {
            $qb->andWhere('LOWER(s.name) LIKE :search OR LOWER(s.description) LIKE :search')
                ->setParameter('search', '%' . mb_strtolower(trim($search)) . '%');
        }

        if ($base !== null && $base !== '' && $base !== 'all') {
            $qb->andWhere('s.base = :base')
                ->setParameter('base', $base);
        }

        /** @var Sauce[] */
        return $qb->getQuery()->getResult();
    }
}
