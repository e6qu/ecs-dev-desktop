# STATUS.md — ecs-dev-desktop

## Shauth provider logout

Scaleway deployed security refresh #295 at `56ee0d3006f1`. The deployment
validator then reached the local signed-out page but observed the previous
workspace tab restart Shauth sign-in. A background refresh now sends an open workspace to its
signed-out page after provider revocation. Explicit navigation retains
ordinary OpenID Connect entry. The browser regression exercises both tabs.

## November security and CI refresh

The security scan found critical Next.js 16.4.0 advisories and editor sanitizer advisories in DOMPurify 3.4.15. PR #295 updated them to Next.js 16.4.6 and DOMPurify 3.5.0 and fixed the Shauth sign-in icon. The initial repair passed the full build, unit, lint, dead-code, and duplication checks. The dependency freshness run then reported stale npm, Terraform, workspace toolchain, extension, and image pins. The branch refreshed those dependencies and locked AWS provider 6.74.0 for Linux amd64 and both macOS architectures. The full dependency freshness gate, frozen Node install, Terraform validation, and seven registry index checks passed locally. The security release merged and reached the Scaleway control plane.

## Sign-in page repair

The shared-deployment browser gate identified a request for the nonexistent external `authjs.dev/img/providers/shauth.svg` icon on the built-in Auth.js sign-in page. The Shauth provider now explicitly omits that icon and retains the labeled sign-in control. The icon repair reached the Scaleway deployment.

> Current project snapshot. Durable history lives in git and [WHAT_WE_DID.md](WHAT_WE_DID.md).

**Last updated:** 2026-11-29

## Current branch

The `chore/typescript-7-oxlint` branch moved every package to TypeScript 7.0.2
and replaced ESLint and typescript-eslint with oxlint 1.87.0, whose type-aware
rules run through oxlint-tsgolint 7.0.2003 on the TypeScript 7 checker. Every
package build, `next build`, the unit tier, `knip`, `jscpd`, `check-deps` and the
new lint passed. The one typescript-eslint rule oxlint lacks,
`no-unsafe-enum-assignment`, is recorded in WHAT_WE_DID.md.

## Earlier branch (git SSH keys)

The `feat/git-ssh-keys` branch answered "why don't repositories clone in the dev
environment?" and gave users a way to clone private repositories there. The dev
control plane carried the encrypted store key but neither a GitHub App nor the
GitHub OAuth pair, so no session could ever hold a git token; the launcher still
offered a "Connect GitHub" button that returned a 500. The deployment's git access
became a pure function of configuration (`gitIntegrationFromEnv`), reported on the
admin Health board as a `git-integration` row (live-checked for a GitHub App),
shown honestly in the launcher, answered as a `409` by the connect route, and
documented under _Git access for sessions_.

Users gained platform-generated GitHub SSH keys: named ed25519 keypairs generated
server-side (ssh2, injected as a port), stored with the private half AES-256-GCM
encrypted under `EDD_TOKEN_ENC_KEY`, listed and deleted under Settings → SSH keys
with a copy-public-key control, and delivered into the owner's workspaces at every
boot over the agent's HMAC channel into container-local `/run/edd/ssh` (never the
volume) with an `ssh_config` block for the git host, its published host keys pinned
in `known_hosts`, and an `Include` in `~/.ssh/config`. The launcher accepted
`git@host:path` and `ssh://` clone URLs; the create-time repository check probed
SSH remotes by running `git-upload-pack` over ssh2 with each of the owner's keys in
turn (deploy keys are per-repository), reusing the pkt-line parser now in
`@edd/core`. Verified against real GitHub: an unregistered key was refused with the
key named, a temporary deploy key read the target repository, and a workspace
container offered the delivered key with GitHub's host key verified. The catalog
list cache gained invalidation on every catalog write, so a just-added base image
appears in the launcher immediately.

## Previous branch (merged as #274)

The `fix/repo-validation-and-a11y` branch made session creation refuse a
repository that cannot be cloned, and made the portal's light theme pass a
whole-portal WCAG 2.2 AA audit. Creating a workspace from a public repository
URL that did not exist (`e6qu/pos3q`, a typo for `e6qu/pos3ql`) had produced a
booting session whose only diagnostic was git's `could not read Username` and a
misleading `404` from the credential broker. The create request now asks the git
host for the repository's ref advertisement with the credential the workspace
will use, and answers a `422` naming the URL, the missing branch or tag, or the
unreachable host; the launcher shows that message and creates nothing. The
credential broker answers an empty `204` for an owner with no linked account,
and the in-workspace helper explains that case instead of reporting a broker
failure. The public-URL launcher mode accepted any HTTPS git host instead of a
hardcoded `github.com`.

The light theme had rendered the sticky top bar with the dark theme's literal
background under dark text, and the green accent under white text at 3.3:1. The
chrome, focus halo, chip/code surfaces, and notice text became theme tokens, the
light accent became a deep leaf green that clears 4.5:1 as text and under white
ink, and a new axe-core sweep audited every route in both colour schemes. The
editor proxy answered OpenVSCode's two always-missing `vsda` asset requests
itself, so workspace boot logs no longer carried two spurious `File not found`
errors per editor open. Dependencies advanced to their latest age-eligible
versions (Vitest 5, Playwright 1.63, Next 16.3.4, the AWS SDK clients, and the
Terraform AWS provider lock across all three platforms), and the three `void`
no-ops the newer typescript-eslint flagged were removed at their root.

## Earlier branch

The `fix/shauth-sso-terminal-contract` branch completed the ECS Dev Desktop
relying-party contract for Shauth and the real browser terminal. Direct entry and
catalog launch used standard OpenID Connect, application logout ended the Shauth
session, and the browser returned to the persistent ECS Dev Desktop `/signed-out`
page through the app-owned `/auth/shauth/logout/complete` bridge with an explicit
`Sign in with Shauth` control. The bridge ignored request query parameters and
could not select a destination. Invalid local credentials returned to the login
page instead of surfacing a production HTTP 500.

The Shauth release-validator boundary stayed deployment-neutral. ECS Dev Desktop
exposed its immutable source revision and build time through `/api/healthz`, used
`/auth/validation` as its authenticated validation page, and used `/signed-out` as its
stable signed-out page. Shauth validator credentials were absent from the
application runtime and were rejected through Basic auth, bearer/API-key auth,
development identity headers and cookies, and the local-account form. Only a
real exact-issuer Shauth OpenID Connect exchange established an application
session. The real provider bootstrap password was injected only into Shauth and
the isolated browser validator, while Terraform rejected every Shauth bootstrap
or validator variable from both the plain and secret control-plane environments.

The first-party Monaco terminal gained explicit tab-close signaling and terminated
the complete PTY process group. The browser test typed commands into two real PTYs,
observed both shells, closed one tab, verified that its shell exited, and then
proved stop/wake storage persistence. The general end-to-end job installed its
pinned Chromium runtime before that browser lifecycle and preserved the primary
startup error during cleanup. The live simulator harness selected
`host.containers.internal` on Podman and `host.docker.internal` on Docker, fixing
idle-agent heartbeat and SSH authorization reachability in nested awsvpc tasks.

Every GitHub Actions job had an explicit timeout of at most 15 minutes. Long
end-to-end, Terraform-simulator, and golden-image work was split into bounded
matrix jobs without weakening the real acceptance surfaces. Fixture-package
retention streamed paginated GitHub API rows through the current GitHub CLI
instead of combining its mutually exclusive `--slurp` and `--jq` options. The
workspace base and omnibus fixtures ran as separate exact run-scoped GitHub
Container Registry publications while the simulator fixture remained independent;
the measured jobs completed in 5m17s and 12m12s. One shared POSIX-shell retention
helper kept the newest 20 versions of each package and retried only bounded,
idempotent transient GitHub API failures.

## Verified state

- The portal Chromium suite passed 94/94 (settings key generate/copy/remove, launcher honesty and SSH-key hint, health board `git-integration` row) and the 60-audit accessibility sweep stayed green with the new UI.
- Integration: the key service against DynamoDB proved OpenSSH derives the stored public key from the delivered private half (`ssh-keygen -y`); the broker and user routes passed 9/9; the create route 9/9 including an ssh:// refusal without keys.
- Real GitHub over SSH: unknown key → refused naming the key; a temporary read-only deploy key → ref advertisement (then removed); the workspace base image offered the delivered key with GitHub's published host key pinned.

- The 60-audit accessibility sweep (30 routes × light/dark, WCAG 2.2 AA via axe-core) passed, and the complete Chromium portal suite passed 92/92 including the new repository-refusal flow.
- The create-route integration suite passed 8/8 against DynamoDB on the simulator, with a TLS git-host fixture proving the reachable, missing-ref, not-found, and unreachable outcomes; the credential broker suite passed 5/5 with the `204` contract.
- The probe answered correctly against real GitHub for the reported URL (`e6qu/pos3q` refused, `e6qu/pos3ql` and `e6qu/ecs-dev-desktop` accepted, a missing ref named).
- The in-workspace credential helper was exercised under `sh`, `bash`, and `zsh` against a broker answering 200, 204, 404, and 500, and passed ShellCheck.
- Repository lint (typescript-eslint 8.69), all 38 unit-tier tasks, and the web production build passed after the dependency bumps.

- The real Shauth, Ory Hydra, PostgreSQL, DynamoDB, production Next.js, Sockerless AWS simulator, and Chromium contract passed against merged Shauth commit `08f5a78fb8b159fcbfe8317f24f430dbdfd3ed56`.
- Direct entry, catalog launch, silent SSO reuse, `/me`, relying-party logout, provider global logout, Back-Channel Logout revocation, and fail-closed re-entry passed in one browser lifecycle.
- The app-owned completion bridge returned only to Shauth's issuer-origin completion endpoint; hostile query parameters and a consumed-correlation replay remained on Shauth's safe signed-out page.
- The sentinel Shauth validator credential failed every ECS Dev Desktop local credential shape; exact-issuer OpenID Connect succeeded.
- The 13-file container-mode Sockerless AWS simulator suite passed 37/37 tests, including browser terminal input, PTY teardown, IDE bridges, SSH, heartbeats, snapshots, wake, and ECS lifecycle.
- Every production-web process started by the container-mode and portal Playwright suites received the exact checked-out Git revision when no deployment revision was supplied, while explicit deployment revisions remained authoritative. Config-level regression coverage kept both Playwright production-server launchers on the shared release-environment contract.
- The complete Chromium portal suite passed 31/31 tests, including stable sign-out plus WCAG contrast in light and dark mode.
- Language-variant image tests and GitHub App tests no longer reported skipped success when their required images or coordinates were absent.
- Repository lint, unit/integration tests, production build, formatting, ShellCheck, and pre-commit checks passed.
- Monaco Editor `0.56.0` was current in both consumers; the first-party editor and demo used its canonical export paths and production bundles contained their real editor, JSON, and TypeScript worker assets.

## Deployment boundary

The private `e6qu/infra` repository remained the sole deployment owner. Shauth's
application-registration schema had merged, and Infra retained responsibility for adding the opaque release revision,
`https://app.edd.dev.e6qu.dev/auth/validation` validation URL, and
`https://app.edd.dev.e6qu.dev/signed-out` signed-out URL, and registering
`https://app.edd.dev.e6qu.dev/auth/shauth/logout/complete` as the sole
post-logout redirect after both application contracts merged.

## Durable invariants

- ECS Dev Desktop used standard OpenID Connect coordinates and had no Shauth deployment-platform knowledge.
- Validator credentials authenticated only to Shauth and never appeared in ECS Dev Desktop configuration, environment, cookies, or application auth paths.
- Cross-origin authorization and logout transitions used full-document navigation, never React Server Component or client data fetching.
- Sign-out from ECS Dev Desktop ended the shared Shauth session and returned to ECS Dev Desktop, not to the provider portal.
- Browser terminal acceptance required real keystrokes, real PTYs, observable process teardown, and persistent storage across stop/wake.
- Cloud resources remained the source of truth; simulators differed only by endpoint coordinates.
- Missing tools, images, or credentials failed required tests instead of producing skipped green results.
- One branch and one pull request remained active at a time; the user merged pull requests.
- Every noticed defect was fixed or recorded in [BUGS.md](BUGS.md).
