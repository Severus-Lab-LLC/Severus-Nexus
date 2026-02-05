# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2025-02-05

### Added

- Initial public release.
- **SeverusNexus** gateway: unified entry point for adding and using multiple API providers.
- **OpenAPI/Swagger** support: load specs from URL or object; methods generated at runtime from operations.
- **Config-driven provider**: define APIs in YAML/JSON with endpoints; auto-generated methods.
- **Generic provider**: quick integration for any REST API with `callGet`, `callPost`, etc.
- **Authentication**: API Key, Bearer, Basic, OAuth2, and custom strategies.
- **Credential stores**: in-memory, encrypted file, and environment variable-based.
- **Rate limiting**: token bucket algorithm.
- **Retry logic**: exponential backoff and configurable retryable statuses.
- **CLI**: `api-gateway` with commands `add`, `apply`, `list`, `generate-types`.
- Full **TypeScript** types and declaration maps.

[1.0.0]: https://github.com/Severus-Lab-LLC/Severus-Nexus/releases/tag/v1.0.0
