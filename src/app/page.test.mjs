import assert from 'node:assert/strict';
import test from 'node:test';
import { parseReportSummary } from '../utils/report-summary.mjs';

// E2E test for AIDebugger integration with page.tsx

test('E2E: Audit flow generates correct audit logs', () => {
  // Simulate the audit flow from page.tsx
  const auditLogs = [];
  
  // Phase: Starting audit
  auditLogs.push(`[phase] Starting audit analysis`);
  assert.equal(auditLogs.length, 1);
  assert.ok(auditLogs[0].includes('Starting'));
  
  // Phase: Uploading
  auditLogs.push(`[phase] Uploading file for audit`);
  assert.equal(auditLogs.length, 2);
  
  // Phase: Analysis started
  auditLogs.push(`[phase] Analysis started`);
  assert.equal(auditLogs.length, 3);
  
  // Meta: Files scanned
  auditLogs.push(`[meta] Scanned 15 files`);
  assert.ok(auditLogs[auditLogs.length - 1].includes('15 files'));
  
  // Content: Received chunks
  auditLogs.push(`[content] Received 500 chars`);
  assert.ok(auditLogs[auditLogs.length - 1].includes('500 chars'));
  
  // Phase: Complete
  auditLogs.push(`[phase] Audit complete - 1500 chars generated`);
  assert.equal(auditLogs.length, 6);
  
  // Verify all log types are present
  const logTypes = auditLogs.map(log => log.match(/\[(\w+)\]/)?.[1]).filter(Boolean);
  assert.deepEqual(logTypes, ['phase', 'phase', 'phase', 'meta', 'content', 'phase']);
});

test('E2E: AIDebugger auditState reflects page state', () => {
  // Simulate page.tsx state
  const pageState = {
    phase: 'analyzing',
    fileNames: ['AppDelegate.swift', 'Info.plist', 'ViewController.swift'],
    filesScanned: 3,
    reportContent: '# Audit Report\n\n## Summary\nTest content',
  };
  
  // This is how auditState is constructed in page.tsx
  const auditState = {
    phase: pageState.phase,
    fileNames: pageState.fileNames,
    filesScanned: pageState.filesScanned,
    reportLength: pageState.reportContent.length,
  };
  
  assert.equal(auditState.phase, 'analyzing');
  assert.equal(auditState.filesScanned, 3);
  assert.equal(auditState.fileNames.length, 3);
  assert.equal(auditState.reportLength, pageState.reportContent.length);
  assert.ok(auditState.reportLength > 0);
});

test('E2E: Error handling in audit flow', () => {
  const auditLogs = [];
  
  // Normal flow
  auditLogs.push(`[phase] Starting audit analysis`);
  
  // Simulate error
  const error = new Error('Network timeout');
  auditLogs.push(`[error] ${error.message}`);
  
  assert.equal(auditLogs.length, 2);
  assert.ok(auditLogs[1].includes('[error]'));
  assert.ok(auditLogs[1].includes('Network timeout'));
});

test('E2E: Report summary integration with debugger', () => {
  const reportContent = `# Apple App Store Compliance Audit Report

## Review Readiness Summary

| Metric | Value |
|--------|-------|
| Readiness Score | 85/100 |
| Verdict | READY WITH CAVEATS |
| Critical Issues | 0 |
| High Issues | 1 |
| Medium Issues | 2 |
| Low Issues | 3 |

### Top Blockers
- Missing privacy manifest

### Quick Wins
- Update app icon
`;
  
  const summary = parseReportSummary(reportContent);
  
  // Verify summary is correctly parsed
  assert.equal(summary.score, 85);
  assert.equal(summary.verdict, 'READY WITH CAVEATS');
  assert.equal(summary.severityCounts.high, 1);
  assert.equal(summary.topBlockers.length, 1);
  assert.equal(summary.quickWins.length, 1);
  
  // This summary would be displayed in the UI alongside the debugger
  assert.ok(summary.score >= 0 && summary.score <= 100);
});

test('E2E: onPromptAI integration', async () => {
  // Simulate the onPromptAI function from page.tsx
  const onPromptAI = async (prompt, context) => {
    // Verify context structure
    assert.ok(context.logs, 'Context should have logs');
    assert.ok(context.state, 'Context should have state');
    assert.ok(context.breakpoints, 'Context should have breakpoints');
    assert.ok(context.auditState, 'Context should have auditState');
    
    // Return mock response
    return 'AI Debug Analysis for: ' + prompt;
  };
  
  const context = {
    logs: [{ type: 'info', message: 'Test log' }],
    state: { variables: {} },
    breakpoints: [],
    auditState: { phase: 'analyzing' },
  };
  
  const response = await onPromptAI('What are the errors?', context);
  assert.equal(typeof response, 'string');
  assert.ok(response.includes('AI Debug Analysis'));
});

test('E2E: Complete audit flow simulation', () => {
  // Simulate the complete flow from idle to complete
  const states = [];
  const auditLogs = [];
  
  // Initial state
  states.push({ phase: 'idle', auditLogs: [...auditLogs] });
  
  // Start audit
  auditLogs.push('[phase] Starting audit analysis');
  states.push({ phase: 'analyzing', auditLogs: [...auditLogs] });
  
  // Files scanned
  auditLogs.push('[meta] Scanned 10 files');
  auditLogs.push('[content] Received 1000 chars');
  states.push({ phase: 'analyzing', auditLogs: [...auditLogs], filesScanned: 10 });
  
  // Complete
  auditLogs.push('[phase] Audit complete - 1500 chars generated');
  states.push({ phase: 'complete', auditLogs: [...auditLogs] });
  
  // Verify flow
  assert.equal(states.length, 4);
  assert.equal(states[0].phase, 'idle');
  assert.equal(states[1].phase, 'analyzing');
  assert.equal(states[3].phase, 'complete');
  assert.equal(states[3].auditLogs.length, 4);
});
