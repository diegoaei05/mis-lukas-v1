import { SegmentedLinks, type SegmentedLink } from '@/components/segmented-links';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/use-translation';

type YearSwitcherProps = {
    year: number;
    years: readonly number[];
    hrefForYear: (year: number) => SegmentedLink['href'];
    className?: string;
};

export function YearSwitcher({ year, years, hrefForYear, className }: YearSwitcherProps) {
    const { t } = useTranslation();
    return <SegmentedLinks label={t('common.reportYear')} links={years.map((option) => ({ key: option, label: option, href: hrefForYear(option), current: option === year }))} className={cn('sm:max-w-1/2 sm:justify-end', className)} />;
}
