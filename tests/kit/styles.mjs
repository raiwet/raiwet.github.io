// Looks for workarounds in the styles: !important, and a class written twice to win a tie
// (.card.card). The styles are in layers (see tool.css), so neither should be needed. Where one
// really is, say why in a comment on the same line or the line above, and it's allowed.
import fs from 'node:fs';
import path from 'node:path';

const files = folder => fs.existsSync(folder) ? fs.readdirSync(folder, { withFileTypes: true }).flatMap(f => f.isDirectory() ? files(path.join(folder, f.name)) : /\.(css|js)$/.test(f.name) ? [path.join(folder, f.name)] : []) : [];

export function workarounds(folder) {
	return files(folder).flatMap(file => {
		const lines = fs.readFileSync(file, 'utf8').split('\n');
		return lines.flatMap((line, i) => {
			const style = line.replace(/\/\*.*?\*\//g, '');
			const found = /!important/.test(style) ? '!important' : (style.match(/(\.[a-z][a-z0-9-]*)\1(?![\w-])/) || [])[0];
			const explained = line !== style || /\*\/\s*$/.test(lines[i - 1] || '');
			return found && !explained ? [`${file}:${i + 1}  ${found}`] : [];
		});
	});
}
