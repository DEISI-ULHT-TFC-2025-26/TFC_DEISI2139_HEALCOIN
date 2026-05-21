# Docs Standardization Triage

Date: 2026-05-21
Status: Draft
Scope: Documentation governance for `docs/`

## Goal

Define which documentation files should be standardized to the feature-doc template and which files should remain in a lighter historical/report format.

## Recommendation

Use the feature documentation template for documents that describe a feature, refactor, proposal, or implementation plan.

Keep lightweight report-style docs for validation evidence, execution reports, and review notes.

## Classification

### Standardize Fully

These files are feature/change documents and should follow the template structure closely:

- `docs/auth-simplification-proposal.md`
 - `docs/blockchain-deploy-refactor-implementation.md`
 - `docs/blockchain-service-refactor-implementation.md`
 - `docs/donor-endpoints-optimization-spec.md`
- `docs/donor-gas-sponsorship-implementation.md`
- `docs/donor-signup-implementation.md`
 - `docs/frontend-api-url-standardization-spec.md`
- `docs/frontend-testing-implementation.md`
- `docs/hybrid-campaign-validation-spec.md`
- `docs/login-signup-button-bugfix.md`
- `docs/navbar-registration-link-bugfix.md`

### Standardize Partially

These files are still useful as references, but should only be aligned on the header, status, and top-level sections:

 - `docs/database-data-model-spec.md`

### Keep as Historical / Report Style

These should remain concise evidence or audit docs rather than being forced into the full template:

- `docs/copilot-instructions-review.md`
- `docs/frontend-test-execution-report.md`
- `docs/readme-validation-report.md`

## Migration Priority

1. Migrate proposal/spec/implementation docs first.
2. Normalize bugfix docs next.
3. Leave reports and validation notes in report format unless they become living references.

## Rule of Thumb

- If the document helps decide how to implement a feature, use the full template.
- If the document proves that something was tested or reviewed, keep it lightweight.
- If a document already exists for the same feature, update it instead of creating a new one.

## Status

- Draft triage completed.
- Ready to use as the documentation standardization guide.
