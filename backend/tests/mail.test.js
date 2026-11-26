const { parseAddress, sendMail } = require('../src/services/mail.service');

describe('mail service', () => {
  it('parses a "Name <email>" sender', () => {
    expect(parseAddress('Helpdesk Support <support@example.com>')).toEqual({
      name: 'Helpdesk Support',
      email: 'support@example.com',
    });
  });

  it('accepts a bare email address', () => {
    expect(parseAddress('support@example.com')).toEqual({ email: 'support@example.com' });
  });

  it('skips sending when no mail provider is configured', async () => {
    await expect(
      sendMail({ to: 'someone@example.com', subject: 'Hi', heading: 'Hi', body: 'Test' })
    ).resolves.toBe(false);
  });
});
