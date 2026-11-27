package perf;

import io.gatling.javaapi.core.*;
import io.gatling.javaapi.http.*;

import java.time.Duration;
import java.util.Iterator;
import java.util.Map;
import java.util.UUID;
import java.util.function.Supplier;
import java.util.stream.Stream;

import static io.gatling.javaapi.core.CoreDsl.*;
import static io.gatling.javaapi.http.HttpDsl.*;

/**
 * Gatling load simulation for FinLedger Transfer service.
 *
 * Load Profile:
 *   - Configurable ramp up to target concurrent users/sec over specified duration
 *   - 70% GET /accounts/{id} reads
 *   - 30% POST /transfers writes
 *
 * SLA Assertions:
 *   - p95 response time < 300ms
 *   - Success rate > 99%
 */
public class TransferLoadSimulation extends Simulation {

    // ─── Configuration ─────────────────────────────────────────────────────────

    private static final String ACCOUNT_SERVICE_URL = "http://localhost:8081";
    private static final String LEDGER_SERVICE_URL = "http://localhost:8082";

    // Configurable duration and users via System properties
    private static final int DURATION_SECONDS = Integer.parseInt(System.getProperty("gatling.duration", "60"));
    private static final int TARGET_USERS = Integer.parseInt(System.getProperty("gatling.users", "50"));
    private static final int READ_USERS = Math.max(1, (int) Math.round(TARGET_USERS * 0.7));
    private static final int WRITE_USERS = Math.max(1, TARGET_USERS - READ_USERS);

    // Pre-seeded account IDs from init.sql
    private static final String ACCOUNT_1 = "a0000000-0000-0000-0000-000000000001";
    private static final String ACCOUNT_2 = "a0000000-0000-0000-0000-000000000002";

    // ─── Feeders ───────────────────────────────────────────────────────────────

    // Feeder for account IDs (round-robin between seeded accounts)
    Iterator<Map<String, Object>> accountIdFeeder =
        Stream.generate((Supplier<Map<String, Object>>) () -> {
            String id = Math.random() > 0.5 ? ACCOUNT_1 : ACCOUNT_2;
            return Map.of("accountId", (Object) id);
        }).iterator();

    // Feeder for unique idempotency keys and small transfer amounts
    Iterator<Map<String, Object>> transferFeeder =
        Stream.generate((Supplier<Map<String, Object>>) () -> Map.of(
            "idempotencyKey", (Object) UUID.randomUUID().toString(),
            "transferAmount", (Object) (Math.round(Math.random() * 10 * 100.0) / 100.0 + 0.01),
            "fromAccount", (Object) ACCOUNT_1,
            "toAccount", (Object) ACCOUNT_2
        )).iterator();

    // ─── HTTP Protocol ─────────────────────────────────────────────────────────

    HttpProtocolBuilder httpProtocol = http
        .baseUrl(ACCOUNT_SERVICE_URL)
        .acceptHeader("application/json")
        .contentTypeHeader("application/json")
        .shareConnections();

    // ─── Scenarios ─────────────────────────────────────────────────────────────

    // Scenario 1: GET /accounts/{id} — Read account details (70% of traffic)
    ScenarioBuilder getAccountScenario = scenario("Get Account Details")
        .feed(accountIdFeeder)
        .exec(
            http("GET /accounts/{id}")
                .get(ACCOUNT_SERVICE_URL + "/accounts/#{accountId}")
                .check(status().is(200))
                .check(jsonPath("$.id").exists())
                .check(jsonPath("$.balance").exists())
        );

    // Scenario 2: POST /transfers — Create transfers (30% of traffic)
    ScenarioBuilder createTransferScenario = scenario("Create Transfer")
        .feed(transferFeeder)
        .exec(
            http("POST /transfers")
                .post(LEDGER_SERVICE_URL + "/transfers")
                .body(StringBody("""
                    {
                        "from_account_id": "#{fromAccount}",
                        "to_account_id": "#{toAccount}",
                        "amount": #{transferAmount},
                        "idempotency_key": "#{idempotencyKey}"
                    }
                    """))
                .check(status().in(201, 409, 422))
        );

    // ─── Load Profile & Assertions ─────────────────────────────────────────────

    {
        setUp(
            getAccountScenario.injectOpen(
                rampUsersPerSec(1).to(READ_USERS).during(Duration.ofSeconds(DURATION_SECONDS))
            ),
            createTransferScenario.injectOpen(
                rampUsersPerSec(1).to(WRITE_USERS).during(Duration.ofSeconds(DURATION_SECONDS))
            )
        )
        .protocols(httpProtocol)
        .assertions(
            global().responseTime().percentile3().lt(300),     // p95 < 300ms
            global().successfulRequests().percent().gt(99.0)   // < 1% failure rate
        );
    }
}
