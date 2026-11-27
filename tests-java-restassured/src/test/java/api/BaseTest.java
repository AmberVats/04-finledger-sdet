package api;

import io.restassured.RestAssured;
import io.restassured.config.JsonConfig;
import io.restassured.config.RestAssuredConfig;
import io.restassured.http.ContentType;
import io.restassured.path.json.config.JsonPathConfig;
import io.restassured.response.Response;
import org.junit.jupiter.api.BeforeAll;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static io.restassured.RestAssured.given;

/**
 * Base test class with shared configuration and helper methods.
 */
public abstract class BaseTest {

    protected static final String ACCOUNT_SERVICE_URL = "http://localhost:8081";
    protected static final String LEDGER_SERVICE_URL = "http://localhost:8082";

    @BeforeAll
    static void setupRestAssured() {
        RestAssured.enableLoggingOfRequestAndResponseIfValidationFails();
        RestAssured.config = RestAssuredConfig.config()
                .jsonConfig(JsonConfig.jsonConfig().numberReturnType(JsonPathConfig.NumberReturnType.DOUBLE));
    }

    /**
     * Creates an account and returns the full response as a Map.
     */
    protected Map<String, Object> createAccount(String ownerName, String currency, double initialDeposit) {
        Map<String, Object> body = new HashMap<>();
        body.put("owner_name", ownerName);
        body.put("currency", currency);
        body.put("initial_deposit", initialDeposit);

        Response response = given()
                .baseUri(ACCOUNT_SERVICE_URL)
                .contentType(ContentType.JSON)
                .body(body)
                .when()
                .post("/accounts")
                .then()
                .statusCode(201)
                .extract()
                .response();

        return response.jsonPath().getMap("$");
    }

    /**
     * Creates an account and returns only the account ID.
     */
    protected String createAccountAndGetId(String ownerName, String currency, double initialDeposit) {
        Map<String, Object> account = createAccount(ownerName, currency, initialDeposit);
        return (String) account.get("id");
    }

    /**
     * Gets the current balance of an account.
     */
    protected double getAccountBalance(String accountId) {
        return given()
                .baseUri(ACCOUNT_SERVICE_URL)
                .when()
                .get("/accounts/{id}", accountId)
                .then()
                .statusCode(200)
                .extract()
                .jsonPath()
                .getDouble("balance");
    }

    /**
     * Gets the account status.
     */
    protected String getAccountStatus(String accountId) {
        return given()
                .baseUri(ACCOUNT_SERVICE_URL)
                .when()
                .get("/accounts/{id}", accountId)
                .then()
                .statusCode(200)
                .extract()
                .jsonPath()
                .getString("status");
    }

    /**
     * Creates a transfer and returns the full response as a Map.
     */
    protected Map<String, Object> createTransfer(String fromAccountId, String toAccountId,
                                                  double amount, String idempotencyKey) {
        Map<String, Object> body = new HashMap<>();
        body.put("from_account_id", fromAccountId);
        body.put("to_account_id", toAccountId);
        body.put("amount", amount);
        body.put("idempotency_key", idempotencyKey);

        Response response = given()
                .baseUri(LEDGER_SERVICE_URL)
                .contentType(ContentType.JSON)
                .body(body)
                .when()
                .post("/transfers")
                .then()
                .statusCode(201)
                .extract()
                .response();

        return response.jsonPath().getMap("$");
    }

    /**
     * Generates a unique idempotency key.
     */
    protected String uniqueKey() {
        return UUID.randomUUID().toString();
    }
}
