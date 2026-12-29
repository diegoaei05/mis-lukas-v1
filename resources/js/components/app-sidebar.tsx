import { Link } from '@inertiajs/react';
import { BookOpen, CalendarCheck, CreditCard, FolderGit2, LayoutGrid, Receipt, Table2, Tags } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import { index as categories } from '@/routes/categories';
import { index as expenseTypes } from '@/routes/expense-types';
import { index as expenses } from '@/routes/expenses';
import { index as fixedExpenses } from '@/routes/fixed-expenses';
import { index as generalReport } from '@/routes/general-report';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'nav.dashboard',
        href: dashboard(),
        icon: LayoutGrid,
    },
    {
        title: 'nav.categories',
        href: categories(),
        icon: Tags,
    },
    {
        title: 'nav.expenseTypes',
        href: expenseTypes(),
        icon: CreditCard,
    },
    {
        title: 'nav.expenses',
        href: expenses(),
        icon: Receipt,
    },
    {
        title: 'nav.fixedExpenses',
        href: fixedExpenses(),
        icon: CalendarCheck,
    },
    {
        title: 'nav.generalReport',
        href: generalReport(),
        icon: Table2,
    },
];

const footerNavItems: NavItem[] = [
    {
        title: 'nav.repository',
        href: 'https://github.com/laravel/react-starter-kit',
        icon: FolderGit2,
    },
    {
        title: 'nav.documentation',
        href: 'https://laravel.com/docs/starter-kits#react',
        icon: BookOpen,
    },
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
