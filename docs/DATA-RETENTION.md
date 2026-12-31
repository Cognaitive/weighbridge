# Local data retention (bridge PC)

## Rule (calendar month)

| Part of month | On disk |
|---------------|---------|
| **Day 1 – 15** | Kept |
| **Day 16 – last day** | Removed **after that month ends** |

Example: in January, slips from Jan 16–31 are deleted when February starts (cleanup job). Jan 1–15 stay.

## Warning

**`DATA_RETENTION_WARN_DAYS`** (default **3**): in the **last 3 days of the month**, the owner dashboard warns that **this month’s day-16+** slips will be removed at month end. Use **Export CSV** before then.

## Cleanup

Runs on service start and every 24 hours.

## Export / delete

- **Export:** `GET /dashboard/owner/export?period=…`
- **Owner delete:** `DELETE /tickets/:id` (single slip, any time)

Activity date = latest of first weight, second weight, or cancel time (local calendar day).