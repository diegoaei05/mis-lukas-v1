import { SegmentedLinks, type SegmentedLink } from '@/components/segmented-links';

type YearSwitcherProps = {
    year: number;
    years: readonly number[];
    hrefForYear: (year: number) => SegmentedLink['href'];
};

export function YearSwitcher({ year, years, hrefForYear }: YearSwitcherProps) {
    return <SegmentedLinks label="Report year" links={years.map((option) => ({ key: option, label: option, href: hrefForYear(option), current: option === year }))} className="sm:max-w-1/2 sm:justify-end" />;
}
