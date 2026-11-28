import { test, expect } from '@playwright/test';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Account, Transfer } from '../../src/types/api';

/**
 * Consumer-Driven API Contract Validation Suite
 * Bridges FinUI React TypeScript types and mocks with FinLedger backend schemas
 */

test.describe('FinLedger Backend API Contract Validation', () => {
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);

  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const accountSchemaPath = path.resolve(
    currentDir,
    '../../../tests-java-restassured/src/test/resources/account-schema.json'
  );
  const transferSchemaPath = path.resolve(
    currentDir,
    '../../../tests-java-restassured/src/test/resources/transfer-schema.json'
  );

  test('Validates FinUI Account contract models against backend account-schema.json', async () => {
    expect(fs.existsSync(accountSchemaPath)).toBe(true);
    const schemaContent = JSON.parse(fs.readFileSync(accountSchemaPath, 'utf-8'));
    delete schemaContent.$schema;
    const validate = ajv.compile(schemaContent);

    // FinUI Account mock object
    const sampleAccount: Account = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      owner_name: 'Deutsche Bank Liquidity Ops',
      currency: 'USD',
      balance: 154200.5,
      status: 'ACTIVE',
      created_at: '2026-11-28T10:00:00Z',
    };

    const valid = validate(sampleAccount);
    if (!valid) {
      console.error('Validation errors:', validate.errors);
    }
    expect(valid).toBe(true);
  });

  test('Validates FinUI Transfer contract models against backend transfer-schema.json', async () => {
    expect(fs.existsSync(transferSchemaPath)).toBe(true);
    const schemaContent = JSON.parse(fs.readFileSync(transferSchemaPath, 'utf-8'));
    delete schemaContent.$schema;
    const validate = ajv.compile(schemaContent);

    // FinUI Transfer mock object
    const sampleTransfer: Transfer = {
      id: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
      from_account_id: '550e8400-e29b-41d4-a716-446655440000',
      to_account_id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      amount: 12500.0,
      idempotency_key: 'idemp-contract-verification-001',
      status: 'COMPLETED',
      created_at: '2026-11-28T10:05:00Z',
    };

    const valid = validate(sampleTransfer);
    if (!valid) {
      console.error('Validation errors:', validate.errors);
    }
    expect(valid).toBe(true);
  });

  test('Rejects invalid account schema contract', async () => {
    const schemaContent = JSON.parse(fs.readFileSync(accountSchemaPath, 'utf-8'));
    delete schemaContent.$schema;
    const validate = ajv.compile(schemaContent);

    const malformedAccount = {
      id: 'invalid-non-uuid',
      owner_name: '',
      currency: 'INVALID_CURRENCY',
      balance: 'not-a-number',
      status: 'NON_EXISTENT_STATUS',
      created_at: '2026-11-28T10:00:00Z',
    };

    const valid = validate(malformedAccount);
    expect(valid).toBe(false);
  });

  test('Rejects invalid transfer schema contract (negative amount & invalid UUID)', async () => {
    const schemaContent = JSON.parse(fs.readFileSync(transferSchemaPath, 'utf-8'));
    delete schemaContent.$schema;
    const validate = ajv.compile(schemaContent);

    const malformedTransfer = {
      id: 'not-uuid',
      from_account_id: 'bad-uuid',
      to_account_id: 'bad-uuid',
      amount: -50.0,
      idempotency_key: '',
      status: 'UNKNOWN_STATUS',
      created_at: '2026-11-28T10:00:00Z',
    };

    const valid = validate(malformedTransfer);
    expect(valid).toBe(false);
  });
});
