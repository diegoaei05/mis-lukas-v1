# Fixed expenses

How a signed-in user describes a recurring expense once and marks it paid for a chosen month. This is the path behind `US-FIX-01`.

The shared shape of a screen is in [blueprint.md](../blueprint.md). Tipo comes from [expense types](expense-types.md). The category and subcategory come from [categories](categories.md). A paid fixed expense is not written to [expenses](expenses.md).

```text
GET /fixed-expenses?month={month}&year={year}
  auth, verified
  FixedExpenseController::index
    the user's expenses, grouped by category in the order the user chose; an expense that was never moved comes last, by name
    each row carries the type acronym, category name, subcategory name, the amount that applies in that month under soles or dollars, every amount with its first month, and the paid amount for that month when it exists
    a month outside 1–12 or a year outside 2000–2100 falls back to the current month and year
    year buttons for the current year, the selected year and its neighbors, and every year that already has a payment
    Inertia::render('fixed-expenses/index', { fixedExpenses, expenseTypes, categories, month, year, years, months, currencies })
      resources/js/pages/fixed-expenses/index.tsx
```

The page opens on the current month. Year buttons sit beside the title, as on Expenses, and keep the chosen month. The page has two cards, laid out like Expenses. The New fixed expense card puts Name, Usual amount, and a primary Add expense button on the first line, and Type, Currency, Category, and Subcategory on the second. The second card's header shows the month, the year, and how many expenses there are, with month chips Ene through Dic. One month is on at a time, and choosing another reloads that month immediately. Every expense appears in every month, under a band for its category, in the same order as the general report. The up and down arrows on a row move the expense inside its category, on this page and in the report. A category with a stored color shows a size-3 dot in that color beside its name, the same as on Categories. A category with no color is plain text. The table lists Name, Tipo, Subcategoría, Status, Soles, Dólares, and Paid. Mark paid uses the success variant; a recorded payment shows a Paid badge beside the clear action. Status says Active with a green dot, or Paused, Starts · [month] [year], or Ended · [month] [year] with a gray dot. Subcategoría is the widest column, and Name keeps a normal share of the row. Soles, Dólares, and Paid are centered. The amount field used to mark an expense paid sits in the Paid column. A form adds an expense. On each row, a green check marks the expense paid and a gray pencil opens the expense. Once a month is paid, the check becomes an undo icon that clears that month's payment. Hovering an icon shows its name: Mark paid, Edit, Clear, Move up, Move down, or Does not apply this month. Delete is inside the edit form. Delete asks for confirmation, then removes the expense and every month already marked paid. A new expense has one amount, which starts in the month being viewed unless another is chosen. The edit form lists every amount with From and To. An amount applies from its first month until the month before the next one starts, so only the latest amount has a To that can be changed: Present, or the last month, which ends the expense. From can be Always for the earliest amount. Paused, in place of an amount, means the expense costs nothing until the next amount starts. Months before the first amount, in a pause, or after the last month show a dash under Soles or Dólares and under Paid, and a grey check that does nothing, unless that month was already paid.

```text
POST /fixed-expenses
  StoreFixedExpenseRequest
    trim the name
    treat a comma decimal such as 45,00 as 45.00
    name is required, at most 255 characters, and unique for this user including letter case
    currency is pen or usd
    amount is greater than zero, with at most two decimal places
    the expense type and the category must belong to this user, or the signed-in user is sent to the dashboard
    the subcategory must belong to this user, or the signed-in user is sent to the dashboard
    the subcategory must belong to the selected category
    the first month and its year are required
    INSERT INTO fixed_expenses and its first row in fixed_expense_amounts

PUT /fixed-expenses/{fixedExpense}
  UpdateFixedExpenseRequest
    the expense must belong to this user, or the signed-in user is sent to the dashboard
    the same rules as creating an expense
    the current name is allowed, including a change of letter case
    a paid month is left as it is
    the currency cannot change once a month is paid, because a payment has no currency of its own
    at least one amount; each is greater than zero or paused, and two cannot start in the same month
    an empty first month means always, and an empty last month means the expense still applies
    the last month cannot come before the latest amount starts
    an expense moved to another category goes to the end of it
    UPDATE fixed_expenses, and replace its rows in fixed_expense_amounts

PUT /fixed-expenses/{fixedExpense}/position
  FixedExpensePositionController::update
    the expense must belong to this user, or the signed-in user is sent to the dashboard
    direction is up or down
    UPDATE fixed_expenses position, for every expense in that category

DELETE /fixed-expenses/{fixedExpense}
  the expense must belong to this user, or the signed-in user is sent to the dashboard
  DELETE FROM fixed_expenses
  amounts and payments for that expense are removed with it

POST /fixed-expenses/{fixedExpense}/payments
  FixedExpensePaymentController::store
  the expense must belong to this user, or the signed-in user is sent to the dashboard
  the month must not already be paid, and must be inside the expense's period and not paused
  INSERT INTO fixed_expense_payments

DELETE /fixed-expenses/{fixedExpense}/payments
  FixedExpensePaymentController::destroy
  the expense must belong to this user, or the signed-in user is sent to the dashboard
  DELETE that month's payment
  the expense remains
```

The create form posts through Wayfinder and uses the `createFixedExpense` error bag. The edit dialog uses `updateFixedExpense-{id}`. Each row's payment form uses `payment-{id}`. Delete posts through Wayfinder after confirmation. A successful create, edit, delete, or payment change redirects to `fixed-expenses.index` for the month being viewed and flashes a toast.

`name`, `currency`, and the end are the only fillable attributes on the expense. `user_id`, `expense_type_id`, and `subcategory_id` are set from the signed-in user and the chosen type and subcategory. The paid amount is stored on the payment, so a different amount for one month leaves the expense's amounts unchanged.

Deleting the user deletes their fixed expenses and their payments. An expense type or a subcategory that still has a fixed expense cannot be deleted.

| Table                    | Columns written by this module                                                                              |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `fixed_expenses`         | `user_id`, `expense_type_id`, `subcategory_id`, `name`, `currency`, `ended_year`, `ended_month`, `position` |
| `fixed_expense_amounts`  | `fixed_expense_id`, `started_year`, `started_month`, `amount`                                               |
| `fixed_expense_payments` | `fixed_expense_id`, `year`, `month`, `amount`                                                               |
