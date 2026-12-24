'use strict';

const form = document.getElementById('collector-interest-form');
const status = document.getElementById('collector-interest-status');

if (form && status) {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const submit = form.querySelector('button[type="submit"]');
    const data = new FormData(form);
    const payload = {
      name: String(data.get('name') || '').trim(),
      email: String(data.get('email') || '').trim(),
      consent: data.get('consent') === 'true',
      website: String(data.get('website') || ''),
    };

    submit.disabled = true;
    status.textContent = 'Adding you to the collector list…';
    status.dataset.state = 'pending';

    try {
      const response = await fetch('/api/neither-side-collectors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Unable to save your request.');

      form.reset();
      status.textContent = result.alreadySubscribed
        ? 'This email is already on the collector list.'
        : 'You’re on the collector list. We’ll email you when a work is available for first-refusal consideration.';
      status.dataset.state = 'success';
    } catch (error) {
      status.textContent = error.message || 'Unable to save your request. Please try again.';
      status.dataset.state = 'error';
    } finally {
      submit.disabled = false;
    }
  });
}
