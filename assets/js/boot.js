try { window.SP.boot(); }
catch (error) { document.documentElement.classList.add('failed'); throw error; }
