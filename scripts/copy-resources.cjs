const fs = require('node:fs');
const path = require('node:path');

const source = path.resolve(__dirname, '..', 'src', 'res');
const destination = path.resolve(__dirname, '..', 'dist', 'res');

fs.mkdirSync(destination, {recursive: true});
for (const entry of fs.readdirSync(source, {withFileTypes: true})) {
    if (entry.isFile()) {
        fs.copyFileSync(path.join(source, entry.name), path.join(destination, entry.name));
    }
}
