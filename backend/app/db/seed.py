from datetime import datetime, timedelta, timezone
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import get_password_hash
from app.core.vectorstore import vector_store_manager
from app.models.user import User
from app.models.incident import Incident
from app.models.knowledge import KnowledgeDocument


SEED_KNOWLEDGE = [
    {
        "title": "API Gateway 504 Timeout Runbook",
        "category": "runbook",
        "service": "edge-gateway",
        "filename": "runbook-gateway-504.md",
        "content": (
            "# API Gateway 504 Timeout Runbook\n\n"
            "## Symptoms\n"
            "Elevated HTTP 504 responses on ingress controllers with upstream read timeout logs "
            "exceeding 30s and downstream worker thread saturation.\n\n"
            "## Diagnostic Checks\n"
            "1. Inspect Envoy/NGINX upstream pool latency (`upstream_connect_time` and `upstream_response_time`).\n"
            "2. Check Kubernetes HPA saturation and pending pod counts.\n"
            "3. Verify downstream database connection pool utilization (`pg_stat_activity`).\n\n"
            "## Mitigation\n"
            "- Enable circuit breaking and shed non-critical batch traffic at the edge.\n"
            "- Temporarily scale `payments-api` and `edge-gateway` replicas by 40%.\n"
            "- Restart hung keep-alive workers only after draining active connections."
        ),
    },
    {
        "title": "PostgreSQL Connection Pool Exhaustion SOP",
        "category": "sop",
        "service": "postgres-primary",
        "filename": "sop-postgres-pool.md",
        "content": (
            "# PostgreSQL Connection Pool Exhaustion SOP\n\n"
            "## Symptoms\n"
            "`remaining connection slots are reserved for non-replication superuser connections`, "
            "rising query wait queue depth, and write latency spikes above 400ms.\n\n"
            "## Immediate Actions\n"
            "1. Run `SELECT state, count(*) FROM pg_stat_activity GROUP BY state;`.\n"
            "2. Identify `idle in transaction` sessions older than 60 seconds and terminate safely.\n"
            "3. Verify PgBouncer `default_pool_size` and ensure transaction pooling mode is enabled.\n"
            "4. Roll back any recent migration or unindexed query rollout causing table locks."
        ),
    },
    {
        "title": "Redis Cluster Memory Eviction Playbook",
        "category": "runbook",
        "service": "redis-session",
        "filename": "playbook-redis-eviction.md",
        "content": (
            "# Redis Cluster Memory Eviction Playbook\n\n"
            "## Symptoms\n"
            "High `evicted_keys` rate, cache hit ratio dropping below 80%, and cascading auth session drops.\n\n"
            "## Root Cause Patterns\n"
            "- Missing TTL on large analytics or idempotency keys.\n"
            "- Hot shard imbalance after deploying new key prefix scheme.\n\n"
            "## Remediation\n"
            "1. Sample large keys using `redis-cli --bigkeys` on replica nodes.\n"
            "2. Apply TTL policy to orphaned prefixes and increase `maxmemory` threshold temporarily.\n"
            "3. Rebalance cluster hash slots across primaries during low-traffic window."
        ),
    },
    {
        "title": "JWT Clock Skew & Auth Rotation Procedure",
        "category": "sop",
        "service": "auth-gateway",
        "filename": "sop-jwt-rotation.md",
        "content": (
            "# JWT Clock Skew & Signing Key Rotation\n\n"
            "## Symptoms\n"
            "Intermittent 401 Unauthorized responses across specific regions (`Token used before issued`).\n\n"
            "## Checklist\n"
            "1. Validate NTP synchronization drift across edge nodes (`chronyc tracking`).\n"
            "2. Confirm JWKS cache includes both previous (`kid-prev`) and active (`kid-curr`) public keys.\n"
            "3. Enforce a minimum 30-second leeway on `nbf` and `iat` token validation claims."
        ),
    },
    {
        "title": "Postmortem: Webhook Retry Storm (PM-2026-014)",
        "category": "postmortem",
        "service": "billing-worker",
        "filename": "pm-2026-014-webhooks.md",
        "content": (
            "# Postmortem PM-2026-014: Webhook Retry Storm\n\n"
            "## Summary\n"
            "A downstream payment partner outage caused 180k webhook events to retry simultaneously "
            "without jittered exponential backoff, exhausting worker concurrency.\n\n"
            "## Resolution\n"
            "Introduced full-jitter backoff, per-tenant dead-letter queues, and concurrency caps "
            "in Celery/RQ consumers. Reduced queue recovery time from 47m to 4m."
        ),
    },
]


def _seed_incidents_data(now: datetime) -> list[dict]:
    return [
        {
            "title": "EU-West Ingress 504 Timeout Spike",
            "description": "Edge gateway returning 8.4% HTTP 504 errors on `/v2/checkout` and `/v2/orders`. P99 latency climbed from 180ms to 11.4s following deploy `rel-2026.12.14`.",
            "status": "investigating",
            "severity": "critical",
            "service": "edge-gateway",
            "environment": "PROD",
            "assigned_to": "Arjun Mehta",
            "confidence_score": 94,
            "created_at": now - timedelta(minutes=18),
            "ai_analysis": (
                "## Executive Summary\n"
                "An elevated HTTP 504 rate (8.4%) on EU-West ingress endpoints correlates strongly with upstream worker saturation introduced after `rel-2026.12.14`.\n\n"
                "## Root Cause Hypothesis\n"
                "New synchronous enrichment middleware added to `/v2/checkout` is holding upstream HTTP keep-alive connections open while waiting on downstream database reads, exhausting Envoy worker threads.\n\n"
                "## Evidence & Historical Correlation\n"
                "- Matches **API Gateway 504 Timeout Runbook**: `upstream_response_time` spikes with normal edge CPU.\n"
                "- Similar signature observed in prior PostgreSQL pool saturation incidents.\n\n"
                "## Immediate Mitigation Steps\n"
                "1. Shift 50% of EU-West checkout traffic away from canary revision `rel-2026.12.14`.\n"
                "2. Scale `edge-gateway` and `payments-api` deployments by +40%.\n"
                "3. Enable circuit breaking on non-critical analytics enrichment calls.\n\n"
                "## Verification & Prevention\n"
                "- Confirm 504 ratio falls below `0.1%` over a 10-minute rolling window.\n"
                "- Add automated load-test latency gate before promoting ingress middleware changes.\n\n"
                "Confidence: 94%"
            ),
        },
        {
            "title": "PostgreSQL Primary Replication Lag > 42s",
            "description": "Read replicas in `us-east-1b` fell 42 seconds behind primary during batch invoice settlement. Read-after-write consistency checks firing alerts.",
            "status": "investigating",
            "severity": "high",
            "service": "postgres-primary",
            "environment": "PROD",
            "assigned_to": "Priya Nair",
            "confidence_score": 91,
            "created_at": now - timedelta(hours=2, minutes=12),
            "ai_analysis": (
                "## Executive Summary\n"
                "Streaming replication lag breached the 15s SLA threshold on `us-east-1b` read replicas during a high-throughput batch write window.\n\n"
                "## Root Cause Hypothesis\n"
                "Bulk invoice settlement emitted large WAL bursts without chunked throttling, saturating replica WAL replay IOPS.\n\n"
                "## Evidence & Historical Correlation\n"
                "- Aligns with **PostgreSQL Connection Pool Exhaustion SOP** patterns during unthrottled batch updates.\n"
                "- Elevated `idle in transaction` session count observed on writer node.\n\n"
                "## Immediate Mitigation Steps\n"
                "1. Throttle invoice settlement batch size from 10,000 to 1,000 rows with 200ms pacing.\n"
                "2. Route strict read-after-write queries temporarily to the primary connection pool.\n"
                "3. Verify replica disk IOPS headroom and terminate stale idle transactions.\n\n"
                "## Verification & Prevention\n"
                "- Monitor `pg_stat_replication.replay_lag` returning under 2s.\n"
                "- Isolate heavy ETL jobs onto dedicated logical batch windows.\n\n"
                "Confidence: 91%"
            ),
        },
        {
            "title": "Redis Session Cluster Eviction Storm",
            "description": "Cache hit rate declined from 96.8% to 71.2% on shard-03. Users intermittently prompted to re-authenticate across web and mobile clients.",
            "status": "open",
            "severity": "high",
            "service": "redis-session",
            "environment": "PROD",
            "assigned_to": "David Chen",
            "confidence_score": 88,
            "created_at": now - timedelta(hours=4, minutes=45),
            "ai_analysis": (
                "## Executive Summary\n"
                "Shard-03 memory usage hit `maxmemory` triggering aggressive `allkeys-lru` evictions that purged active user session tokens.\n\n"
                "## Root Cause Hypothesis\n"
                "Idempotency keys deployed under prefix `idem:v3:*` appear to lack a TTL expiration, causing monotonic memory growth concentrated on a single hash slot.\n\n"
                "## Evidence & Historical Correlation\n"
                "- Directly matches **Redis Cluster Memory Eviction Playbook**.\n\n"
                "## Immediate Mitigation Steps\n"
                "1. Run `--bigkeys` scan on shard-03 replica to confirm `idem:v3:*` growth.\n"
                "2. Apply 24h TTL sweep on orphaned idempotency keys.\n"
                "3. Temporarily raise shard memory limit by 25% to stabilize auth sessions.\n\n"
                "## Verification & Prevention\n"
                "- Watch `evicted_keys/sec` drop to zero and hit rate recover above 94%.\n\n"
                "Confidence: 88%"
            ),
        },
        {
            "title": "Auth Gateway Intermittent 401 on AP-South",
            "description": "Approximately 1.8% of freshly minted JWT access tokens rejected by `ap-south-1` nodes with `immature signature` error.",
            "status": "resolved",
            "severity": "medium",
            "service": "auth-gateway",
            "environment": "PROD",
            "assigned_to": "Arjun Mehta",
            "confidence_score": 96,
            "created_at": now - timedelta(days=1, hours=3),
            "ai_analysis": (
                "## Executive Summary\n"
                "Two regional auth verifiers in `ap-south-1` experienced 4.2-second NTP drift, rejecting newly signed JWT tokens.\n\n"
                "## Root Cause Hypothesis\n"
                "Host time skew caused `iat` timestamps to appear in the future relative to local verifier clocks.\n\n"
                "## Evidence & Historical Correlation\n"
                "- Exact match with **JWT Clock Skew & Auth Rotation Procedure**.\n\n"
                "## Immediate Mitigation Steps\n"
                "1. Force chrony NTP resynchronization on affected nodes.\n"
                "2. Enable 30-second claim leeway across edge token verifiers.\n\n"
                "## Verification & Prevention\n"
                "- Confirmed 0 immature-signature errors over the last 18 hours.\n\n"
                "Confidence: 96%"
            ),
        },
        {
            "title": "Billing Webhook Dead-Letter Backlog",
            "description": "Retry queue reached 14,200 pending events after downstream PSP transient outage. Processing throughput degraded to 22 events/s.",
            "status": "resolved",
            "severity": "medium",
            "service": "billing-worker",
            "environment": "PROD",
            "assigned_to": "Maya Rodriguez",
            "confidence_score": 92,
            "created_at": now - timedelta(days=2, hours=5),
            "ai_analysis": (
                "## Executive Summary\n"
                "Worker pool saturated while draining delayed PSP webhook retries without jittered backoff.\n\n"
                "## Root Cause Hypothesis\n"
                "Synchronized retry window triggered thundering herd against `billing-worker` consumers.\n\n"
                "## Evidence & Historical Correlation\n"
                "- Correlates directly with **Postmortem PM-2026-014: Webhook Retry Storm**.\n\n"
                "## Immediate Mitigation Steps\n"
                "1. Enabled per-tenant concurrency cap and full-jitter backoff.\n"
                "2. Drained backlog smoothly using isolated replay workers.\n\n"
                "## Verification & Prevention\n"
                "- Queue depth returned to baseline (< 25 pending events).\n\n"
                "Confidence: 92%"
            ),
        },
        {
            "title": "Search Cluster Heap Pressure Warning",
            "description": "Staging cluster node `search-02` crossed 87% JVM heap usage during full catalog re-indexing run.",
            "status": "open",
            "severity": "low",
            "service": "search-cluster",
            "environment": "STAGE",
            "assigned_to": "David Chen",
            "confidence_score": 83,
            "created_at": now - timedelta(days=3, hours=2),
            "ai_analysis": (
                "## Executive Summary\n"
                "Staging re-index workload allocated oversized bulk buffers causing elevated GC pause durations.\n\n"
                "## Root Cause Hypothesis\n"
                "Unbounded concurrency in nightly index builder pushed `search-02` old-gen heap past 85%.\n\n"
                "## Immediate Mitigation Steps\n"
                "1. Reduce bulk index batch size from 5MB to 1.5MB.\n"
                "2. Stagger shard refresh intervals during full re-index.\n\n"
                "Confidence: 83%"
            ),
        },
        {
            "title": "Payments API TLS Certificate Renewal Notice",
            "description": "Automated cert probe flagged wildcard certificate for `*.internal.pay` expiring in 11 days in staging.",
            "status": "resolved",
            "severity": "low",
            "service": "payments-api",
            "environment": "STAGE",
            "assigned_to": "Priya Nair",
            "confidence_score": 95,
            "created_at": now - timedelta(days=4, hours=7),
            "ai_analysis": (
                "## Executive Summary\n"
                "Cert-manager DNS-01 challenge stalled on rotated IAM token; manual secret refresh completed renewal.\n\n"
                "## Verification & Prevention\n"
                "- New certificate valid for 90 days. Alert threshold set at 21 days.\n\n"
                "Confidence: 95%"
            ),
        },
        {
            "title": "Notification Service Delivery Delay",
            "description": "Transactional email dispatch p95 latency rose to 14s after SMTP relay rate limit triggered soft throttling.",
            "status": "resolved",
            "severity": "medium",
            "service": "notification-svc",
            "environment": "PROD",
            "assigned_to": "Maya Rodriguez",
            "confidence_score": 89,
            "created_at": now - timedelta(days=5, hours=4),
            "ai_analysis": (
                "## Executive Summary\n"
                "Digest email campaign shared the same relay lane as high-priority incident notifications, causing temporary queue contention.\n\n"
                "## Immediate Mitigation Steps\n"
                "1. Split priority transactional lane from bulk digest queue.\n"
                "2. Failed over digest bursts to secondary provider.\n\n"
                "Confidence: 89%"
            ),
        },
    ]


async def seed_database(db: AsyncSession, seed_demo: bool = True) -> None:
    """Idempotently seed demo user, knowledge base runbooks, and baseline incidents."""
    if not seed_demo:
        return

    demo_email = settings.DEMO_EMAIL.strip().lower()
    existing_user = (await db.execute(select(User).where(User.email == demo_email))).scalars().first()
    if not existing_user:
        demo_user = User(
            email=demo_email,
            full_name="Arjun Mehta",
            hashed_password=get_password_hash(settings.DEMO_PASSWORD),
            is_active=True,
            is_superuser=True,
        )
        db.add(demo_user)
        await db.commit()

    # Seed Knowledge Base if empty
    kb_count = (await db.execute(select(func.count(KnowledgeDocument.id)))).scalar() or 0
    if kb_count == 0:
        for item in SEED_KNOWLEDGE:
            content = item["content"]
            doc = KnowledgeDocument(
                title=item["title"],
                category=item["category"],
                service=item["service"],
                filename=item["filename"],
                content=content,
                size_bytes=len(content.encode("utf-8")),
                chunk_count=1,
            )
            db.add(doc)
            await db.flush()
            chunks = vector_store_manager.add_document(
                doc_id=f"kb:{doc.id}",
                text=content,
                metadata={
                    "type": item["category"],
                    "title": item["title"],
                    "service": item["service"],
                    "source_id": str(doc.id),
                },
            )
            doc.chunk_count = max(1, chunks)
        await db.commit()

    # Seed Incidents if empty
    inc_count = (await db.execute(select(func.count(Incident.id)))).scalar() or 0
    if inc_count == 0:
        now = datetime.now(timezone.utc)
        for item in _seed_incidents_data(now):
            inc = Incident(**item)
            inc.updated_at = item["created_at"] + timedelta(minutes=6)
            db.add(inc)
            await db.flush()
            vector_store_manager.add_document(
                doc_id=f"inc:{inc.id}",
                text=f"{inc.title}\n{inc.description or ''}\n{inc.ai_analysis or ''}",
                metadata={
                    "type": "incident",
                    "title": inc.title,
                    "service": inc.service,
                    "severity": inc.severity,
                    "status": inc.status,
                    "source_id": str(inc.id),
                },
            )
        await db.commit()
