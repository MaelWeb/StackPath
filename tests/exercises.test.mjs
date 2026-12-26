import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { spawnSync } from 'node:child_process'
import { unzipSync } from 'fflate'
import { workshopZip } from '../workshop/build.ts'
import { kitStages, kits, validReceipt, parseReports } from '../src/workshop.ts'

for (const stage of kitStages) {
  const kit = kits[stage]
  if (!kit.check) continue
  test('阶段 ' + stage + ' 的下载工程可独立运行，初始三项失败，参考实现通过且保护个人报告', () => {
    const dir = mkdtempSync(join(tmpdir(), 'stackpath-'))
    try {
      for (const [path, bytes] of Object.entries(unzipSync(workshopZip(kit.file)))) {
        const file = join(dir, path)
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, bytes)
      }
      function run(reference = false) {
        const args = kit.check.split(' ').slice(1)
        if (reference) args.push('--reference')
        const result = spawnSync(process.execPath, args, {
          cwd: dir,
          stdio: 'ignore',
          timeout: 15000,
        })
        assert.equal(result.status, reference ? 0 : 1, result.stderr)
        const report = JSON.parse(readFileSync(join(dir, kit.result), 'utf8'))
        assert.deepEqual(report, { version: kit.version, passed: [false, false, false] })
        assert.ok(validReceipt(report, stage))
        assert.deepEqual(parseReports({ [kit.field]: report }), { [kit.field]: report })
        assert.ok(!validReceipt(report, '01'))
        if (result.error) throw result.error
      }
      run()
      run(true)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
}
