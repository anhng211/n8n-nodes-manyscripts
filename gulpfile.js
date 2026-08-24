const { src, dest } = require('gulp');

// n8n loads the node icon from dist, but tsc only emits .js. Without this the
// node renders with the generic placeholder icon in the workflow canvas.
function buildIcons() {
	return src('nodes/**/*.{png,svg}').pipe(dest('dist/nodes'));
}

exports['build:icons'] = buildIcons;
