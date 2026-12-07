# StyleX build (beginner steps)

StyleX is the CSS-in-JS system used by `static/styles/*.stylex.js`. The bundler reads those files and writes plain CSS to `static/css/app.css`, which the templates load.

1. Install Node.js 18+.
2. In the project folder run:
   ```bash
   npm init -y
   npm install --save-dev @stylexjs/stylex @stylexjs/cli
   ```
3. Build the CSS:
   ```bash
   npx stylex build --input static/styles/index.stylex.js --output static/css/app.css
   ```
4. Re-run step 3 each time you change a `*.stylex.js` file.

The placeholder `static/css/app.css` in this repo lets pages render before you run the build.