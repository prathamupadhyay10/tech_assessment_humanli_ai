const { connect, clear, close, api, createUserAndLogin, auth } = require('./helpers');
const ActivityLog = require('../src/models/ActivityLog');
const Notification = require('../src/models/Notification');
const { bus } = require('../src/events');

beforeAll(connect);
afterEach(clear);
afterAll(close);

const sampleTicket = {
  title: 'Cannot download invoice',
  description: 'The download button on the billing page does nothing when clicked.',
  category: 'billing',
  priority: 'high',
};

async function setup() {
  const owner = await createUserAndLogin({ name: 'Owner' });
  const stranger = await createUserAndLogin({ name: 'Stranger' });
  const admin = await createUserAndLogin({ role: 'admin', name: 'Admin' });

  const res = await api().post('/api/v1/tickets').set(auth(owner.token)).send(sampleTicket);
  return { owner, stranger, admin, ticket: res.body.data };
}

describe('Ticket creation & access control', () => {
  it('creates a ticket with a readable ticket number', async () => {
    const { ticket, owner } = await setup();
    expect(ticket.ticketNumber).toMatch(/^TKT-\d{5}$/);
    expect(ticket.status).toBe('open');
    expect(ticket.createdBy._id).toBe(owner.user._id);
  });

  it('does not let a user see someone else\'s ticket', async () => {
    const { ticket, stranger } = await setup();
    const res = await api().get(`/api/v1/tickets/${ticket._id}`).set(auth(stranger.token));
    expect(res.status).toBe(404);
  });

  it('lists only the user\'s own tickets but all tickets for admins', async () => {
    const { stranger, admin } = await setup();
    await api().post('/api/v1/tickets').set(auth(stranger.token)).send({ ...sampleTicket, title: 'Another one here' });

    const mine = await api().get('/api/v1/tickets').set(auth(stranger.token));
    expect(mine.body.data).toHaveLength(1);

    const all = await api().get('/api/v1/tickets').set(auth(admin.token));
    expect(all.body.meta.total).toBe(2);
  });

  it('returns 400 for an invalid ticket id', async () => {
    const { owner } = await setup();
    const res = await api().get('/api/v1/tickets/not-an-id').set(auth(owner.token));
    expect(res.status).toBe(400);
  });
});

describe('Admin workflow', () => {
  it('only admins can change status', async () => {
    const { ticket, owner } = await setup();
    const res = await api()
      .patch(`/api/v1/tickets/${ticket._id}/status`)
      .set(auth(owner.token))
      .send({ status: 'resolved' });
    expect(res.status).toBe(403);
  });

  it('moves a ticket through the workflow and auto-assigns on pickup', async () => {
    const { ticket, admin } = await setup();

    const res = await api()
      .patch(`/api/v1/tickets/${ticket._id}/status`)
      .set(auth(admin.token))
      .send({ status: 'in_progress' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('in_progress');
    expect(res.body.data.assignedTo._id).toBe(admin.user._id);
  });

  it('rejects an invalid status transition', async () => {
    const { ticket, admin } = await setup();
    await api().patch(`/api/v1/tickets/${ticket._id}/status`).set(auth(admin.token)).send({ status: 'closed' });

    const res = await api()
      .patch(`/api/v1/tickets/${ticket._id}/status`)
      .set(auth(admin.token))
      .send({ status: 'resolved' });
    expect(res.status).toBe(400);
  });

  it('filters by status and priority', async () => {
    const { owner, admin } = await setup();
    await api().post('/api/v1/tickets').set(auth(owner.token)).send({ ...sampleTicket, priority: 'low' });

    const res = await api().get('/api/v1/tickets?priority=low').set(auth(admin.token));
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].priority).toBe('low');
  });
});

describe('Owner editing rules', () => {
  it('lets the owner edit an open ticket', async () => {
    const { ticket, owner } = await setup();
    const res = await api()
      .patch(`/api/v1/tickets/${ticket._id}`)
      .set(auth(owner.token))
      .send({ title: 'Cannot download any invoice' });
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Cannot download any invoice');
  });

  it('blocks editing once work has started', async () => {
    const { ticket, owner, admin } = await setup();
    await api().patch(`/api/v1/tickets/${ticket._id}/status`).set(auth(admin.token)).send({ status: 'in_progress' });

    const res = await api()
      .patch(`/api/v1/tickets/${ticket._id}`)
      .set(auth(owner.token))
      .send({ title: 'Changed my mind about it' });
    expect(res.status).toBe(403);
  });

  it('lets the owner delete an open ticket', async () => {
    const { ticket, owner } = await setup();
    const res = await api().delete(`/api/v1/tickets/${ticket._id}`).set(auth(owner.token));
    expect(res.status).toBe(200);

    const after = await api().get(`/api/v1/tickets/${ticket._id}`).set(auth(owner.token));
    expect(after.status).toBe(404);
  });
});

describe('Comments & events', () => {
  it('lets owner and admin comment, and blocks strangers', async () => {
    const { ticket, owner, admin, stranger } = await setup();
    const url = `/api/v1/tickets/${ticket._id}/comments`;

    expect((await api().post(url).set(auth(owner.token)).send({ message: 'Any update?' })).status).toBe(201);
    expect((await api().post(url).set(auth(admin.token)).send({ message: 'Looking into it' })).status).toBe(201);
    expect((await api().post(url).set(auth(stranger.token)).send({ message: 'hi' })).status).toBe(404);

    const list = await api().get(url).set(auth(owner.token));
    expect(list.body.data).toHaveLength(2);
    expect(list.body.data[1].author.role).toBe('admin');
  });

  it('writes an activity log and notifies the owner when resolved', async () => {
    const { ticket, owner, admin } = await setup();
    await api().patch(`/api/v1/tickets/${ticket._id}/status`).set(auth(admin.token)).send({ status: 'resolved' });
    await bus.flush();

    const logs = await ActivityLog.find({ ticket: ticket._id });
    expect(logs.map((l) => l.action)).toEqual(
      expect.arrayContaining(['ticket.created', 'ticket.status_changed'])
    );

    const notes = await Notification.find({ recipient: owner.user._id });
    expect(notes.some((n) => n.type === 'ticket.resolved')).toBe(true);
  });
});
