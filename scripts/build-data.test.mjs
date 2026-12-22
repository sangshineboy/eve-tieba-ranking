import assert from 'node:assert/strict'
import test from 'node:test'
import {
  mergeForumMeta,
  mergeThreadRecord,
  sanitizePublicThread,
  sortSnapshotEntries,
} from './build-data.mjs'

test('mergeForumMeta updates counts from newer positive snapshots and ignores missing/zero values', () => {
  const oldMeta = { fname: 'eve', member_num: 578051, post_num: 27807465 }
  const newerMeta = { fname: 'eve', member_num: 578063, post_num: 27807979 }
  const emptyMeta = { fname: 'eve', member_num: null, post_num: undefined }
  const zeroMeta = { fname: 'eve', member_num: 0, post_num: 0 }

  const updated = mergeForumMeta(oldMeta, newerMeta)
  assert.deepEqual(updated, { fname: 'eve', member_num: 578063, post_num: 27807979 })
  assert.deepEqual(mergeForumMeta(updated, emptyMeta), updated)
  assert.deepEqual(mergeForumMeta(updated, zeroMeta), updated)
})

test('mergeThreadRecord prefers newer title and author metadata while keeping max author level', () => {
  const older = mergeThreadRecord(null, {
    tid: 1001,
    fname: 'eve',
    title: '旧标题',
    author: { show_name: '旧昵称', user_name: 'old_user', level: 11 },
    reply_num: 50,
    agree: 10,
    view_num: 1000,
    collect_num: 5,
    create_date: '2020-05-01',
    last_date: '2020-05-10',
  })
  const newer = mergeThreadRecord(older, {
    tid: 1001,
    fname: 'eve',
    title: '新标题',
    author: { show_name: '新昵称', level: 0 },
    reply_num: 60,
    agree: 12,
    view_num: 1200,
    collect_num: null,
    create_date: '2020-05-01',
    last_date: '2021-01-01',
  })

  assert.equal(newer.title, '新标题')
  assert.equal(newer.author.show_name, '新昵称')
  assert.equal(newer.author.level, 11)
  assert.equal(newer.reply_num, 60)
  assert.equal(newer.collect_num, 5)
})

test('mergeThreadRecord preserves positive collect_num against null or zero from later snapshots', () => {
  const withCollect = mergeThreadRecord(null, {
    tid: 2002,
    fname: 'eve欧服',
    title: '测试故事',
    reply_num: 100,
    agree: 20,
    view_num: 3000,
    collect_num: 42,
    create_date: '2022-03-01',
  })
  const afterNull = mergeThreadRecord(withCollect, {
    tid: 2002,
    collect_num: null,
  })
  assert.equal(afterNull.collect_num, 42)

  const afterZero = mergeThreadRecord(afterNull, {
    tid: 2002,
    collect_num: 0,
  })
  assert.equal(afterZero.collect_num, 42)

  const afterHigher = mergeThreadRecord(afterZero, {
    tid: 2002,
    collect_num: 58,
  })
  assert.equal(afterHigher.collect_num, 58)
})

test('mergeThreadRecord keeps detail create_date and real last_date without premature clamping', () => {
  // 复现 tid=1738454998 场景：精品索引中的 create_date 实为加精日期且晚于最后回复日期
  const indexRec = {
    tid: 1738454998,
    fname: 'eve',
    title: '早期经典帖',
    is_good: true,
    reply_num: 352,
    agree: 0,
    view_num: 2450,
    collect_num: null,
    create_date: '2013-09-04',
    last_date: '2012-07-26',
    sources: ['good:p17'],
  }
  const detailRec = {
    tid: 1738454998,
    fname: 'eve',
    title: '早期经典帖',
    is_good: false,
    reply_num: 254,
    agree: 0,
    view_num: 2450,
    collect_num: 0,
    create_date: '2012-07-20',
    last_date: '',
    sources: ['manual_tid'],
    author_preview: { floors: [] },
  }

  const indexThenDetail = sanitizePublicThread(
    mergeThreadRecord(mergeThreadRecord(null, indexRec), detailRec),
  )
  assert.equal(indexThenDetail.create_date, '2012-07-20')
  assert.equal(indexThenDetail.last_date, '2012-07-26')
  assert.equal(indexThenDetail.is_good, true)
  assert.equal(indexThenDetail.reply_num, 352)

  const detailThenIndex = sanitizePublicThread(
    mergeThreadRecord(mergeThreadRecord(null, detailRec), indexRec),
  )
  assert.equal(detailThenIndex.create_date, '2012-07-20')
  assert.equal(detailThenIndex.last_date, '2012-07-26')
  assert.equal(detailThenIndex.is_good, true)
})

test('sanitizePublicThread normalizes missing or inverted last_date to create_date', () => {
  const normalized = sanitizePublicThread({
    tid: 3003,
    fname: 'eve',
    title: '仅发帖日期',
    create_date: '2024-06-01',
    last_date: '2024-05-01',
    collect_num: null,
  })
  assert.equal(normalized.create_date, '2024-06-01')
  assert.equal(normalized.last_date, '2024-06-01')
  assert.equal(normalized.collect_num, 0)
})

test('sanitizePublicThread replaces CCP and PLA acronyms in public titles', () => {
  const sanitizedCcp = sanitizePublicThread({
    tid: 3004,
    fname: 'eve',
    title: '【2018】CCP之行的总结',
    create_date: '2018-08-01',
    last_date: '2018-08-02',
  })
  assert.equal(sanitizedCcp.title, '【2018】EVE开发商之行的总结')

  const sanitizedPlaCorp = sanitizePublicThread({
    tid: 3005,
    fname: 'eve欧服',
    title: '强烈建议避坑pla军团！附解决办法',
    create_date: '2025-01-01',
    last_date: '2025-01-02',
  })
  assert.equal(sanitizedPlaCorp.title, '强烈建议避坑蜜蜂中文军团！附解决办法')

  const sanitizedPla = sanitizePublicThread({
    tid: 3006,
    fname: 'eve欧服',
    title: '开个帖子，记录一下KZU和PLA的那些事',
    create_date: '2026-01-01',
    last_date: '2026-01-02',
  })
  assert.equal(sanitizedPla.title, '开个帖子，记录一下KZU和蜜蜂中文团的那些事')
})

test('sortSnapshotEntries orders snapshots by fetched_at timestamp before filename', () => {
  const sorted = sortSnapshotEntries([
    { fileName: '2026-12-13-b.json', data: { fetched_at: '2026-12-13T21:14:44+08:00' } },
    { fileName: '2026-12-13-c.json', data: { fetched_at: '2026-12-13T20:40:12+08:00' } },
    { fileName: '2026-12-13-a.json', data: { fetched_at: '2026-12-13T21:10:10+08:00' } },
  ])
  assert.deepEqual(
    sorted.map((x) => x.fileName),
    ['2026-12-13-c.json', '2026-12-13-a.json', '2026-12-13-b.json'],
  )
})
