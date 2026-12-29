# Fixed expenses

How a signed-in user describes a recurring expense once and marks it paid for a chosen month. This is the path behind `US-FIX-01`.

The shared shape of a screen is in [blueprint.md](../blueprint.md). Tipo comes from [expense types](expense-types.md). The category and subcategory come from [categories](categories.md). A paid fixed expense is not written to [expenses](expenses.md).

```text
GET /fixed-expenses?month={month}&year={year}
  auth, verified
  FixedExpenseController::index
    the user's expenses, grouped by category in the order the user chose; an expense that was never moved comes last, by name
    each row carries the type acronym, category name, subcategory name, usual amount under soles or dollars, and the paid amount for that month when it exists
    a month outside 1–12 or a year outside 2000–2100 falls back to the current month and year
    year buttons for the current year, the selected year and its neighbors, and every year that already has a payment
    Inertia::render('fixed-expenses/index', { fixedExpenses, expenseTypes, categories, month, year, years, months, currencies })
      resources/js/pages/fixed-expenses/index.tsx
```

The page opens on the current month. Year buttons sit beside the title, as on Expenses, and keep the chosen month. The page has two cards, laid out like Expenses. The New fixed expense card puts Name, Usual amount, and a primary Add expense button on the first line, and Type, Currency, Category, and Subcategory on the second. The second card's header shows the month, the year, and how many expenses there are, with month chips Ene through Dic. One month is on at a time, and choosing another reloads that month immediately. Every expense appears in every month, under a band for its category, in the same order as the general report. The up and down arrows on a row move the expense inside its category, on this page and in the report. A category with a stored color shows a size-3 dot in that color beside its name, the same as on Categories. A category with no color is plain text. The table lists Name, Tipo, Subcategoría, Status, Soles, Dólares, and Paid. Mark paid uses the success variant; a recorded payment shows a Paid badge beside the clear action. Status says Active with a green dot, or Starts · [month] [year] or Ended · [month] [year] with a gray dot. Subcategoría is the widest column, and Name keeps a normal share of the row. Soles, Dólares, and Paid are centered. The amount field used to mark an expense paid sits in the Paid column. A form adds an expense. On each row, a green check marks the expense paid and a gray pencil opens the expense. Once a month is paid, the check becomes an undo icon that clears that month's payment. Hovering an icon shows its name: Mark paid, Edit, Clear, Move up, Move down, or Does not apply this month. Delete is inside the edit form. Delete asks for confirmation, then removes the expense and every month already marked paid. First month and Last month set the period the expense applies. A new expense starts in the month being viewed unless another is chosen. In the edit form, First month can be Always applied and Last month can be Still applies. Choosing a last month ends the expense, and Still applies resumes it. Months outside the period show a dash under Soles or Dólares and under Paid, and a grey check that does nothing, unless that month was already paid.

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
    INSERT INTO fixed_expenses

PUT /fixed-expenses/{fixedExpense}
  UpdateFixedExpenseRequest
    the expense must belong to this user, or the signed-in user is sent to the dashboard
    the same rules as creating an expense
    the current name is allowed, including a change of letter case
    a paid month is left as it is
    the currency cannot change once a month is paid, because a payment has no currency of its own
    the first and last month may be empty, and the last cannot come before the first
    an expense moved to another category goes to the end of it
    UPDATE fixed_expenses

PUT /fixed-expenses/{fixedExpense}/position
  FixedExpensePositionController::update
    the expense must belong to this user, or the signed-in user is sent to the dashboard
    direction is up or down
    UPDATE fixed_expenses position, for every expense in that category

DELETE /fixed-expenses/{fixedExpense}
  the expense must belong to this user, or the signed-in user is sent to the dashboard
  DELETE FROM fixed_expenses
  payments for that expense are removed with it

POST /fixed-expenses/{fixedExpense}/payments
  FixedExpensePaymentController::store
  the expense must belong to this user, or the signed-in user is sent to the dashboard
  the month must not already be paid, and must be inside the expense's period
  INSERT INTO fixed_expense_payments

DELETE /fixed-expenses/{fixedExpense}/payments
  FixedExpensePaymentController::destroy
  the expense must belong to this user, or the signed-in user is sent to the dashboard
  DELETE that month's payment
  the expense remains
```

The create form posts through Wayfinder and uses the `createFixedExpense` error bag. The edit dialog uses `updateFixedExpense-{id}`. Each row's payment form uses `payment-{id}`. Delete posts through Wayfinder after confirmation. A successful create, edit, delete, or payment change redirects to `fixed-expenses.index` for the month being viewed and flashes a toast.

`name`, `currency`, `amount`, and the start and end are the only fillable attributes on the expense. `user_id`, `expense_type_id`, and `subcategory_id` are set from the signed-in user and the chosen type and subcategory. The paid amount is stored on the payment, so a different amount for one month leaves the usual amount unchanged.

Deleting the user deletes their fixed expenses and their payments. An expense type or a subcategory that still has a fixed expense cannot be deleted.

| Table                    | Columns written by this module                                                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `fixed_expenses`         | `user_id`, `expense_type_id`, `subcategory_id`, `name`, `currency`, `amount`, `started_year`, `started_month`, `ended_year`, `ended_month`, `position` |
| `fixed_expense_payments` | `fixed_expense_id`, `year`, `month`, `amount`                                                                                                          |
