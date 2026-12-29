<?php

namespace App\Enums;

enum CategoryColor: string
{
    case Green = 'green';
    case Purple = 'purple';
    case Blue = 'blue';
    case Gold = 'gold';
    case Red = 'red';
    case Orange = 'orange';
    case Teal = 'teal';
    case Pink = 'pink';
    case Indigo = 'indigo';
    case Coral = 'coral';
    case Cyan = 'cyan';
    case Magenta = 'magenta';

    /**
     * The name shown next to the color when a category is created.
     */
    public function label(): string
    {
        return match ($this) {
            self::Green => __('Green'),
            self::Purple => __('Purple'),
            self::Blue => __('Blue'),
            self::Gold => __('Gold'),
            self::Red => __('Red'),
            self::Orange => __('Orange'),
            self::Teal => __('Teal'),
            self::Pink => __('Pink'),
            self::Indigo => __('Indigo'),
            self::Coral => __('Coral'),
            self::Cyan => __('Cyan'),
            self::Magenta => __('Magenta'),
        };
    }

    /**
     * The color already used for a catalog category name.
     */
    public static function forCatalogName(string $name): ?self
    {
        return match ($name) {
            'Comida' => self::Green,
            'Otros' => self::Purple,
            'Vivienda' => self::Blue,
            'Salud' => self::Teal,
            'Financieros' => self::Gold,
            'PKYTP' => self::Red,
            default => null,
        };
    }
}
