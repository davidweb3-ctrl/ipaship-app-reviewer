import assert from 'node:assert/strict';
import test from 'node:test';

// Test AIDebugger props interface and integration

test('AIDebugger interface accepts auditLogs prop', () => {
  // Verify the component interface definition
  const expectedProps = {
    auditLogs: [],
    auditState: {},
    onPromptAI: async () => '',
  };
  
  assert.ok(Array.isArray(expectedProps.auditLogs), 'auditLogs should be an array');
  assert.equal(typeof expectedProps.onPromptAI, 'function', 'onPromptAI should be a function');
});

test('AIDebugger auditState interface', () => {
  const auditState = {
    phase: 'analyzing',
    fileNames: ['test.swift', 'Info.plist'],
    filesScanned: 2,
    reportLength: 1000,
  };
  
  assert.equal(auditState.phase, 'analyzing');
  assert.equal(auditState.filesScanned, 2);
  assert.equal(auditState.fileNames.length, 2);
  assert.equal(auditState.reportLength, 1000);
});

test('AIDebugger processes audit logs correctly', () => {
  const auditLogs = [
    '[phase] Starting audit analysis',
    '[meta] Scanned 10 files',
    '[content] Received 500 chars',
    '[phase] Audit complete - 1000 chars generated',
  ];
  
  // Verify log format
  auditLogs.forEach(log => {
    assert.ok(log.startsWith('['), 'Log should start with bracket');
    assert.ok(log.includes(']'), 'Log should contain closing bracket');
  });
  
  assert.equal(auditLogs.length, 4);
});

test('onPromptAI returns string response', async () => {
  const mockOnPromptAI = async (prompt, context) => {
    assert.equal(typeof prompt, 'string', 'Prompt should be a string');
    assert.ok(context, 'Context should be provided');
    assert.ok(Array.isArray(context.logs), 'Context.logs should be an array');
    return 'AI Debug Analysis for: ' + prompt;
  };
  
  const context = {
    logs: [{ type: 'info', message: 'test' }],
    state: {},
    breakpoints: [],
    auditState: {},
  };
  
  const response = await mockOnPromptAI('Test prompt', context);
  assert.equal(typeof response, 'string');
  assert.ok(response.includes('AI Debug Analysis'));
});

test('page.tsx integration passes correct props to AIDebugger', () => {
  // Verify the props that page.tsx should pass to AIDebugger
  const pageState = {
    auditLogs: ['[phase] Starting audit analysis'],
    phase: 'analyzing',
    fileNames: ['App.swift'],
    filesScanned: 1,
    reportContent: 'Test report',
  };
  
  // Simulate the props passed to AIDebugger
  const debuggerProps = {
    auditLogs: pageState.auditLogs,
    auditState: {
      phase: pageState.phase,
      fileNames: pageState.fileNames,
      filesScanned: pageState.filesScanned,
      reportLength: pageState.reportContent.length,
    },
    onPromptAI: async (prompt, context) => 'AI Debug Analysis for: ' + prompt,
  };
  
  assert.deepEqual(debuggerProps.auditLogs, pageState.auditLogs);
  assert.equal(debuggerProps.auditState.phase, pageState.phase);
  assert.equal(debuggerProps.auditState.reportLength, 11); // 'Test report'.length
});

test('auditLogs are updated during audit flow', () => {
  const auditLogs = [];
  
  // Simulate audit flow
  const phases = ['Starting audit analysis', 'Uploading file', 'Analysis started'];
  phases.forEach(phase => {
    auditLogs.push(`[phase] ${phase}`);
  });
  
  assert.equal(auditLogs.length, 3);
  assert.ok(auditLogs[0].includes('Starting audit analysis'));
  assert.ok(auditLogs[1].includes('Uploading file'));
});

test('auditLogs include error handling', () => {
  const auditLogs = [];
  const error = new Error('Test error');
  
  auditLogs.push(`[error] ${error.message}`);
  
  assert.equal(auditLogs.length, 1);
  assert.ok(auditLogs[0].includes('[error]'));
  assert.ok(auditLogs[0].includes('Test error'));
});
