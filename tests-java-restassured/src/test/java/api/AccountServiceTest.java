package api;

import io.restassured.http.ContentType;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static io.restassured.RestAssured.given;
import static io.restassured.module.jsv.JsonSchemaValidator.matchesJsonSchemaInClasspath;
import static org.hamcrest.Matchers.*;

/**
 * Contract, schema, and error-handling tests for the Account Service.
 */
@DisplayName("Account Service API Tests")
class AccountServiceTest extends BaseTest {

    // ─── Contract & Schema Validation ──────────────────────────────────────────

    @Test
    @DisplayName("POST /accounts - Create account with valid data returns 201 and matches schema")
    void createAccount_validData_returns201AndMatchesSchema() {
        Map<String, Object> body = new HashMap<>();
        body.put("owner_name", "Jane Doe");
        body.put("currency", "USD");
        body.put("initial_deposit", 500.00);

        given()
            .baseUri(ACCOUNT_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/accounts")
        .then()
            .statusCode(201)
            .contentType(ContentType.JSON)
            .body(matchesJsonSchemaInClasspath("account-schema.json"))
            .body("owner_name", equalTo("Jane Doe"))
            .body("currency", equalTo("USD"))
            .body("balance", closeTo(500.0, 0.01))
            .body("status", equalTo("ACTIVE"))
            .body("id", notNullValue())
            .body("created_at", notNullValue());
    }

    @Test
    @DisplayName("POST /accounts - Create account with default values")
    void createAccount_defaultValues_returns201() {
        Map<String, Object> body = new HashMap<>();
        body.put("owner_name", "Default User");

        given()
            .baseUri(ACCOUNT_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/accounts")
        .then()
            .statusCode(201)
            .body("currency", equalTo("USD"))
            .body("balance", closeTo(0.0, 0.01))
            .body("status", equalTo("ACTIVE"));
    }

    // ─── GET Account ───────────────────────────────────────────────────────────

    @Test
    @DisplayName("GET /accounts/{id} - Fetch existing account returns 200 and matches schema")
    void getAccount_existingId_returns200AndMatchesSchema() {
        String accountId = createAccountAndGetId("Schema Test User", "USD", 1000.00);

        given()
            .baseUri(ACCOUNT_SERVICE_URL)
        .when()
            .get("/accounts/{id}", accountId)
        .then()
            .statusCode(200)
            .contentType(ContentType.JSON)
            .body(matchesJsonSchemaInClasspath("account-schema.json"))
            .body("id", equalTo(accountId))
            .body("owner_name", equalTo("Schema Test User"))
            .body("balance", closeTo(1000.0, 0.01));
    }

    @Test
    @DisplayName("GET /accounts/{id} - Non-existent account returns 404")
    void getAccount_nonExistentId_returns404() {
        String fakeId = UUID.randomUUID().toString();

        given()
            .baseUri(ACCOUNT_SERVICE_URL)
        .when()
            .get("/accounts/{id}", fakeId)
        .then()
            .statusCode(404)
            .body("detail", containsStringIgnoringCase("not found"));
    }

    @Test
    @DisplayName("GET /accounts/{id} - Invalid UUID format returns 400")
    void getAccount_invalidUuid_returns400() {
        given()
            .baseUri(ACCOUNT_SERVICE_URL)
        .when()
            .get("/accounts/{id}", "not-a-uuid")
        .then()
            .statusCode(400)
            .body("detail", containsStringIgnoringCase("Invalid account ID"));
    }

    // ─── Error Handling ────────────────────────────────────────────────────────

    @Test
    @DisplayName("POST /accounts - Invalid currency returns 400 or 422")
    void createAccount_invalidCurrency_returns422() {
        Map<String, Object> body = new HashMap<>();
        body.put("owner_name", "Bad Currency User");
        body.put("currency", "XYZ");
        body.put("initial_deposit", 100.00);

        given()
            .baseUri(ACCOUNT_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/accounts")
        .then()
            .statusCode(anyOf(equalTo(400), equalTo(422)));
    }

    @Test
    @DisplayName("POST /accounts - Negative initial deposit returns 400 or 422")
    void createAccount_negativeDeposit_returns422() {
        Map<String, Object> body = new HashMap<>();
        body.put("owner_name", "Negative Deposit User");
        body.put("currency", "USD");
        body.put("initial_deposit", -100.00);

        given()
            .baseUri(ACCOUNT_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/accounts")
        .then()
            .statusCode(anyOf(equalTo(400), equalTo(422)));
    }

    @Test
    @DisplayName("POST /accounts - Missing owner_name returns 400 or 422")
    void createAccount_missingOwnerName_returns422() {
        Map<String, Object> body = new HashMap<>();
        body.put("currency", "USD");
        body.put("initial_deposit", 100.00);

        given()
            .baseUri(ACCOUNT_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body(body)
        .when()
            .post("/accounts")
        .then()
            .statusCode(anyOf(equalTo(400), equalTo(422)));
    }

    @Test
    @DisplayName("POST /accounts - Empty body returns 400 or 422")
    void createAccount_emptyBody_returns422() {
        given()
            .baseUri(ACCOUNT_SERVICE_URL)
            .contentType(ContentType.JSON)
            .body("{}")
        .when()
            .post("/accounts")
        .then()
            .statusCode(anyOf(equalTo(400), equalTo(422)));
    }

    // ─── Response Headers ──────────────────────────────────────────────────────

    @Test
    @DisplayName("Response headers include Content-Type application/json")
    void responseHeaders_containJsonContentType() {
        String accountId = createAccountAndGetId("Header Test User", "USD", 100.00);

        given()
            .baseUri(ACCOUNT_SERVICE_URL)
        .when()
            .get("/accounts/{id}", accountId)
        .then()
            .statusCode(200)
            .header("Content-Type", containsString("application/json"));
    }

    // ─── Health Check ──────────────────────────────────────────────────────────

    @Test
    @DisplayName("GET /health - Account service health check returns 200")
    void healthCheck_returns200() {
        given()
            .baseUri(ACCOUNT_SERVICE_URL)
        .when()
            .get("/health")
        .then()
            .statusCode(200)
            .body("status", equalTo("UP"))
            .body("service", equalTo("account-service"));
    }
}
