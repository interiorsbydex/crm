import { describe, it, expect } from 'vitest';
import { MAIL_TEMPLATES, fillPlaceholders } from './mailTemplates.js';

describe('Meeting rescheduled email', () => {
  const vars = { clientName: 'Priya Sharma', reason: 'Client travelling', newDateTime: 'Wed, 3 Dec 2026, 11:30', meetingMode: 'Site Visit', meetingLocation: "Client's site, Adyar" };

  it('offers the new date, mode and location as blanks', () => {
    const t = MAIL_TEMPLATES.find((m) => m.code === 'RESCHEDULED')!;
    expect(t.placeholders).toEqual(expect.arrayContaining(['newDateTime', 'meetingMode', 'meetingLocation']));
  });

  it("fills Annie's own wording with the new time, mode and place", () => {
    const annie = '<p><strong>New Meeting Date &amp; Time:</strong> {{newDateTime}}<br><strong>Meeting Mode:</strong> {{meetingMode}}<br><strong>Location:</strong> {{meetingLocation}}</p>';
    const html = fillPlaceholders(annie, vars);
    expect(html).toContain('Wed, 3 Dec 2026, 11:30');
    expect(html).toContain('Site Visit');
    expect(html).toContain('Adyar');
    expect(html).not.toContain('{{');
  });
});
