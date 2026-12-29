# Expenses

How a signed-in user records a purchase and sees it in the spreadsheet table. This is the path behind `US-EXP-01`.

The shared shape of a screen is in [blueprint.md](../blueprint.md). Tipo comes from [expense types](expense-types.md). The category and subcategory come from [categories](categories.md).

```text
GET /expenses
  auth, verified
  ExpenseController::index
    the selected year, defaulting to the current year when the request is outside 2000 through 2100
    year buttons for the current year, the selected year and its neighbors, and every year that already has an expense
    the user's expenses for that year, newest first, one page at a time
    a concept search matches the Concepto column only, ignoring case, and treats % and _ as ordinary characters
    month buttons limit the table to the chosen months; none selected means every month
    the page size is 10, 25, 50, or 100, and anything else falls back to 25
    each row carries the month name and value, year, type acronym and id, concept, category name or null, category id or null, the category's stored color or null, subcategory name or null, subcategory id or null, currency, amount, and the amount under soles or dollars
    the user's expense types and categories, for the form
    Inertia::render('expenses/index', { year, years, expenses, filters, pagination, perPageOptions, expenseTypes, categories, months, currencies })
      resources/js/pages/expenses/index.tsx
```

The page has two cards under the title. Year buttons sit beside the title because they apply to both cards. The selected year filters the table and keeps the concept search, the chosen months, and the page size. The New expense card holds the form and says which year it saves into. Add expense uses the teal primary variant. The second card holds the table: its header shows the year, how many expenses match, a search field with a magnifier that searches the Concepto column only, and month chips (All, then Ene through Dic). Clear filters appears when a search or a month is on and resets both. The card's footer shows which rows are on the page, a Rows per page choice of 10, 25, 50, or 100 with 25 as the default, and Previous and Next. Changing the search, the months, or the page size returns to the first page. The address keeps the choices, so a filtered list can be opened again. When a search or a month is active and nothing matches, the table says "No expenses match these filters." An empty year still says "You have not recorded any expenses for this year."

The table columns are Mes, Tipo, Concepto, Categoría, Subcategoría, Soles, Dólares, and an Edit action. Rows alternate with the same gray used on the General Report. Mes shows the Spanish month. Tipo shows the acronym. A missing category or subcategory is a white `-` in that column. A category with a stored color shows a size-3 dot in that color beside its name, the same as on Categories. A category with no color is plain text. A subcategory is plain text. The amount sits under Soles or under Dólares, and the other column is empty. An amount greater than 100 is a yellow pill, greater than 200 is an orange pill, and greater than 500 is a red pill. Edit turns the row into fields for the month, type, concept, category, subcategory, and the amount. The type list shows the acronym. The amount is typed in the Soles field or the Dólares field. Both fields stay open. A primary check saves the row. A secondary X cancels editing. The delete icon uses the soft destructive variant. The columns keep the same width. The form above the table stays for new expenses.

The form puts concept and amount first so Tab moves from concept to amount and Enter saves the row. Month, type, and currency stay filled for the next row. The year comes from the selected year button. Category and subcategory start empty and can be left blank. The form is shown once the user has at least one expense type.

```text
POST /expenses
  StoreExpenseRequest
    trim the concept
    treat a comma decimal such as 47,00 as 47.00
    month is Enero through Diciembre
    year is from 2000 through 2100
    concept is required and at most 255 characters
    currency is pen or usd, one value
    amount is greater than zero, with at most two decimal places
    category and subcategory may both be omitted
    a category may be saved with no subcategory
    a subcategory requires the category it belongs to
    the expense type must belong to this user, or the signed-in user is sent to the dashboard
    a submitted category or subcategory must belong to this user, or the signed-in user is sent to the dashboard
    the subcategory must belong to the selected category
    INSERT INTO expenses
```

The form posts through Wayfinder and uses the `createExpense` error bag. A successful create redirects to `expenses.index` and flashes a toast.

```text
PUT /expenses/{expense}
  UpdateExpenseRequest
    the expense must belong to this user, or the signed-in user is sent to the dashboard
    month, year, concept, currency, and amount follow the same rules as a new expense
    the expense type must belong to this user, or the signed-in user is sent to the dashboard
    category and subcategory may both be cleared
    a category may be saved with no subcategory
    a subcategory requires the category it belongs to
    a submitted category or subcategory must belong to this user, or the signed-in user is sent to the dashboard
    UPDATE expenses
```

The row posts through Wayfinder and uses the `updateExpense-{id}` error bag. A successful update redirects to `expenses.index` and flashes a toast. Edit is a Secondary pencil icon. Delete is a trash icon and asks for confirmation before it removes the row. Icon actions show tooltips on hover and keyboard focus.

```text
DELETE /expenses/{expense}
  the expense must belong to this user, or the signed-in user is sent to the dashboard
  DELETE FROM expenses
```

A successful delete redirects to `expenses.index` for that year and flashes a toast.

```text
POST /expenses/import/preview
POST /expenses/import
  ImportExpensesRequest
    a .csv file of at most 1 MB, and a year from 2000 through 2100
  ReadExpenseCsv
    the first line names Mes, Tipo, Concepto, Categoría, Subcategoría, Soles, and Dólares, in any order
    commas or semicolons separate the columns, and the Windows encoding is accepted
    amounts such as 45,00 and 1,828.00 are accepted
    a row with a mistake is reported with its line number
  ImportExpenses
    rows already saved in that year are left out
    preview: counts, totals, and new names as JSON; nothing is saved
    import: one transaction that creates the missing types, categories, and subcategories, then the expenses
```

Import CSV sits beside the year buttons and opens a dialog with the file and the year, which starts as the selected year. Choosing a file shows the preview. Import stays disabled while the file has a problem or has nothing new. The file is read and checked again on import, and a file with any problem saves nothing.

A row is already saved when an expense in that year has the same month, type, concept, category, subcategory, currency, and amount. Capital letters and extra spaces are ignored. Repeats are counted: three equal rows with two saved add one. A row whose expense was edited in the app counts as new.

A type created by an import uses its acronym as its description. A category created by an import has no color until one is chosen. Fixed expenses are not imported.

`month`, `year`, `concept`, `currency`, and `amount` are the only fillable attributes. `user_id`, `expense_type_id`, `category_id`, and `subcategory_id` are set from the signed-in user and the chosen type, category, and subcategory, so a submitted `user_id` is ignored. When a subcategory is chosen, its category is stored as well. Two rows may share a concept.

Deleting the user deletes their expenses first, and then their expense types and categories. An expense type or a subcategory that still has expenses cannot be deleted.

| Table      | Columns written by this module                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------------------------- |
| `expenses` | `user_id`, `expense_type_id`, `category_id`, `subcategory_id`, `month`, `year`, `concept`, `currency`, `amount` |
