import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { sendEmail, clearDevMailbox } from '../../src/services/email.service.js';

describe('Dev Mailbox Endpoints', () => {
  beforeEach(() => {
    clearDevMailbox();
  });

  it('GET /api/v1/dev/mailbox returns sent emails', async () => {
    await sendEmail({
      to: 'customer@example.com',
      subject: 'Verify your account',
      html: '<p>Click here to verify</p>',
      type: 'verify_email',
    });

    const res = await request(app).get('/api/v1/dev/mailbox');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].to).toBe('customer@example.com');
    expect(res.body.data[0].subject).toBe('Verify your account');
  });

  it('DELETE /api/v1/dev/mailbox clears the mailbox', async () => {
    await sendEmail({
      to: 'customer@example.com',
      subject: 'Test email',
      html: '<p>Test</p>',
    });

    const deleteRes = await request(app).delete('/api/v1/dev/mailbox');
    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.success).toBe(true);

    const getRes = await request(app).get('/api/v1/dev/mailbox');
    expect(getRes.body.data).toHaveLength(0);
  });
});
