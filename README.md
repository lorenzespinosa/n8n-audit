# n8n-audit

[![CI](https://github.com/lorenzespinosa/n8n-audit/actions/workflows/ci.yml/badge.svg)](https://github.com/lorenzespinosa/n8n-audit/actions/workflows/ci.yml)

Which workflows need attention first? Give n8n-audit a folder of exported workflows. It puts the lowest scores first and suggests fixes for each finding.

In the [sample report](#sample-report), the payments example scores **80/100 overall but 0/20 for error handling**. Before relying on that workflow, I'd check what happens if the payment request fails and who gets notified.

The tool reads JSON files locally and writes Markdown, HTML or JSON. It checks the files without running your workflows or connecting to n8n.

**[Try the release check](examples/README.md)** with `node examples/release-check.js`. The sample prints **HOLD** and exits with code 1. Compare it with a workflow that passes.

## Quick start

Needs Node.js 24 or newer.

```bash
git clone https://github.com/lorenzespinosa/n8n-audit.git
cd n8n-audit
node bin/n8n-audit.js test/fixtures
```

To audit your own exports without cloning:

```bash
npx @lorenzespinosa/n8n-audit workflows/
```

The npm package `n8n-audit`, without `@lorenzespinosa/`, is an unrelated project.

To try changes that are not released yet, use `npx github:lorenzespinosa/n8n-audit`.

### Sample report

Sample output of the Quick start command (first lines; exit code `1` because one fixture scores below the default min score of 70):

```
# n8n-audit report

Scanned 12 JSON files. Audited 10 workflows, skipped 2. Min score 70, 1 below.

| Score | Workflow | File | Error | Cred | Naming | Cmplx | Hygiene |
| ----- | -------- | ---- | ----- | ---- | ------ | ----- | ------- |
| 28 | Everything wrong | 02-dirty-mess.json | 0 | 0 | 0 | 19 | 9 |
| 76 | Legacy CRM export | 04-plaintext-secrets.json | 16 | 0 | 20 | 20 | 20 |
| 76 | Auto named pipeline | 05-auto-named.json | 16 | 20 | 0 | 20 | 20 |
| 80 | Payments settle without a net | 03-no-error-handling.json | 0 | 20 | 20 | 20 | 20 |
| 88 | Kitchen sink hygiene | 07-hygiene-issues.json | 16 | 20 | 20 | 20 | 12 |
| 90 | Heavy nightly batch | 06-heavy-pipeline.json | 20 | 20 | 20 | 10 | 20 |
| 90 | Support tickets digest | 08-partial-webhook-api.json | 15 | 20 | 15 | 20 | 20 |
| 96 | Empty shell | 09-empty-workflow.json | 16 | 20 | 20 | 20 | 20 |
| 100 | CRM nightly sync | 01-clean-crm-sync.json | 20 | 20 | 20 | 20 | 20 |
| 100 | Status page heartbeat | nested/12-nested-status-ping.json | 20 | 20 | 20 | 20 | 20 |

## 28/100 Everything wrong

File: 02-dirty-mess.json

### Error handling 0/20

- 'HTTP Request1' has no error branch, onError setting or continueOnFail.
- 'Code' has no error branch, onError setting or continueOnFail.
...
```

## Usage

```bash
n8n-audit workflows/                     # markdown report to stdout
n8n-audit order-flow.json                # one file
n8n-audit workflows/ --format html > report.html
n8n-audit workflows/ --format json > report.json
n8n-audit workflows/ --min-score 85      # stricter gate
```

To get the `n8n-audit` command, run `npm install -g @lorenzespinosa/n8n-audit`, or use the `npx` form above.

### Show only workflows below the minimum

Start with the three workflows that missed the cutoff, not all ten. Then lower the cutoff to the lowest score to see the empty list:

```bash
node bin/n8n-audit.js test/fixtures --min-score 80 --below-threshold
node bin/n8n-audit.js test/fixtures --min-score 28 --below-threshold
```

At 80 the report lists scores 28, 76 and 76 and exits `1`. A score of exactly 80 passes. At 28 it exits `0` and reports no scores below 28. Both runs still show two skipped files. Check those separately: a passing score says nothing about a file the tool could not audit.

The filter works in Markdown, HTML and JSON. It changes the list, not the scan totals, skipped files or exit code.

## Scoring

Each category is worth 0 to 20 points. The overall score is the sum.

### 1. Error handling

Share of fallible nodes (HTTP, code, database, remote command types) that have an error branch: an `onError` setting, a legacy `continueOnFail` flag, or a wired error output. 16 points. A workflow-level error workflow in settings adds 4 more. No fallible nodes counts as fully covered.

Example finding: `'Fetch orders' has no error branch, onError setting or continueOnFail.`

### 2. Credential hygiene

Looks for plaintext secrets in node parameters: literal `Authorization` headers, tokens in URL query strings, secret-named parameters with literal values (`password`, `apiKey`, ...), and well-known token patterns (`sk-`, `ghp_`, `xox`, `AKIA`, JWTs, private key blocks). Each finding costs 5 points. Secret values are never printed in the report.

Example finding: `'Read admin DB' has a plaintext secret in parameter 'password'.`

### 3. Naming

Share of nodes whose name is not an auto-generated stock label such as `HTTP Request1`, `Code` or `Sticky Note3`. Score is 20 times the share of meaningful names.

Example finding: `'HTTP Request1' looks like an auto-generated name.`

### 4. Complexity

Three gentle linear ramps, no cliff:

- Node count: no penalty up to 25 nodes, full 10 point penalty at 100.
- Longest dependency chain: no penalty up to 6 nodes, full 5 points at 30.
- Expression depth: the most `{{ }}` expressions packed into one parameter value. No penalty up to 2, full 5 points at 8.

Example finding: `longest dependency chain is 41 nodes.`

### 5. Hygiene

- Dead nodes: no incoming and no outgoing connections. Triggers and sticky notes are exempt. Up to 8 points by share.
- Disabled nodes left in the export. Up to 4 points, full at 3 nodes.
- Empty sticky notes. Up to 8 points by share.

Example finding: `'Old draft step' is not connected to anything.`

## Formats

- `md` (default): plain markdown to stdout.
- `html`: one self-contained file with inline CSS only. No scripts, no external assets.
- `json`: stable documented shape:

```json
{
  "tool": "n8n-audit",
  "version": "0.2.0",
  "generatedAt": "2026-11-07T12:00:00.000Z",
  "root": "workflows/",
  "minScore": 70,
  "summary": {
    "filesScanned": 12,
    "workflowsAudited": 10,
    "skippedFiles": 2,
    "belowMinScore": 1
  },
  "skipped": [{ "file": "package.json", "reason": "not an n8n workflow" }],
  "workflows": [
    {
      "file": "orders.json",
      "name": "Nightly orders",
      "active": true,
      "score": 84,
      "passed": true,
      "categories": [
        {
          "id": "error-handling",
          "label": "Error handling",
          "score": 16,
          "max": 20,
          "findings": [{ "node": "Fetch orders", "detail": "has no error branch, onError setting or continueOnFail" }],
          "recommendation": "Set an error workflow in workflow settings to catch failures."
        }
      ]
    }
  ]
}
```

Category ids in order: `error-handling`, `credential-hygiene`, `naming`, `complexity`, `hygiene`. The `node` key is omitted on workflow-level findings. Workflows are ordered worst-first. Treat unknown fields as optional additions; existing fields keep their meaning.

## What counts as a workflow

A directory scan recurses for `*.json` (skipping hidden folders and `node_modules`) and keeps files that look like n8n exports: an object with a `name` string and a `nodes` array where each node has `name` and `type` strings. Everything else is skipped with a reason, listed at the end of the report.

Point the tool at a single file and it is stricter: the file must be valid JSON and a workflow, otherwise it exits with an error.

## Exit codes

| Code | Meaning |
| ---- | ------- |
| 0 | every workflow is at or above the min score |
| 1 | at least one workflow is below the min score |
| 2 | usage or IO error |

The default min score is 70. The check is inclusive: a workflow scoring exactly the min score passes.

## Pairing with n8n-lint

Run both:

```bash
npx @lorenzespinosa/n8n-lint .                   # block bad patterns in CI
npx @lorenzespinosa/n8n-audit . --min-score 70   # health report for humans
```

Lint fails a build on rule violations. Audit scores what is already shipped and tells you what to fix first.

## Limitations

- The score is a review aid, not a verdict. It reads the export only; it does not run workflows or see how they behave with real data.
- Fallible nodes come from a fixed list of node types (HTTP, code, databases, remote commands). Other nodes that can fail, such as most app nodes, are not counted in the error handling score.
- Credential checks are pattern based. They find common secret shapes and secret-named parameters, not every possible secret.
- Category weights are fixed in this version.

## Roadmap

- Score diff between runs, to see whether a workflow got better or worse
- Community node types in the fallible-node list
- CSV format for spreadsheet rollups
- Score rollup across sub-workflow calls
- Optional config file for category weights

## Related tools

Part of a small set of n8n tools by the same author:

- [n8n-lint](https://github.com/lorenzespinosa/n8n-lint): static checks for one workflow export, built for CI.
- [n8n-audit](https://github.com/lorenzespinosa/n8n-audit): scored health report for a folder of workflows (this repo).
- [n8n-diff](https://github.com/lorenzespinosa/n8n-diff): what really changed between two workflow exports.
- [n8n-antipatterns](https://github.com/lorenzespinosa/n8n-antipatterns): a cited catalog of common workflow mistakes, mapped to n8n-lint rules.

## Support and contact

Built and maintained by Lorenz Leslie Espinosa, AI Automation Engineer. For help setting this up, a review of your workflows, or ongoing support, visit [lorenzespinosa.com](https://lorenzespinosa.com). Please leave client names and confidential details out of a first message.

## License

MIT, see [LICENSE](LICENSE).
