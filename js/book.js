// Booking form: shows the contact field that matches the chosen method, then
// posts to the Apps Script in apps-script/booking.gs, which emails the request.

(() => {
    const form = document.getElementById('book-form');
    if (!form) return;
    const status = document.getElementById('book-status');
    const button = form.querySelector('button[type="submit"]');
    const { date, email, phone } = form.elements;

    const isoDay = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    const today = new Date();
    date.min = isoDay(today);
    date.max = isoDay(new Date(today.getFullYear() + 1, today.getMonth(), today.getDate()));

    const showContact = () => {
        const byEmail = form.elements.method.value === 'email';
        for (const [input, on] of [[email, byEmail], [phone, !byEmail]]) {
            input.closest('.field').hidden = !on;
            input.disabled = !on;
            input.required = on;
        }
    };
    form.addEventListener('change', showContact);
    showContact();

    const say = (text, isError) => {
        status.textContent = text;
        status.classList.toggle('error', isError);
    };

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const data = new URLSearchParams(new FormData(form));
        data.set('zone', Intl.DateTimeFormat().resolvedOptions().timeZone || '');
        button.disabled = true;
        say('Sending...', false);
        try {
            // A URL-encoded body needs no CORS preflight, which Apps Script cannot answer.
            const response = await fetch(form.action, { method: 'POST', body: data, signal: AbortSignal.timeout(20000) });
            const result = await response.json();
            if (!result.ok) throw new Error(result.error);
            form.reset();
            showContact();
            say('Sent. I will get back to you to confirm the time.', false);
        } catch (err) {
            console.error('Booking request failed:', err);
            say(err.message === 'invalid'
                ? 'Something in the form was not accepted. Please check the date, time and contact details.'
                : 'I could not confirm that this was sent. Please email me at the address below.', true);
        } finally {
            button.disabled = false;
        }
    });

    form.hidden = false;
})();
