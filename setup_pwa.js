const fs = require('fs');

const files = ['index.html', 'parametres.html', 'historique.html', 'normal.html', 'montante.html', 'coach.html'];

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');

    // Add manifest link if not present
    if (!content.includes('manifest.json')) {
        content = content.replace('</head>', '    <link rel="manifest" href="manifest.json">\n    <meta name="theme-color" content="#050505">\n</head>');
    }

    // Add Service Worker registration if not present
    if (!content.includes('serviceWorker.register')) {
        const swScript = `
        // Register Service Worker
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('/sw.js');
            });
        }
        `;
        content = content.replace('// NATIVE FEEL SCRIPT', swScript + '\n        // NATIVE FEEL SCRIPT');
    }

    fs.writeFileSync(file, content);
});
console.log('PWA setup injected');
