# File Organization Guide

This guide defines where files should go to keep the repository maintainable without breaking runtime behavior.

## Runtime-critical Root Files

Keep these files at repository root unless backend path resolution is changed and tested:

- `Appendix A Application form and agreement template_WH 2.docx`
- Other root-level templates that are directly referenced by backend route code

Reason: backend template download logic currently resolves from repo-root paths.

## Documentation Placement

- Put reference materials in `docs/reference/`
- Put verification and evidence reports in `docs/reports/`
- Keep high-level usage and setup in root `README.md`, `DEPLOYMENT.md`, and `DESIGN_SPECIFICATION.md`
- Keep CI/CD behavior documented against active workflows in `.github/workflows/`

## Generated/Temporary Files

Do not commit runtime-generated files:

- Azure emulator state (`__azurite_db_*.json`, `AzuriteConfig/`)
- Local upload outputs under `backend/uploads/**`
- Local scratch files and temporary artifacts

These are now handled by `.gitignore` patterns.

## New File Checklist

Before adding a new file, verify:

1. It is not generated at runtime.
2. It belongs to the correct folder by purpose (reference/report/runtime code).
3. It does not require changing existing runtime path assumptions.
4. If it describes deployment/test behavior, verify it matches current workflow/test outputs.
