# Que Platform — Analytics Documentation (`docs/ANALYTICS.md`)

This document details the exact mathematical formulas, aggregation pipelines, sample safeguards, and export specs for all operational metrics across the Que platform (PRD Section 18).

---

## 1. Principles

1. **Persisted Records Only:** No synthetic or simulated numbers are presented as real analytics.
2. **Business Timezone Awareness:** All date filtering and hourly bucketing are aligned with the business's configured timezone.
3. **Small-Sample Safeguards (ANA-3):**
   - Observations $< 20$: Displays a visible caution badge noting that rates and median wait times are indicative only.
   - Observations $< 50$: Hides speculative algorithmic staffing suggestions.
4. **Tenant Isolation:** Central middleware strictly enforces that business members can only inspect analytics for their own tenant.

---

## 2. Core Metric Formulas

| Metric | Formula | Description |
| :--- | :--- | :--- |
| **Total Entries** | $\sum \text{QueueEntries where } \text{joinedAt} \in [\text{start}, \text{end}]$ | Count of all walk-in, remote, or check-in tickets created. |
| **Served Entries** | $\sum \text{QueueEntries with } \text{status} = \text{'completed'}$ | Total tickets served through completion at a counter. |
| **Throughput Rate** | $\frac{\text{Served Entries}}{\text{Total Entries}} \times 100\%$ | Proportion of joined tickets that were successfully served. |
| **Wait Time** | $\text{calledAt} - \text{joinedAt}$ (minutes) | Reported as both **average** and **median**. Median is prioritized for reporting due to skew. |
| **Service Duration** | $\text{completedAt} - \text{servedAt}$ (minutes) | Duration elapsed while customer was actively served by staff. |
| **Abandonment Rate** | $\frac{\text{Cancelled while waiting}}{\text{Total Entries}} \times 100\%$ | Customer cancellations that occurred prior to being called. |
| **Cancellation Rate** | $\frac{\text{All Cancellations}}{\text{Total Entries}} \times 100\%$ | All cancelled tickets across customers and staff. |
| **No-Show Rate** | $\frac{\text{Entries with } \text{status} = \text{'no\_show'}}{\text{Called Entries}} \times 100\%$ | Proportion of called customers who failed to appear. |
| **Appointment Completion Rate** | $\frac{\text{Appointments Completed}}{\text{Total Scheduled}} \times 100\%$ | Ratio of completed appointments in period. |
| **Appointment Cancellation Rate** | $\frac{\text{Appointments Cancelled}}{\text{Total Scheduled}} \times 100\%$ | Ratio of cancelled appointments in period. |

---

## 3. Demand Heatmap Matrix

The demand heatmap aggregates customer entries and appointment start times across a 2D matrix:
- **X-Axis:** 24 Operating Hours ($0 \dots 23$)
- **Y-Axis:** 7 Weekdays (Sunday $= 0 \dots$ Saturday $= 6$)

Cell value:
$$\text{Cell}(d, h) = \sum \text{Entries}(d, h) + \sum \text{Appointments}(d, h)$$

Used by business owners to identify peak congestion hours and schedule staff shifts accordingly.

---

## 4. Prediction Accuracy Auditing (PRED)

Every ticket estimate is recorded in `PredictionLog` at ticket issuance. Upon ticket completion, the actual wait time ($\text{calledAt} - \text{joinedAt}$) is evaluated:

- **Mean Absolute Error (MAE):**
  $$\text{MAE} = \frac{1}{N} \sum_{i=1}^N |\text{predicted}_i - \text{actual}_i|$$
- **Prediction Bias:**
  $$\text{Bias} = \frac{1}{N} \sum_{i=1}^N (\text{predicted}_i - \text{actual}_i)$$
  - $\text{Bias} > 0$: Model tends to over-estimate wait times.
  - $\text{Bias} < 0$: Model tends to under-estimate wait times.

Metrics are reported in aggregate and segmented by estimator source (`model` vs `baseline`).

---

## 5. CSV Export Specification (ANA-4)

The endpoint `GET /api/v1/businesses/:id/analytics/export.csv` streams an RFC 4180 compliant CSV containing:
- Business metadata header (business name, timezone, generation timestamp, date range).
- Row headers: `Ticket Number, Queue, Service, Status, Source, Joined At (UTC), Called At (UTC), Completed At (UTC), Wait Time (min), Estimated Wait (min), Prediction Source`.
