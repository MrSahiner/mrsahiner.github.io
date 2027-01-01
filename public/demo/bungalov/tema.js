// Kayıtlı temayı sayfa çizilmeden uygular
try { document.documentElement.dataset.theme = localStorage.getItem('ornek-bungalov-tema') || 'dark'; } catch {}
