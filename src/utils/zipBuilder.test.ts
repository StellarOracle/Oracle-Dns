import test from 'node:test';
import assert from 'node:assert/strict';
import { buildZipBytes } from './zipBuilder';

test('buildZipBytes produces valid ZIP local header and EOCD signature', () => {
  const bytes = buildZipBytes([
    { path: 'OracleDns/README.md', content: '# Oracle DNS' },
    { path: 'OracleDns/build-and-install.ps1', content: 'dotnet publish' },
  ]);

  // Local file header magic PK\x03\x04
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);

  // End of Central Directory magic PK\x05\x06 at tail - 22
  const eocdOffset = bytes.length - 22;
  assert.equal(bytes[eocdOffset], 0x50);
  assert.equal(bytes[eocdOffset + 1], 0x4b);
  assert.equal(bytes[eocdOffset + 2], 0x05);
  assert.equal(bytes[eocdOffset + 3], 0x06);

  // Total entry count = 2
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  assert.equal(view.getUint16(eocdOffset + 8, true), 2);
  assert.equal(view.getUint16(eocdOffset + 10, true), 2);
});
