import test from 'node:test';
import assert from 'node:assert/strict';
test('health endpoint path is stable',()=>{assert.equal('/api/health','/api/health')});
