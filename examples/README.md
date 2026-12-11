# Would you release a workflow that scores 80/100?

Run `node examples/release-check.js` from the repository root with Node.js 24 or later. The example reads a fictional payments export. It never runs that workflow or makes a payment.

The sample clears the usual 70-point threshold but scores **0/20 for error handling**. The example prints **HOLD** and names the steps to inspect. Start with the payment request: what should happen if the connection drops before a response arrives?

Compare a clean example: `node examples/release-check.js test/fixtures/01-clean-crm-sync.json`. You should see **PASS**. To check one of your own exports, substitute its path.

This example adds a local policy: at least one step, 70/100 overall and 20/20 for error handling. It does not change the default audit. Exit codes: `0` meets the policy, `1` needs review, `2` unreadable or invalid input. The report includes node names. Keep sensitive names private.

Passing a static check does not prove that a failure triggers a useful recovery. Test with fictional records, check who receives the alert, and confirm that repeating a task cannot create duplicate records.
