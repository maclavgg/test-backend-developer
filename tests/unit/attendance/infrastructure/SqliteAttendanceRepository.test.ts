import { beforeEach, describe, expect, it } from 'vitest';

import { Attendance } from '../../../../src/contexts/attendance/domain/Attendance.js';
import { AttendanceStatus } from '../../../../src/contexts/attendance/domain/AttendanceStatus.js';
import { SqliteAttendanceRepository } from '../../../../src/contexts/attendance/infrastructure/SqliteAttendanceRepository.js';
import { EventId } from '../../../../src/shared/domain/events/EventId.js';
import { createConnection } from '../../../../src/shared/infrastructure/persistence/sqlite/connection.js';
import { UserId } from '../../../../src/shared/domain/identity/UserId.js';

describe('SqliteAttendanceRepository', () => {
  let repository: SqliteAttendanceRepository;

  beforeEach(() => {
    const db = createConnection(':memory:');
    db.prepare(
      'INSERT INTO events (id, title, description, event_date, location) VALUES (?, ?, ?, ?, ?)',
    ).run('evt-1', 'Tech conference', '', '2026-08-01T10:00:00.000Z', 'Main hall');
    db.prepare('INSERT INTO users (id, name) VALUES (?, ?)').run('u1', 'Ada Lovelace');
    db.prepare('INSERT INTO users (id, name) VALUES (?, ?)').run('u2', 'Alan Turing');
    repository = new SqliteAttendanceRepository(db);
  });

  it('creates a new attendance row and reports created = true', async () => {
    const attendance = Attendance.of(UserId.create('u1'), EventId.create('evt-1'), AttendanceStatus.fromString('confirmed'));

    const result = await repository.upsert(attendance);

    expect(result.created).toBe(true);
    expect(result.attendance.getStatus().isConfirmed()).toBe(true);
  });

  it('replaces an existing attendance row and reports created = false', async () => {
    const userId = UserId.create('u1');
    const eventId = EventId.create('evt-1');
    await repository.upsert(Attendance.of(userId, eventId, AttendanceStatus.fromString('confirmed')));

    const result = await repository.upsert(Attendance.of(userId, eventId, AttendanceStatus.fromString('declined')));

    expect(result.created).toBe(false);
    expect(result.attendance.getStatus().isDeclined()).toBe(true);
  });

  it('is idempotent when the same PUT is repeated', async () => {
    const userId = UserId.create('u1');
    const eventId = EventId.create('evt-1');
    await repository.upsert(Attendance.of(userId, eventId, AttendanceStatus.fromString('confirmed')));

    const result = await repository.upsert(Attendance.of(userId, eventId, AttendanceStatus.fromString('confirmed')));

    expect(result.created).toBe(false);
    const stored = await repository.find(userId, eventId);
    expect(stored?.getStatus().isConfirmed()).toBe(true);
  });

  it('removes an existing attendance', async () => {
    const userId = UserId.create('u1');
    const eventId = EventId.create('evt-1');
    await repository.upsert(Attendance.of(userId, eventId, AttendanceStatus.fromString('confirmed')));

    await repository.remove(userId, eventId);

    const stored = await repository.find(userId, eventId);
    expect(stored).toBeNull();
  });

  it('is idempotent when removing a non-existent attendance', async () => {
    const act = () => repository.remove(UserId.create('u1'), EventId.create('evt-1'));

    await expect(act()).resolves.toBeUndefined();
  });

  it('finds only confirmed attendees for an event', async () => {
    await repository.upsert(Attendance.of(UserId.create('u1'), EventId.create('evt-1'), AttendanceStatus.fromString('confirmed')));
    await repository.upsert(Attendance.of(UserId.create('u2'), EventId.create('evt-1'), AttendanceStatus.fromString('declined')));

    const confirmed = await repository.findConfirmedByEvent(EventId.create('evt-1'));

    expect(confirmed).toHaveLength(1);
    expect(confirmed[0]?.getUserId().toString()).toBe('u1');
  });

  it('returns confirmed attendees ordered by user id regardless of insertion order', async () => {
    const db = createConnection(':memory:');
    db.prepare(
      'INSERT INTO events (id, title, description, event_date, location) VALUES (?, ?, ?, ?, ?)',
    ).run('evt-1', 'Tech conference', '', '2026-08-01T10:00:00.000Z', 'Main hall');
    db.prepare('INSERT INTO users (id, name) VALUES (?, ?)').run('u3', 'Grace Hopper');
    db.prepare('INSERT INTO users (id, name) VALUES (?, ?)').run('u1', 'Ada Lovelace');
    db.prepare('INSERT INTO users (id, name) VALUES (?, ?)').run('u2', 'Alan Turing');
    repository = new SqliteAttendanceRepository(db);
    await repository.upsert(Attendance.of(UserId.create('u3'), EventId.create('evt-1'), AttendanceStatus.fromString('confirmed')));
    await repository.upsert(Attendance.of(UserId.create('u1'), EventId.create('evt-1'), AttendanceStatus.fromString('confirmed')));
    await repository.upsert(Attendance.of(UserId.create('u2'), EventId.create('evt-1'), AttendanceStatus.fromString('confirmed')));

    const confirmed = await repository.findConfirmedByEvent(EventId.create('evt-1'));

    expect(confirmed.map((attendance) => attendance.getUserId().toString())).toEqual(['u1', 'u2', 'u3']);
  });

  it('returns null when the attendance does not exist', async () => {
    const stored = await repository.find(UserId.create('u1'), EventId.create('evt-1'));

    expect(stored).toBeNull();
  });
});
