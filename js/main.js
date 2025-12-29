document.getElementById('subscribe-form')?.addEventListener('submit', function(e){e.preventDefault();const em=document.getElementById('email').value;document.getElementById('sub-msg').textContent='Thanks — check your email: '+em;this.reset();});

document.getElementById('contact-form')?.addEventListener('submit', async function(e){
	e.preventDefault();
	const form = e.target;
	const msgEl = document.getElementById('contact-msg');
	msgEl.textContent = 'Sending...';
	const formData = Object.fromEntries(new FormData(form).entries());
	try{
		const res = await fetch('/api/contact', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(formData)
		});
		const j = await res.json().catch(()=>({}));
		if(res.ok){ msgEl.textContent = 'Message sent — we will reply soon.'; form.reset(); }
		else { msgEl.textContent = 'Error: ' + (j.message || 'Failed to send'); }
	}catch(err){
		msgEl.textContent = 'Network error — try again';
	}
});

// Minimal client-side enhancements placeholder
console.log('Learn Future site loaded');