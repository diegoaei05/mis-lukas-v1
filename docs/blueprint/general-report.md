# General Report

How a signed-in user reads the year: fixed expenses, then variable expenses underneath. This is the path behind `US-RPT-01`. Expenses are created in [fixed expenses](fixed-expenses.md). Purchases are recorded in [expenses](expenses.md). A paid fixed expense is not written to the expenses table.

The shared shape of a screen is in [blueprint.md](../blueprint.md).

```text
GET /general-report?year={year}
  auth, verified
  GeneralReportController::index
    the user's expenses for the whole year, grouped by category in the order the user chose, then any category that was never moved, by name
    expenses inside a category follow the order the user chose, then any other expense by name
    each expense has twelve month cells; each month shows the amount that applies in it, and a payment for that month replaces it
    a month with a payment is marked paid, and a payment that differs from the amount for that month is marked changed
    each category has a Soles total and a Dólares total per month, and the page has the same totals for every expense
    below that, every category the user has, in the same category order
    each subcategory is a row under its category, in the order the user chose, then any other subcategory by name
    a subcategory used by a fixed expense is left out in a year with no purchases in it, and so is a category with no rows left
    a purchase filed under a category with no subcategory is a final row named Sin subcategoría under that category
    purchases with no category are a Sin categoría band at the end of Variables, with one Sin subcategoría row, and only in a year that has such a purchase
    purchases in a subcategory are added together for each month; a month with none stays empty
    each of those categories has a total, and the page has a total for every variable expense
    an expense from another year is left out
    a year outside 2000–2100 falls back to the current year
    year buttons for the current year, the selected year and its neighbors, and every year that already has an expense or a payment
    Inertia::render('general-report/index', { groups, totals, variableGroups, variableTotals, year, years, months })
      resources/js/pages/general-report/index.tsx
```

The page opens on the current year. Year buttons sit beside the title, as on Fixed expenses. The table starts with a Fijos band, then a category band, each expense, a Subtotal row, and a Subtotal for the fixed section. Under that, a Variables band, then each category with its subcategories, a Subtotal for the category, and a Subtotal for the variable section. Expenses, subcategories, and each category subtotal alternate row colors inside each category, using a gray a step lighter than the header. A category with a stored color shows a size-3 dot in that color beside its name, the same as on Categories. A category with no color is plain text. Every month has a Soles column and a Dólares column, with a light line between months. The month header uses the same muted tint as the other tables and stays at the top while the report scrolls, aligned with the months as they move sideways. An expense in soles leaves Dólares empty, and the other way around. The Fijos and Variables headings use rgb(36, 47, 65). Each category band uses rgb(32, 37, 46) and keeps the color dot beside the name. Those headings are one continuous row with no lines through them. A category Subtotal is labeled "Subtotal · [category]". The label is bold and the amounts are normal weight, both in rgb(157, 189, 255), with no row highlight. The fixed and variable section rows are labeled "Subtotal · Fijos" and "Subtotal · Variables". The label is bold and the amounts are normal weight. Those rows keep a light tint. The last row is labeled Total. It adds the fixed and variable sections for each month, with Soles and Dólares kept separate. Its label is bold, its amounts are normal weight, and its background is a stronger yellow than the section subtotals. A month before an expense's first month, in a pause, or after its last month shows a dash and is left out of the subtotals and Total, unless that month was already paid. A paid fixed month shows a check in a success-colored circle beside the amount. If the paid amount differs from the expected amount, an amber exclamation mark replaces the check and the cell keeps its normal background. The report grows with its rows, so the page scrolls through the whole table. The name column stays in view when the months scroll sideways. A subcategory shows the sum of that year's purchases in each month, and a month with none stays empty.

This screen does not write to the database.
