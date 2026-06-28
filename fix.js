const fs = require('fs');

const files = ['index.html', 'parametres.html', 'historique.html', 'normal.html', 'montante.html', 'coach.html'];

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');

    // Fix the broken script tag
    content = content.replace(/<script src="db\.js">\s*\/\/\s*Register Service Worker/m, '<script src="db.js"></script>\n    <script>\n        // Register Service Worker');
    content = content.replace(/<script src="db\.js">\s*\/\/\s*NATIVE FEEL SCRIPT/m, '<script src="db.js"></script>\n    <script>\n        // NATIVE FEEL SCRIPT');


    fs.writeFileSync(file, content);
});
console.log('Fixed scripts');
