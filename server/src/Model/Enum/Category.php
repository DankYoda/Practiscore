<?php
declare(strict_types=1);

namespace App\Model\Enum;

/**
 * Shooter categories as bit flags. A registration's `category` int is a bitmask,
 * so a shooter can be in several at once, e.g. Category::SENIOR | Category::LADY.
 */
final class Category
{
    public const int JUNIOR = 1 << 0;
    public const int SENIOR = 1 << 1;
    public const int SUPER_SENIOR = 1 << 2;
    public const int LADY = 1 << 3;
    public const int LAW_ENFORCEMENT = 1 << 4;
    public const int MILITARY = 1 << 5;
    public const int FOREIGN = 1 << 6;
    public const int DISTINGUISHED_PARTICIPANT = 1 << 7;
    public const int YOUTH = 1 << 8;

    public const int ALL = (1 << 9) - 1;

    private function __construct() {}
}
