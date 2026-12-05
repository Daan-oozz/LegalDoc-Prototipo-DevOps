document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const errorMessage = document.getElementById('errorMessage');
    const loginSubmitBtn = document.getElementById('loginSubmitBtn');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const togglePasswordBtn = document.getElementById('togglePasswordBtn');
    const eyeIcon = document.getElementById('eyeIcon');
    const eyeOffIcon = document.getElementById('eyeOffIcon');

    // Si ya existe sesión activa, redirigir directamente al dashboard
    if (localStorage.getItem('lexvault_token') && localStorage.getItem('lexvault_usuario')) {
        window.location.href = 'dashboard.html';
        return;
    }

    // Mostrar u ocultar contraseña al pulsar el ícono del ojo
    if (togglePasswordBtn) {
        togglePasswordBtn.addEventListener('click', () => {
            const esOculta = passwordInput.type === 'password';
            passwordInput.type = esOculta ? 'text' : 'password';
            eyeIcon.classList.toggle('hidden', esOculta);
            eyeOffIcon.classList.toggle('hidden', !esOculta);
        });
    }

    // Botones de autocompletado rápido para pruebas de roles
    document.querySelectorAll('.demo-role-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            emailInput.value = btn.getAttribute('data-demo-email') || '';
            passwordInput.value = 'secret';
            errorMessage.classList.add('hidden');
        });
    });

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorMessage.classList.add('hidden');

        const email = emailInput.value.trim();
        const password = passwordInput.value;

        loginSubmitBtn.disabled = true;
        loginSubmitBtn.textContent = 'Verificando credenciales...';

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Credenciales incorrectas. Intente de nuevo.');
            }

            localStorage.setItem('lexvault_token', data.token);
            localStorage.setItem('lexvault_usuario', JSON.stringify(data.usuario));

            window.location.href = 'dashboard.html';
        } catch (err) {
            errorMessage.textContent = err.message || 'Error al conectar con el servidor.';
            errorMessage.classList.remove('hidden');
        } finally {
            loginSubmitBtn.disabled = false;
            loginSubmitBtn.textContent = 'Ingresar al Sistema';
        }
    });
});