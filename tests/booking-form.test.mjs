import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBooking, emailSubject, emailText, emailHtml, phoneDigits, dateKeyPlusOne, BookingError} from '../lib/booking-form.mjs';

const grad = () => ({
  shot: 'graduation', gradPackage: 'standard', gradDate: '2099-06-14', gradTime: 'afternoon',
  gradPlace: 'unccharlotte', name: 'Jane Doe', email: 'jane@example.com',
  phone: '(704) 555-0100', contactPref: 'text', notes: 'Morning light preferred.'
});
const other = () => ({
  shot: 'other', otherTitle: 'Christmas cards', name: 'Sam', email: 'sam@example.com',
  phone: '7045550123', contactPref: 'none', notes: ''
});

test('standard graduation request validates and prices', () => {
  const b = validateBooking(grad());
  assert.equal(b.pack.priceLabel, '$200');
  assert.equal(b.place, 'UNC Charlotte campus');
  assert.equal(emailSubject(b), 'Shoot Request — Graduation Portraits — Standard Session — Jane Doe');
  const t = emailText(b);
  assert.match(t, /Name: Jane Doe/);
  assert.match(t, /Email: jane@example\.com/);
  assert.match(t, /Phone: \(704\) 555-0100 — prefers text/);
  assert.match(t, /Date: /);
  assert.match(t, /UNC Charlotte campus/);
  assert.match(t, /Morning light preferred\./);
});
test('phone digits and date arithmetic', () => {
  assert.equal(phoneDigits('(704) 555-0100'), '+17045550100');
  assert.equal(dateKeyPlusOne('2099-06-14'), '20990615');
});
test('group size rides on the chosen package', () => {
  const p = grad();
  p.gradPackage = 'group';
  assert.throws(() => validateBooking(p), /invalid_grad_count/);
  p.gradCount = '3';
  const b = validateBooking(p);
  assert.equal(b.pack.priceLabel, 'from $280');
  assert.equal(emailSubject(b), 'Shoot Request — Graduation Portraits — Group Session (3 graduates) — Jane Doe');
  p.gradCount = '9';
  assert.throws(() => validateBooking(p), /invalid_grad_count/);
});
test('custom location falls back to text field', () => {
  const p = grad();
  p.gradPlace = 'other';
  p.gradPlaceText = '  ';
  assert.throws(() => validateBooking(p), /missing_fields/);
  p.gradPlaceText = 'Freedom Park';
  assert.equal(validateBooking(p).place, 'Freedom Park');
});
test('bad email, phone, dates and unknown shots are rejected individually', () => {
  for (const [key, value] of [['email', 'nope'], ['phone', ''], ['phone', 'x.repeat(40)']]) {
    const p = grad(); p[key] = key === 'phone' ? 'x'.repeat(40) : value;
    assert.throws(() => validateBooking(p));
  }
  const past = grad(); past.gradDate = '2001-01-01';
  assert.throws(() => validateBooking(past), /invalid_date/);
  const badDate = grad(); badDate.gradDate = '2099-02-30';
  assert.throws(() => validateBooking(badDate), /invalid_date/);
  const junk = grad(); junk.shot = 'parasailing';
  assert.throws(() => validateBooking(junk), /invalid_shot/);
});
test('empty required fields say missing_fields', () => {
  const p = grad(); p.name = '   ';
  assert.throws(() => validateBooking(p), /missing_fields/);
  const q = other(); q.otherTitle = '';
  assert.throws(() => validateBooking(q), /missing_fields/);
});
test('unknown shoot requests keep the title as label, no date row', () => {
  const b = validateBooking(other());
  assert.equal(b.shotLabel, 'Christmas cards');
  assert.equal(emailSubject(b), 'Shoot Request — Christmas cards — Sam');
  assert.ok(!emailText(b).includes('Date:'));
  assert.ok(emailText(b).includes('Christmas cards'));
});
test('html email carries the tappable actions', () => {
  const b = validateBooking(grad());
  const html = emailHtml(b);
  assert.match(html, /Name: <strong>Jane Doe<\/strong><\/p><p[^>]*>Email: <strong>jane@example\.com<\/strong><\/p><p[^>]*>Phone: <strong>\(704\) 555-0100<\/strong> — prefers text/);
  assert.match(html, /href="tel:\+17045550100"[^>]*>Text \/ Call<\/a>/);
  assert.match(html, /tel:\+17045550100/);
  assert.match(html, /calendar\.google\.com\/calendar\/render\?action=TEMPLATE/);
  assert.match(html, /add=jane%40example\.com|add=jane@example.com/);
  assert.match(html, /Date: <strong>Sun, Jun 14, 2099<\/strong><\/p><p[^>]*>Time of day: <strong>Afternoon<\/strong>/);
  assert.match(html, /Location: <strong>/);
  assert.match(html, /Session: <strong>/);
  assert.match(html, /Notes:<\/p><p[^>]*><strong>Morning light preferred\./);
  assert.match(html, /dates=20990614%2F20990615/);
  assert.ok(!/<script/i.test(html));
});
const realestate = () => ({
  shot: 'real-estate', rePackage: 't2', reAddress: '421 Elm St', reUnit: 'Suite B', reCity: 'Charlotte', reZip: '28203',
  reDate: '2099-07-02', reTime: 'morning', name: 'Tom Agent', email: 'tom@example.com',
  phone: '704-555-0104', contactPref: 'call', notes: 'Lockbox is in the panel.'
});
test('real estate request validates with tier pricing', () => {
  const b = validateBooking(realestate());
  assert.equal(b.pack.label, '2,000 – 3,500 sq ft');
  assert.equal(b.pack.priceLabel, '$200');
  assert.equal(b.address, '421 Elm St · Suite B, Charlotte, NC 28203');
  assert.equal(emailSubject(b), 'Shoot Request — Real Estate Photography — 2,000 – 3,500 sq ft — Tom Agent');
  const t = emailText(b);
  assert.match(t, /Address: 421 Elm St/);
  assert.match(t, /Square footage: 2,000 – 3,500 sq ft \(\$200\)/);
  assert.ok(!t.includes('Session:'));
  const h = emailHtml(b);
  assert.match(h, /Address: <strong>/);
  assert.match(h, /Square footage: <strong>/);
  assert.match(h, /href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=421%20Elm%20St/);
  assert.match(h, /location=421\+Elm\+St/);
});
test('top-tier real estate keeps its from-price label', () => {
  const p = realestate(); p.rePackage = 't3';
  const b = validateBooking(p);
  assert.equal(b.pack.priceLabel, 'from $250');
  assert.match(emailSubject(b), /Over 3,500 sq ft — /);
});
test('real estate branch requires address, valid tier and date', () => {
  const a = realestate(); a.reAddress = '  ';
  assert.throws(() => validateBooking(a), /missing_fields/);
  const t = realestate(); t.rePackage = 't9';
  assert.throws(() => validateBooking(t), /invalid_re_tier/);
  const d = realestate(); d.reDate = '2099-02-30';
  assert.throws(() => validateBooking(d), /invalid_date/);
});
test('real estate address composes street, unit, city and optional ZIP', () => {
  const b = validateBooking(realestate());
  assert.equal(b.address, '421 Elm St · Suite B, Charlotte, NC 28203');
  const missingCity = realestate(); missingCity.reCity = '';
  assert.throws(() => validateBooking(missingCity), /missing_fields/);
});
const portraits = () => ({
  shot: 'portraits', ppPackage: 'standard', ppDate: '2099-08-01', ppTime: 'morning', ppPlace: 'Uptown Charlotte',
  name: 'Ana Lead', email: 'ana@example.com', phone: '7045550110', contactPref: 'text', notes: ''
});
test('professional portraits mirror graduation pricing', () => {
  const b = validateBooking(portraits());
  assert.equal(b.pack.label, 'Standard Session');
  assert.equal(b.pack.priceLabel, '$200');
  assert.equal(b.place, 'Uptown Charlotte');
  assert.equal(emailSubject(b), 'Shoot Request — Professional Portraits — Standard Session — Ana Lead');
  assert.match(emailText(b), /Session: Standard Session \(\$200\)/);
  assert.match(emailText(b), /Location: Uptown Charlotte/);
});
test('portraits offers no group tier', () => {
  const g = portraits(); g.ppPackage = 'group';
  assert.throws(() => validateBooking(g), /invalid_portraits_package/);
});
test('portraits branch tolerates a blank location and valid dates only', () => {
  const p = portraits(); p.ppPlace = '   ';
  const b = validateBooking(p);
  assert.equal(b.place, '');
  assert.ok(!emailText(b).includes('Location:'));
  const d = portraits(); d.ppDate = '2099-02-30';
  assert.throws(() => validateBooking(d), /invalid_date/);
});
test('prefers tag rides on the chosen channel', () => {
  const e = grad(); e.contactPref = 'email';
  const be = validateBooking(e);
  assert.match(emailText(be), /Email: jane@example\.com — prefers email\n/);
  assert.ok(!/ — prefers (text|call)/.test(emailText(be)));
  const n = grad(); n.contactPref = 'none';
  const bn = validateBooking(n);
  assert.ok(!/— prefers/.test(emailText(bn)));
});
test('other-shoot email omits sms if phone lacks digits', () => {
  const p = other(); p.phone = 'abcdef';
  assert.throws(() => validateBooking(p), /invalid_phone/);
});
test('error class carries status', () => {
  assert.equal(new BookingError('invalid_email', 404).status, 404);
});
const wedding = () => ({
  shot: 'wedding', wedDate: '2099-09-12', wedVenue: 'The Ritz Uptown',
  wedGuests: '120', name: 'Ben', email: 'ben@example.com', phone: '7045550100',
  contactPref: 'email', notes: ''
});
test('wedding request validates, prices by proposal and emails cleanly', () => {
  const b = validateBooking(wedding());
  assert.equal(b.shot, 'wedding');
  assert.equal(b.gradPackage, null);
  assert.equal(b.wedGuests, '120');
  assert.equal(emailSubject(b), 'Shoot Request — Wedding Photography — Ben');
  const t = emailText(b);
  assert.match(t, /Date: Sat, Sep 12, 2099/);
  assert.ok(!/Time of day:/.test(t));
  assert.ok(!t.includes('null'));
  assert.match(t, /Address: The Ritz Uptown/);
  assert.match(t, /Guests: ~120/);
  const h = emailHtml(b);
  assert.ok(!/Time of day:/.test(h));
  assert.ok(!h.includes('null'));
  assert.match(h, /Guests: <strong>~120<\/strong>/);
  assert.match(h, /calendar\.google\.com/);
});
test('wedding strips non-digits from guests and omits blank counts', () => {
  const w = wedding();
  w.wedGuests = 'about 90 people';
  const b = validateBooking(w);
  assert.equal(b.wedGuests, '90');
  assert.match(emailText(b), /Guests: ~90/);
  w.wedGuests = '';
  assert.ok(!/Guests:/.test(emailText(validateBooking(w))));
});
test('wedding branch requires venue and a valid date', () => {
  const v = wedding(); v.wedVenue = '  ';
  assert.throws(() => validateBooking(v), /missing_fields/);
  const d = wedding(); d.wedDate = '2099-02-30';
  assert.throws(() => validateBooking(d), /invalid_date/);
});
