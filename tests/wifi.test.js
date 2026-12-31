import test from 'node:test';
import assert from 'node:assert/strict';
import { wifiText } from '../src/wifi.js';
test('Wi-Fi preserves spaces, Chinese and escaped separators', () => {
  assert.equal(wifiText(' 客厅;A', 'x,y:z"\\ ', 'WPA'), 'WIFI:T:WPA;S: 客厅\\;A;P:x\\,y\\:z\\"\\\\ ;;');
});
test('Open Wi-Fi never contains a previous password', () => {
  assert.equal(wifiText('Guest', 'secret', 'nopass'), 'WIFI:T:nopass;S:Guest;;');
});
