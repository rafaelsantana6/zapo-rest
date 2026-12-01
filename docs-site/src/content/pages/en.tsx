import { InteractiveMessagesGuide, InteractiveWebhookGuide, InteractiveDesignRow } from '../interactive-messages'
import { Callout } from '../../components/Callout'
import { CodeBlock } from '../../components/CodeBlock'
import { ExternalLink } from '../../components/ExternalLink'
import type { GuidePage } from './types'

export const GUIDE_PAGES: Record<string, GuidePage> = {
  intro: {
    title: 'zapo-rest',
    description: 'Multi-session REST API for WhatsApp (zapo-js) — messages, media, webhooks, VoIP and dashboard.',
    body: (
      <>
        <p>
          <strong>zapo-rest</strong> is a multi-session HTTP API built on{' '}
          <a href="https://zapo.to" target="_blank" rel="noreferrer">
            zapo-js
          </a>
          : each <em>instance</em> is a linked WhatsApp device with its own lifecycle (QR/pairing → open → messages →
          calls).
        </p>

        <Callout title="Two documentation layers">
          <ul>
            <li>
              <strong>This guide</strong> (<code>/guide</code>) — context, flows, examples and a narrative reference for{' '}
              <em>all</em> endpoints.
            </li>
            <li>
              <ExternalLink href="/docs">Scalar</ExternalLink> — interactive OpenAPI (Try it out) generated from Fastify
              + Zod routes. JSON at <ExternalLink href="/docs/json">/docs/json</ExternalLink>.
            </li>
            <li>
              <strong>Source</strong> —{' '}
              <a href="https://github.com/rafaelsantana6/zapo-rest" target="_blank" rel="noreferrer">
                github.com/rafaelsantana6/zapo-rest
              </a>{' '}
              (stars, issues, releases, Docker).
            </li>
          </ul>
        </Callout>

        <h2 id="capabilities">What the API covers</h2>
        <ul>
          <li>
            <strong>Instances</strong> — create/connect/QR/pairing-code/restart/logout, admin vs instance API keys; dual
            paths (named or short form with instance key)
          </li>
          <li>
            <strong>Messages</strong> — text, reply, image, video, audio/PTT, document, sticker, location, poll, react,
            edit, revoke, contact, forward, star
          </li>
          <li>
            <strong>Chats & store</strong> — Postgres listing, history-sync, read/archive/unread, reconcile LID→PN
          </li>
          <li>
            <strong>Contacts / JID / LID</strong> — resolve, check (batch), blocklist, profile picture, about
          </li>
          <li>
            <strong>Media</strong> — download by messageId, S3/local storage, getBase64 endpoint
          </li>
          <li>
            <strong>Presence</strong> — available/unavailable, composing/recording, subscribe
          </li>
          <li>
            <strong>Multi-config webhooks</strong> — HMAC, retries, outbox; message / any / inbound, calls, presence…
          </li>
          <li>
            <strong>Realtime SSE</strong> — <code>GET /v1/events</code> (server → client)
          </li>
          <li>
            <strong>VoIP</strong> — control plane <code>/v1/voip</code> + PCM stream + WAV recording
          </li>
          <li>
            <strong>Groups, labels, privacy, profile, status/stories, business profiles</strong>
          </li>
        </ul>

        <h2 id="stack">Stack</h2>
        <table>
          <thead>
            <tr>
              <th>Layer</th>
              <th>Technology</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>HTTP</td>
              <td>Fastify 5 + Zod (type provider) + OpenAPI 3.1</td>
            </tr>
            <tr>
              <td>WhatsApp</td>
              <td>zapo-js multi-session + @zapo-js/voip + media-utils</td>
            </tr>
            <tr>
              <td>Persistence</td>
              <td>Postgres (projections + mailbox_*) · optional Redis</td>
            </tr>
            <tr>
              <td>Media</td>
              <td>
                Local or S3/MinIO/R2 with <strong>CAS</strong> (SHA-256 dedup per instance)
              </td>
            </tr>
            <tr>
              <td>UI</td>
              <td>React dashboard + this Tailwind guide</td>
            </tr>
          </tbody>
        </table>

        <Callout title="Design advantages (summary)">
          <p>You do not need to open another file to see what makes this gateway different:</p>
          <ul>
            <li>
              <strong>Media CAS</strong> — same file (forward/sticker) stored once per instance
            </li>
            <li>
              <strong>Rehydrate + 302</strong> — recoverable from WA; direct download from storage
            </li>
            <li>
              <strong>Outbox + HMAC</strong> — at-least-once webhooks, no double-fire
            </li>
            <li>
              <strong>SSE / WS for VoIP only</strong> · <strong>LID↔PN</strong> · healthcheck-friendly boot ·{' '}
              <strong>WAM</strong> wire parity (<code>WAM_ENABLED=false</code> to disable)
            </li>
          </ul>
          <p>
            Full table: <a href="/guide/why">Design advantages</a> · flows in{' '}
            <a href="/guide/architecture">Architecture</a>.
          </p>
        </Callout>

        <h2 id="links">Quick links</h2>
        <ul>
          <li>
            <a href="/guide/why">Design advantages (summary)</a>
          </li>
          <li>
            <a href="/guide/quickstart">Quickstart in 4 steps</a>
          </li>
          <li>
            <a href="/guide/architecture">Architecture and internal flows</a>
          </li>
          <li>
            <a href="/guide/api">Full endpoint catalog</a>
          </li>
          <li>
            <a href="https://github.com/rafaelsantana6/zapo-rest" target="_blank" rel="noreferrer">
              GitHub repository
            </a>
          </li>
          <li>
            <ExternalLink href="/docs">Open Scalar</ExternalLink>
          </li>
        </ul>
      </>
    ),
  },

  why: {
    title: 'Design advantages',
    description: 'Summary of decisions that cut cost and risk in production — readable without opening the repo.',
    body: (
      <>
        <p>
          These choices are <strong>intentional</strong>. The summary below is enough to evaluate the project; the repo
          file <code>docs/DESIGN-DECISIONS.md</code> is the long form for contributors.
        </p>

        <h2 id="glance">At a glance</h2>
        <ul>
          <li>
            <strong>Cheaper media</strong> — CAS (SHA-256 per instance); forwards/stickers do not multiply objects
          </li>
          <li>
            <strong>Recoverable media</strong> — if the object is missing, re-download from WhatsApp; an expired CDN
            blob (404/410) asks the sender to re-upload once
          </li>
          <li>
            <strong>Reliable webhooks</strong> — persist chat first, outbox + retry, HMAC, no double-fire
          </li>
          <li>
            <strong>Right realtime</strong> — SSE for app events; WebSocket only for VoIP
          </li>
          <li>
            <strong>Modern WA identity</strong> — LID ↔ PN map + reconcile (no split history)
          </li>
          <li>
            <strong>Ops-friendly boot</strong> — HTTP listens before long reconnect/reconcile (healthchecks stay green)
          </li>
          <li>
            <strong>WA Web wire parity</strong> — WAM telemetry on by default; set <code>WAM_ENABLED=false</code> to
            disable
          </li>
          <li>
            <strong>Instance from API key</strong> — with an instance key the name may be omitted from the URL; admin
            always supplies <code>:name</code>
          </li>
          <li>
            <strong>@handle and late group history</strong> — send to <code>@handle</code>; history shared after you
            join a group is imported (<code>HISTORY_GROUP_BUNDLES</code>, default on)
          </li>
          <li>
            <strong>Video on its own binary channel</strong> — H.264 frames never share the PCM socket; a lagging viewer
            drops to the next key frame instead of growing server memory or blocking audio
          </li>
          <li>
            Synced chat settings — successful actions and phone app-state update Postgres; mute expiration is reflected
            on reads.
          </li>
          <li>Durable action metadata preserves deletions and newer settings across mailbox imports/replays.</li>
          <li>
            {
              'Separate channel surface: new channel messages and mailbox channel threads are excluded from app_messages/chats and chat media downloads. Existing stored rows are retained. There is no local channel history/search: use the dedicated WhatsApp reads and renew temporary live subscriptions.'
            }
          </li>
          <li>
            <strong>Browser-owned call media</strong> — Remote mode removes the server media hop and codec/native peer
            requirement for those calls; private plans stay on the instance control WS.
          </li>
        </ul>

        <h2 id="table">Decision → benefit</h2>
        <table>
          <thead>
            <tr>
              <th>Decision</th>
              <th>Benefit</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>CAS</strong> <code>…/cas/sha256/…</code> per instance
              </td>
              <td>Lower object storage cost; stable object identity</td>
            </tr>
            <tr>
              <td>Rehydrate if object is missing</td>
              <td>Recoverable media without re-pairing; 404 only if WA cannot deliver</td>
            </tr>
            <tr>
              <td>Expired CDN blob (404/410) → one sender re-upload</td>
              <td>History media WhatsApp already dropped can still be fetched from the sender's phone</td>
            </tr>
            <tr>
              <td>302 + presign</td>
              <td>API is not a permanent bandwidth middleman</td>
            </tr>
            <tr>
              <td>
                Two-stage webhooks (<code>meta</code> → <code>stored</code>)
              </td>
              <td>
                Bots react early; stable file on <code>message.media.stored</code>
              </td>
            </tr>
            <tr>
              <td>
                Projection → <code>processed_events</code> → outbox
              </td>
              <td>Consistent store + side-effects without double delivery</td>
            </tr>
            <tr>
              <td>SSE for app / WS for VoIP only</td>
              <td>Simple contract; softphone without REST polling</td>
            </tr>
            <tr>
              <td>Header auth preferred</td>
              <td>Keys out of access logs / Referer</td>
            </tr>
            <tr>
              <td>Instance inferred from API key (dual routes)</td>
              <td>
                Named path always valid; short <code>/v1/…</code> and <code>/v1/instance/…</code> with instance key.
                Admin must pass <code>:name</code>
              </td>
            </tr>
            <tr>
              <td>
                Group history bundles (<code>HISTORY_GROUP_BUNDLES</code>, default on)
              </td>
              <td>
                History shared after you join is stored. A third party triggers the download — set false to skip it
              </td>
            </tr>
            <tr>
              <td>Per-session serial queue</td>
              <td>No races on upsert/ack/presence</td>
            </tr>
            <tr>
              <td>
                <code>lid_map</code> + reconcile
              </td>
              <td>Modern WA identity without duplicate threads</td>
            </tr>
            <tr>
              <td>
                <code>listen</code> before long WA boot
              </td>
              <td>Docker/Swarm healthchecks stay green during reconnect/reconcile</td>
            </tr>
            <tr>
              <td>
                <strong>WAM</strong> telemetry (<code>@zapo-js/wam</code>, default on)
              </td>
              <td>
                Emits WA Web <code>w:stats</code> batches for wire parity. Disable with <code>WAM_ENABLED=false</code>
              </td>
            </tr>
            <tr>
              <td>
                Video on a dedicated WS (<code>.../calls/:id/video</code>) + drop-until-keyframe
              </td>
              <td>Never blocks or slows down PCM; a lagging viewer drops frames until the next key frame</td>
            </tr>
            <InteractiveDesignRow locale="en" />
            <tr>
              <td>Chat settings projected from app-state</td>
              <td>
                Pin/mute/lock follow phone changes; timed mute expires on reads. Local-only deletion stays explicit.
              </td>
            </tr>
            <tr>
              <td>Chat action metadata</td>
              <td>Durable action metadata preserves deletions and newer settings across mailbox imports/replays.</td>
            </tr>
            <tr>
              <td>Channels — /v1/newsletters</td>
              <td>
                Channel traffic avoids hidden chat projections and chat media storage; history is read from WhatsApp
                directly.
              </td>
            </tr>
            <tr>
              <td>Browser-owned call media</td>
              <td>
                Remote mode removes the server media hop and codec/native peer requirement for those calls; private
                plans stay on the instance control WS. Revoked keys stop receiving plans (authorization on every
                delivery).
              </td>
            </tr>
          </tbody>
        </table>

        <h2 id="next">Go deeper</h2>
        <ul>
          <li>
            <a href="/guide/architecture">Architecture</a> — queues, projections, diagram
          </li>
          <li>
            <a href="/guide/media">Media</a> — CAS, rehydrate, 302
          </li>
          <li>
            <a href="/guide/webhooks">Webhooks</a> — outbox, HMAC, events
          </li>
          <li>
            <a href="/guide/realtime">SSE</a> — why not a general WebSocket
          </li>
        </ul>
      </>
    ),
  },

  quickstart: {
    title: 'Quickstart',
    description: 'From zero to first message and first webhook.',
    body: (
      <>
        <h2 id="env">1. Environment</h2>
        <p>
          Configure at least <code>ADMIN_API_KEY</code>, <code>DATABASE_URL</code> and start the API (Docker Compose or{' '}
          <code>pnpm dev</code>).
        </p>
        <CodeBlock
          language="bash"
          code={`export BASE=http://localhost:3000
export ADMIN_API_KEY=your-admin-key
export KEY=$ADMIN_API_KEY # or the instance key after create`}
        />

        <h2 id="create">2. Create and connect an instance</h2>
        <CodeBlock
          language="bash"
          code={`# Create (admin)
curl -s -X POST "$BASE/v1/instances" \\
 -H "X-Api-Key: $ADMIN_API_KEY" -H "content-type: application/json" \\
 -d '{"name":"sales-1","webhookUrl":"https://hooks.example.com/wa"}'

# Connect socket
curl -s -X POST "$BASE/v1/instances/sales-1/connect" \\
 -H "X-Api-Key: $ADMIN_API_KEY"

# QR (render the string as a QR in the client / dashboard)
curl -s "$BASE/v1/instances/sales-1/qr" -H "X-Api-Key: $ADMIN_API_KEY"`}
        />
        <p>
          Scan in WhatsApp → Linked devices. Alternative: pairing code with <code>POST.../pairing-code</code> and the
          SIM number.
        </p>

        <h2 id="send">3. Send text</h2>
        <CodeBlock
          language="bash"
          code={`# Admin or multi-tenant: named path
curl -s -X POST "$BASE/v1/instances/sales-1/messages/text" \\
 -H "X-Api-Key: $ADMIN_API_KEY" -H "content-type: application/json" \\
 -d '{"to":"5511999999999","text":"Hello from zapo-rest 👋"}'

# Instance key: short form (name inferred from the key)
curl -s -X POST "$BASE/v1/messages/text" \\
 -H "X-Api-Key: $INSTANCE_API_KEY" -H "content-type: application/json" \\
 -d '{"to":"5511999999999","text":"Hello from zapo-rest 👋"}'`}
        />
        <p>
          With an <strong>instance key</strong> you may omit the name from the URL. With the <strong>admin key</strong>{' '}
          the name is required. Details in <a href="/guide/auth#scope">Authentication → Instance scope</a>.
        </p>

        <h2 id="listen">4. Listen to events</h2>
        <ul>
          <li>
            <strong>HTTP webhook</strong> — set on create or via <code>POST.../webhooks</code> (multi-config).
          </li>
          <li>
            <strong>SSE</strong> — <code>GET /v1/events?instance=sales-1</code> with <code>X-Api-Key</code> header
            (avoid <code>?apiKey=</code> in the URL)
          </li>
        </ul>
        <Callout tone="tip" title="Dashboard">
          With the dashboard built, open the host root, sign in with the same API key and use the floating softphone +
          full chat. Its <strong>Áudio/vídeo</strong> tab picks and tests the camera (preview + the call's own H.264
          encoder, naming the reason when it cannot open); during a call there are <strong>Trocar câmera</strong>{' '}
          (switch camera), <strong>Tela</strong> (screen share) and a line showing what is being sent. Camera and screen
          need HTTPS or <code>localhost</code>.
        </Callout>
      </>
    ),
  },

  architecture: {
    title: 'Architecture',
    description: 'Components, message flow and consistency guarantees.',
    body: (
      <>
        <h2 id="overview">Overview</h2>
        <CodeBlock
          language="text"
          code={`┌─────────────┐     ┌──────────────────────────────────────────┐
│ Clients     │     │ zapo-rest                                │
│ Dashboard   │────▶│ Fastify routes — Auth (admin|instance)   │
│ Softphone   │     │                   │                      │
│ Integrators │     │                   ▼                      │
└─────────────┘     │ InstanceManager (per-session queues)     │
                    │                   │                      │
  SSE /events       │                   ▼                      │
  WS /voip          │  zapo-js client ◄── WhatsApp             │
  WS stream         │                   │                      │
                    │                   ▼                      │
                    │  Event processor → Postgres projections  │
                    │                   │ media storage        │
                    │                   ▼                      │
                    │  Webhook outbox (HMAC, retries)          │
                    │  RealtimeBus → SSE /v1/events            │
                    └──────────────────────────────────────────┘`}
        />

        <h2 id="session-queue">Per-session queue</h2>
        <p>
          Each instance processes WhatsApp events in series (<em>session queue</em>) to avoid races on message upsert,
          ack and presence. Side-effects (webhook, WS broadcast) run <strong>after</strong> the idempotent upsert{' '}
          <code>(instance, message_id)</code>.
        </p>

        <h2 id="l1-cache">L1 store cache (optional)</h2>
        <p>
          <code>STORE_L1_CACHE=true</code> (default <code>false</code>) puts an in-process read cache in front of the
          Postgres-backed Signal session, identity, sender-key, and privacy-token rows, cutting Postgres reads on the
          decrypt/encrypt hot path. <code>STORE_L1_IDLE_TTL_SECONDS</code> (default <code>1800</code>, <code>0</code> =
          only the size cap evicts) keeps a long-lived process from holding every peer seen since boot. Safe only with a
          single process or sticky sessions per instance — the same deployment constraint live WA sessions already have.
        </p>

        <h2 id="projections">Postgres projections</h2>
        <ul>
          <li>
            <code>messages</code> / mailbox — history queryable via chats API
          </li>
          <li>
            <code>chats</code> — threads with unread, last message, LID/PN merge
          </li>
          <li>
            <code>contacts</code>, <code>lid_map</code>, <code>labels</code>, <code>calls</code>
          </li>
          <li>
            <code>processed_events</code> — protocol event dedupe
          </li>
          <li>
            <code>webhook_outbox</code> — at-least-once delivery with retry policy
          </li>
        </ul>

        <h2 id="lid-pn">LID vs Phone Number (PN)</h2>
        <p>
          Modern WhatsApp uses <code>@lid</code> identifiers in addition to <code>@s.whatsapp.net</code>. The API
          prefers storing PN when mapped, keeps <code>lid_map</code>, expands aliases on presence/subscribe and offers{' '}
          <code>POST.../chats/reconcile-lids</code> to merge duplicates.
        </p>

        <h2 id="media-flow">Media flow</h2>
        <ol>
          <li>
            Inbound with media → optional auto-download (<code>MEDIA_AUTO_DOWNLOAD</code>)
          </li>
          <li>
            <strong>Content-addressed</strong> (CAS) write → if the object already exists, <code>deduped</code> (no
            rewrite)
          </li>
          <li>
            GET <code>.../messages/:id/media</code> prefers a <strong>302</strong> to storage; if missing, re-download
            from WhatsApp and re-store. A CDN 404/410 asks the sender to re-upload once before giving up
          </li>
        </ol>

        <h2 id="design-choices">Design decisions (benefits)</h2>
        <p>
          Full summary on <a href="/guide/why">Design advantages</a> (no need to open the repo). Intentional choices —
          not framework fashion. Contributor canonical: <code>docs/DESIGN-DECISIONS.md</code>.
        </p>
        <table>
          <thead>
            <tr>
              <th>Decision</th>
              <th>Benefit</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>CAS</strong> <code>…/cas/sha256/…</code> per instance
              </td>
              <td>Lower object storage cost; forwards/stickers do not multiply objects</td>
            </tr>
            <tr>
              <td>Rehydrate if object is missing</td>
              <td>Recoverable media without re-pairing; 404 only if WA cannot deliver</td>
            </tr>
            <tr>
              <td>Expired CDN blob (404/410) → one sender re-upload</td>
              <td>History media WhatsApp already dropped can still be fetched from the sender's phone</td>
            </tr>
            <tr>
              <td>302 + presign</td>
              <td>API is not a permanent bandwidth middleman</td>
            </tr>
            <tr>
              <td>
                Two-stage webhooks (<code>meta</code> → <code>stored</code>)
              </td>
              <td>
                Bots can react early and fetch a stable file on <code>message.media.stored</code>
              </td>
            </tr>
            <tr>
              <td>
                Persist projection → claim <code>processed_events</code> → outbox
              </td>
              <td>Consistent store + side-effects without double delivery</td>
            </tr>
            <tr>
              <td>SSE for app / WS for VoIP only</td>
              <td>Simple contract; softphone without REST polling</td>
            </tr>
            <tr>
              <td>Header auth preferred</td>
              <td>Keys out of access logs / Referer</td>
            </tr>
            <tr>
              <td>Instance inferred from API key (dual routes)</td>
              <td>
                Named path always valid; short <code>/v1/…</code> and <code>/v1/instance/…</code> with instance key.
                Admin must pass <code>:name</code>
              </td>
            </tr>
            <tr>
              <td>
                Group history bundles (<code>HISTORY_GROUP_BUNDLES</code>, default on)
              </td>
              <td>
                History shared after you join is stored. A third party triggers the download — set false to skip it
              </td>
            </tr>
            <tr>
              <td>Per-session serial queue</td>
              <td>No races on upsert/ack/presence</td>
            </tr>
            <tr>
              <td>
                <code>lid_map</code> + reconcile
              </td>
              <td>Modern WA identity without duplicate threads</td>
            </tr>
            <tr>
              <td>
                <code>listen</code> before long WA boot
              </td>
              <td>Docker/Swarm healthchecks stay green during reconnect/reconcile</td>
            </tr>
            <tr>
              <td>
                <strong>WAM</strong> (<code>@zapo-js/wam</code>, default on)
              </td>
              <td>
                Client-side <code>w:stats</code> like a real WA Web tab. <code>WAM_ENABLED=false</code> turns it off
              </td>
            </tr>
          </tbody>
        </table>

        <h2 id="wam">WAM telemetry (session wire parity)</h2>
        <p>
          Real WhatsApp Web tabs send analytics batches on the <code>w:stats</code> channel. zapo-rest attaches the
          upstream plugin <code>@zapo-js/wam</code> on every session <strong>by default</strong> so headless
          multi-session clients look closer to a browser tab on the wire (protocol events + synthetic UI telemetry).
        </p>
        <ul>
          <li>
            <strong>Not</strong> your application metrics, logs, or OpenAPI surface
          </li>
          <li>
            Does <strong>not</strong> change REST, SSE, media, or VoIP behaviour
          </li>
          <li>
            <strong>Enabled by default</strong> (<code>WAM_ENABLED=true</code> when unset)
          </li>
          <li>
            Disable: set <code>WAM_ENABLED=false</code> and restart the API process
          </li>
        </ul>
        <p>
          Upstream guide:{' '}
          <a href="https://zapo.to/guides/wam" rel="noreferrer" target="_blank">
            zapo.to/guides/wam
          </a>
          .
        </p>

        <h2 id="voip-arch">VoIP on three channels</h2>
        <table>
          <thead>
            <tr>
              <th>Channel</th>
              <th>URL</th>
              <th>Content</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Signaling</td>
              <td>
                <code>/v1/voip</code>
              </td>
              <td>JSON: start/accept/end/mute + push call:offer/state/ended</td>
            </tr>
            <tr>
              <td>Media (audio)</td>
              <td>
                <code>.../calls/:id/stream</code>
              </td>
              <td>PCM Float32 LE mono @ 16 kHz (binary frames)</td>
            </tr>
            <tr>
              <td>Media (video)</td>
              <td>
                <code>.../calls/:id/video</code>
              </td>
              <td>
                H.264 Annex-B, 12-byte binary header, one <code>streamId</code> per sender
              </td>
            </tr>
          </tbody>
        </table>
        <p>REST call endpoints still exist (compat), but the softphone does not poll — only control WS.</p>
      </>
    ),
  },

  concepts: {
    title: 'Concepts & entities',
    description: 'Mental model of entities exposed by the API.',
    body: (
      <>
        <h2 id="instance">Instance</h2>
        <p>
          A named WhatsApp session. Main fields: <code>name</code> (stable sessionId), <code>apiKey</code>,{' '}
          <code>status</code>, <code>meJid</code>, legacy webhooks, <code>lastQr</code>.
        </p>
        <p>
          Status: <code>created</code> → <code>connecting</code> → <code>qr</code> / <code>pairing</code> →{' '}
          <code>open</code> · <code>close</code> · <code>logged_out</code>.
        </p>

        <h2 id="message">Message</h2>
        <p>
          Identified by <code>messageId</code> (stanza id) in the instance scope. Types: text, image, video, audio,
          document, sticker, location, poll, reaction, contact, etc. Acks: 0 pending · 1 server · 2 delivered · 3 read.
        </p>

        <h2 id="chat">Chat</h2>
        <p>
          Thread with a peer (1:1) or group. <code>chatId</code> is the JID (URL-encode <code>@</code>). LID and PN
          projections may both exist — reconcile unifies them.
        </p>

        <h2 id="call">Call</h2>
        <p>
          In-memory snapshot (ringing/active) + DB history. Important flags: <code>canAccept</code> (inbound ringing
          only), <code>isActive</code> (media connected), <code>direction</code>, optional recording.
        </p>

        <h2 id="webhook-cfg">Webhook config</h2>
        <p>
          Multi-config per instance: URL, event allow-list, HMAC key, retries (linear/exponential/constant), custom
          headers, enabled.
        </p>

        <h2 id="actor">Actor (auth)</h2>
        <ul>
          <li>
            <code>{`{ role: 'admin' }`}</code> — <code>ADMIN_API_KEY</code>
          </li>
          <li>
            <code>{`{ role: 'instance', instanceName }`}</code> — instance key
          </li>
        </ul>
      </>
    ),
  },

  auth: {
    title: 'Authentication',
    description: 'Admin key vs instance key, dual paths, headers, SSE and VoIP WebSocket.',
    body: (
      <>
        <h2 id="keys">Two key types</h2>
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Source</th>
              <th>Scope</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>Admin</strong>
              </td>
              <td>
                env <code>ADMIN_API_KEY</code>
              </td>
              <td>All instances + create/list/delete/rotate</td>
            </tr>
            <tr>
              <td>
                <strong>Instance</strong>
              </td>
              <td>
                instance <code>apiKey</code> field (always on GET)
              </td>
              <td>Only that instance</td>
            </tr>
          </tbody>
        </table>

        <h2 id="headers">How to send</h2>
        <CodeBlock language="http" code={`X-Api-Key: <your-key>\n\n# or\nAuthorization: Bearer <your-key>`} />
        <p>
          Routes <code>/v1/*</code> require a key. Public: <code>GET /health</code>, <code>GET /ready</code>, OpenAPI UI
          at <code>/docs</code>, this guide at <code>/guide</code>.
        </p>

        <h2 id="scope">Instance scope (dual path)</h2>
        <p>
          Session-scoped routes accept <strong>two forms</strong>. Resolution is in <code>resolveInstanceName</code>: if
          the name is in the path, access is checked; if omitted, an instance key binds its own instance; admin without
          a name → <code>400</code>.
        </p>
        <table>
          <thead>
            <tr>
              <th>Who</th>
              <th>Path</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>Admin</strong>
              </td>
              <td>
                <strong>Always</strong> with a name: <code>/v1/instances/:name/...</code> (omit name → 400)
              </td>
            </tr>
            <tr>
              <td>
                <strong>Instance key</strong>
              </td>
              <td>
                Named <strong>or</strong> short form — instance is inferred from the API key
              </td>
            </tr>
          </tbody>
        </table>
        <p>
          <strong>Short form</strong> (instance key only):
        </p>
        <ul>
          <li>
            Resources: <code>/v1/messages/text</code>, <code>/v1/chats</code>, <code>/v1/contacts</code>, … (same as{' '}
            <code>/v1/instances/:name/...</code>)
          </li>
          <li>
            Lifecycle: <code>/v1/instance</code>, <code>/v1/instance/connect</code>, <code>/v1/instance/qr</code>, … —
            singular <code>instance</code> so it never collides with the admin collection <code>/v1/instances</code>
          </li>
        </ul>
        <CodeBlock
          language="bash"
          code={`# Admin — name required
curl -s -X POST "$BASE/v1/instances/sales-1/messages/text" \\
  -H "X-Api-Key: $ADMIN_API_KEY" -H "content-type: application/json" \\
  -d '{"to":"5511999999999","text":"hi"}'

# Instance key — named (still valid)
curl -s -X POST "$BASE/v1/instances/sales-1/messages/text" \\
  -H "X-Api-Key: $INSTANCE_API_KEY" -H "content-type: application/json" \\
  -d '{"to":"5511999999999","text":"hi"}'

# Instance key — short form
curl -s -X POST "$BASE/v1/messages/text" \\
  -H "X-Api-Key: $INSTANCE_API_KEY" -H "content-type: application/json" \\
  -d '{"to":"5511999999999","text":"hi"}'

# Short lifecycle
curl -s "$BASE/v1/instance" -H "X-Api-Key: $INSTANCE_API_KEY"
curl -s -X POST "$BASE/v1/instance/connect" -H "X-Api-Key: $INSTANCE_API_KEY"`}
        />

        <h2 id="stream-auth">SSE and WebSocket</h2>
        <ul>
          <li>
            <strong>SSE</strong> — prefer <code>fetch</code> with <code>X-Api-Key</code> header (dashboard does this).
            Avoid <code>?apiKey=</code> in the URL.
          </li>
          <li>
            <strong>WebSocket</strong> (VoIP <code>/v1/voip</code>, PCM stream) — browsers usually cannot send headers;
            query <code>?apiKey=</code> remains the practical fallback.
          </li>
        </ul>

        <h2 id="me">Discover the actor</h2>
        <CodeBlock
          language="bash"
          code={`curl -s "$BASE/v1/me" -H "X-Api-Key: $KEY"
# admin → { "role": "admin" }
# instance → { "role": "instance", "instance": {... } }`}
        />

        <Callout tone="warn" title="Production">
          Protect <code>/docs</code> and <code>/guide</code> with network ACL if the API is public. Instance keys are
          returned in plaintext on purpose (ops / dashboard) — treat them as secrets.
        </Callout>
      </>
    ),
  },

  instances: {
    title: 'Instances & pairing',
    description: 'Full lifecycle of a WhatsApp session.',
    body: (
      <>
        <h2 id="lifecycle">Lifecycle</h2>
        <ol>
          <li>
            <code>POST /v1/instances</code> (admin) → status <code>created</code> + apiKey
          </li>
          <li>
            <code>POST.../connect</code> → <code>connecting</code>
          </li>
          <li>
            QR: <code>GET.../qr</code> or <code>instance.qr</code> event · or pairing-code
          </li>
          <li>
            <code>open</code> → ready to send/receive · <code>meJid</code> set
          </li>
          <li>
            <code>disconnect</code> / <code>restart</code> / <code>DELETE</code> (logout)
          </li>
        </ol>

        <h2 id="pairing">Pairing code</h2>
        <CodeBlock
          language="bash"
          code={`curl -s -X POST "$BASE/v1/instances/sales-1/pairing-code" \\
 -H "X-Api-Key: $KEY" -H "content-type: application/json" \\
 -d '{"phone":"5511999999999"}'
# → { "code": "ABCD-EFGH", "phone": "5511999999999" }`}
        />

        <h2 id="rotate">Key rotation</h2>
        <p>
          <code>POST.../keys/rotate</code> invalidates the old key. Clients and webhooks using the instance key must
          update.
        </p>

        <h2 id="short-path">Short form (instance key)</h2>
        <p>
          With the instance’s own API key you may use singular <code>/v1/instance/...</code> instead of{' '}
          <code>/v1/instances/:name/...</code> — the name is inferred from the key. Admin must still pass the name. See{' '}
          <a href="/guide/auth#scope">Authentication</a>.
        </p>
        <CodeBlock
          language="bash"
          code={`curl -s "$BASE/v1/instance" -H "X-Api-Key: $INSTANCE_API_KEY"
curl -s -X POST "$BASE/v1/instance/connect" -H "X-Api-Key: $INSTANCE_API_KEY"
curl -s "$BASE/v1/instance/qr" -H "X-Api-Key: $INSTANCE_API_KEY"`}
        />

        <h2 id="endpoints">Endpoints</h2>
        <p>
          See reference: <a href="/guide/api/Instances">Instances</a>.
        </p>
      </>
    ),
  },

  messages: {
    title: 'Messages',
    description: 'Sending, types, acks and inbound events.',
    body: (
      <>
        <Callout title="Dual path">
          Paths below use relative <code>.../messages/…</code>. Full prefix: <code>/v1/instances/:name/messages/…</code>{' '}
          (admin or instance) or, with an instance key, <code>/v1/messages/…</code>. Details in{' '}
          <a href="/guide/auth#scope">Authentication</a>.
        </Callout>
        <h2 id="own-profile">Name and avatar (own profile)</h2>
        <p>
          Update the session’s WhatsApp <strong>push name</strong> and <strong>profile picture</strong>:
        </p>
        <CodeBlock
          language="bash"
          code={`# Display name (max 25 chars)
curl -s -X PUT "$BASE/v1/profile/name" \\
  -H "X-Api-Key: $INSTANCE_API_KEY" -H "content-type: application/json" \\
  -d '{"name":"Store Sales"}'

# JPEG avatar — public URL
curl -s -X PUT "$BASE/v1/profile/image" \\
  -H "X-Api-Key: $INSTANCE_API_KEY" -H "content-type: application/json" \\
  -d '{"mediaUrl":"https://cdn.example.com/avatar.jpg"}'

# Avatar — multipart upload (field file)
curl -s -X PUT "$BASE/v1/profile/image" -H "X-Api-Key: $INSTANCE_API_KEY" \\
  -F file=@./avatar.jpg

# Alias: /profile/picture · remove: DELETE /v1/profile/image

# Username (@handle). PIN is never returned.
curl -s "$BASE/v1/profile/username" -H "X-Api-Key: $INSTANCE_API_KEY"
curl -s -X PUT "$BASE/v1/profile/username" -H "X-Api-Key: $INSTANCE_API_KEY" \\
  -H "content-type: application/json" -d '{"username":"loja"}'
curl -s "$BASE/v1/profile/username/check?username=loja" -H "X-Api-Key: $INSTANCE_API_KEY"
curl -s -X POST "$BASE/v1/profile/username/resolve" -H "X-Api-Key: $INSTANCE_API_KEY" \\
  -H "content-type: application/json" -d '{"username":"@loja"}'`}
        />
        <p>
          Another device changing the handle emits <code>profile.username</code>. Send to <code>@handle</code> on any{' '}
          <code>to</code> field; <code>key-required</code> means retry as <code>@handle:1234</code>.
        </p>
        <Callout title="Media: URL · base64 · multipart">
          Avatar, media messages, status, and blast accept <strong>one</strong> source: <code>mediaUrl</code>,{' '}
          <code>mediaBase64</code> (JSON), or <code>multipart/form-data</code> upload field <code>file</code> (aliases:{' '}
          <code>media</code>, <code>audio</code>, …). Body/upload cap: env <code>MEDIA_UPLOAD_MAX_BYTES</code> (default
          100&nbsp;MiB; Fastify <code>bodyLimit</code> matches it). In Scalar (<code>/docs</code>), media routes default
          to <code>multipart/form-data</code> with a <code>file</code> picker (JSON still available). Profile/group
          photos: the server re-encodes PNG/WebP/etc. to compact JPEG (≤640px) before WhatsApp — avoids opaque 502s from
          bad format/size.
        </Callout>
        <h2 id="send-types">Send types</h2>
        <table>
          <thead>
            <tr>
              <th>Path</th>
              <th>Use</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>.../messages/text</code>
              </td>
              <td>Text + linkPreview + mentions</td>
            </tr>
            <tr>
              <td>
                <code>.../messages/reply</code>
              </td>
              <td>Quote by messageId</td>
            </tr>
            <tr>
              <td>
                <code>.../messages/image|video|audio|document|sticker</code>
              </td>
              <td>
                <code>mediaUrl</code> · <code>mediaBase64</code> · multipart <code>file</code>
              </td>
            </tr>
            <tr>
              <td>
                <code>.../messages/location|poll|contact</code>
              </td>
              <td>Structured</td>
            </tr>
            <tr>
              <td>
                <code>.../messages/react|edit|revoke|forward|star</code>
              </td>
              <td>Actions on existing messages</td>
            </tr>
          </tbody>
        </table>

        <h2 id="extended-message-types">Events, actions and additional media types</h2>
        <p>
          All routes below use POST with an instance key and return <code>{`{ id, result }`}</code>.
        </p>
        <h3 id="send-event">Create an event</h3>
        <p>
          <code>POST /v1/messages/event</code>
        </p>
        <p>
          ISO 8601 dates with timezone are converted to Unix seconds. <code>endTime</code> must be at or after{' '}
          <code>startTime</code>; invalid dates return 400. Also accepts <code>isCanceled</code>.
        </p>
        <CodeBlock
          language="json"
          code={`{
  "to": "120363000000000@g.us",
  "name": "Team sync",
  "description": "Weekly",
  "startTime": "2026-12-01T15:00:00Z",
  "endTime": "2026-12-01T16:00:00Z",
  "location": {
    "latitude": -23.5,
    "longitude": -46.6,
    "name": "HQ"
  },
  "joinLink": "https://meet.example.com/team",
  "extraGuestsAllowed": true,
  "isScheduleCall": false,
  "hasReminder": true,
  "reminderOffsetSec": 600
}`}
        />
        <h3 id="send-event-respond">Respond to an event</h3>
        <p>
          <code>POST /v1/messages/event/respond</code>
        </p>
        <p>
          Responses: <code>going</code>, <code>not_going</code> or <code>maybe</code>. The original must be stored in
          this instance and chat; the API recovers its author, <code>fromMe</code>, participant and 32-byte secret.
          Missing original: 404; unavailable secret/author: 409. Receive/sync the original first.
        </p>
        <CodeBlock
          language="json"
          code={`{
  "to": "120363000000000@g.us",
  "eventMessageId": "EVENT_ID",
  "response": "going",
  "extraGuestCount": 1
}`}
        />
        <h3 id="send-pin">Pin or unpin</h3>
        <p>
          <code>POST /v1/messages/pin</code>
        </p>
        <p>
          Use <code>pinned: false</code> to unpin. Duration: <code>24h</code> (default), <code>7d</code> or{' '}
          <code>30d</code>, mapped to 86400, 604800 and 2592000 seconds. The API always includes duration when pinning:
          clients silently drop pins without it. Requires a stored message in this instance and chat.
        </p>
        <CodeBlock
          language="json"
          code={`{
  "to": "120363000000000@g.us",
  "messageId": "MESSAGE_ID",
  "pinned": true,
  "duration": "7d"
}`}
        />
        <h3 id="send-keep">Keep or unkeep</h3>
        <p>
          <code>POST /v1/messages/keep</code>
        </p>
        <p>
          Use <code>kept: false</code> to undo. For disappearing messages; requires a stored message in this instance
          and chat.
        </p>
        <CodeBlock
          language="json"
          code={`{
  "to": "120363000000000@g.us",
  "messageId": "MESSAGE_ID",
  "kept": true
}`}
        />
        <h3 id="send-poll-vote">Vote on a poll</h3>
        <p>
          <code>POST /v1/messages/poll/vote</code>
        </p>
        <p>
          Use exact option names; an empty list returns 400. Requires the stored original poll, with author,{' '}
          <code>fromMe</code>, participant and secret recovered by the API for both sent and received polls. Missing
          original: 404; unavailable secret/author: 409.
        </p>
        <CodeBlock
          language="json"
          code={`{
  "to": "120363000000000@g.us",
  "pollMessageId": "POLL_ID",
  "options": [
    "Pizza"
  ]
}`}
        />
        <h3 id="send-ptv">Round video note (PTV)</h3>
        <p>
          <code>POST /v1/messages/ptv</code>
        </p>
        <p>
          Same video media contract: <code>mediaUrl</code>, <code>mediaBase64</code>, or multipart with a{' '}
          <code>file</code> upload and <code>to</code> field. Captions are rejected; temporary files are cleaned after
          sending or failure.
        </p>
        <CodeBlock
          language="json"
          code={`{
  "to": "5511999999999",
  "mediaUrl": "https://cdn.example.com/note.mp4",
  "mimetype": "video/mp4"
}`}
        />
        <h3 id="send-sticker-pack">Sticker pack</h3>
        <p>
          <code>POST /v1/messages/sticker-pack</code>
        </p>
        <p>
          JSON with 1–30 stickers (gateway limit; upstream declares no maximum). Each <code>media</code>, tray icon and
          optional cover uses exactly one of <code>url</code> or <code>base64</code>. URLs use the existing SSRF guard.
          File names must be unique, including the tray icon. <code>emojis</code> is optional. Upstream 1.11 has no{' '}
          <code>accessibilityLabel</code>; it returns 400.
        </p>
        <CodeBlock
          language="json"
          code={`{
  "to": "5511999999999",
  "id": "team-pack",
  "name": "Team",
  "publisher": "Example",
  "stickers": [
    {
      "media": {
        "url": "https://cdn.example.com/hi.webp"
      },
      "fileName": "hi.webp",
      "emojis": [
        "👋"
      ]
    }
  ],
  "trayIcon": {
    "media": {
      "base64": "BASE64_PNG"
    },
    "fileName": "tray.png"
  },
  "coverThumbnail": {
    "url": "https://cdn.example.com/cover.png"
  }
}`}
        />
        <p>
          Covers are normalized to JPEG 252×252; omit <code>coverThumbnail</code> to derive one from the tray icon. All
          source files plus the generated JPEG share a single <code>MEDIA_UPLOAD_MAX_BYTES</code> budget; exceeding it
          returns 400 and removes temporary files.
        </p>
        <h3 id="safe-message-context">Safe context and inbound messages</h3>
        <p>
          Typed sends accept optional <code>contextInfo</code> with only <code>expirationSeconds</code> and{' '}
          <code>ephemeralSettingTimestamp</code> (Unix seconds). Existing text, reply, media, poll, reaction, edit and
          revoke routes also accept these fields. <code>messageContextInfo</code> contains protocol metadata and is not
          exposed.
        </p>
        <CodeBlock
          language="json"
          code={`{ "to": "5511999999999", "text": "Hello", "contextInfo": { "expirationSeconds": 86400 } }`}
        />
        <p>
          Explicit <code>contextInfo.expirationSeconds</code> overrides the chat TTL. Stored targets accept explicit and
          mapped PN/LID aliases. A self-authored direct message recovered from history without proof of its original
          author returns 409.
        </p>
        <p>
          Existing message events now identify <code>event</code>, <code>event-response</code>, <code>pin</code>/
          <code>unpin</code>, <code>keep</code>/<code>unkeep</code>, <code>poll-vote</code>, <code>ptv</code> and{' '}
          <code>sticker-pack</code> with readable summaries. Encrypted responses/votes show the original ID; no new
          SSE/webhook event names were added.
        </p>

        <h2 id="to">
          Field <code>to</code>
        </h2>
        <p>
          Accepts digits with country code (<code>5511…</code>), PN JID, <code>@g.us</code>, <code>@lid</code>, and a
          username (<code>@handle</code> or <code>@handle:key</code>). The API normalizes via resolve/JID helpers.
          Inbound payloads include <code>senderUsername</code> and <code>recipientUsername</code> when WhatsApp sent
          them.
        </p>

        <h2 id="inbound-events">Three message events</h2>
        <table>
          <thead>
            <tr>
              <th>Event</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>message</code>
              </td>
              <td>“Useful” processed message (type filter)</td>
            </tr>
            <tr>
              <td>
                <code>message.any</code>
              </td>
              <td>Any upsert (incl. echo/fromMe depending on config)</td>
            </tr>
            <tr>
              <td>
                <code>message.inbound</code>
              </td>
              <td>Legacy alias focused on received (!fromMe)</td>
            </tr>
            <tr>
              <td>
                <code>message.media.stored</code>
              </td>
              <td>
                Stage 2 after media is in CAS; payload has <code>mediaStage: "stored"</code>, storage key + URL. Stage 1
                is the initial <code>message</code> with <code>mediaStage: "meta"</code>.
              </td>
            </tr>
            <tr>
              <td>
                <code>message.media.failed</code>
              </td>
              <td>
                Download/store failed after retries (<code>mediaStage: "failed"</code> + error string)
              </td>
            </tr>
          </tbody>
        </table>
        <p>
          Meta AI rich responses are stored as <code>type: text</code> (submessage text, image captions, and code
          blocks). A bot-forwarded image or document keeps the inner media type. When the CDN returns 404 or 410,
          download asks the sender's phone to re-upload the file once before <code>message.media.failed</code>.
        </p>
        <p>
          One inbound can fire more than one event if the webhook allow-list includes several names — subscribe only to
          what you need. For media bots that only care about permanent files, subscribe to{' '}
          <code>message.media.stored</code> alone.
        </p>

        <h2 id="acks">Acks (ticks)</h2>
        <p>
          Event <code>message.ack</code> updates delivered/read. In the store: map by messageIds.
        </p>
        <InteractiveMessagesGuide locale="en" />
      </>
    ),
  },

  media: {
    title: 'Media & storage',
    description: 'CAS with dedup, S3/local download and WhatsApp rehydrate.',
    body: (
      <>
        <h2 id="config">Config</h2>
        <ul>
          <li>
            <code>MEDIA_STORAGE=local|s3</code> — call recordings and media cache
          </li>
          <li>
            <code>MEDIA_AUTO_DOWNLOAD</code> — auto-download inbound media
          </li>
          <li>
            S3/MinIO/R2: bucket, endpoint, <code>S3_PUBLIC_URL</code> (browser-facing URL for presign)
          </li>
        </ul>

        <h2 id="cas">Content-addressed storage (CAS) — fewer bytes</h2>
        <p>
          Objects use a key from the <strong>SHA-256 of the content</strong> within the instance:
        </p>
        <CodeBlock language="text" code={`{instanceName}/cas/sha256/{hash}{ext}`} />
        <ul>
          <li>
            <strong>Dedup</strong> — the same payload (forward, sticker, resend) is stored <em>once</em>; put returns{' '}
            <code>deduped: true</code> without rewriting
          </li>
          <li>
            <strong>Isolation</strong> — instances never share objects; deleting an instance removes only{' '}
            <code>{'{name}'}/…</code>
          </li>
          <li>
            <strong>Type extension</strong> on the key (mime/filename), not the original display name — direct URLs open
            with the right type; the display name lives on the message row
          </li>
          <li>
            Avatars use <code>putAt</code> (fixed key), not CAS
          </li>
        </ul>
        <Callout title="Why this matters">
          On multi-session with high volume, repeated media is a large share of the bucket. CAS cuts cost without
          changing the message API contract.
        </Callout>

        <h2 id="download">Download</h2>
        <CodeBlock
          language="bash"
          code={`# Stream / redirect media for a message
curl -sL "$BASE/v1/instances/sales-1/messages/3EB0ABC/media" \\
 -H "X-Api-Key: $KEY" -o file.bin

# API parity
curl -s -X POST "$BASE/v1/instances/sales-1/media/getBase64FromMediaMessage" \\
 -H "X-Api-Key: $KEY" -H "content-type: application/json" \\
 -d '{"messageId":"3EB0ABC"}'`}
        />
        <p>
          Preference: <strong>302</strong> to storage (S3 presign or local public base). The API does not need to
          retransmit every byte.
        </p>

        <h2 id="fallback">Resolution order (rehydrate)</h2>
        <ol>
          <li>Object already in storage (CAS)</li>
          <li>If missing → re-download from WhatsApp, store again</li>
          <li>If the CDN answers 404/410 → ask the sender to re-upload once, then download the new path</li>
          <li>404 only if WhatsApp and the sender can no longer provide the media</li>
          <li>
            A primary that re-encrypts on reupload instead of keeping the key fails fast as{' '}
            <code>message.media.failed</code>, no retry loop
          </li>
        </ol>

        <h2 id="two-stage">Two-stage webhooks</h2>
        <ol>
          <li>
            <code>message</code> with <code>mediaStage: "meta"</code> — early arrival (WA URL or placeholder)
          </li>
          <li>
            <code>message.media.stored</code> — after CAS; stable URL/storage · or <code>message.media.failed</code>
          </li>
        </ol>
        <p>
          Bots that only want a permanent file: subscribe to <code>message.media.stored</code> (or <code>message</code>,
          which also matches stage-2).
        </p>
      </>
    ),
  },

  chats: {
    title: 'Chats & history',
    description: 'Projections, sync and thread actions.',
    body: (
      <>
        <p>
          Chats and messages come from the Postgres store (history + live). Endpoints under{' '}
          <code>/v1/instances/:name/chats</code>.
        </p>
        <ul>
          <li>List / get chat · paginated messages · get message</li>
          <li>read · archive · unarchive · unread · local delete · history-sync</li>
          <li>
            <code>reconcile-lids</code> — merge PN/LID
          </li>
        </ul>
        <Callout title="history-sync">
          <code>POST.../history-sync</code> requests backfill from WhatsApp; chunks arrive as <code>history.sync</code>{' '}
          events, not in the synchronous HTTP response. A bundle shared after this account joins a group is imported
          when <code>HISTORY_GROUP_BUNDLES</code> is on (default) and announced as <code>history.group</code>.
        </Callout>
        <h2 id="chat-actions">Chat actions</h2>
        <p>
          All paths below use the instance API key and accept phones, user/group JIDs and LIDs. Changes affect your
          account and linked devices; other participants keep their copies. None of these actions leaves a group.
        </p>
        <p>
          GET /v1/chats and GET /v1/chats/:chatId return numeric pinned (0 unpinned, positive pinned), muted, muteUntil
          (ISO or null), locked and the existing muteEndMs. Expired mute reads as muted=false without another phone
          event. Forever uses 9999-12-31T23:59:59Z.
        </p>
        <CodeBlock
          language="http"
          code={`POST /v1/chats/:chatId/pin       { "pinned": true }
POST /v1/chats/:chatId/mute      { "muted": true, "durationSeconds": 3600 }
POST /v1/chats/:chatId/mute      { "muted": true, "until": "2090-01-01T00:00:00Z" }
POST /v1/chats/:chatId/lock      { "locked": true }
POST /v1/chats/:chatId/clear     { "deleteStarred": false, "deleteMedia": false }
POST /v1/chats/:chatId/delete    { "deleteMedia": false }
DELETE /v1/chats/:chatId/messages/:messageId/for-me?deleteMedia=true`}
        />
        <p>Pinning also clears archive. Locking clears both archive and pin. Use false to unpin, unmute or unlock.</p>
        <p>
          Mute accepts either until (future ISO timestamp with timezone) or durationSeconds (positive integer), never
          both. Omit both for forever. Unmuting accepts only muted=false.
        </p>
        <p>
          Clear defaults to deleteStarred=false and deleteMedia=false. Starred messages remain in the projection; the
          preview is recalculated. Set deleteStarred=true to clear all messages. deleteMedia is forwarded to zapo; REST
          media/CAS objects follow their own retention and are not purged by these routes.
        </p>
        <p>
          POST /v1/chats/:chatId/delete calls zapo deleteChat and removes local chat/messages, including LID aliases.
          The legacy DELETE /v1/chats/:chatId only removes the local chat row and keeps messages. zapo builds the
          last-message range from its mailbox automatically; its deleteChat options only accept deleteMedia.
        </p>
        <p>
          Delete-for-me builds fromMe, participant and timestamp from the stored message and validates that it belongs
          to this chat (404 otherwise). Use ?deleteMedia=true to forward the media flag. It does not revoke the
          recipient’s copy.
        </p>
        <p>
          New actions return 409 for upstream app-state conflicts and 503 for connection failures, with the upstream
          message. Local projection changes happen after upstream success. Phone changes arrive through the existing
          chat.update webhook/SSE event after persistence.
        </p>
        <p>
          Durable action metadata preserves deletions and newer settings across mailbox imports and replays.
          Clear/delete capture a boundary before the network request and preserve newer messages; empty cleared chats
          remain listed through reconcile. Pending phone stars are applied when their message arrives. Clear/delete
          bodies may be omitted.
        </p>
      </>
    ),
  },

  contacts: {
    title: 'Contacts & JID/LID',
    description: 'Resolve numbers, existence check and blocklist.',
    body: (
      <>
        <h2 id="resolve">Resolve vs check</h2>
        <ul>
          <li>
            <code>POST.../contacts/jid</code> — build local JID (no network)
          </li>
          <li>
            <code>POST.../contacts/resolve</code> — canonical WhatsApp JID (LID-aware)
          </li>
          <li>
            <code>POST.../contacts/check</code> — batch exists (max 50), tries BR 9th-digit variants
          </li>
          <li>
            <code>status</code> on each result: <code>in</code>, <code>out</code> (no WhatsApp), <code>invalid</code>,{' '}
            <code>error</code> / <code>unanswered</code> (no server verdict — <code>exists: false</code> here does not
            mean "no WhatsApp" and is not cached), or <code>local</code>
          </li>
          <li>
            <code>POST.../contacts/whatsapp-numbers</code> — legacy alias
          </li>
        </ul>
        <CodeBlock
          language="bash"
          code={`curl -s -X POST "$BASE/v1/instances/sales-1/contacts/check" \\
 -H "X-Api-Key: $KEY" -H "content-type: application/json" \\
 -d '{"phones":["5511999999999"]}'`}
        />
        <p>
          LID↔PN map also under <a href="/guide/api/Lids">/lids</a>.
        </p>
      </>
    ),
  },

  presence: {
    title: 'Presence & typing',
    description: 'Online, composing/recording and subscribe.',
    body: (
      <>
        <h2 id="set">Account presence</h2>
        <CodeBlock
          language="bash"
          code={`curl -s -X POST "$BASE/v1/instances/sales-1/presence" \\
 -H "X-Api-Key: $KEY" -H "content-type: application/json" \\
 -d '{"type":"available"}'`}
        />

        <h2 id="chatstate">Typing / recording</h2>
        <CodeBlock
          language="bash"
          code={`curl -s -X POST "$BASE/v1/instances/sales-1/chats/5511999999999/chatstate" \\
 -H "X-Api-Key: $KEY" -H "content-type: application/json" \\
 -d '{"state":"composing"}'
# states: composing | recording | paused`}
        />

        <h2 id="subscribe">Subscribe (required to receive)</h2>
        <p>
          Without <code>POST.../presence/subscribe</code>, the session may not emit peer <code>presence.update</code> /{' '}
          <code>chatstate</code>. The manager expands LID+PN aliases.
        </p>
        <CodeBlock
          language="json"
          code={`// chatstate event on SSE /v1/events or webhook
{
 "event": "chatstate",
 "instance": "sales-1",
 "data": { "jid": "5511…@s.whatsapp.net", "state": "composing" }
}`}
        />
      </>
    ),
  },

  webhooks: {
    title: 'Webhooks',
    description: 'Multi-config, durable outbox, HMAC and retries.',
    body: (
      <>
        <h2 id="multi">Multi-config</h2>
        <p>
          CRUD at <code>/v1/instances/:name/webhooks</code>. Each config: URL, events[], hmac, retries, customHeaders,
          enabled. There is also a legacy webhook on instance fields (<code>webhookUrl</code> /{' '}
          <code>webhookEvents</code>).
        </p>
        <Callout title="Guarantees (by design)">
          <ul>
            <li>
              <strong>Projection first</strong> — message/chat upserted before the webhook is enqueued
            </li>
            <li>
              <strong>Postgres outbox</strong> — atomic claim, retry/backoff; offline receivers do not drop events
            </li>
            <li>
              <strong>
                <code>processed_events</code>
              </strong>{' '}
              — side-effects do not fire twice if the protocol redelivers
            </li>
            <li>
              <strong>HMAC-SHA512</strong> — verify authenticity on your endpoint
            </li>
          </ul>
        </Callout>

        <h2 id="envelope">Envelope</h2>
        <CodeBlock
          language="json"
          code={`{
 "id": "01H…",
 "event": "message.inbound",
 "instance": "sales-1",
 "timestamp": 1720700000000,
 "engine": "zapo",
 "payload": { /* event data */ }
}`}
        />

        <h2 id="events">Event catalog</h2>
        <ul>
          <li>
            Instance: <code>instance.qr</code>, <code>instance.connection</code>, <code>instance.paired</code>,{' '}
            <code>instance.pairing_required</code> (<code>forceManual</code>), <code>instance.logged_out</code>
          </li>
          <li>
            Messages: <code>message</code>, <code>message.any</code>, <code>message.inbound</code>,{' '}
            <code>message.media.stored</code>, <code>message.media.failed</code>, <code>message.ack</code>,{' '}
            <code>message.reaction</code>, <code>message.revoked</code>, <code>message.edited</code>
          </li>
          <li>
            Chat/presence: <code>chat.update</code>, <code>presence.update</code>, <code>chatstate</code>,{' '}
            <code>group.update</code>, <code>history.sync</code>, <code>history.group</code>,{' '}
            <code>profile.username</code>
          </li>
          <li>
            Calls: <code>call.incoming</code>, <code>call.state</code>, <code>call.ended</code>,{' '}
            <code>call.peer_mute</code>, <code>call.hand_raise</code>, <code>call.reaction</code>,{' '}
            <code>call.participants_changed</code>, <code>call.mute_requested</code>,{' '}
            <code>call.participant_media</code>, <code>call.video_state</code>, <code>call.video_upgraded</code>,{' '}
            <code>call.screen_share</code>, <code>call.error</code>, <code>call.audio_finished</code>
          </li>
        </ul>

        <p>
          Group join requests: see <a href="/guide/groups#join-requests">Join requests</a> — <code>group.update</code>,{' '}
          <code>payload.type</code>, <code>payload.requesterJid</code> / <code>payload.requests[].jid</code>. SSE uses{' '}
          <code>data.type</code>, <code>data.requesterJid</code> and <code>data.requests[].jid</code>.
        </p>

        <h2 id="hmac">HMAC and retries</h2>
        <p>
          When configured, the worker signs the POST (<code>X-Webhook-Hmac</code> / <code>X-Webhook-Hmac-Sha512</code>).
          Retries: linear/exponential/constant policy + attempts + delaySeconds. The secret is write-only on the API
          (never re-echoed on GET).
          <code>newsletter.update</code>, <code>newsletter.message_update</code>.
        </p>
        <p>
          Phone app-state changes now emit chat.update after projection: chatId plus the public chat fields (numeric
          pinned, muted, ISO muteUntil, locked, archived). ClearChat/DeleteChat/DeleteMessageForMe carry action and
          deleted; deleted=true means the chat row was removed. No new event name or transport is added.
        </p>
        <p>
          In production, webhook URLs must be <code>https://</code>. <code>WEBHOOK_ALLOW_HTTP=true</code> also accepts{' '}
          <code>http://</code>: message content and custom headers then travel unencrypted. Private/loopback hosts stay
          blocked and media downloads stay HTTPS-only.
        </p>
        <InteractiveWebhookGuide locale="en" />
      </>
    ),
  },

  realtime: {
    title: 'SSE /v1/events',
    description: 'Unidirectional stream (server → client) via Server-Sent Events.',
    body: (
      <>
        <p>
          The event channel is <strong>SSE</strong>, not WebSocket: the client only listens. Bidirectional VoIP stays on{' '}
          <code>/v1/voip</code> + PCM stream.
        </p>
        <Callout tone="warn" title="Auth: header, not query">
          Prefer <code>X-Api-Key</code> or <code>Authorization: Bearer</code>. Putting the key in the URL (
          <code>?apiKey=</code>) leaks in access/proxy logs, history and Referer. The dashboard uses <code>fetch</code>{' '}
          + stream with a header. Query only as fallback for native <code>EventSource</code> (which cannot send
          headers).
        </Callout>
        <CodeBlock
          language="bash"
          code={`# curl (recommended) — key in header
curl -N -s "$BASE/v1/events?instance=sales-1" \\
 -H "X-Api-Key: $KEY" -H "Accept: text/event-stream"`}
        />
        <CodeBlock
          language="javascript"
          code={`// Browser: fetch + stream (headers OK)
const res = await fetch(\`/v1/events?instance=sales-1\`, {
 headers: { 'X-Api-Key': key, Accept: 'text/event-stream' },
})
const reader = res.body.getReader
const dec = new TextDecoder
// … parse frames "data: …\\n\\n"

// Avoid: new EventSource(\`/v1/events?apiKey=\${key}\`) // key in URL`}
        />
        <p>
          First frame <code>connected</code>, then the same shape as the webhook bus. Admin without{' '}
          <code>instance</code> receives all instances. Keepalive every 15s (SSE comment <code>: ping</code>).
        </p>
      </>
    ),
  },

  voip: {
    title: 'VoIP & softphone',
    description: 'JSON signaling, 16 kHz PCM, recording, audio blast and STT.',
    body: (
      <>
        <h2 id="browser-media">Media in the browser</h2>
        <p>
          <code>VOIP_MEDIA_MODE=local|remote</code> defaults to local. It is fixed per instance client, not per call.
          Change the environment and restart the server to recreate/reconnect all instances; finish live calls first.
          This release has no persisted per-instance override (there is no generic instance update route). Instance
          reads and live call snapshots expose <code>mediaMode</code>.
        </p>
        <p>
          In remote mode the dashboard opens the microphone and speaker inside the dial/answer click with{' '}
          <code>WaWebCallAudio</code>, then runs <code>WaCallMediaReceiver</code> with <code>webMediaHost</code>. The
          listener is attached before the first await. The browser connects directly to WhatsApp relays: no audio/video
          traverses this server, and those calls need neither server media peer (<code>@roamhq/wrtc</code> or{' '}
          <code>libmlow-wasm-fork</code>). Local mode keeps its PCM/H.264 paths. Use HTTPS (localhost for development)
          and WSS in production.
        </p>
        <p>
          Private control WS server → host:{' '}
          <code>{'{ op: "call:media", callId, message: "encoded upstream string" }'}</code>. Host → server:{' '}
          <code>{'{ op: "call:media_event", id, callId, event: "encoded upstream string" }'}</code>. Encode/decode with{' '}
          <code>encodeCallMediaMessage</code>/<code>decodeCallMediaMessage</code> and <code>encodeCallMediaEvent</code>/
          <code>decodeCallMediaEvent</code>; bytes and bigint are tagged by upstream. The server sends{' '}
          <code>media.snapshot(callId)</code> on late attach and resync. Only sockets authenticated with that instance
          key receive its plans. Plans contain SRTP keys/relay credentials: never log, persist, or send them through
          SSE/webhooks. The server does not log host payloads or decoder exceptions.
        </p>
        <p>
          The receiver forwards <code>host</code>, <code>active</code>, <code>relay_answered</code>,{' '}
          <code>relay_lost</code>, reactions and <code>sender_media</code> to signaling. Upstream decides how relay loss
          ends the call. Video uses <code>WaWebCallVideoReceiver</code>/<code>WaWebCallVideoSender</code>; close every
          decoded <code>VideoFrame</code>. Reusable PCM/H.264 buffers must be copied before retaining them. On hangup,{' '}
          <code>receiver.stop()</code> returns <code>WaCallMediaStats</code>; the softphone logs only these stats and
          shows a small summary. The remote path uses browser echo cancellation/AGC; local processing preferences do not
          apply.
        </p>
        <p>
          Authorization is revalidated in order before every plan and host event; rotating the key or
          deleting/recreating the instance closes the old socket with 4403. Dialing waits for authenticated ready before
          enabling the click. Initial mute and the selected microphone are preserved, output switches are serialized and
          errors appear in the softphone. Cancellation and rejected accepts release only their own attempt resources,
          including captures acquired after cancellation.
        </p>
        <h3>Remote limits</h3>
        <ul>
          <li>
            Server <code>loadAudio</code>, audio blast, call recording and transcription return 409 naming remote mode.
            PCM <code>/stream</code> and H.264 <code>/video</code> close with 4409. Capture and playback belong on the
            media host; server reactions are unavailable (use <code>receiver.plane.sendReaction</code>).
          </li>
          <li>
            A browser cannot host group calls: upstream requires <code>group/1</code> and <code>raw-udp</code>. Its{' '}
            <code>voip_call_error</code> reaches webhook/SSE <code>call.error</code> and WS <code>call:error</code> with
            code <code>REMOTE_GROUP_UNSUPPORTED</code>. No UDP relay fallback is invented here.
          </li>
          <li>
            <code>VOIP_MLOW_RED=false</code> is applied to the browser receiver in remote mode (local plugin otherwise).
            RED disables DTX and increases bandwidth for better loss recovery. <code>VOIP_PARTICIPANT_AUDIO=false</code>{' '}
            remains local only.
          </li>
          <li>
            <code>setVideoSubscriptions</code> is unsupported: upstream does not send it to the relay yet. There is no
            start-call audioFile/audioUrl convenience variant and no separate participant recordings.
          </li>
        </ul>
        <h2 id="participant-audio">Per-participant audio</h2>
        <p>
          Enable <code>VOIP_PARTICIPANT_AUDIO=true</code> (default false, local media only; copies every frame). Connect
          to <code>/v1/calls/:callId/stream?participants=1</code>: server binary frames gain a 4-byte header (version 1,
          reserved 0, uint16 BE stream id) followed by mono 16 kHz f32le PCM. Id 0 is the mix; other ids are announced
          by JSON <code>stream</code> with <code>participantJid</code>, retired by <code>stream_end</code> and never
          reused. Client frames stay raw PCM. Without the flag, bytes are unchanged. Disabled opt-in closes with 4409.
          PCM never reaches webhooks/SSE; separate recordings are not implemented.
        </p>
        <h2 id="mlow-red">MLow redundancy</h2>
        <p>
          <code>VOIP_MLOW_RED=false</code> defaults off. Enable it for local media to send a low-rate copy of the
          previous frame: better recovery under packet loss, with DTX off and higher bandwidth. Remote hosts must enable
          RED on their receiver.
        </p>
        <h2 id="load-audio">Play an audio file</h2>
        <p>
          <code>POST /v1/calls/:callId/audio</code> takes <code>mediaUrl</code>, <code>mediaBase64</code> (JSON) or a
          multipart <code>file</code>, capped by <code>MEDIA_UPLOAD_MAX_BYTES</code>. It requires ffmpeg on PATH (503 if
          missing). The file is deleted after decoding or on error. It switches external audio off for that call; stop
          the PCM microphone stream first. Reopening the stream switches back to live audio. The response means queued;{' '}
          <code>call.audio_finished</code> means playback finished.
        </p>
        <p>
          External mode is disabled before decoding because upstream clears the buffer on that transition; on failure,
          reopen the PCM stream to resume it.
        </p>
        <h2 id="call-errors">Call failures and playback completion</h2>
        <p>
          Webhook/SSE events <code>call.error</code> and <code>call.audio_finished</code> also arrive on the control WS
          as <code>call:error</code> and <code>call:audio_finished</code>. Both use <code>{'{ call, error? }'}</code>.
          Upstream errors have no call identity, so <code>call</code> is null and the public message/code are sanitized;
          no stack or credentials. Playback completion carries the call snapshot and means queued audio finished
          playing.
        </p>
        <h2 id="control">Control plane — /v1/voip</h2>
        <CodeBlock
          language="json"
          code={`// attach
{ "op": "instance:attach", "id": "1", "instance": "sales-1" }

// outbound
{ "op": "call:start", "id": "2", "phone": "5511888888888" }

// outbound with video (also opens .../calls/{callId}/video)
{ "op": "call:start", "id": "2b", "phone": "5511888888888", "video": true }

// inbound
{ "op": "call:accept", "id": "3", "callId": "call_…" }
{ "op": "call:reject", "id": "4", "callId": "call_…" }
{ "op": "call:end", "id": "5", "callId": "call_…" }
{ "op": "call:mute", "id": "6", "callId": "call_…", "muted": true }
{ "op": "call:hand", "id": "7", "callId": "call_…", "raised": true }
{ "op": "call:reaction", "id": "8", "callId": "call_…", "reaction": "👍" }
{ "op": "call:leave", "id": "9", "callId": "call_…" }
{ "op": "call:mute_participant", "id": "10", "callId": "call_…", "participant": "…@lid" }
{ "op": "call:video_upgrade", "id": "11", "callId": "call_…" }
{ "op": "call:screen_share", "id": "12", "callId": "call_…", "sharing": true }`}
        />

        <h2 id="server-push">Server push</h2>
        <ul>
          <li>
            <code>call:offer</code> / <code>call:ringing</code> — inbound
          </li>
          <li>
            <code>call:state</code> — transition (connecting, active, …)
          </li>
          <li>
            <code>call:ended</code> — terminal (<code>endReason</code> now also covers <code>accepted_elsewhere</code>,{' '}
            <code>rejected_elsewhere</code>, <code>relay_lost</code>)
          </li>
          <li>
            <code>calls:snapshot</code> — list on attach
          </li>
          <li>
            <code>call:peer_mute</code> — peer announced its own mic state
          </li>
          <li>
            <code>call:hand_raise</code> — a remote participant raised/lowered its hand
          </li>
          <li>
            <code>call:reaction</code> — a peer sent an emoji reaction
          </li>
          <li>
            <code>call:participants_changed</code> / <code>call:mute_requested</code> /{' '}
            <code>call:participant_media</code> — group calls
          </li>
          <li>
            <code>call:video_state</code> / <code>call:video_upgraded</code> / <code>call:screen_share_changed</code> —
            video (camera state, upgrade request, screen share)
          </li>
          <li>
            <code>device:status</code> — WA session status
          </li>
        </ul>

        <h2 id="group-calls">Group calls</h2>
        <p>
          To call a group, replace <code>to</code> with <code>groupId</code> + <code>participants</code> on{' '}
          <code>POST .../calls</code>. Participants (phone, JID or LID, up to 31, yourself excluded) are resolved to
          LIDs; any without one comes back as <code>400</code> with <code>details.missing</code>. The response carries{' '}
          <code>groupJid</code> and the LIDs rung.
        </p>
        <p>
          Control: <code>POST .../calls/:callId/leave</code> leaves without ending the call for the others (409 on a 1:1
          call — use <code>end</code>); <code>POST .../calls/:callId/join</code> joins a call going on that you missed
          or left; <code>POST .../calls/:callId/participants/mute</code> (<code>{'{ "participant": "…@lid" }'}</code>)
          asks a participant to mute — their client decides. On the WS: <code>call:leave</code>, <code>call:join</code>,{' '}
          <code>call:mute_participant</code>.
        </p>
        <p>
          Events: <code>call.participants_changed</code> (<code>added</code>, <code>removed</code> with{' '}
          <code>cause</code>, <code>switched</code>, <code>devicesAdded</code>, <code>devicesRemoved</code>),{' '}
          <code>call.mute_requested</code> (<code>participantJid</code>, <code>muted</code>) and{' '}
          <code>call.participant_media</code> (<code>participantJid</code>, <code>receiving</code>). The snapshot gains{' '}
          <code>isGroup</code>, <code>groupJid</code> and <code>participants</code> (<code>jid</code>,{' '}
          <code>devices</code>, <code>state</code>). Group video: see <a href="#video">H.264 video</a>.
        </p>

        <h2 id="interactions">Hand raise &amp; reactions</h2>
        <p>
          REST equivalents of <code>call:hand</code> / <code>call:reaction</code>:{' '}
          <code>POST .../calls/:callId/hand</code> (<code>{'{ "raised": true }'}</code>, 404 on an unknown call) and{' '}
          <code>POST .../calls/:callId/reaction</code> (<code>{'{ "reaction": "👍" }'}</code>, 1–32 chars, 409 when the
          call is not active or its reaction channel is not open yet). Hand raise is durable — the peer keeps seeing it
          until lowered; a reaction is momentary and not stored on the call.
        </p>
        <p>
          The call snapshot (REST <code>GET /v1/calls</code> and events) now carries <code>peerAudioMuted</code>{' '}
          (boolean or <code>null</code> until the peer announces one), <code>handRaised</code> (local), and{' '}
          <code>raisedHands</code> (device JIDs of remote participants with a raised hand).{' '}
          <code>POST .../calls/:callId/mute</code> now also announces the local mute state to the peer.
        </p>

        <h2 id="pcm">PCM media</h2>
        <CodeBlock
          language="text"
          code={`ws://host/v1/calls/{callId}/stream?apiKey=$KEY

← JSON { "op":"ready", "sampleRate":16000, "format":"f32le", "channels":1 }
↔ binary Float32 LE mono @ 16 kHz
← JSON { "op":"backpressure", "pause": true | false }
← JSON { "op":"ended" }`}
        />

        <h2 id="video">H.264 video</h2>
        <p>
          Calls started with <code>isVideo: true</code> (or <code>call:start</code> with <code>"video": true</code>)
          carry video on a <strong>second</strong> WebSocket, <code>.../calls/:callId/video</code> — audio stays on{' '}
          <code>.../stream</code>; open both. The response from <code>POST.../calls</code> and every call snapshot
          (REST, <code>/v1/voip</code>, webhooks) include <code>mediaType: "audio" | "video"</code> and{' '}
          <code>videoOff</code> (peer camera off; always <code>true</code> on audio calls).
        </p>
        <CodeBlock
          language="text"
          code={`ws://host/v1/calls/{callId}/video?apiKey=$KEY

← JSON { "op":"ready", "callId":"...", "codec":"h264", "format":"annexb", "headerBytes":12, "mediaType":"video", "videoOff":false }
↔ binary: 12-byte header + one H.264 Annex-B access unit
   u8 version=1 · u8 flags (bit0 = key frame) · u16 BE stream id · u64 BE timestamp (µs)
← JSON { "op":"stream", "streamId":0, "ssrc":…, "participantJid":"…" }   (before each sender's first frame)
← JSON { "op":"state", "state":"active", "isActive":true, "mediaType":"video", "videoOff":false }
← JSON { "op":"ended" }`}
        />
        <ul>
          <li>
            <strong>Client → server:</strong> camera frames (Constrained Baseline recommended, e.g.{' '}
            <code>avc1.42E01F</code>). The API cannot forward the peer's key-frame requests — send an IDR at least every
            1 s.
          </li>
          <li>
            <strong>Server → client:</strong> peer frames; timestamps start at 0 (RTP 90 kHz clock unwrapped). When the
            socket lags (buffered over 4 MiB), frames are dropped until the next key frame — no stale video, bounded
            memory.
          </li>
          <li>
            Closing this socket does <strong>not</strong> end the call — only the audio WS does that (
            <code>VOIP_END_CALL_ON_WS_CLOSE</code>).
          </li>
          <li>
            Close codes: <code>4401</code> missing key · <code>4403</code> forbidden · <code>4404</code> call not found
            · <code>4503</code> instance offline.
          </li>
          <li>Video is not recorded — WAV call recording stays audio-only.</li>
        </ul>

        <p>
          The video socket opens on audio calls too, since they can turn into video mid-call. Each sender has its own
          stream: before its first frame comes{' '}
          <code>{'{ "op":"stream", "streamId":1, "ssrc":…, "participantJid":"…" }'}</code>
          and the binary header carries that <code>streamId</code> — use one decoder per stream. When the sender leaves
          or switches device, <code>{'{ "op":"stream_end", "streamId":1 }'}</code> arrives; ids are never reused. A 1:1
          call is always <code>0</code>; the client sends <code>0</code>.
        </p>
        <ul>
          <li>
            <strong>Audio → video (1:1):</strong> <code>POST .../calls/:callId/video/upgrade</code> (WS{' '}
            <code>call:video_upgrade</code>) waits about 5 s for the peer and returns <code>result</code>:{' '}
            <code>accepted</code>, <code>rejected</code>, <code>rejected_by_timeout</code>, <code>error</code>,{' '}
            <code>timeout</code> or <code>cancelled</code>. Send frames only after <code>accepted</code>.
          </li>
          <li>
            <strong>Peer's request:</strong> arrives as <code>call.video_state</code> with{' '}
            <code>upgradeRequested: true</code>; answer within 5 s with <code>.../video/upgrade/accept</code> or{' '}
            <code>.../reject</code>. <code>.../cancel</code> withdraws one of ours.
          </li>
          <li>
            <strong>Group:</strong> <code>isVideo: true</code> with <code>groupId</code> starts with video.{' '}
            <code>POST .../calls/:callId/video</code> (<code>{'{ "enabled": true }'}</code>, WS <code>call:video</code>)
            turns your camera on or off. Upgrading a group call asks the server; everyone gets{' '}
            <code>call.video_upgraded</code>.
          </li>
          <li>
            <strong>Screen share:</strong> <code>POST .../calls/:callId/screen-share</code> (
            <code>{'{ "sharing": true }'}</code>, WS <code>call:screen_share</code>). The screen replaces the camera on
            the same stream: stop the camera frames, send the screen's, and resume after. A peer sharing arrives as{' '}
            <code>call.screen_share</code>.
          </li>
          <li>
            <strong>First frames held:</strong> the plugin holds your frames until the peer is ready (up to 2 s) and
            opens the stream on the next key frame. An IDR every 1 s also shortens the start.
          </li>
          <li>
            The snapshot carries <code>screenSharing</code>, <code>peerVideoState</code>, <code>peerScreenSharing</code>{' '}
            and <code>participantMedia</code> (per device: mic, camera, screen, media arriving).
          </li>
          <li>
            <code>mediaType</code> reads <code>"video"</code> once the call carries video, a 1:1 call that upgraded
            included (the plugin keeps the negotiated <code>audio</code>; the API reads the signs of live video).
          </li>
          <li>
            On the control WS the peer's screen share arrives as <code>call:screen_share_changed</code> —{' '}
            <code>call:screen_share</code> is the command.
          </li>
        </ul>

        <h2 id="states">Important states</h2>
        <ul>
          <li>
            <strong>Accept</strong> only with <code>canAccept</code> (incoming_ringing)
          </li>
          <li>
            Media “active” after <code>media_connected</code> / active state — UI must not force active on outbound just
            from ringing
          </li>
          <li>
            Recording: <code>PUT.../settings/call-recording</code> + storage ready → PCM only after answer (
            <code>connecting</code>/<code>active</code>) → WAV at <code>GET.../recording</code>
          </li>
        </ul>

        <h2 id="blast">Audio blast + STT</h2>
        <p>For automated outbound prompts (IVR-style), use REST instead of the softphone WS:</p>
        <table>
          <thead>
            <tr>
              <th>Endpoint</th>
              <th>What it does</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>POST /v1/instances/:name/calls/blast</code>
              </td>
              <td>
                Dial → play a WAV from <code>audioUrl</code> when answered → optional remote-leg record + Whisper
                transcription
              </td>
            </tr>
            <tr>
              <td>
                <code>POST /v1/instances/:name/calls/:callId/transcribe</code>
              </td>
              <td>STT on an existing stored recording (blast or call-recording)</td>
            </tr>
          </tbody>
        </table>
        <CodeBlock
          language="bash"
          code={`curl -s -X POST "$BASE/v1/instances/sales-1/calls/blast" \\
  -H "X-Api-Key: $KEY" -H "content-type: application/json" \\
  -d '{
    "to": "5511999999999",
    "audioUrl": "https://cdn.example.com/prompt.wav",
    "responseTimeoutMs": 5000,
    "recordResponse": true,
    "transcribe": true,
    "sttLanguage": "pt"
  }'`}
        />
        <ul>
          <li>
            <strong>WAV only</strong> (PCM/float); resampled to 16 kHz mono. <code>audioUrl</code> is SSRF-guarded
            (public HTTPS, no redirects, size/time caps).
          </li>
          <li>
            Recording is linked on the call row — <code>GET .../recording</code> and <code>.../transcribe</code> work
            after a successful blast.
          </li>
          <li>
            STT needs <code>STT_ENABLED=true</code>, <code>STT_API_URL</code> (e.g.{' '}
            <code>https://api.groq.com/openai</code>), <code>STT_API_KEY</code>. Optional <code>STT_MODEL</code> /
            <code>STT_LANGUAGE</code>.
          </li>
          <li>
            HTTP stays open until the blast finishes — raise client timeouts for long WAVs. See Scalar{' '}
            <ExternalLink href="/docs">/docs</ExternalLink> (Calls tag).
          </li>
        </ul>
      </>
    ),
  },

  groups: {
    title: 'Groups',
    description: 'Create, participants, invites and settings.',
    body: (
      <>
        <p>
          Full CRUD under <code>/v1/groups</code> using the instance key: create, metadata, leave, subject/description,
          invite-code, participants add/remove, promote/demote, picture, settings (announcement, restrict, ephemeral…).
        </p>
        <h2 id="member-settings">Member permissions</h2>
        <p>
          Each route accepts <code>{'{ mode }'}</code>:
        </p>
        <ul>
          <li>
            Who can add members: <code>PUT /v1/groups/:groupId/settings/member-add-mode</code> — <code>admin_add</code>{' '}
            / <code>all_member_add</code>.
          </li>
          <li>
            Who can share the invite link: <code>PUT /v1/groups/:groupId/settings/member-link-mode</code> —{' '}
            <code>admin_link</code> / <code>all_member_link</code>.
          </li>
          <li>
            Who can send history: <code>PUT /v1/groups/:groupId/settings/history-share-mode</code> —{' '}
            <code>admin_share</code> / <code>all_member_share</code>.
          </li>
        </ul>
        <CodeBlock
          language="bash"
          code={`curl -s -X PUT "$BASE/v1/groups/$GID/settings/member-add-mode" \\
 -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \\
 -d '{"mode":"all_member_add"}'

curl -s -X PUT "$BASE/v1/groups/$GID/settings/member-link-mode" \\
 -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \\
 -d '{"mode":"all_member_link"}'

curl -s -X PUT "$BASE/v1/groups/$GID/settings/history-share-mode" \\
 -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \\
 -d '{"mode":"all_member_share"}'`}
        />
        <p>
          Only group admins can change the modes. Invalid values return 400 with accepted values; unknown groups return
          404; WhatsApp permission denials return 403. Boolean settings still use <code>{'{ enabled }'}</code> (
          <code>PUT /v1/groups/:groupId/settings/:setting</code>).
        </p>
        <p>
          In <code>GET /v1/groups/:groupId</code> / <code>GET /v1/groups</code>, metadata exposes{' '}
          <code>memberAddMode</code>, <code>memberLinkMode</code>, <code>historyShareMode</code> when reported by
          WhatsApp; missing or unrecognized values are omitted. The upstream field{' '}
          <code>memberShareGroupHistoryMode</code> remains for compatibility.
        </p>
        <p>
          Phone changes to add mode arrive on <code>group.update</code> with <code>action: "member_add_mode"</code>,{' '}
          <code>mode</code>, <code>memberAddMode</code>. zapo-js 1.11.0 does not decode link/history mode notifications:
          query metadata to observe those changes.
        </p>
        <h2 id="group-history">Group history</h2>
        <p>
          <code>POST .../groups/:groupId/share-history</code> sends recent history to members who joined later (the
          account needs <code>group_history_send</code>). Incoming bundles are on by default (
          <code>HISTORY_GROUP_BUNDLES</code>) and show up as <code>history.group</code> plus normal message projections.
        </p>
        <p>
          Sending follows the <a href="#member-settings">history sharing mode</a> (<code>historyShareMode</code>):{' '}
          <code>admin_share</code> / <code>all_member_share</code>. <code>HISTORY_GROUP_BUNDLES</code> only controls
          receiving bundles.
        </p>
        <p>
          Detailed reference: <a href="/guide/api/Groups">Groups API</a>.
        </p>
        <h2 id="join-requests">Join requests</h2>
        <p>
          Enable admin approval with <code>PUT /v1/groups/:groupId/settings/membership_approval_mode</code> and{' '}
          <code>{'{ "enabled": true }'}</code>. List pending requests with{' '}
          <code>GET /v1/groups/:groupId/membership-requests</code>. The response is{' '}
          <code>{'{ "requests": [{ "jid": "111@lid", "requestedAt": "2026-11-06T12:00:00.000Z" }] }'}</code>. Optional
          fields: <code>phoneNumber</code> (upstream PN JID), <code>method</code>, <code>requestor</code>,{' '}
          <code>requestorUsername</code> and <code>parentGroupJid</code>. Times are ISO 8601; an absent upstream time is
          represented by the Unix epoch.
        </p>
        <p>
          Use <code>POST .../membership-requests/approve</code> or <code>.../reject</code> as a group admin;
          <code>.../cancel</code> withdraws requests sent by this account. Each takes{' '}
          <code>{'{ "participants": ["5511999999999", "111@lid"] }'}</code> (phones/JIDs, resolved like add/remove).
          Empty lists return 400, unknown groups 404, missing permissions 403, and approval mode off 409; upstream error
          messages are preserved. Authenticate with the instance key in <code>X-Api-Key</code>.
        </p>
        <p>
          Membership notifications use <code>group.update</code> on webhooks and SSE. Existing upstream fields,
          including <code>action</code>, remain available. <code>payload.type</code> is{' '}
          <code>membership_approval_request</code> with <code>payload.requesterJid</code> from the upstream author, or{' '}
          <code>created_membership_requests</code> / <code>revoked_membership_requests</code> with{' '}
          <code>payload.requests[].jid</code> (optional <code>phoneJid</code>/<code>username</code>). Identities are
          omitted when upstream does not supply them; list pending requests to reconcile the queue. SSE uses{' '}
          <code>data.type</code>, <code>data.requesterJid</code> and <code>data.requests[].jid</code>.
        </p>
        <h2>Communities</h2>
        <p>
          Communities are parent groups with linked sub-groups. Use an instance API key in X-Api-Key; paths start at
          /v1/communities.
        </p>
        <p>
          Create with subject and optional description, membershipApprovalMode (open or request_required; default
          request_required), allowNonAdminSubGroupCreation and createGeneralChat. Ids accept bare digits or full @g.us
          JIDs.
        </p>
        <table>
          <tbody>
            <tr>
              <td>
                <code>POST /v1/communities</code>
              </td>
              <td>{'Create → { community }'}</td>
            </tr>
            <tr>
              <td>
                <code>GET /v1/communities/:communityId</code>
              </td>
              <td>{'Read metadata → { community }'}</td>
            </tr>
            <tr>
              <td>
                <code>DELETE /v1/communities/:communityId</code>
              </td>
              <td>{'Deactivate → { ok: true }'}</td>
            </tr>
            <tr>
              <td>
                <code>GET /v1/communities/:communityId/subgroups</code>
              </td>
              <td>{'List → { communityJid, announcementGroup, subGroups }'}</td>
            </tr>
            <tr>
              <td>
                <code>GET /v1/communities/:communityId/participants</code>
              </td>
              <td>{'Merged roster → { participants }'}</td>
            </tr>
            <tr>
              <td>
                <code>GET /v1/communities/:communityId/subgroups/suggestions?hint=:groupId</code>
              </td>
              <td>{'Suggested sub-groups → { suggestions }'}</td>
            </tr>
            <tr>
              <td>
                <code>POST /v1/communities/:communityId/subgroups/link</code>
              </td>
              <td>{'Link → { result: { linkedJids, failed } }'}</td>
            </tr>
            <tr>
              <td>
                <code>POST /v1/communities/:communityId/subgroups/unlink</code>
              </td>
              <td>{'Unlink → { result: { unlinkedJids, failed } }'}</td>
            </tr>
            <tr>
              <td>
                <code>POST /v1/communities/:communityId/subgroups/:groupId/join</code>
              </td>
              <td>{'Join → { ok: true }'}</td>
            </tr>
            <tr>
              <td>
                <code>POST /v1/communities/:communityId/owner</code>
              </td>
              <td>{'Transfer ownership → { ok: true }'}</td>
            </tr>
          </tbody>
        </table>
        <p>
          Link/unlink require a nonempty groups array; unlink also accepts removeOrphanedMembers. Inspect failed entries
          (jid, error) even with HTTP 200. Join accepts an optional body with type and returns only an acknowledgement;
          fetch /groups/:groupId afterward for metadata. Owner accepts user (phone, JID, LID or @username), resolved by
          the shared recipient resolver.
        </p>
        <p>
          Existing-community operations first verify parent metadata: unknown communities and ordinary groups return
          404. Sub-group listing, suggestions and ownership transfer require upstream MEX transport and the account
          permissions. The REST routes delegate protocol operations to zapo-js.
        </p>
        <p>
          Both group read routes and community metadata preserve isParentGroup, isClosedCommunity, defaultSubgroup,
          generalSubgroup, hiddenSubgroup, allowNonAdminSubGroupCreation and linkedParentJid, alongside the other
          upstream fields.
        </p>
        <p>
          Community notifications use the existing group.update webhook/SSE event: action is link, unlink,
          linked_group_promote or linked_group_demote; linkedGroups contains jid, subject, subjectTimestampSeconds and
          hiddenSubgroup when supplied. contextGroupJid is also passed through. There are no new event names.
        </p>
        <p>
          Legacy group JIDs such as 5511999999999-1234567890@g.us are accepted unchanged for linking, unlinking, hints
          and joining. Missing MEX transport returns 503; recognized MEX query failures return 502 with a static public
          message. IQ errors keep their existing status mapping. The join body is optional in the OpenAPI contract too.
        </p>
        <p>
          <a href="/guide/api/Communities">Communities API</a>
        </p>
        <h2 id="channels">Channels</h2>
        <p>
          {
            'WhatsApp Channels use the Newsletters REST area under /v1/newsletters. Send the instance key in X-Api-Key or Bearer; channel JIDs end in @newsletter. The instance is inferred from that key.'
          }
        </p>
        <p>
          {
            'Discovery: GET the collection for followed channels, /:jid for metadata, /by-invite/:code for an invite, /search?q=news&limit=20&cursor=... for directory results and pageInfo, and /recommended?limit=20 for recommendations.'
          }
        </p>
        <p>
          {
            'POST /:jid/follow persists membership; /unfollow removes it. POST /:jid/mute accepts { "muted": true, "type": "follower" } (type may also be admin). Following does not create a live subscription: POST /:jid/live-updates returns durationSeconds. Renew before it expires; the gateway does not renew automatically.'
          }
        </p>
        <p>
          {
            'GET /:jid/messages?count=50&before=42 and /:jid/updates?count=50&after=42&since=1700000000 read WhatsApp directly (count 1–100; before and after are mutually exclusive). Update reads require exactly one cursor, even with since. Missing channel metadata by JID or invite returns 404. Upstream zapo-js 1.11 returns BinaryNode pages without a public decoder. Responses are transport envelopes { name, attributes, children?, text?, bytesBase64? }, not decoded message projections. Metadata, directory and followers have stable public JSON fields.'
          }
        </p>
        <p>
          {
            'POST /:jid/messages/:messageId/react takes { "reaction": "🔥" }; an empty string removes the reaction. /vote takes { "options": ["<base64 32-byte option hash>"] }; these are poll option hashes, not labels or indexes. /view sends a view receipt. These three actions require a positive numeric server message ID from channel history.'
          }
        </p>
        <p>
          {
            'Administration: POST the collection with { name, description?, picture? } creates a channel (picture is a decodable base64 JPEG of at most 256 KiB decoded and 16 megapixels). PATCH /:jid accepts name, description, picture (null removes it), and reactionCodesSetting. DELETE /:jid permanently deletes it. GET /:jid/admin returns admin info and capabilities; /followers?count=50 returns followers (no upstream cursor); /pending-invites returns user JIDs.'
          }
        </p>
        <p>
          {
            'POST /:jid/admins/invite, /:jid/admins/invite/revoke, /:jid/admins/demote and /:jid/owner take { "user": "111@lid" }; phone numbers and @handles are resolved by the existing recipient helper. All targets must resolve to PN/LID user JIDs; groups, broadcasts and channels return 400. POST /:jid/admins/invite/accept accepts for the current account. Ownership transfer requires a previously invited admin. Upstream automatically accepts the creation/admin-invitation terms on create/accept.'
          }
        </p>
        <p>
          {
            'Publishing: POST /:jid/messages calls client.newsletter.send. Use { "type": "text", "text": "News" } or type image/video/audio/document with mediaUrl, mediaBase64 or multipart file, plus caption/mimetype/fileName/ptt as applicable. PATCH /:jid/messages/:messageId edits with the same text/media body; DELETE revokes. These IDs are publishing stanza IDs returned as id, unlike numeric server IDs used for react/vote/view. MIME is detected from the file when absent; unrecognized formats need an explicit mimetype (400 otherwise). Temporary media is cleaned after success or failure, including failed MIME detection.'
          }
        </p>
        <p>
          {
            'newsletter.update and newsletter.message_update reach both webhooks and SSE. Notification payloads contain jid, action and scalar details; nested unknown payloads are omitted and bigints become decimal strings. Message updates contain jid, serverId and typed edit/revoke/reaction/poll_vote/counters updates. Edits contain projected content; poll hashes are base64. Neither event exposes raw nodes, plaintext or protobuf.'
          }
        </p>
        <p>
          {
            'Separate channel surface: new channel messages and mailbox channel threads are excluded from app_messages/chats and chat media downloads. Existing stored rows are retained. There is no local channel history/search: use the dedicated WhatsApp reads and renew temporary live subscriptions.'
          }
        </p>
        <p>
          Complete contract: <a href="/guide/api/Newsletters">Newsletters API</a> ·{' '}
          <a href="https://zapo.to/en/guides/newsletters">zapo-js</a>
        </p>
      </>
    ),
  },

  errors: {
    title: 'Errors & codes',
    description: 'Standard envelope and HTTP codes.',
    body: (
      <>
        <CodeBlock
          language="json"
          code={`{
 "error": {
 "code": "UNAUTHORIZED",
 "message": "Missing API key (X-Api-Key or Authorization: Bearer)",
 "details": {}
 }
}`}
        />
        <table>
          <thead>
            <tr>
              <th>code</th>
              <th>HTTP</th>
              <th>Meaning</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>UNAUTHORIZED</td>
              <td>401</td>
              <td>Missing/invalid key</td>
            </tr>
            <tr>
              <td>FORBIDDEN</td>
              <td>403</td>
              <td>No access to instance / not admin</td>
            </tr>
            <tr>
              <td>NOT_FOUND</td>
              <td>404</td>
              <td>Resource does not exist</td>
            </tr>
            <tr>
              <td>CONFLICT</td>
              <td>409</td>
              <td>e.g. duplicate instance name</td>
            </tr>
            <tr>
              <td>VALIDATION_ERROR</td>
              <td>400</td>
              <td>Invalid Zod body/query</td>
            </tr>
            <tr>
              <td>BAD_REQUEST</td>
              <td>400</td>
              <td>Business rule</td>
            </tr>
            <tr>
              <td>SERVICE_UNAVAILABLE</td>
              <td>503</td>
              <td>Session not open / dependency</td>
            </tr>
          </tbody>
        </table>
      </>
    ),
  },

  faq: {
    title: 'FAQ',
    description: 'Common integration questions.',
    body: (
      <>
        <h3 id="q-polling">Do I need to poll calls?</h3>
        <p>
          No. Use <code>/v1/voip</code> for signaling. REST list/get call is fallback/debug.
        </p>

        <h3 id="q-typing">Why don’t I see typing on SSE /events?</h3>
        <p>
          Call <code>presence/subscribe</code> for the JID (and keep the session available). LID vs PN is expanded on
          the server.
        </p>

        <h3 id="q-three-events">Why 3 message events?</h3>
        <p>
          Compatibility: <code>message</code>, <code>message.any</code> and alias <code>message.inbound</code>. Filter
          with the webhook allow-list.
        </p>

        <h3 id="q-swagger">Where is interactive OpenAPI?</h3>
        <p>
          <ExternalLink href="/docs">/docs</ExternalLink> (Scalar). This guide is the rich narrative layer.
        </p>

        <h3 id="q-storage">Call recording 404?</h3>
        <p>
          Storage must be configured and <code>storageReady: true</code>. Enable <code>call-recording</code> on the
          instance (softphone) or use <code>POST .../calls/blast</code> with <code>recordResponse: true</code>.
        </p>

        <h3 id="q-blast">How do I play a WAV and get the answer transcribed?</h3>
        <p>
          <code>POST /v1/instances/:name/calls/blast</code> with <code>audioUrl</code> (public HTTPS WAV). Set{' '}
          <code>STT_*</code> env for inline Whisper STT, or call <code>POST .../calls/:callId/transcribe</code> later.
          Details on the <a href="/guide/voip#blast">VoIP</a> page.
        </p>

        <h3 id="q-wam">What is WAM / how do I turn it off?</h3>
        <p>
          WAM is WhatsApp Web client-side analytics (<code>w:stats</code>) for wire parity with a real browser tab — not
          zapo-rest app metrics. It is <strong>on by default</strong> via <code>@zapo-js/wam</code>. To disable: set{' '}
          <code>WAM_ENABLED=false</code> and restart the process. See <a href="/guide/architecture#wam">Architecture</a>
          .
        </p>

        <h3 id="q-instance-path">Do I need the instance name on every URL?</h3>
        <p>
          With the <strong>admin key</strong>, yes — use <code>/v1/instances/:name/...</code>. With an{' '}
          <strong>instance key</strong>, you may omit the name: resources under <code>/v1/messages/...</code>,{' '}
          <code>/v1/chats</code>, etc., and lifecycle under <code>/v1/instance/...</code> (singular). Named paths remain
          valid. See <a href="/guide/auth#scope">Authentication</a>.
        </p>
      </>
    ),
  },
}
