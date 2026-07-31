# Demo Security Posture Component

A reusable Okta Demo Platform component that hardens a demonstration's Auth0 tenant against **account takeover** the moment it's attached. It enables breached-password detection, brute-force protection, and adaptive MFA through the Auth0 Management API.

---

## The problem it solves

Account takeover is the top-of-mind fear for anyone evaluating a customer-identity platform. Attackers take credentials leaked in other breaches and run **credential-stuffing** attacks against login, and reused passwords mean a meaningful share of those attempts succeed. The result is fraud, chargebacks, support cost, and brand damage.

When a Solution Engineer demos Auth0 to a security-conscious prospect, a default demo tenant doesn't *show* that protection; the SE has to describe it. This component makes it concrete. With one attach, the demo tenant is visibly hardened, so the SE can say *"here's your login, protected out of the box against the exact attacks you're worried about"* and show it rather than assert it.

The detection logic isn't something the customer builds. It's Auth0's engine: a continuously-updated breach database and a risk engine. This component just **enables** it. That is the value proposition: enterprise-grade protection as configuration, not a security-engineering project.

---

## How it works

The component is a webhook the Demo Platform invokes when it's attached to a demonstration:

```
POST /webhook
  1. validate the payload
  2. exchange the tenant's M2M credentials for a Management API token   (OAuth client-credentials grant)
  3. apply the security posture via the Management API                  (attack protection + MFA)
  4. return 204 No Content
```

The tenant's admin credentials arrive in the payload (`idp.management_credentials`). The component holds no secrets of its own.

---

## What it configures, and why

| Control | What it defends against | Notes |
|---|---|---|
| **Breached Password Detection** | Credential stuffing with leaked passwords (the #1 ATO vector) | Blocks logins using known-breached credentials |
| **Brute-Force Protection** | Repeated guessing against a single account | Idempotent, safe to enforce even if already on |
| **Adaptive MFA** | Account takeover generally, without punishing legitimate users | Risk-based: only challenges *risky* logins |

**Adaptive MFA is the deliberate design choice.** Always-on MFA is the blunt instrument. It hardens security but adds friction to every login, and friction costs conversions. Adaptive (risk-based) MFA only steps up when a login looks risky (new device, suspicious IP, breached credentials), so the vast majority of legitimate users are never challenged. This is the core trade-off in identity (security vs. friction/conversion), and adaptive MFA resolves it rather than compromising on it.

---

## Why Auth0 for this (honest positioning)

Auth0 isn't uniquely capable here; the mature CIAM category has largely converged on these protections. Where it wins is that you get a coordinated, best-in-class security stack as configuration, integrated at the identity layer (so it has the login context to make good decisions). The alternative is building and maintaining a breach database, a risk engine, and MFA yourself, which is a full-time security team's job and not most companies' core product. For a team that wants strong protection without building it, Auth0 is the fast, integrated answer. If a customer's real problem were extreme bot-fraud, a dedicated specialist would fit better; if they were deep in the Microsoft ecosystem and cost-driven, Entra is a legitimate alternative.

---

## Design decisions and trade-offs

- **Synchronous response (`204`), not async callback.** The work is a few fast, idempotent API calls, so the component completes it and returns `204`. If it grew long-running (many calls, external enrichment, retries) or the platform's webhook had a tight timeout, the right pattern would be: validate, return `202`, process on a queue or worker, then POST the result to the `event.callback`. Returning 204 synchronously is correct for a fast operation; the callback exists for long-running ones.
- **Configuration-driven via `component.settings`.** Behavior (which protections, whether MFA is adaptive) is read from the payload's `settings`, so the same component is reusable and tunable per demonstration. This is the SE's control surface, not hardcoded behavior.
- **Stateless and credential-less.** Credentials arrive per-request in the payload, are used transiently to obtain a Management token, and are never persisted or logged. The component scales horizontally with no shared state.
- **Idempotent.** It enforces a desired security posture. Re-running it, or running it on an already-hardened tenant, is a safe no-op, which makes it safe against webhook retries.
- **Centralized error handling.** All failures funnel to a single Express error handler for consistent responses and structured logging. It logs only safe fields, never secrets or tokens.
- **Standard-library URL parsing.** The tenant domain is derived from the payload's token endpoint using Node's built-in `URL` class rather than regex (brittle) or a dependency (unnecessary), so the component self-configures for any tenant.
- **Minimal dependencies.** `express` and `axios` only. Tests use Node's built-in test runner.

---

## How a Solution Engineer uses it

The SE never runs this code. In the Demo Platform, they add this component to a demonstration from the component catalog, optionally set which protections they want (via `settings`), and the platform fires the `attach` webhook to this endpoint with that demo's tenant credentials and the SE's chosen settings. The component hardens the tenant and returns `204`. It is self-service, and reusable across every prospect. A natural companion is a `detach` handler that reverses the changes when the demo is torn down.

---

## Scaling considerations

- **Stateless**, so it scales horizontally behind a load balancer.
- **Token caching.** At volume, cache the Management token per tenant (tokens are valid ~24h) to cut token-endpoint round-trips.
- **Rate limits.** The Auth0 Management API is rate-limited, so under burst, requests should back off and queue.
- **Bursts.** A queue in front of the worker smooths spikes so Auth0 is never hammered and no attach event is dropped.

---

## Security considerations

- **Authenticate the webhook.** This endpoint receives admin credentials, so in production the caller should be verified (a signed webhook or shared secret) so it can't be triggered by an arbitrary party. This is the top hardening step beyond the challenge scope.
- **Least privilege.** The M2M application should hold only the scopes it uses (`update:attack_protection`, `update:guardian_factors`, `update:mfa_policies`), not full admin.
- **No secret logging.** Credentials and tokens are never written to logs.

---

## Testing

- **Unit tests** on the URL-derivation logic (the most bug-prone piece), with no mocking required.
- **Route contract tests** verifying `400` on a malformed payload (no Auth0 calls needed).
- Run with the built-in Node test runner: `npm test`.
- Natural next layer: happy-path (`204`) and error-path (`502`) tests with the Auth0 client mocked, so tests never touch the live API.

---

## What I'd build with more time

- A `detach` handler to cleanly reverse the posture when a demonstration is torn down.
- Webhook authentication (signature verification).
- Async processing via a queue for long-running or high-volume scenarios, reporting status to `event.callback`.
- A demo scenario that shows a breached login being *blocked* live, so the SE can prove the protection to the prospect rather than assert it.
- Broader test coverage (mocked happy and error paths) and payload schema validation.

---

## Getting started

**Prerequisites:** Node 18+, and an Auth0 tenant with a Machine-to-Machine application authorized for the Management API with the scopes `update:attack_protection`, `update:guardian_factors`, and `update:mfa_policies`.

```bash
npm install
npm start            # starts the webhook on PORT (default 3000)
npm test             # runs the test suite
```

Trigger it with a payload shaped like `sample-payload.example.json` (supply your tenant's M2M credentials):

```bash
curl -i -X POST localhost:3000/webhook \
  -H "Content-Type: application/json" \
  -d @sample-payload.json
```

A successful run returns `204 No Content` and applies the security posture to the tenant. Configure which controls run via the payload's `component.settings` (`breachedPasswords`, `bruteForce`, `adaptiveMfa`), all of which default to `true`.
