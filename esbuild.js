
const esbuild = require('esbuild');

const watch = process.argv.includes('--watch');

async function build() {
    const options = {
        entryPoints: ['src/extension.ts'],
        bundle: true,
        platform: 'node',
        target: 'node18',
        format: 'cjs',
        outfile: 'dist/extension.js',
        external: ['vscode'],
        sourcemap: true
    };

    if (watch) {
        const ctx = await esbuild.context(options);
        await ctx.watch();
        console.log('Watching...');
    } else {
        await esbuild.build(options);
        console.log('Build completed.');
    }
}

build().catch(() => process.exit(1));
