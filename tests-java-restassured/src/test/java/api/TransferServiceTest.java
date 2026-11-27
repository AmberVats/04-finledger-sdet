package api;

import io.restassured.http.ContentType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static io.restassured.RestAssured.given;
import static io.restassured.module.jsv.JsonSchemaValidator.matchesJsonSchemaInClasspath;
import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Integration, idempotency, and error-handling tests for the Ledger / Transfer Service.
 */
@DisplayName("Transfer Service API Tests")
class TransferServiceTest extends BaseTest {

    private String sourceAccountId;
    private String destAccountId;

    @BeforeEach
    void setupAccounts() {
        sourceAccountId = createAccountAndGetId("Source User " + uniqueKey(), "USD", 5000.00);
        destAccountId = createAccountAndGetId("Dest User " + uniqueKey(), "USD", 1000.00);
    }

    // ─── Successful Transfer ───────────────────────────────────────────────────

    @Test
    @DisplayName("POST /transfers - Successful transfer returns 201 and matches schema")
    void createTransfer_validData_returns201AndMatchesSchema() {
        Map<String, Object> body = new HashMap<>();
        body.put("from_account_id", sourceAccountId);
        body.put("to_account_id", destAccountId);
        body.put("amount", 100.00);
        body.put("idempotency_key", uniqueKey());

        given()
            .baseUri(LEDGER_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/transfers")
        .then()
            .statusCode(201)
            .contentType(ContentType.JSON)
            .body(matchesJsonSchemaInClasspath("transfer-schema.json"))
            .body("from_account_id", equalTo(sourceAccountId))
            .body("to_account_id", equalTo(destAccountId))
            .body("amount", closeTo(100.0, 0.01))
            .body("status", equalTo("COMPLETED"));
    }

    // ─── Service-to-Service Integration ────────────────────────────────────────

    @Test
    @DisplayName("POST /transfers - Verify balances updated in account-service after transfer")
    void createTransfer_verifyBalancesUpdated() {
        double initialSourceBalance = getAccountBalance(sourceAccountId);
        double initialDestBalance = getAccountBalance(destAccountId);
        double transferAmount = 250.00;

        createTransfer(sourceAccountId, destAccountId, transferAmount, uniqueKey());

        double newSourceBalance = getAccountBalance(sourceAccountId);
        double newDestBalance = getAccountBalance(destAccountId);

        assertEquals(initialSourceBalance - transferAmount, newSourceBalance, 0.01,
                "Source balance should be debited");
        assertEquals(initialDestBalance + transferAmount, newDestBalance, 0.01,
                "Destination balance should be credited");
    }

    // ─── Idempotency & Concurrency Safety ──────────────────────────────────────

    @Test
    @DisplayName("POST /transfers - Duplicate idempotency key returns 409, funds debited only once")
    void createTransfer_duplicateIdempotencyKey_returns409() {
        String idempotencyKey = uniqueKey();
        double initialSourceBalance = getAccountBalance(sourceAccountId);
        double transferAmount = 200.00;

        Map<String, Object> body = new HashMap<>();
        body.put("from_account_id", sourceAccountId);
        body.put("to_account_id", destAccountId);
        body.put("amount", transferAmount);
        body.put("idempotency_key", idempotencyKey);

        // First request - should succeed
        given()
            .baseUri(LEDGER_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/transfers")
        .then()
            .statusCode(201);

        // Second request with same key - should return 409
        given()
            .baseUri(LEDGER_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/transfers")
        .then()
            .statusCode(409);

        // Verify funds were only debited once
        double finalSourceBalance = getAccountBalance(sourceAccountId);
        assertEquals(initialSourceBalance - transferAmount, finalSourceBalance, 0.01,
                "Balance should only be debited once despite duplicate request");
    }

    // ─── GET Transfer ──────────────────────────────────────────────────────────

    @Test
    @DisplayName("GET /transfers/{id} - Fetch existing transfer returns 200")
    void getTransfer_existingId_returns200() {
        Map<String, Object> transfer = createTransfer(sourceAccountId, destAccountId, 50.00, uniqueKey());
        String transferId = (String) transfer.get("id");

        given()
            .baseUri(LEDGER_SERVICE_URL)
        .when()
            .get("/transfers/{id}", transferId)
        .then()
            .statusCode(200)
            .body(matchesJsonSchemaInClasspath("transfer-schema.json"))
            .body("id", equalTo(transferId))
            .body("status", equalTo("COMPLETED"));
    }

    @Test
    @DisplayName("GET /transfers/{id} - Non-existent transfer returns 404")
    void getTransfer_nonExistentId_returns404() {
        given()
            .baseUri(LEDGER_SERVICE_URL)
        .when()
            .get("/transfers/{id}", UUID.randomUUID().toString())
        .then()
            .statusCode(404);
    }

    // ─── Error Handling Matrix ─────────────────────────────────────────────────

    @Test
    @DisplayName("POST /transfers - Insufficient funds returns 422, balance unchanged")
    void createTransfer_insufficientFunds_returns422() {
        double initialBalance = getAccountBalance(sourceAccountId);

        Map<String, Object> body = new HashMap<>();
        body.put("from_account_id", sourceAccountId);
        body.put("to_account_id", destAccountId);
        body.put("amount", 999999.00);
        body.put("idempotency_key", uniqueKey());

        given()
            .baseUri(LEDGER_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/transfers")
        .then()
            .statusCode(422)
            .body("detail", containsStringIgnoringCase("Insufficient funds"));

        // Verify balance unchanged
        double currentBalance = getAccountBalance(sourceAccountId);
        assertEquals(initialBalance, currentBalance, 0.01,
                "Source balance should remain unchanged after failed transfer");
    }

    @Test
    @DisplayName("POST /transfers - Non-existent source account returns 404")
    void createTransfer_nonExistentSource_returns404() {
        Map<String, Object> body = new HashMap<>();
        body.put("from_account_id", UUID.randomUUID().toString());
        body.put("to_account_id", destAccountId);
        body.put("amount", 100.00);
        body.put("idempotency_key", uniqueKey());

        given()
            .baseUri(LEDGER_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/transfers")
        .then()
            .statusCode(404)
            .body("detail", containsStringIgnoringCase("not found"));
    }

    @Test
    @DisplayName("POST /transfers - Non-existent destination account returns 404")
    void createTransfer_nonExistentDestination_returns404() {
        Map<String, Object> body = new HashMap<>();
        body.put("from_account_id", sourceAccountId);
        body.put("to_account_id", UUID.randomUUID().toString());
        body.put("amount", 100.00);
        body.put("idempotency_key", uniqueKey());

        given()
            .baseUri(LEDGER_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/transfers")
        .then()
            .statusCode(404)
            .body("detail", containsStringIgnoringCase("not found"));
    }

    @Test
    @DisplayName("POST /transfers - Zero amount returns 400 or 422")
    void createTransfer_zeroAmount_returns422() {
        Map<String, Object> body = new HashMap<>();
        body.put("from_account_id", sourceAccountId);
        body.put("to_account_id", destAccountId);
        body.put("amount", 0);
        body.put("idempotency_key", uniqueKey());

        given()
            .baseUri(LEDGER_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/transfers")
        .then()
            .statusCode(anyOf(equalTo(400), equalTo(422)));
    }

    @Test
    @DisplayName("POST /transfers - Negative amount returns 400 or 422")
    void createTransfer_negativeAmount_returns422() {
        Map<String, Object> body = new HashMap<>();
        body.put("from_account_id", sourceAccountId);
        body.put("to_account_id", destAccountId);
        body.put("amount", -100.00);
        body.put("idempotency_key", uniqueKey());

        given()
            .baseUri(LEDGER_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/transfers")
        .then()
            .statusCode(anyOf(equalTo(400), equalTo(422)));
    }

    @Test
    @DisplayName("POST /transfers - Frozen source account returns 403")
    void createTransfer_frozenSourceAccount_returns403() {
        // Use the pre-seeded frozen account
        String frozenAccountId = "a0000000-0000-0000-0000-000000000004";

        Map<String, Object> body = new HashMap<>();
        body.put("from_account_id", frozenAccountId);
        body.put("to_account_id", destAccountId);
        body.put("amount", 100.00);
        body.put("idempotency_key", uniqueKey());

        given()
            .baseUri(LEDGER_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/transfers")
        .then()
            .statusCode(403)
            .body("detail", containsStringIgnoringCase("frozen"));
    }

    @Test
    @DisplayName("POST /transfers - Malformed JSON payload returns 400 or 422")
    void createTransfer_malformedPayload_returns422() {
        given()
            .baseUri(LEDGER_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body("{ invalid json }")
        .when()
            .post("/transfers")
        .then()
            .statusCode(anyOf(equalTo(400), equalTo(422)));
    }

    @Test
    @DisplayName("POST /transfers - Missing required fields returns 400 or 422")
    void createTransfer_missingFields_returns422() {
        Map<String, Object> body = new HashMap<>();
        body.put("amount", 100.00);

        given()
            .baseUri(LEDGER_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/transfers")
        .then()
            .statusCode(anyOf(equalTo(400), equalTo(422)));
    }

    @Test
    @DisplayName("POST /transfers - Same source and destination account returns 400 or 422")
    void createTransfer_sameAccount_returns422() {
        Map<String, Object> body = new HashMap<>();
        body.put("from_account_id", sourceAccountId);
        body.put("to_account_id", sourceAccountId);
        body.put("amount", 100.00);
        body.put("idempotency_key", uniqueKey());

        given()
            .baseUri(LEDGER_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/transfers")
        .then()
            .statusCode(anyOf(equalTo(400), equalTo(422)));
    }

    // ─── Health Check ──────────────────────────────────────────────────────────

    @Test
    @DisplayName("GET /health - Ledger service health check returns 200")
    void healthCheck_returns200() {
        given()
            .baseUri(LEDGER_SERVICE_URL)
        .when()
            .get("/health")
        .then()
            .statusCode(200)
            .body("status", anyOf(equalTo("UP"), equalTo("DEGRADED")))
            .body("service", equalTo("ledger-service"));
    }
}
